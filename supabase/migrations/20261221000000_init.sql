create extension if not exists pgcrypto with schema extensions;

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  reminder_email boolean not null default false,
  last_reminded_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke update on public.profiles from authenticated;
grant update (display_name, reminder_email) on public.profiles to authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  path text not null unique,
  width int not null check (width > 0),
  height int not null check (height > 0),
  created_at timestamptz not null default now()
);

create index photos_user_idx on public.photos (user_id, created_at desc);
alter table public.photos enable row level security;

create policy "photos: read own" on public.photos for select to authenticated using (user_id = (select auth.uid()));
create policy "photos: add own" on public.photos for insert to authenticated
  with check (user_id = (select auth.uid()) and path like (select auth.uid())::text || '/%');
create policy "photos: delete own" on public.photos for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.enforce_photo_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.photos where user_id = new.user_id) >= 100 then
    raise exception 'memory bank is full' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger photos_cap before insert on public.photos
  for each row execute function public.enforce_photo_cap();

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  year int not null check (year between 2000 and 2100),
  template_id text not null check (char_length(template_id) <= 40),
  data jsonb not null default '{}'::jsonb,
  thumb_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year)
);

alter table public.boards enable row level security;

create policy "boards: read own" on public.boards for select to authenticated using (user_id = (select auth.uid()));
create policy "boards: add own" on public.boards for insert to authenticated with check (user_id = (select auth.uid()));
create policy "boards: update own" on public.boards for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "boards: delete own" on public.boards for delete to authenticated using (user_id = (select auth.uid()));

create trigger boards_touch before update on public.boards
  for each row execute function public.touch_updated_at();

create table public.note_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  label text not null check (char_length(label) between 1 and 40),
  color text not null check (color in ('pink', 'yellow', 'blue', 'green', 'peach', 'cream')),
  sort int not null default 100,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);

create index note_categories_user_idx on public.note_categories (user_id);
alter table public.note_categories enable row level security;

create policy "categories: read defaults and own" on public.note_categories for select to anon, authenticated
  using (user_id is null or user_id = (select auth.uid()));
create policy "categories: add own" on public.note_categories for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "categories: update own" on public.note_categories for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.enforce_category_cap() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.note_categories where user_id = new.user_id and not hidden) >= 6 then
    raise exception 'category limit reached' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger categories_cap before insert on public.note_categories
  for each row when (new.user_id is not null) execute function public.enforce_category_cap();

insert into public.note_categories (id, user_id, label, color, sort) values
  ('00000000-0000-4000-8000-000000000001', null, 'God showing up', 'green', 1),
  ('00000000-0000-4000-8000-000000000002', null, 'God using people', 'pink', 2),
  ('00000000-0000-4000-8000-000000000003', null, 'My own plans coming through', 'yellow', 3);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid not null references public.note_categories on delete restrict,
  body text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now()
);

create or replace function public.clamp_note_time() returns trigger
language plpgsql as $$
begin
  if new.created_at > now() then
    new.created_at = now();
  end if;
  return new;
end $$;

create trigger notes_clamp_time before insert on public.notes
  for each row execute function public.clamp_note_time();

create index notes_user_idx on public.notes (user_id, created_at desc);
alter table public.notes enable row level security;

create policy "notes: read own" on public.notes for select to authenticated using (user_id = (select auth.uid()));
create policy "notes: add own" on public.notes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.note_categories c
      where c.id = category_id and (c.user_id is null or c.user_id = (select auth.uid()))
    )
  );
create policy "notes: update own" on public.notes for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "notes: delete own" on public.notes for delete to authenticated using (user_id = (select auth.uid()));

create table public.waitlist (
  email text not null check (char_length(email) <= 254),
  feature text not null check (feature in ('dates', 'cover-story')),
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  primary key (email, feature)
);

alter table public.waitlist enable row level security;

create table public.date_ideas (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('indoor', 'low-budget-outdoor', 'high-budget-outdoor')),
  idea text not null check (char_length(idea) between 1 and 160),
  tip text check (char_length(tip) <= 160),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.date_ideas enable row level security;

create policy "date ideas: read active" on public.date_ideas for select to anon, authenticated using (active);

create table public.date_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  idea_id uuid references public.date_ideas on delete set null,
  idea_text text not null check (char_length(idea_text) <= 160),
  category text not null check (category in ('indoor', 'low-budget-outdoor', 'high-budget-outdoor')),
  accepted_at timestamptz not null default now(),
  logged_at timestamptz,
  body text check (char_length(body) <= 2000),
  rating int check (rating between 1 and 5),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 2)
);

create index date_logs_user_idx on public.date_logs (user_id, accepted_at desc);
alter table public.date_logs enable row level security;

