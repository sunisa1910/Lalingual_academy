-- Buy a course, hold class times while paying, confirm the bookings automatically once paid.
-- Also: class credits, public teacher profile, avatars, Google Calendar sync state.

-- ---------- profiles ----------
alter table public.profiles
  add column headline text not null default '',
  add column bio text not null default '',
  add column qualifications text not null default '',      -- one per line
  add column avatar_path text not null default '';
grant update (headline, bio, qualifications, avatar_path) on public.profiles to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp']) on conflict (id) do nothing;
create policy "avatars: upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create or replace function public.teacher_card()
returns table (full_name text, headline text, bio text, qualifications text, avatar_path text)
language sql stable security definer set search_path = '' as $$
  select p.full_name, p.headline, p.bio, p.qualifications, p.avatar_path from public.profiles p
  where p.role = 'teacher' and p.status = 'approved' order by p.created_at limit 1;
$$;

-- ---------- orders ----------
create type public.order_status as enum ('awaiting', 'review', 'paid', 'cancelled');
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  amount_thb integer not null check (amount_thb > 0),
  class_credits smallint not null default 0,   -- live classes included
  slots_wanted smallint not null default 0,
  status public.order_status not null default 'awaiting',
  method text not null default '',             -- stripe | promptpay
  stripe_session_id text unique,
  hold_until timestamptz not null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index on public.orders (student_id, created_at desc);
create index on public.orders (course_id);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
create policy "orders: student reads own" on public.orders for select to authenticated using (student_id = (select auth.uid()));
create policy "orders: teacher reads" on public.orders for select to authenticated using ((select app.is_teacher()));

alter table public.payments add column order_id uuid references public.orders (id) on delete set null;
create index on public.payments (order_id);

-- null = no limit (invited by the teacher); a number = live classes bought
alter table public.enrollments add column class_credits smallint check (class_credits >= 0);

alter table public.class_slots
  add column hold_order uuid references public.orders (id) on delete set null,
  add column hold_until timestamptz,
  add column for_course uuid references public.courses (id) on delete set null,  -- course whose credit this class uses
  add column google_state text not null default '';
create index on public.class_slots (hold_order);
create index on public.class_slots (for_course);

