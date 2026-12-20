-- Booking calendar, per-student teacher notes, certificates, in-app notifications,
-- richer profiles, family link codes and a private calendar feed.
-- All times are stored as timestamptz and shown in Thai time (Asia/Bangkok).

-- ---------- profiles: more fields, family code, calendar token ----------
alter table public.profiles
  add column nickname text not null default '',
  add column phone text not null default '',
  add column line_id text not null default '',
  add column school_level text not null default '',
  add column learning_goal text not null default '',
  add column family_code text unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  add column calendar_token uuid not null unique default gen_random_uuid();

grant update (nickname, phone, line_id, school_level, learning_goal) on public.profiles to authenticated;

-- ---------- helpers ----------
create or replace function app.th_time(t timestamptz) returns text
language sql immutable set search_path = '' as $$
  select to_char(t at time zone 'Asia/Bangkok', 'DD/MM/YYYY HH24:MI') || ' น.';
$$;

-- ---------- notifications ----------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notifications (user_id, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;
create policy "notif: read own" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notif: mark own read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function app.notify(who uuid, title text, body text, link text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, body, link) values (who, title, body, link);
$$;

-- the student plus every linked parent
create or replace function app.notify_family(student uuid, title text, body text, student_link text, parent_link text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform app.notify(student, title, body, student_link);
  insert into public.notifications (user_id, title, body, link)
  select l.parent_id, title, body, parent_link from public.parent_links l where l.student_id = student;
end $$;

create or replace function app.notify_staff(title text, body text, link text) returns void
language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, title, body, link)
  select p.id, title, body, link from public.profiles p
  where p.role in ('teacher', 'manager') and p.status = 'approved';
$$;

-- ---------- class slots (booking calendar) ----------
create type public.slot_status as enum ('open', 'booked', 'closed');

create table public.class_slots (
  id uuid primary key default gen_random_uuid(),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  teacher_id uuid references public.profiles (id) on delete set null default auth.uid(),
  course_id uuid references public.courses (id) on delete set null,   -- optional: only this course's students may book
  status public.slot_status not null default 'open',
  student_id uuid references public.profiles (id) on delete set null,
  booked_by uuid references public.profiles (id) on delete set null,
  booked_at timestamptz,
  topic text not null default '',            -- what the student wants to practise
  room_name text,                            -- Daily.co room
  attended boolean,
  report text not null default '',           -- teacher's after-class summary (student + parents see it)
  reminded_at timestamptz,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (status <> 'booked' or student_id is not null)
);
create index on public.class_slots (starts_at);
create index on public.class_slots (student_id);
create index on public.class_slots (course_id);
create index on public.class_slots (teacher_id);
create index on public.class_slots (booked_by);

alter table public.class_slots enable row level security;
revoke all on public.class_slots from anon, authenticated;
grant select, insert, update, delete on public.class_slots to authenticated;

create policy "slots: teacher all" on public.class_slots for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "slots: student reads own" on public.class_slots for select to authenticated
  using (student_id = (select auth.uid()));
create policy "slots: parent reads children" on public.class_slots for select to authenticated
  using ((select app.is_parent_of(student_id)));

-- Availability board for students/parents: other people's bookings show only as busy.
create or replace function public.slot_board(from_ts timestamptz, to_ts timestamptz)
returns table (id uuid, starts_at timestamptz, ends_at timestamptz, course_id uuid, course_title text,
               state text, student_id uuid, student_name text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.starts_at, s.ends_at, s.course_id, c.title,
         case when s.status = 'open' and s.starts_at > now() then 'open'
              when s.status = 'booked' and (s.student_id = auth.uid() or app.is_parent_of(s.student_id)) then 'mine'
              else 'busy' end,
         case when s.student_id = auth.uid() or app.is_parent_of(s.student_id) then s.student_id end,
         case when s.student_id = auth.uid() or app.is_parent_of(s.student_id)
              then coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) end
  from public.class_slots s
  left join public.courses c on c.id = s.course_id
  left join public.profiles p on p.id = s.student_id
  where app.is_approved() and s.status <> 'closed'
    and s.starts_at >= from_ts and s.starts_at < to_ts
  order by s.starts_at;
$$;

create or replace function public.book_slot(slot uuid, student uuid default null, note text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  target uuid := coalesce(student, auth.uid());
  s public.class_slots;
begin
  if auth.uid() is null or not app.is_approved() then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  if target <> auth.uid() and not app.is_parent_of(target) then raise exception 'จองให้ได้เฉพาะลูกที่เชื่อมบัญชีแล้ว'; end if;
  if not exists (select 1 from public.profiles p where p.id = target and p.role = 'student' and p.status = 'approved') then
    raise exception 'จองได้เฉพาะบัญชีนักเรียน';
  end if;

  select * into s from public.class_slots where id = slot for update;
  if not found or s.status <> 'open' then raise exception 'ช่วงเวลานี้ถูกจองไปแล้ว'; end if;
  if s.starts_at <= now() + interval '2 hours' then raise exception 'ต้องจองล่วงหน้าอย่างน้อย 2 ชั่วโมง'; end if;

  if s.course_id is not null then
    if not exists (select 1 from public.enrollments e where e.course_id = s.course_id and e.student_id = target and e.status = 'active') then
      raise exception 'ช่วงเวลานี้สำหรับนักเรียนในคอร์สนี้เท่านั้น';
    end if;
  elsif not exists (select 1 from public.enrollments e where e.student_id = target and e.status = 'active') then
    raise exception 'ต้องลงคอร์สก่อนจึงจะจองคาบเรียนได้';
  end if;

  update public.class_slots
     set status = 'booked', student_id = target, booked_by = auth.uid(), booked_at = now(),
         topic = left(coalesce(note, ''), 500), reminded_at = null
   where id = slot;
end $$;

create or replace function public.cancel_booking(slot uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.class_slots;
begin
  select * into s from public.class_slots where id = slot for update;
  if not found or s.status <> 'booked' then raise exception 'ไม่พบการจองนี้'; end if;
  if not app.is_teacher() then
    if not (s.student_id = auth.uid() or app.is_parent_of(s.student_id)) then raise exception 'ไม่มีสิทธิ์ยกเลิก'; end if;
    if s.starts_at <= now() + interval '24 hours' then
      raise exception 'ยกเลิกเองได้ก่อนเวลาเรียน 24 ชั่วโมง หากเร่งด่วนกรุณาทักครูทาง Messenger';
    end if;
  end if;
  update public.class_slots
     set status = 'open', student_id = null, booked_by = null, booked_at = null, topic = '', reminded_at = null
   where id = slot;
end $$;

-- notifications for booking changes and after-class reports
create or replace function app.slot_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text;
begin
  if new.status = 'booked' and old.status is distinct from 'booked' then
    select coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) into who from public.profiles p where p.id = new.student_id;
    perform app.notify_family(new.student_id, 'จองคาบเรียนสำเร็จ', app.th_time(new.starts_at), '/student/schedule', '/parent/schedule');
    perform app.notify_staff('มีการจองคาบเรียนใหม่', who || ' · ' || app.th_time(new.starts_at), '/teacher/schedule');
  elsif old.status = 'booked' and new.status is distinct from 'booked' then
    select coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) into who from public.profiles p where p.id = old.student_id;
    perform app.notify_family(old.student_id, 'ยกเลิกคาบเรียนแล้ว', app.th_time(old.starts_at), '/student/schedule', '/parent/schedule');
    perform app.notify_staff('มีการยกเลิกคาบเรียน', who || ' · ' || app.th_time(old.starts_at), '/teacher/schedule');
  end if;
  if new.status = 'booked' and new.student_id is not null and new.report <> '' and new.report is distinct from old.report then
    perform app.notify_family(new.student_id, 'ครูส่งสรุปคาบเรียน', app.th_time(new.starts_at), '/student/schedule', '/parent/schedule');
  end if;
  return new;
end $$;
create trigger slot_changed after update on public.class_slots
  for each row execute function app.slot_changed();

-- reminders for classes starting within 24 hours (run by pg_cron below, or by hand)
create or replace function app.send_class_reminders() returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  for r in
    select * from public.class_slots
    where status = 'booked' and reminded_at is null
      and starts_at > now() and starts_at <= now() + interval '24 hours'
    for update
  loop
    perform app.notify_family(r.student_id, 'พรุ่งนี้มีคาบเรียน', app.th_time(r.starts_at), '/student/schedule', '/parent/schedule');
    update public.class_slots set reminded_at = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- progress -> parents ----------
create or replace function app.progress_added() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text; who text;
begin
  select l.title into t from public.lessons l where l.id = new.lesson_id;
  select coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) into who from public.profiles p where p.id = new.student_id;
  insert into public.notifications (user_id, title, body, link)
  select l.parent_id, who || ' เรียนจบบทเรียน', coalesce(t, ''), '/parent'
  from public.parent_links l where l.student_id = new.student_id;
  return new;
