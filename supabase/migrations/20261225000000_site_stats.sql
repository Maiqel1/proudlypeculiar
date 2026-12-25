create table public.page_views (
  day date not null,
  path text not null check (char_length(path) between 1 and 80),
  source text not null check (char_length(source) between 1 and 40),
  views int not null default 0,
  visits int not null default 0,
  primary key (day, path, source)
);

alter table public.page_views enable row level security;
revoke all on public.page_views from anon, authenticated;

create or replace function public.count_view(p_path text, p_source text, p_visit boolean) returns void
language sql security definer set search_path = '' as $$
  insert into public.page_views as v (day, path, source, views, visits)
  values ((now() at time zone 'Africa/Lagos')::date, left(p_path, 80), left(p_source, 40), 1, case when p_visit then 1 else 0 end)
  on conflict (day, path, source) do update set views = v.views + 1, visits = v.visits + excluded.visits;
$$;

revoke execute on function public.count_view(text, text, boolean) from public, anon, authenticated;
grant execute on function public.count_view(text, text, boolean) to service_role;

create or replace function public.admin_stats(p_days int) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  d int := least(greatest(coalesce(p_days, 30), 1), 366);
  today date := (now() at time zone 'Africa/Lagos')::date;
  first_day date := today - (d - 1);
  t0 timestamptz := first_day::timestamp at time zone 'Africa/Lagos';
  tp timestamptz := (first_day - d)::timestamp at time zone 'Africa/Lagos';