-- ---------- credits ----------
create or replace function app.credits_left(student uuid, course uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select e.class_credits - (select count(*)::int from public.class_slots s
                            where s.student_id = student and s.for_course = course and s.status = 'booked')
  from public.enrollments e where e.student_id = student and e.course_id = course;
$$;

-- The enrolment a new class should be charged to: limited credits first, oldest first.
create or replace function app.pick_course(student uuid, s public.class_slots) returns uuid
language sql stable security definer set search_path = '' as $$
  select e.course_id from public.enrollments e join public.courses c on c.id = e.course_id
  where e.student_id = student and e.status = 'active'
    and (s.course_id is null or s.course_id = e.course_id)
    and s.ends_at - s.starts_at >= make_interval(mins => c.minutes_per_lesson)
    and (e.class_credits is null or app.credits_left(student, e.course_id) > 0)
  order by e.class_credits is null, e.created_at limit 1;
$$;

create or replace function public.class_balance(student uuid default null)
returns table (course_id uuid, title text, total int, used int)
language sql stable security definer set search_path = '' as $$
  select c.id, c.title, e.class_credits::int, e.class_credits - app.credits_left(e.student_id, c.id)
  from public.enrollments e join public.courses c on c.id = e.course_id
  where e.student_id = coalesce(student, auth.uid()) and e.status = 'active' and e.class_credits > 0
    and (e.student_id = auth.uid() or app.is_parent_of(e.student_id) or app.is_teacher())
  order by e.created_at;
$$;

-- ---------- booking respects holds and credits ----------
create or replace function public.slot_board(from_ts timestamptz, to_ts timestamptz)
returns table (id uuid, starts_at timestamptz, ends_at timestamptz, course_id uuid, course_title text,
               state text, student_id uuid, student_name text)
language sql stable security definer set search_path = '' as $$
  select s.id, s.starts_at, s.ends_at, s.course_id, c.title,
         case when s.status = 'open' and s.starts_at > now() + interval '2 hours' and coalesce(s.hold_until, now()) <= now() then 'open'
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
  charge uuid;
begin
  if auth.uid() is null or not app.is_approved() then raise exception 'กรุณาเข้าสู่ระบบ'; end if;
  if target <> auth.uid() and not app.is_parent_of(target) then raise exception 'จองให้ได้เฉพาะลูกที่เชื่อมบัญชีแล้ว'; end if;
  -- lock the learner so two bookings at once cannot spend the same credit
  perform 1 from public.profiles p where p.id = target and p.role = 'student' and p.status = 'approved' for update;
  if not found then raise exception 'จองได้เฉพาะบัญชีนักเรียน'; end if;

  select * into s from public.class_slots where id = slot for update;
  if not found or s.status <> 'open' then raise exception 'ช่วงเวลานี้ถูกจองไปแล้ว'; end if;
  if s.hold_until > now() then raise exception 'มีคนกำลังชำระเงินสำหรับช่วงนี้อยู่ กรุณาเลือกเวลาอื่น'; end if;
  if s.starts_at <= now() + interval '2 hours' then raise exception 'ต้องจองล่วงหน้าอย่างน้อย 2 ชั่วโมง'; end if;
  if not exists (select 1 from public.enrollments e where e.student_id = target and e.status = 'active') then
    raise exception 'ต้องลงคอร์สก่อนจึงจะจองคาบเรียนได้';
  end if;
  charge := app.pick_course(target, s);
  if charge is null then raise exception 'ใช้คาบเรียนครบแล้ว หรือช่วงเวลานี้ไม่ตรงกับคอร์สที่เรียนอยู่'; end if;

  update public.class_slots
     set status = 'booked', student_id = target, booked_by = auth.uid(), booked_at = now(), for_course = charge,
         topic = left(coalesce(note, ''), 500), reminded_at = null, hold_order = null, hold_until = null
   where id = slot;
end $$;

-- classes the teacher books by hand also use a credit; freeing a slot gives it back
create or replace function app.slot_charge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'booked' and old.status is distinct from 'booked' then
    if new.for_course is null then new.for_course := app.pick_course(new.student_id, new); end if;
    new.hold_order := null; new.hold_until := null;
  elsif new.status is distinct from 'booked' then
    new.for_course := null;
  end if;
  return new;
end $$;
create trigger slot_charge before update on public.class_slots for each row execute function app.slot_charge();

-- one summary instead of a message per class when an order books many at once
create or replace function app.slot_changed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare who text;
begin
  if current_setting('app.quiet', true) = '1' then return new; end if;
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

-- reminders now reach the teacher too
create or replace function app.send_class_reminders() returns integer
language plpgsql security definer set search_path = '' as $$
declare r record; n integer := 0;
begin
  for r in
    select s.*, coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) as who
    from public.class_slots s join public.profiles p on p.id = s.student_id
    where s.status = 'booked' and s.reminded_at is null
      and s.starts_at > now() and s.starts_at <= now() + interval '24 hours'
    for update of s
  loop
    perform app.notify_family(r.student_id, 'ใกล้ถึงคาบเรียน', app.th_time(r.starts_at), '/student/schedule', '/parent/schedule');
    perform app.notify_staff('ใกล้ถึงคาบสอน', r.who || ' · ' || app.th_time(r.starts_at), '/teacher/schedule');
    update public.class_slots set reminded_at = now() where id = r.id;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------- order lifecycle ----------
create or replace function app.release_holds(p_order uuid) returns void
language sql security definer set search_path = '' as $$
  update public.class_slots set hold_order = null, hold_until = null where hold_order = p_order and status = 'open';
$$;

create or replace function public.start_order(p_course uuid, p_slots uuid[] default '{}') returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  c public.courses; credits int; new_id uuid; until timestamptz := now() + interval '35 minutes'; old record;
  picked uuid[] := array(select distinct x from unnest(coalesce(p_slots, '{}')) x); ok_count int;
