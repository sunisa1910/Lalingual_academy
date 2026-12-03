-- lalingual Academy platform: roles, courses, lessons, files, enrolments, progress
-- Access model:
--   teacher (approved)  : manages everything
--   student (approved)  : reads courses they are actively enrolled in, tracks own progress
--   parent  (approved)  : reads linked children's enrolments and progress
-- New sign-ups are always 'pending' students/parents; only a teacher can approve.
-- Teacher role is granted manually in SQL, never via the API.

create schema if not exists app;
revoke all on schema app from public;
grant usage on schema app to authenticated;

create type public.user_role as enum ('teacher', 'student', 'parent');
create type public.account_status as enum ('pending', 'approved', 'rejected');
create type public.lesson_status as enum ('planned', 'preparing', 'ready', 'taught');
create type public.enrollment_status as enum ('invited', 'active', 'removed');

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null default '',
  role public.user_role not null default 'student',
  status public.account_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.parent_links (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (parent_id, student_id)
);
create index on public.parent_links (student_id);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  level text not null default '',
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position int not null default 0,
  title text not null,
  content text not null default '',          -- shown to students
  status public.lesson_status not null default 'planned',
  visible_to_students boolean not null default false,
  scheduled_at timestamptz,
  room_name text,                              -- Daily.co room
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lessons (course_id, position);

-- teacher-only preparation notes (kept out of the student-readable lessons row)
create table public.lesson_notes (
  lesson_id uuid primary key references public.lessons (id) on delete cascade,
  notes text not null default '',
  updated_at timestamptz not null default now()
);

create table public.lesson_files (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  storage_path text not null unique,
  name text not null,
  mime_type text not null default '',
  size_bytes bigint not null default 0,
  visible_to_students boolean not null default true,
  annotated_from uuid references public.lesson_files (id) on delete set null,
  uploaded_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.lesson_files (lesson_id);
create index on public.lesson_files (annotated_from);
create index on public.lesson_files (uploaded_by);
create index on public.courses (created_by);

create table public.enrollments (
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  status public.enrollment_status not null default 'invited',
  created_at timestamptz not null default now(),
  primary key (course_id, student_id)
);
create index on public.enrollments (student_id);

create table public.lesson_progress (
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);
create index on public.lesson_progress (lesson_id);

-- ---------- helper functions (private schema, definer to avoid RLS recursion) ----------
create or replace function app.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'teacher' and p.status = 'approved');
$$;

create or replace function app.is_approved() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.status = 'approved');
$$;

create or replace function app.is_parent_of(student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.parent_links l where l.parent_id = auth.uid() and l.student_id = student)
     and app.is_approved();
$$;

