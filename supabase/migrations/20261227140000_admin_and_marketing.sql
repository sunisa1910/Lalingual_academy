-- Manager's back office: system settings, business numbers, and where students come from.
-- Marketing itself is run in aicandoall; this only records campaign codes and hands over totals.

-- ---------- where people came from (utm codes on links) ----------
alter table public.profiles add column source text not null default '', add column campaign text not null default '';
alter table public.placement_tests add column source text not null default '', add column campaign text not null default '';

create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare assigned public.user_role;
begin
  select r.role into assigned from app.role_assignments r where lower(r.email) = lower(new.email);
  insert into public.profiles (id, full_name, email, role, status, source, campaign)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(assigned,
      case when new.raw_user_meta_data ->> 'role' = 'parent' then 'parent'::public.user_role
           else 'student'::public.user_role end),
    'approved',
    left(coalesce(new.raw_user_meta_data ->> 'source', ''), 60),
    left(coalesce(new.raw_user_meta_data ->> 'campaign', ''), 80));
  return new;
end $$;

-- same function with two more inputs; the old version is removed
alter function public.submit_placement(text, text, int, text, text, text, jsonb, text) set schema app;
alter function app.submit_placement(text, text, int, text, text, text, jsonb, text) rename to submit_placement_base;
revoke all on function app.submit_placement_base(text, text, int, text, text, text, jsonb, text) from public, anon, authenticated;
create or replace function app.stamp_source() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.submitted_at is not null and new.campaign = '' and new.source = '' then
    new.source := left(coalesce(current_setting('app.src', true), ''), 60);
    new.campaign := left(coalesce(current_setting('app.camp', true), ''), 80);
  end if;
  return new;
end $$;
create trigger stamp_source before insert or update on public.placement_tests for each row execute function app.stamp_source();
create or replace function public.submit_placement(
  invite text, p_name text, p_age int, p_contact text, p_version text, p_level text, p_scores jsonb, p_writing text,
  p_source text default '', p_campaign text default ''
) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('app.src', coalesce(p_source, ''), true), set_config('app.camp', coalesce(p_campaign, ''), true);
  perform app.submit_placement_base(invite, p_name, p_age, p_contact, p_version, p_level, p_scores, p_writing);
end $$;
revoke all on function public.submit_placement(text, text, int, text, text, text, jsonb, text, text, text) from public;
grant execute on function public.submit_placement(text, text, int, text, text, text, jsonb, text, text, text) to anon, authenticated;

-- ---------- system settings ----------
create table public.app_settings (
  id boolean primary key default true check (id),
  selling_open boolean not null default true,
  book_ahead_hours smallint not null default 2 check (book_ahead_hours between 0 and 168),
  cancel_hours smallint not null default 24 check (cancel_hours between 0 and 168),
  updated_at timestamptz not null default now()
);
insert into public.app_settings (id) values (true);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select, update on public.app_settings to authenticated;
create policy "settings: signed-in read" on public.app_settings for select to authenticated using (true);
create policy "settings: manager update" on public.app_settings for update to authenticated
  using ((select app.is_manager())) with check ((select app.is_manager()));

create or replace function app.book_ahead() returns interval language sql stable security definer set search_path = '' as $$
  select make_interval(hours => book_ahead_hours) from public.app_settings; $$;
create or replace function app.cancel_ahead() returns interval language sql stable security definer set search_path = '' as $$
  select make_interval(hours => cancel_hours) from public.app_settings; $$;
create or replace function app.selling_open() returns boolean language sql stable security definer set search_path = '' as $$
  select selling_open from public.app_settings; $$;
revoke all on function app.book_ahead(), app.cancel_ahead(), app.selling_open(), app.stamp_source() from public;

