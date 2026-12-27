-- Placement test: a public link anyone can open, or a personal link for one learner.
create table public.placement_tests (
  id uuid primary key default gen_random_uuid(),
  token text unique,                         -- personal link; null = came from the general link
  student_name text not null default '',
  age smallint check (age between 3 and 99),
  contact text not null default '',
  version text not null default '' check (version in ('', 'kids', 'standard')),
  level text not null default '',
  scores jsonb not null default '{}',
  writing text not null default '',
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index on public.placement_tests (created_at desc);
create index on public.placement_tests (created_by);
alter table public.placement_tests enable row level security;
revoke all on public.placement_tests from anon, authenticated;
grant select, insert, delete on public.placement_tests to authenticated;
create policy "placement: teacher all" on public.placement_tests for all to authenticated
  using ((select app.is_teacher())) with check ((select app.is_teacher()));

-- What a personal link shows before the test starts. No row = unknown link.
create or replace function public.placement_invite(invite text)
returns table (student_name text, done boolean)
language sql stable security definer set search_path = '' as $$
  select t.student_name, t.submitted_at is not null from public.placement_tests t where t.token = invite;
$$;

create or replace function public.submit_placement(
  invite text, p_name text, p_age int, p_contact text, p_version text, p_level text, p_scores jsonb, p_writing text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_version not in ('kids', 'standard') or p_level not in ('PreA1', 'A1', 'A2', 'B1', 'B2', 'C1')
     or coalesce(trim(p_name), '') = '' or p_age is null or p_age not between 3 and 99 or length(p_scores::text) > 4000 then
    raise exception 'ข้อมูลไม่ครบ';
  end if;

  if invite is not null then
    update public.placement_tests set
      student_name = left(trim(p_name), 100), age = p_age, contact = left(coalesce(p_contact, ''), 200),
      version = p_version, level = p_level, scores = p_scores, writing = left(coalesce(p_writing, ''), 3000), submitted_at = now()
    where token = invite and submitted_at is null;
    if not found then raise exception 'ลิงก์นี้ใช้ไปแล้วหรือไม่ถูกต้อง'; end if;
  else
    -- the general link is open to everyone: cap floods
    if (select count(*) from public.placement_tests where token is null and created_at > now() - interval '1 hour') >= 60 then
      raise exception 'มีผู้ทำแบบทดสอบจำนวนมาก กรุณาลองใหม่ภายหลัง';
    end if;
    insert into public.placement_tests (student_name, age, contact, version, level, scores, writing, submitted_at)
    values (left(trim(p_name), 100), p_age, left(coalesce(p_contact, ''), 200), p_version, p_level, p_scores,
            left(coalesce(p_writing, ''), 3000), now());
  end if;
  perform app.notify_staff('มีผลวัดระดับใหม่', left(trim(p_name), 100) || ' · ' || p_level, '/teacher/placement');
end $$;

revoke all on function public.placement_invite(text),
  public.submit_placement(text, text, int, text, text, text, jsonb, text) from public;
grant execute on function public.placement_invite(text),
  public.submit_placement(text, text, int, text, text, text, jsonb, text) to anon, authenticated;