begin
  return jsonb_build_object(
    'days', d,
    'from', first_day,
    'to', today,
    'generated_at', now(),

    'series', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', g.day,
        'visits', coalesce(v.visits, 0),
        'views', coalesce(v.views, 0),
        'signups', coalesce(s.n, 0),
        'notes', coalesce(n.n, 0)
      ) order by g.day), '[]'::jsonb)
      from (select gs::date as day from generate_series(first_day::timestamp, today::timestamp, interval '1 day') gs) g
      left join (select day, sum(visits) as visits, sum(views) as views from public.page_views where day >= first_day group by day) v on v.day = g.day
      left join (select (created_at at time zone 'Africa/Lagos')::date as day, count(*) as n from auth.users where created_at >= t0 group by 1) s on s.day = g.day
      left join (select (created_at at time zone 'Africa/Lagos')::date as day, count(*) as n from public.notes where created_at >= t0 group by 1) n on n.day = g.day
    ),

    'visits', jsonb_build_object(
      'visits', (select coalesce(sum(visits), 0) from public.page_views where day >= first_day),
      'visits_prev', (select coalesce(sum(visits), 0) from public.page_views where day >= first_day - d and day < first_day),
      'views', (select coalesce(sum(views), 0) from public.page_views where day >= first_day),
      'sources', (
        select coalesce(jsonb_agg(jsonb_build_object('name', source, 'count', n) order by n desc, source), '[]'::jsonb)
        from (select source, sum(visits) as n from public.page_views where day >= first_day group by source having sum(visits) > 0 order by 2 desc limit 8) x
      ),
      'pages', (
        select coalesce(jsonb_agg(jsonb_build_object('name', path, 'count', n) order by n desc, path), '[]'::jsonb)
        from (select path, sum(views) as n from public.page_views where day >= first_day group by path order by 2 desc limit 8) x
      )
    ),

    'people', jsonb_build_object(
      'total', (select count(*) from auth.users),
      'new', (select count(*) from auth.users where created_at >= t0),
      'new_prev', (select count(*) from auth.users where created_at >= tp and created_at < t0),
      'active', (
        select count(distinct u) from (
          select user_id as u from public.notes where created_at >= t0
          union all select user_id from public.boards where updated_at >= t0
          union all select user_id from public.photos where created_at >= t0
          union all select user_id from public.date_logs where accepted_at >= t0 or logged_at >= t0
          union all select owner_id from public.issues where updated_at >= t0
        ) a
      ),
      'active_prev', (
        select count(distinct u) from (
          select user_id as u from public.notes where created_at >= tp and created_at < t0
          union all select user_id from public.boards where updated_at >= tp and updated_at < t0
          union all select user_id from public.photos where created_at >= tp and created_at < t0
          union all select user_id from public.date_logs where (accepted_at >= tp and accepted_at < t0) or (logged_at >= tp and logged_at < t0)
          union all select owner_id from public.issues where updated_at >= tp and updated_at < t0
        ) a
      ),
      'google', (select count(*) from auth.users where raw_app_meta_data->>'provider' = 'google'),
      'email', (select count(*) from auth.users where coalesce(raw_app_meta_data->>'provider', 'email') = 'email'),
      'reminders_on', (select count(*) from public.profiles where reminder_email)
    ),

    'board', jsonb_build_object(
      'total', (select count(*) from public.boards),
      'new', (select count(*) from public.boards where created_at >= t0),
      'new_prev', (select count(*) from public.boards where created_at >= tp and created_at < t0),
      'exported', (select count(*) from public.boards where thumb_path is not null),
      'photos', (select count(*) from public.photos),
      'photos_new', (select count(*) from public.photos where created_at >= t0),
      'layouts', (
        select coalesce(jsonb_agg(jsonb_build_object('name', template_id, 'count', n) order by n desc, template_id), '[]'::jsonb)
        from (select template_id, count(*) as n from public.boards where updated_at >= t0 group by template_id) x
      )
    ),

    'jar', jsonb_build_object(
      'total', (select count(*) from public.notes),
      'new', (select count(*) from public.notes where created_at >= t0),
      'new_prev', (select count(*) from public.notes where created_at >= tp and created_at < t0),
      'writers', (select count(distinct user_id) from public.notes where created_at >= t0),
      'own_colours', (select count(*) from public.note_categories where user_id is not null and not hidden),
      'colours', (
        select coalesce(jsonb_agg(jsonb_build_object('name', label, 'color', color, 'count', n) order by sort), '[]'::jsonb)
        from (
          select c.label, c.color, c.sort, count(n.id) as n
          from public.note_categories c
          left join public.notes n on n.category_id = c.id and n.created_at >= t0
          where c.user_id is null
          group by c.id, c.label, c.color, c.sort
          union all
          select 'Their own colours', null, 1000, count(*)
          from public.notes n join public.note_categories c on c.id = n.category_id
          where c.user_id is not null and n.created_at >= t0
        ) x
      )
    ),

    'dates', jsonb_build_object(
      'total', (select count(*) from public.date_logs),
      'new', (select count(*) from public.date_logs where accepted_at >= t0),
      'new_prev', (select count(*) from public.date_logs where accepted_at >= tp and accepted_at < t0),
      'logged', (select count(*) from public.date_logs where logged_at is not null),
      'with_photos', (select count(*) from public.date_logs where cardinality(photo_paths) > 0),
      'rated', (select count(*) from public.date_logs where rating is not null),
      'avg_rating', (select round(avg(rating)::numeric, 1) from public.date_logs where rating is not null),
      'own_ideas', (select count(*) from public.date_ideas where user_id is not null),
      'ideas', (
        select coalesce(jsonb_agg(jsonb_build_object('name', idea_text, 'count', n, 'shared', shared) order by n desc, idea_text), '[]'::jsonb)
        from (
          select l.idea_text, count(*) as n,
            exists (select 1 from public.date_ideas s where s.user_id is null and s.idea = l.idea_text) as shared
          from public.date_logs l
          left join public.date_ideas i on i.id = l.idea_id
          where l.accepted_at >= t0 and (l.idea_id is null or i.user_id is null)
          group by l.idea_text
          order by 2 desc
          limit 20
        ) x
      )
    ),

    'cover', jsonb_build_object(
      'total', (select count(*) from public.issues),
      'new', (select count(*) from public.issues where created_at >= t0),
      'unlocked', (select count(*) from public.issues where unlocked),
      'published', (select count(*) from public.issues where published),
      'letters', (select count(*) from public.submissions),
      'letters_new', (select count(*) from public.submissions where created_at >= t0)
    ),

    'waitlist', (
      select coalesce(jsonb_agg(jsonb_build_object('name', feature, 'count', n, 'notified', sent) order by feature), '[]'::jsonb)
      from (select feature, count(*) as n, count(notified_at) as sent from public.waitlist group by feature) x
    ),

    'emails', jsonb_build_object(
      'reminded', (select count(*) from public.profiles where last_reminded_at is not null),
      'reminded_recent', (select count(*) from public.profiles where last_reminded_at >= t0),
      'launch_notices', (select count(*) from public.waitlist where notified_at is not null)
    )
  );
end $$;

revoke execute on function public.admin_stats(int) from public, anon, authenticated;
grant execute on function public.admin_stats(int) to service_role;
