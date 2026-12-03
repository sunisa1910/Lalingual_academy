-- Open sign-up, public course catalogue, PromptPay slip payments, free-course self-enrolment.

-- 1) Anyone can sign up and use their account straight away; 'rejected' now means suspended.
alter table public.profiles alter column status set default 'approved';
update public.profiles set status = 'approved' where status = 'pending';

create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    case when new.raw_user_meta_data ->> 'role' = 'parent' then 'parent'::public.user_role
         else 'student'::public.user_role end,
    'approved');
  return new;
end $$;

-- 2) Course catalogue
alter table public.courses
  add column price_thb integer not null default 0 check (price_thb >= 0),
  add column is_published boolean not null default false;

grant select on public.courses to anon;
create policy "courses: published catalogue" on public.courses for select to anon, authenticated
  using (is_published);

-- syllabus (titles only) of published courses: intentionally public
create or replace function public.course_syllabus(course uuid)
returns table (lesson_position int, title text)
language sql stable security definer set search_path = '' as $$
  select l.position, l.title from public.lessons l
  join public.courses c on c.id = l.course_id
  where c.id = course and c.is_published
  order by l.position;
$$;
revoke all on function public.course_syllabus(uuid) from public;
grant execute on function public.course_syllabus(uuid) to anon, authenticated;

-- 3) Payment settings (single row) set by the teacher
create table public.payment_settings (
  id boolean primary key default true check (id),
  promptpay_id text not null default '',
  account_name text not null default '',
  note text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.payment_settings (id) values (true);
alter table public.payment_settings enable row level security;
grant select on public.payment_settings to authenticated;
grant update on public.payment_settings to authenticated;
create policy "pay-settings: signed-in read" on public.payment_settings for select to authenticated using (true);
create policy "pay-settings: teacher update" on public.payment_settings for update to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- 4) Payments (slip upload, teacher confirms)
create type public.payment_status as enum ('pending', 'approved', 'rejected');
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  amount_thb integer not null default 0,
  slip_path text not null,
  status public.payment_status not null default 'pending',
  note text not null default '',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index on public.payments (course_id);
create index on public.payments (student_id);
create index on public.payments (status);
alter table public.payments enable row level security;
grant select, insert on public.payments to authenticated;
grant update (status, note, reviewed_at) on public.payments to authenticated;

-- amount always comes from the course price, status always starts pending
create or replace function app.prepare_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select c.price_thb into new.amount_thb from public.courses c where c.id = new.course_id and c.is_published;
  if new.amount_thb is null then raise exception 'Course is not for sale'; end if;
  new.status := 'pending'; new.note := ''; new.reviewed_at := null;
  return new;
end $$;
create trigger prepare_payment before insert on public.payments for each row execute function app.prepare_payment();
revoke all on function app.prepare_payment() from public;

create policy "payments: student creates own" on public.payments for insert to authenticated
  with check (student_id = (select auth.uid()) and (select app.is_approved()));
create policy "payments: student reads own" on public.payments for select to authenticated
  using (student_id = (select auth.uid()));
create policy "payments: teacher reads" on public.payments for select to authenticated
  using ((select app.is_teacher()));
create policy "payments: teacher reviews" on public.payments for update to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- 5) Slip storage: students upload into their own folder
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-slips', 'payment-slips', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do nothing;

create policy "slips: student uploads own" on storage.objects for insert to authenticated
  with check (bucket_id = 'payment-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "slips: student reads own" on storage.objects for select to authenticated
  using (bucket_id = 'payment-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "slips: teacher reads" on storage.objects for select to authenticated
  using (bucket_id = 'payment-slips' and (select app.is_teacher()));

-- 6) Students join free (price 0) published courses themselves.
create or replace function public.enroll_free(course uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not app.is_approved() then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.courses c where c.id = course and c.is_published and c.price_thb = 0) then
    raise exception 'Course is not free';
  end if;
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student') then
    raise exception 'Students only';
  end if;
  insert into public.enrollments (course_id, student_id, status) values (course, auth.uid(), 'active')
  on conflict (course_id, student_id) do update set status = 'active';
end $$;
revoke all on function public.enroll_free(uuid) from public;
grant execute on function public.enroll_free(uuid) to authenticated;