-- actively enrolled (self) or parent of an actively enrolled child
create or replace function app.can_view_course(course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_approved() and exists (
    select 1 from public.enrollments e
    where e.course_id = course and e.status in ('invited', 'active')
      and (e.student_id = auth.uid()
           or exists (select 1 from public.parent_links l where l.parent_id = auth.uid() and l.student_id = e.student_id)));
$$;

create or replace function app.is_active_student(course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select app.is_approved() and exists (
    select 1 from public.enrollments e
    where e.course_id = course and e.student_id = auth.uid() and e.status = 'active');
$$;

create or replace function app.can_read_lesson(lesson uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lessons l
                 where l.id = lesson and l.visible_to_students and app.can_view_course(l.course_id));
$$;


-- ---------- new user -> pending profile ----------
create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    case when new.raw_user_meta_data ->> 'role' = 'parent' then 'parent'::public.user_role
         else 'student'::public.user_role end,   -- teacher can never be self-assigned
    'pending');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function app.handle_new_user();

-- only teachers may change another account's status
create or replace function app.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- API users always carry auth.uid(); SQL editor / service jobs do not.
  if auth.uid() is not null and new.status is distinct from old.status and not app.is_teacher() then
    raise exception 'Only a teacher can change account status';
  end if;
  return new;
end $$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function app.guard_profile_update();

-- students may only flip their own invitation to active
create or replace function app.guard_enrollment_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and not app.is_teacher() then
    if new.student_id <> old.student_id or new.course_id <> old.course_id
       or not (old.status = 'invited' and new.status = 'active') then
      raise exception 'Not allowed';
    end if;
  end if;
  return new;
end $$;
create trigger guard_enrollment_update before update on public.enrollments
  for each row execute function app.guard_enrollment_update();

create or replace function app.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$ begin new.updated_at = now(); return new; end $$;
create trigger touch_courses before update on public.courses for each row execute function app.touch_updated_at();
create trigger touch_lessons before update on public.lessons for each row execute function app.touch_updated_at();
create trigger touch_notes before update on public.lesson_notes for each row execute function app.touch_updated_at();

revoke all on all functions in schema app from public;
grant execute on function app.is_teacher(), app.is_approved(), app.is_parent_of(uuid),
  app.can_view_course(uuid), app.is_active_student(uuid), app.can_read_lesson(uuid) to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.parent_links enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_notes enable row level security;
alter table public.lesson_files enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;

-- privileges (Data API)
revoke all on all tables in schema public from anon;
grant select on all tables in schema public to authenticated;
grant update (full_name, status) on public.profiles to authenticated;
grant insert, update, delete on public.parent_links, public.courses, public.lessons,
  public.lesson_notes, public.lesson_files to authenticated;
grant insert, delete on public.enrollments to authenticated;
grant update (status) on public.enrollments to authenticated;
grant insert, delete on public.lesson_progress to authenticated;

-- profiles
create policy "profiles: read self" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profiles: teacher reads all" on public.profiles for select to authenticated
  using ((select app.is_teacher()));
create policy "profiles: parent reads children" on public.profiles for select to authenticated
  using ((select app.is_parent_of(id)));
create policy "profiles: update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles: teacher updates" on public.profiles for update to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- parent_links
create policy "links: teacher all" on public.parent_links for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "links: parent reads own" on public.parent_links for select to authenticated
  using (parent_id = (select auth.uid()));

-- courses
create policy "courses: teacher all" on public.courses for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "courses: enrolled read" on public.courses for select to authenticated
  using ((select app.can_view_course(id)));

-- lessons
create policy "lessons: teacher all" on public.lessons for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "lessons: enrolled read visible" on public.lessons for select to authenticated
  using (visible_to_students and (select app.can_view_course(course_id)));

-- lesson_notes (teacher only)
create policy "notes: teacher all" on public.lesson_notes for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- lesson_files
create policy "files: teacher all" on public.lesson_files for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "files: enrolled read visible" on public.lesson_files for select to authenticated
  using (visible_to_students and (select app.can_read_lesson(lesson_id)));

-- enrollments
create policy "enrol: teacher all" on public.enrollments for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "enrol: student reads own" on public.enrollments for select to authenticated
  using (student_id = (select auth.uid()));
create policy "enrol: parent reads children" on public.enrollments for select to authenticated
  using ((select app.is_parent_of(student_id)));
create policy "enrol: student accepts invite" on public.enrollments for update to authenticated
  using (student_id = (select auth.uid()) and (select app.is_approved()))
  with check (student_id = (select auth.uid()));

-- lesson_progress
create policy "progress: teacher reads" on public.lesson_progress for select to authenticated
  using ((select app.is_teacher()));
create policy "progress: student reads own" on public.lesson_progress for select to authenticated
  using (student_id = (select auth.uid()));
create policy "progress: parent reads children" on public.lesson_progress for select to authenticated
  using ((select app.is_parent_of(student_id)));
create policy "progress: student marks" on public.lesson_progress for insert to authenticated
  with check (student_id = (select auth.uid())
              and exists (select 1 from public.lessons l where l.id = lesson_id and l.visible_to_students
                          and app.is_active_student(l.course_id)));
create policy "progress: student unmarks" on public.lesson_progress for delete to authenticated
  using (student_id = (select auth.uid()));

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('course-files', 'course-files', false, 52428800)
on conflict (id) do nothing;

create policy "course-files: teacher all" on storage.objects for all to authenticated
  using (bucket_id = 'course-files' and (select app.is_teacher()))
  with check (bucket_id = 'course-files' and (select app.is_teacher()));
create policy "course-files: enrolled read" on storage.objects for select to authenticated
  using (bucket_id = 'course-files' and exists (
    select 1 from public.lesson_files f
    where f.storage_path = objects.name and f.visible_to_students and app.can_read_lesson(f.lesson_id)));