begin
  perform 1 from public.profiles p where p.id = auth.uid() and p.role = 'student' and p.status = 'approved' for update;
  if not found then raise exception 'กรุณาเข้าสู่ระบบด้วยบัญชีนักเรียน'; end if;
  select * into c from public.courses where id = p_course and is_published and price_thb > 0;
  if not found then raise exception 'คอร์สนี้ยังไม่เปิดขาย'; end if;
  if exists (select 1 from public.enrollments e where e.course_id = p_course and e.student_id = auth.uid()
             and e.status = 'active' and e.class_credits is null) then
    raise exception 'คุณเรียนคอร์สนี้อยู่แล้ว';
  end if;
  if exists (select 1 from public.orders o where o.course_id = p_course and o.student_id = auth.uid() and o.status = 'review') then
    raise exception 'ส่งสลิปแล้ว กำลังรอครูตรวจ';
  end if;

  credits := case when c.format in ('one_to_one', 'hybrid')
                  then (select count(*) from public.lessons l where l.course_id = p_course) else 0 end;
  if cardinality(picked) > credits then raise exception 'เลือกได้ไม่เกิน % คาบ', credits; end if;

  for old in select id from public.orders where course_id = p_course and student_id = auth.uid() and status = 'awaiting' loop
    update public.orders set status = 'cancelled' where id = old.id;
    perform app.release_holds(old.id);
  end loop;

  insert into public.orders (course_id, student_id, amount_thb, class_credits, slots_wanted, hold_until)
  values (p_course, auth.uid(), c.price_thb, credits, cardinality(picked), until) returning id into new_id;

  perform 1 from public.class_slots where id = any (picked) order by id for update;
  update public.class_slots s set hold_order = new_id, hold_until = until
  where s.id = any (picked) and s.status = 'open' and coalesce(s.hold_until, now()) <= now()
    and s.starts_at > now() + interval '2 hours' and (s.course_id is null or s.course_id = p_course)
    and s.ends_at - s.starts_at >= make_interval(mins => c.minutes_per_lesson);
  get diagnostics ok_count = row_count;
  if ok_count <> cardinality(picked) then raise exception 'บางช่วงเวลาเพิ่งมีคนจองไป กรุณาเลือกใหม่'; end if;
  return new_id;
end $$;

create or replace function public.cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled' where id = p_order and student_id = auth.uid() and status = 'awaiting';
  if not found then raise exception 'ยกเลิกคำสั่งซื้อนี้ไม่ได้'; end if;
  perform app.release_holds(p_order);
end $$;

-- Paid: open the course, add the classes, book the held times. Safe to call twice.
create or replace function app.settle_order(p_order uuid, p_method text) returns void
language plpgsql security definer set search_path = '' as $$
declare o public.orders; n int; t text; who text; msg text;
begin
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if o.status = 'paid' then return; end if;
  update public.orders set status = 'paid', method = p_method, paid_at = now() where id = p_order;

  insert into public.enrollments as e (course_id, student_id, status, class_credits)
  values (o.course_id, o.student_id, 'active', o.class_credits)
  on conflict (course_id, student_id) do update set status = 'active',
    class_credits = case when e.status = 'active' and e.class_credits is null then null
                         else coalesce(e.class_credits, 0) + excluded.class_credits end;

  perform set_config('app.quiet', '1', true);
  update public.class_slots set status = 'booked', student_id = o.student_id, booked_by = o.student_id, booked_at = now(),
         for_course = o.course_id, topic = '', reminded_at = null
  where hold_order = p_order and status = 'open' and starts_at > now();
  get diagnostics n = row_count;
  perform set_config('app.quiet', '', true);

  select title into t from public.courses where id = o.course_id;
  select coalesce(nullif(p.nickname, ''), nullif(p.full_name, ''), p.email) into who from public.profiles p where p.id = o.student_id;
  msg := t || case when n > 0 then ' · จองเวลาแล้ว ' || n || ' คาบ' else '' end;
  perform app.notify_family(o.student_id, 'ชำระเงินสำเร็จ ยืนยันแล้ว', msg, '/student/schedule', '/parent/schedule');
  perform app.notify_staff('มีนักเรียนชำระเงินแล้ว', who || ' · ' || msg, '/teacher/schedule');
  if n < o.slots_wanted then
    perform app.notify(o.student_id, 'บางเวลาที่เลือกไม่ว่างแล้ว', 'คาบเรียนยังอยู่ครบ กรุณาเลือกเวลาใหม่ ' || (o.slots_wanted - n) || ' คาบ', '/student/schedule');
  end if;
end $$;

-- called only by the server (Stripe webhook) with the secret key
create or replace function public.settle_stripe_order(p_order uuid, p_session text, p_amount int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.orders where id = p_order and amount_thb = p_amount) then
    raise exception 'Order and amount do not match';
  end if;
  perform app.settle_order(p_order, 'stripe');
  update public.orders set stripe_session_id = p_session where id = p_order;
end $$;

create or replace function public.attach_stripe_session(p_order uuid, p_session text, p_until timestamptz) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set stripe_session_id = p_session, hold_until = p_until where id = p_order and status = 'awaiting';
  if not found then return false; end if;
  update public.class_slots set hold_until = p_until where hold_order = p_order and status = 'open';
  return true;
end $$;