end $$;
create trigger progress_added after insert on public.lesson_progress
  for each row execute function app.progress_added();

-- ---------- payments / invitations -> student ----------
create or replace function app.payment_reviewed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    select c.title into t from public.courses c where c.id = new.course_id;
    perform app.notify(new.student_id,
      case when new.status = 'approved' then 'ยืนยันการชำระเงินแล้ว เริ่มเรียนได้เลย' else 'สลิปไม่ผ่านการตรวจ' end,
      coalesce(t, '') || case when new.note <> '' then ' · ' || new.note else '' end, '/student');
  end if;
  return new;
end $$;
create trigger payment_reviewed after update on public.payments
  for each row execute function app.payment_reviewed();

create or replace function app.invited() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if new.status = 'invited' then
    select c.title into t from public.courses c where c.id = new.course_id;
    perform app.notify(new.student_id, 'ครูเชิญเข้าคอร์ส', coalesce(t, ''), '/student');
  end if;
  return new;
end $$;
create trigger invited after insert on public.enrollments
  for each row execute function app.invited();

-- ---------- teacher's private notes per student ----------
create table public.student_notes (
  student_id uuid primary key references public.profiles (id) on delete cascade,
  notes text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.student_notes enable row level security;
revoke all on public.student_notes from anon, authenticated;
grant select, insert, update, delete on public.student_notes to authenticated;
create policy "student-notes: teacher all" on public.student_notes for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create trigger touch_student_notes before update on public.student_notes
  for each row execute function app.touch_updated_at();

-- ---------- certificates ----------
create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  student_id uuid not null references public.profiles (id) on delete cascade,
  course_id uuid references public.courses (id) on delete set null,
  student_name text not null,               -- snapshot, so the certificate never changes later
  course_title text not null,
  level text not null default '',
  issued_on date not null default (now() at time zone 'Asia/Bangkok')::date,
  issued_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);