create policy "date logs: read own" on public.date_logs for select to authenticated using (user_id = (select auth.uid()));
create policy "date logs: add own" on public.date_logs for insert to authenticated with check (user_id = (select auth.uid()));
create policy "date logs: update own" on public.date_logs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "date logs: delete own" on public.date_logs for delete to authenticated using (user_id = (select auth.uid()));

create table public.issues (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  honoree text not null check (char_length(honoree) between 1 and 80),
  occasion text not null check (occasion in ('farewell', 'birthday', 'wedding', 'love-story', 'other')),
  cover_lines text check (char_length(cover_lines) <= 200),
  cover_photo_path text,
  intro_letter text check (char_length(intro_letter) <= 3000),
  invite_token text not null unique default encode(extensions.gen_random_bytes(12), 'hex'),
  unlocked boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or unlocked)
);

alter table public.issues enable row level security;

create policy "issues: owner reads" on public.issues for select to authenticated using (owner_id = (select auth.uid()));
create policy "issues: public reads published" on public.issues for select to anon, authenticated using (published);
create policy "issues: owner creates" on public.issues for insert to authenticated
  with check (owner_id = (select auth.uid()) and not unlocked and not published);
create policy "issues: owner updates" on public.issues for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "issues: owner deletes" on public.issues for delete to authenticated using (owner_id = (select auth.uid()));

revoke update on public.issues from authenticated;
grant update (honoree, occasion, cover_lines, cover_photo_path, intro_letter, published) on public.issues to authenticated;

create trigger issues_touch before update on public.issues
  for each row execute function public.touch_updated_at();

create or replace function public.is_issue_owner(issue uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.issues i where i.id = issue and i.owner_id = (select auth.uid()));
$$;

create or replace function public.is_issue_published(issue uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.issues i where i.id = issue and i.published);
$$;

create table public.issue_sections (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  sort int not null default 0
);

alter table public.issue_sections enable row level security;

create policy "sections: owner manages" on public.issue_sections for all to authenticated
  using (public.is_issue_owner(issue_id)) with check (public.is_issue_owner(issue_id));
create policy "sections: public reads published" on public.issue_sections for select to anon, authenticated
  using (public.is_issue_published(issue_id));

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues on delete cascade,
  section_id uuid references public.issue_sections on delete set null,
  name text not null check (char_length(name) between 1 and 60),
  letter text not null check (char_length(letter) between 1 and 3000),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 3),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create index submissions_issue_idx on public.submissions (issue_id, sort);
alter table public.submissions enable row level security;

create policy "submissions: owner reads" on public.submissions for select to authenticated using (public.is_issue_owner(issue_id));
create policy "submissions: owner updates" on public.submissions for update to authenticated
  using (public.is_issue_owner(issue_id)) with check (public.is_issue_owner(issue_id));
create policy "submissions: owner deletes" on public.submissions for delete to authenticated using (public.is_issue_owner(issue_id));
create policy "submissions: public reads approved" on public.submissions for select to anon, authenticated
  using (status = 'approved' and public.is_issue_published(issue_id));

revoke update on public.submissions from authenticated;
grant update (section_id, status, sort) on public.submissions to authenticated;

create or replace function public.due_reminders() returns table (user_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select p.id, u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.reminder_email
    and u.email is not null
    and (p.last_reminded_at is null or p.last_reminded_at < now() - interval '7 days')
    and coalesce((select max(n.created_at) from public.notes n where n.user_id = p.id), 'epoch'::timestamptz) < now() - interval '7 days';
$$;

revoke execute on function public.due_reminders() from public, anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('memories', 'memories', false, 4194304, array['image/webp', 'image/jpeg', 'image/png']),
  ('boards', 'boards', false, 2097152, array['image/webp', 'image/jpeg', 'image/png']),
  ('dates', 'dates', false, 4194304, array['image/webp', 'image/jpeg', 'image/png']),
  ('cover-story', 'cover-story', false, 4194304, array['image/webp', 'image/jpeg', 'image/png']);

create policy "own folder: read" on storage.objects for select to authenticated
  using (bucket_id in ('memories', 'boards', 'dates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder: add" on storage.objects for insert to authenticated
  with check (bucket_id in ('memories', 'boards', 'dates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder: replace" on storage.objects for update to authenticated
  using (bucket_id in ('memories', 'boards', 'dates') and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder: delete" on storage.objects for delete to authenticated
  using (bucket_id in ('memories', 'boards', 'dates') and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "cover story: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'cover-story' and public.is_issue_owner(((storage.foldername(name))[1])::uuid));
create policy "cover story: owner adds" on storage.objects for insert to authenticated
  with check (bucket_id = 'cover-story' and public.is_issue_owner(((storage.foldername(name))[1])::uuid));
create policy "cover story: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'cover-story' and public.is_issue_owner(((storage.foldername(name))[1])::uuid));