-- ---------- PromptPay slips linked to an order ----------
create or replace function app.prepare_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o public.orders;
begin
  if new.order_id is not null then
    select * into o from public.orders where id = new.order_id and student_id = new.student_id and course_id = new.course_id
      and status = 'awaiting' for update;
    if not found then raise exception 'คำสั่งซื้อนี้ใช้ไม่ได้แล้ว กรุณาเริ่มใหม่'; end if;
    new.amount_thb := o.amount_thb;
    update public.orders set status = 'review', hold_until = now() + interval '3 days' where id = o.id;
    update public.class_slots set hold_until = now() + interval '3 days' where hold_order = o.id and status = 'open';
  else
    select c.price_thb into new.amount_thb from public.courses c where c.id = new.course_id and c.is_published;
    if new.amount_thb is null then raise exception 'Course is not for sale'; end if;
  end if;
  new.status := 'pending'; new.note := ''; new.reviewed_at := null;
  return new;
end $$;

create or replace function app.payment_reviewed() returns trigger
language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  if new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    if new.order_id is not null and new.status = 'approved' then
      perform app.settle_order(new.order_id, 'promptpay');
      return new;                                  -- settle_order sends the message
    elsif new.order_id is not null then            -- keep the times one more day for a new slip
      update public.orders set status = 'awaiting', hold_until = now() + interval '1 day' where id = new.order_id and status = 'review';
      update public.class_slots set hold_until = now() + interval '1 day' where hold_order = new.order_id and status = 'open';
    end if;
    select c.title into t from public.courses c where c.id = new.course_id;
    perform app.notify(new.student_id,
      case when new.status = 'approved' then 'ยืนยันการชำระเงินแล้ว เริ่มเรียนได้เลย' else 'สลิปไม่ผ่านการตรวจ' end,
      coalesce(t, '') || case when new.note <> '' then ' · ' || new.note else '' end,
      case when new.order_id is not null then '/student/orders/' || new.order_id else '/student' end);
  end if;
  return new;
end $$;

-- free courses are self-study: they do not include live classes with the teacher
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
  insert into public.enrollments (course_id, student_id, status, class_credits) values (course, auth.uid(), 'active', 0)
  on conflict (course_id, student_id) do update set status = 'active';
end $$;

-- ---------- Google Calendar (one academy calendar) ----------
create table public.calendar_settings (
  id boolean primary key default true check (id),
  google_calendar_id text not null default '',
  last_synced_at timestamptz,
  last_error text not null default ''
);
insert into public.calendar_settings (id) values (true);
alter table public.calendar_settings enable row level security;
revoke all on public.calendar_settings from anon, authenticated;
grant select, update on public.calendar_settings to authenticated;
create policy "calendar: teacher all" on public.calendar_settings for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- ---------- privileges ----------
revoke all on function app.credits_left(uuid, uuid), app.pick_course(uuid, public.class_slots), app.slot_charge(),
  app.release_holds(uuid), app.settle_order(uuid, text) from public;
revoke all on function public.teacher_card(), public.class_balance(uuid), public.start_order(uuid, uuid[]), public.cancel_order(uuid),
  public.settle_stripe_order(uuid, text, int), public.attach_stripe_session(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.teacher_card() to anon, authenticated;
grant execute on function public.class_balance(uuid), public.start_order(uuid, uuid[]), public.cancel_order(uuid) to authenticated;
grant execute on function public.settle_stripe_order(uuid, text, int), public.attach_stripe_session(uuid, text, timestamptz) to service_role;
grant select, update on public.class_slots, public.calendar_settings to service_role;
grant select on public.orders, public.courses, public.profiles to service_role;

-- Supabase grants full table rights to signed-in users by default, which made the earlier
-- column-level grants ineffective. Reset them so only the listed columns can be changed.
revoke insert, update, delete on public.profiles, public.enrollments, public.payments from authenticated;
grant update (full_name, status, role, nickname, phone, line_id, school_level, learning_goal,
              headline, bio, qualifications, avatar_path) on public.profiles to authenticated;
grant insert, delete on public.enrollments to authenticated;
grant update (status) on public.enrollments to authenticated;
grant insert on public.payments to authenticated;
grant update (status, note, reviewed_at) on public.payments to authenticated;

-- times held for my unpaid order (class_slots itself only shows a student their booked classes)
create or replace function public.order_times(p_order uuid) returns table (starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.starts_at, s.ends_at from public.class_slots s join public.orders o on o.id = s.hold_order
  where o.id = p_order and o.student_id = auth.uid() and s.status = 'open' order by s.starts_at;
$$;
revoke all on function public.order_times(uuid) from public, anon;
grant execute on function public.order_times(uuid) to authenticated;
