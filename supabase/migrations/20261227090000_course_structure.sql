-- Course structure: every course is tagged by goal track, age range, CEFR level range,
-- focus skills and format, and is split into units (themes) that hold lessons.
-- Track › Course › Unit › Lesson.  Taxonomy keys live in lib/course-catalog.ts.

alter table public.courses
  add column subtitle text not null default '',
  add column track text not null default '',
  add column age_min smallint check (age_min between 2 and 99),
  add column age_max smallint check (age_max between 2 and 99),
  add column level_from text not null default '',
  add column level_to text not null default '',
  add column skills text[] not null default '{}',
  add column format text not null default 'one_to_one'
    check (format in ('one_to_one', 'group', 'self_paced', 'hybrid')),
  add column minutes_per_lesson smallint not null default 60 check (minutes_per_lesson between 10 and 240),
  add column duration_weeks smallint check (duration_weeks between 1 and 104),
  add column outcomes text[] not null default '{}',
  add column template_key text not null default '',
  add constraint courses_age_range check (age_min is null or age_max is null or age_min <= age_max);
create index on public.courses (track);
create index on public.courses using gin (skills);

-- ---------- units ----------
create table public.course_units (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position int not null default 0,
  title text not null,
  goal text not null default '',
  skills text[] not null default '{}',
  created_at timestamptz not null default now()
);
create index on public.course_units (course_id, position);
alter table public.course_units enable row level security;
revoke all on public.course_units from anon, authenticated;
grant select, insert, update, delete on public.course_units to authenticated;
create policy "units: teacher all" on public.course_units for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "units: enrolled read" on public.course_units for select to authenticated
  using ((select app.can_view_course(course_id)));

alter table public.lessons
  add column unit_id uuid references public.course_units (id) on delete set null,
  add column skills text[] not null default '{}';
create index on public.lessons (unit_id);

-- Public outline of a published course: units with lesson titles (no lesson content).
create or replace function public.course_outline(course uuid)
returns table (unit_position int, unit_title text, unit_goal text, lesson_position int, lesson_title text)
language sql stable security definer set search_path = '' as $$
  select u.position, u.title, u.goal, l.position, l.title
  from public.lessons l
  join public.courses c on c.id = l.course_id
  left join public.course_units u on u.id = l.unit_id
  where c.id = course and c.is_published
  order by coalesce(u.position, 2147483647), l.position;
$$;
revoke all on function public.course_outline(uuid) from public;
grant execute on function public.course_outline(uuid) to anon, authenticated;