create index on public.certificates (course_id);
create index on public.certificates (issued_by);
alter table public.certificates enable row level security;
revoke all on public.certificates from anon, authenticated;
grant select, insert, update, delete on public.certificates to authenticated;
create policy "certs: teacher all" on public.certificates for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "certs: student reads own" on public.certificates for select to authenticated
  using (student_id = (select auth.uid()));
create policy "certs: parent reads children" on public.certificates for select to authenticated
  using ((select app.is_parent_of(student_id)));

create or replace function app.cert_issued() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform app.notify_family(new.student_id, 'ได้รับใบประกาศนียบัตร 🎓', new.course_title,
    '/certificates/' || new.code, '/certificates/' || new.code);
  return new;
end $$;
create trigger cert_issued after insert on public.certificates
  for each row execute function app.cert_issued();

-- Anyone holding the code can check that a certificate is real.
create or replace function public.verify_certificate(cert_code text)
returns table (code text, student_name text, course_title text, level text, issued_on date)
language sql stable security definer set search_path = '' as $$
  select c.code, c.student_name, c.course_title, c.level, c.issued_on
  from public.certificates c where c.code = upper(trim(cert_code));
$$;

-- ---------- parents link themselves with the child's family code ----------
create or replace function public.link_child(code text) returns text
language plpgsql security definer set search_path = '' as $$
declare kid public.profiles;
begin
  if auth.uid() is null or not app.is_approved() then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  if not exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'parent') then
    raise exception 'เฉพาะบัญชีผู้ปกครอง';
  end if;
  select * into kid from public.profiles p where p.family_code = upper(trim(code)) and p.role = 'student';
  if not found then raise exception 'ไม่พบรหัสนี้ ตรวจสอบรหัสในหน้าโปรไฟล์ของนักเรียน'; end if;
  insert into public.parent_links (parent_id, student_id) values (auth.uid(), kid.id) on conflict do nothing;
  perform app.notify(kid.id, 'ผู้ปกครองเชื่อมบัญชีกับคุณแล้ว', '', '/student/profile');
  return coalesce(nullif(kid.nickname, ''), nullif(kid.full_name, ''), kid.email);