-- Point the existing booking functions at the settings instead of fixed hours.
do $do$
declare r record; def text;
begin
  for r in select * from (values
    ('public.book_slot(uuid,uuid,text)', 'interval ''2 hours''', 'app.book_ahead()'),
    ('public.book_slot(uuid,uuid,text)', '''ต้องจองล่วงหน้าอย่างน้อย 2 ชั่วโมง''', '''ต้องจองล่วงหน้าอย่างน้อย % ชั่วโมง'', (extract(epoch from app.book_ahead()) / 3600)::int'),
    ('public.slot_board(timestamptz,timestamptz)', 'interval ''2 hours''', 'app.book_ahead()'),
    ('public.start_order(uuid,uuid[])', 'interval ''2 hours''', 'app.book_ahead()'),
    ('public.start_order(uuid,uuid[])', 'if not found then raise exception ''คอร์สนี้ยังไม่เปิดขาย''', 'if not found or not app.selling_open() then raise exception ''คอร์สนี้ยังไม่เปิดขาย'''),
    ('public.cancel_booking(uuid)', 'interval ''24 hours''', 'app.cancel_ahead()'),
    ('public.cancel_booking(uuid)', '''ยกเลิกเองได้ก่อนเวลาเรียน 24 ชั่วโมง หากเร่งด่วนกรุณาทักครูทาง Messenger''', '''ยกเลิกเองได้ก่อนเวลาเรียน % ชั่วโมง หากเร่งด่วนกรุณาทักครูทาง Messenger'', (extract(epoch from app.cancel_ahead()) / 3600)::int')
  ) v(fn, old, new) loop
    def := pg_get_functiondef(r.fn::regprocedure);
    if position(r.old in def) = 0 then raise exception 'Expected text not found in %', r.fn; end if;
    execute replace(def, r.old, r.new);
  end loop;
end $do$;

-- ---------- numbers ----------
-- Totals only: no names, emails or contacts, so the same result is safe to hand to aicandoall.
create or replace function app.business_summary(days int) returns jsonb
language sql stable security definer set search_path = '' as $$
  with since as (select now() - make_interval(days => least(greatest(days, 1), 3650)) as t),
  paid as (
    select o.course_id, o.student_id, o.amount_thb, o.paid_at from public.orders o where o.status = 'paid'
    union all  -- slips from before orders existed
    select p.course_id, p.student_id, p.amount_thb, coalesce(p.reviewed_at, p.created_at) from public.payments p
    where p.status = 'approved' and p.order_id is null
  ),
  recent as (select p.* from paid p, since where p.paid_at >= since.t),
  touch as (
    select source, campaign, 1 as signup, 0 as test, 0 as buyer, 0 as thb from public.profiles, since where role in ('student', 'parent') and created_at >= since.t
    union all select source, campaign, 0, 1, 0, 0 from public.placement_tests, since where submitted_at >= since.t
    union all select p.source, p.campaign, 0, 0, 1, sum(r.amount_thb)::int from recent r join public.profiles p on p.id = r.student_id group by p.id, p.source, p.campaign
  )
  select jsonb_build_object(
    'days', days,
    'generated_at', now(),
    'students_total', (select count(*) from public.profiles where role = 'student' and status = 'approved'),
    'students_active', (select count(distinct e.student_id) from public.enrollments e where e.status = 'active'),
    'students_new', (select count(*) from public.profiles, since where role = 'student' and created_at >= since.t),
    'parents_total', (select count(*) from public.profiles where role = 'parent' and status = 'approved'),
    'tests', (select count(*) from public.placement_tests, since where submitted_at >= since.t),
    'orders_paid', (select count(*) from recent),
    'revenue_thb', (select coalesce(sum(amount_thb), 0) from recent),
    'revenue_total_thb', (select coalesce(sum(amount_thb), 0) from paid),
    'slips_waiting', (select count(*) from public.payments where status = 'pending'),
    'classes_done', (select count(*) from public.class_slots, since where status = 'booked' and ends_at between since.t and now()),
    'classes_missed', (select count(*) from public.class_slots, since where status = 'booked' and attended = false and ends_at between since.t and now()),
    'classes_upcoming', (select count(*) from public.class_slots where status = 'booked' and starts_at > now()),
    'months', (select coalesce(jsonb_agg(jsonb_build_object('month', m, 'revenue_thb', thb, 'orders', n) order by m), '[]') from (
        select to_char(g, 'YYYY-MM') as m,
               coalesce(sum(p.amount_thb), 0) as thb, count(p.student_id) as n
        from generate_series(date_trunc('month', now() at time zone 'Asia/Bangkok') - interval '5 months',
                             date_trunc('month', now() at time zone 'Asia/Bangkok'), interval '1 month') g
        left join paid p on date_trunc('month', p.paid_at at time zone 'Asia/Bangkok') = g group by g) x),
    'courses', (select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'title', c.title, 'track', c.track, 'price_thb', c.price_thb,
        'sold', coalesce(r.n, 0), 'revenue_thb', coalesce(r.thb, 0)) order by coalesce(r.thb, 0) desc, c.title), '[]')
        from public.courses c left join (select course_id, count(*) n, sum(amount_thb) thb from recent group by 1) r on r.course_id = c.id
        where c.is_published or r.n > 0),
    'campaigns', (select coalesce(jsonb_agg(jsonb_build_object('source', source, 'campaign', campaign, 'signups', s, 'tests', t, 'buyers', b, 'revenue_thb', thb)
        order by thb desc, s desc), '[]')
        from (select source, campaign, sum(signup) s, sum(test) t, sum(buyer) b, sum(thb) thb from touch group by 1, 2) y)
  );
$$;
create or replace function public.admin_summary(days int default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not app.is_manager() then raise exception 'Managers only'; end if;
  return app.business_summary(days);
end $$;
create or replace function public.connect_summary(days int default 30) returns jsonb
language sql stable security definer set search_path = '' as $$ select app.business_summary(days); $$;
revoke all on function app.business_summary(int) from public;
revoke all on function public.admin_summary(int), public.connect_summary(int) from public, anon, authenticated;
grant execute on function public.admin_summary(int) to authenticated;
grant execute on function public.connect_summary(int) to service_role;
