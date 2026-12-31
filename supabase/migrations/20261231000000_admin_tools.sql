alter table public.profiles add column newsletter boolean not null default true;

create table public.help_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null check (char_length(email) <= 254),
  message text not null check (char_length(message) between 1 and 4000),
  page text check (char_length(page) <= 200),
  device text check (char_length(device) <= 300),
  user_id uuid references auth.users on delete set null,
  status text not null default 'new' check (status in ('new', 'replied', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index help_requests_email_idx on public.help_requests (email, created_at desc);

create table public.help_replies (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.help_requests on delete cascade,
  body text not null check (char_length(body) between 1 and 8000),
  sent_by text not null check (char_length(sent_by) <= 254),
  created_at timestamptz not null default now()
);
create index help_replies_request_idx on public.help_replies (request_id, created_at);

create table public.newsletters (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (char_length(subject) between 1 and 150),
  heading text not null default '' check (char_length(heading) <= 150),
  body text not null default '' check (char_length(body) <= 10000),
  cta_label text not null default '' check (char_length(cta_label) <= 60),
  cta_url text not null default '' check (char_length(cta_url) <= 500),
  status text not null default 'draft' check (status in ('draft', 'sending', 'sent')),
  created_by text check (char_length(created_by) <= 254),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  queued_at timestamptz,
  finished_at timestamptz
);

create table public.newsletter_sends (
  newsletter_id uuid not null references public.newsletters on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  email text not null check (char_length(email) <= 254),
  sent_at timestamptz,
  failed_at timestamptz,
  primary key (newsletter_id, user_id)
);
create index newsletter_sends_pending_idx on public.newsletter_sends (newsletter_id) where sent_at is null and failed_at is null;

create table public.email_days (
  day date primary key,
  sent int not null default 0 check (sent >= 0)
);

alter table public.help_requests enable row level security;
alter table public.help_replies enable row level security;
alter table public.newsletters enable row level security;
alter table public.newsletter_sends enable row level security;
alter table public.email_days enable row level security;
revoke all on public.help_requests, public.help_replies, public.newsletters, public.newsletter_sends, public.email_days from anon, authenticated;

create or replace function public.take_email_budget(p_want int, p_limit int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  d date := (now() at time zone 'utc')::date;
  used int;
  granted int;
begin
  insert into public.email_days (day, sent) values (d, 0) on conflict (day) do nothing;
  select e.sent into used from public.email_days e where e.day = d for update;
  granted := greatest(0, least(coalesce(p_want, 0), coalesce(p_limit, 0) - used));
  update public.email_days set sent = sent + granted where day = d;
  return granted;
end;
$$;

create or replace function public.emails_sent_today() returns int
language sql stable security definer set search_path = '' as $$
  select coalesce((select e.sent from public.email_days e where e.day = (now() at time zone 'utc')::date), 0);
$$;

create or replace function public.newsletter_audience() returns table (user_id uuid, email text)
language sql stable security definer set search_path = '' as $$
  select p.id, u.email::text
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.newsletter and u.email is not null and u.email <> '';
$$;

create or replace function public.queue_newsletter(p_id uuid) returns int
language plpgsql security definer set search_path = '' as $$
declare
  n int;
begin
  update public.newsletters set status = 'sending', queued_at = now(), updated_at = now() where id = p_id and status = 'draft';
  if not found then
    return -1;
  end if;
  insert into public.newsletter_sends (newsletter_id, user_id, email)
  select p_id, a.user_id, a.email from public.newsletter_audience() a
  on conflict do nothing;
  select count(*) into n from public.newsletter_sends s where s.newsletter_id = p_id;
  return n;
end;
$$;

create or replace function public.admin_find_person(p_email text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', u.id,
    'email', u.email,
    'joined', u.created_at,
    'last_sign_in', u.last_sign_in_at,
    'providers', coalesce(u.raw_app_meta_data -> 'providers', jsonb_build_array(u.raw_app_meta_data ->> 'provider')),
    'name', p.display_name,
    'reminders', coalesce(p.reminder_email, false),
    'newsletter', coalesce(p.newsletter, false),
    'counts', jsonb_build_object(
      'boards', (select count(*) from public.boards b where b.user_id = u.id),
      'notes', (select count(*) from public.notes n where n.user_id = u.id),
      'photos', (select count(*) from public.photos ph where ph.user_id = u.id),
      'date_logs', (select count(*) from public.date_logs dl where dl.user_id = u.id),
      'own_ideas', (select count(*) from public.date_ideas di where di.user_id = u.id),
      'issues', (select count(*) from public.issues i where i.owner_id = u.id),
      'help', (select count(*) from public.help_requests h where h.email = lower(u.email))
    ),
    'waitlist', coalesce((select jsonb_agg(w.feature order by w.feature) from public.waitlist w where w.email = lower(u.email)), '[]'::jsonb)
  )
  from auth.users u
  left join public.profiles p on p.id = u.id
  where lower(u.email) = lower(trim(p_email))
  limit 1;
$$;

revoke execute on function public.take_email_budget(int, int) from public, anon, authenticated;
revoke execute on function public.emails_sent_today() from public, anon, authenticated;
revoke execute on function public.newsletter_audience() from public, anon, authenticated;
revoke execute on function public.queue_newsletter(uuid) from public, anon, authenticated;
revoke execute on function public.admin_find_person(text) from public, anon, authenticated;
grant execute on function public.take_email_budget(int, int) to service_role;
grant execute on function public.emails_sent_today() to service_role;
grant execute on function public.newsletter_audience() to service_role;
grant execute on function public.queue_newsletter(uuid) to service_role;
grant execute on function public.admin_find_person(text) to service_role;