end $$;

create or replace function public.new_family_code() returns text
language sql security definer set search_path = '' as $$
  update public.profiles set family_code = upper(substr(md5(gen_random_uuid()::text), 1, 6))
  where id = auth.uid() returning family_code;
$$;

create or replace function public.new_calendar_token() returns uuid
language sql security definer set search_path = '' as $$
  update public.profiles set calendar_token = gen_random_uuid() where id = auth.uid() returning calendar_token;
$$;

-- ---------- private calendar feed (subscribe in Google / Apple Calendar) ----------
create or replace function public.calendar_feed(token uuid)
returns table (uid text, starts_at timestamptz, ends_at timestamptz, title text, details text)
language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles;
begin
  select * into me from public.profiles p where p.calendar_token = token and p.status = 'approved';
  if not found then return; end if;

  if me.role in ('teacher', 'manager') then
    return query
      select 'slot-' || s.id, s.starts_at, s.ends_at,
             'lalingual · ' || coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email),
             coalesce(s.topic, '')
      from public.class_slots s join public.profiles p on p.id = s.student_id
      where s.status = 'booked' and s.starts_at > now() - interval '60 days';
    return query
      select 'lesson-' || l.id, l.scheduled_at, l.scheduled_at + interval '1 hour',
             'lalingual · ' || l.title, c.title
      from public.lessons l join public.courses c on c.id = l.course_id
      where l.scheduled_at > now() - interval '60 days';
  else
    return query
      select 'slot-' || s.id, s.starts_at, s.ends_at,
             'lalingual · คาบเรียนกับครูหลิน' ||
               case when me.role = 'parent' then ' (' || coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) || ')' else '' end,
             coalesce(s.topic, '')
      from public.class_slots s join public.profiles p on p.id = s.student_id
      where s.status = 'booked' and s.starts_at > now() - interval '60 days'
        and (s.student_id = me.id
             or exists (select 1 from public.parent_links k where k.parent_id = me.id and k.student_id = s.student_id));
    return query
      select distinct on (l.id) 'lesson-' || l.id, l.scheduled_at, l.scheduled_at + interval '1 hour',
             'lalingual · ' || l.title, c.title
      from public.lessons l
      join public.courses c on c.id = l.course_id
      join public.enrollments e on e.course_id = l.course_id and e.status = 'active'
      where l.scheduled_at > now() - interval '60 days' and l.visible_to_students
        and (e.student_id = me.id
             or exists (select 1 from public.parent_links k where k.parent_id = me.id and k.student_id = e.student_id));
  end if;
end $$;

-- ---------- function privileges ----------
revoke all on function app.th_time(timestamptz), app.notify(uuid, text, text, text),
  app.notify_family(uuid, text, text, text, text), app.notify_staff(text, text, text),
  app.slot_changed(), app.send_class_reminders(), app.progress_added(), app.payment_reviewed(),
  app.invited(), app.cert_issued() from public;
revoke all on function public.slot_board(timestamptz, timestamptz), public.book_slot(uuid, uuid, text),
  public.cancel_booking(uuid), public.verify_certificate(text), public.link_child(text),
  public.new_family_code(), public.new_calendar_token(), public.calendar_feed(uuid) from public, anon;
grant execute on function public.slot_board(timestamptz, timestamptz), public.book_slot(uuid, uuid, text),
  public.cancel_booking(uuid), public.link_child(text), public.new_family_code(),
  public.new_calendar_token() to authenticated;
grant execute on function public.verify_certificate(text), public.calendar_feed(uuid) to anon, authenticated;

-- ---------- hourly class reminders ----------
create extension if not exists pg_cron;
select cron.schedule('class-reminders', '5 * * * *', 'select app.send_class_reminders()');
