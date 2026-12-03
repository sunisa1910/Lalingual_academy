-- Applied as two migrations: add_manager_role_enum, manager_role_and_staff_assignments
alter type public.user_role add value if not exists 'manager';

-- (new transaction)
create or replace function app.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role in ('teacher', 'manager') and p.status = 'approved');
$$;

create or replace function app.is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
                 where p.id = auth.uid() and p.role = 'manager' and p.status = 'approved');
$$;
revoke all on function app.is_manager() from public;
grant execute on function app.is_manager() to authenticated;

-- Staff roles assigned by email, applied when that person signs up (private schema, not exposed).
create table app.role_assignments (
  email text primary key,
  role public.user_role not null
);
insert into app.role_assignments (email, role) values
  ('patchareephorn.k@gmail.com', 'teacher'),
  ('sunisasaefong14@gmail.com', 'manager')
on conflict (email) do update set role = excluded.role;

create or replace function app.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare assigned public.user_role;
begin
  select r.role into assigned from app.role_assignments r where lower(r.email) = lower(new.email);
  insert into public.profiles (id, full_name, email, role, status)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(assigned,
      case when new.raw_user_meta_data ->> 'role' = 'parent' then 'parent'::public.user_role
           else 'student'::public.user_role end),
    'approved');
  return new;
end $$;

create or replace function app.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null then
    if new.status is distinct from old.status and not app.is_teacher() then
      raise exception 'Only a teacher can change account status';
    end if;
    if new.role is distinct from old.role and not app.is_manager() then
      raise exception 'Only a manager can change roles';
    end if;
    if old.role = 'manager' and new.status is distinct from old.status and not app.is_manager() then
      raise exception 'Only a manager can suspend a manager';
    end if;
  end if;
  return new;
end $$;
grant update (role) on public.profiles to authenticated;

update public.profiles p set role = r.role
from app.role_assignments r where lower(p.email) = lower(r.email);
