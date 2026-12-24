alter table public.date_ideas add column user_id uuid default auth.uid() references auth.users on delete cascade;
create index date_ideas_user_idx on public.date_ideas (user_id);

drop policy "date ideas: read active" on public.date_ideas;
create policy "date ideas: read shared or own" on public.date_ideas for select to anon, authenticated
  using (active and (user_id is null or user_id = (select auth.uid())));
create policy "date ideas: add own" on public.date_ideas for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "date ideas: delete own" on public.date_ideas for delete to authenticated
  using (user_id = (select auth.uid()));

revoke update on public.date_ideas from anon, authenticated;

create or replace function public.cap_own_date_ideas() returns trigger
language plpgsql as $$
begin
  if new.user_id is not null and (select count(*) from public.date_ideas where user_id = new.user_id) >= 200 then
    raise exception 'too many date ideas' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger date_ideas_cap before insert on public.date_ideas
  for each row execute function public.cap_own_date_ideas();

drop policy "notes: update own" on public.notes;
create policy "notes: update own" on public.notes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.note_categories c
      where c.id = category_id and (c.user_id is null or c.user_id = (select auth.uid()))
    )
  );
