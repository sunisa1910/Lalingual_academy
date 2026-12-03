-- DRAFT (not applied). Phase 2 of the lesson-prep module: store plans as structured JSON
-- so they can be reused, duplicated across courses and shared with other platforms.
-- Today the builder saves Markdown into lesson_notes.notes, which needs no schema change.

create table public.lesson_plans (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons (id) on delete set null,   -- null = template in the library
  title text not null,
  level text not null,
  framework text not null,
  plan jsonb not null,                                              -- LessonPlan (packages/lesson-prep/src/types.ts)
  is_template boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.lesson_plans (lesson_id);
create index on public.lesson_plans (created_by);
alter table public.lesson_plans enable row level security;
grant select, insert, update, delete on public.lesson_plans to authenticated;
create policy "plans: staff all" on public.lesson_plans for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- Teacher-owned activity bank that extends the built-in ACTIVITIES
create table public.activities (
  id text primary key,
  data jsonb not null,                                              -- Activity
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index on public.activities (created_by);
alter table public.activities enable row level security;
grant select, insert, update, delete on public.activities to authenticated;
create policy "activities: staff all" on public.activities for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
