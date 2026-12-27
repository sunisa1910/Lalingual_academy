-- Vocabulary classes: word sets the teacher teaches from, each student's review deck, and their sentences.
create table public.word_sets (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  level text not null default '',
  template_key text not null default '',
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index on public.word_sets (created_by);
create table public.words (
  id uuid primary key default gen_random_uuid(),
  set_id uuid not null references public.word_sets (id) on delete cascade,
  position int not null default 0,
  word text not null check (length(word) between 1 and 80),
  pos text not null default '',
  emoji text not null default '',
  meaning text not null default '',
  example text not null default '',      -- the target word is marked {like this}
  note text not null default ''          -- optional: a translation or tip
);
create index on public.words (set_id, position);
alter table public.lessons add column word_set_id uuid references public.word_sets (id) on delete set null;
create index on public.lessons (word_set_id);

-- box 1..5 = review again after 1, 3, 7, 14, 30 days; a wrong answer goes back to box 1
create table public.word_reviews (
  student_id uuid not null references public.profiles (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  box smallint not null default 1 check (box between 1 and 5),
  due_on date not null,
  seen int not null default 0,
  correct int not null default 0,
  updated_at timestamptz not null default now(),
  primary key (student_id, word_id)
);
create index on public.word_reviews (student_id, due_on);
create index on public.word_reviews (word_id);

create table public.word_sentences (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  word_id uuid not null references public.words (id) on delete cascade,
  sentence text not null check (length(sentence) between 1 and 500),
  feedback text not null default '',
  checked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.word_sentences (student_id, created_at desc);
create index on public.word_sentences (word_id);

create or replace function app.today() returns date language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Bangkok')::date; $$;
create or replace function app.box_days(b int) returns int language sql immutable set search_path = '' as $$
  select (array[1, 3, 7, 14, 30])[least(greatest(b, 1), 5)]; $$;
create or replace function app.can_read_set(s uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lessons l where l.word_set_id = s and app.can_read_lesson(l.id))
      or exists (select 1 from public.word_reviews r join public.words w on w.id = r.word_id
                 where w.set_id = s and (r.student_id = auth.uid() or app.is_parent_of(r.student_id)));
$$;
revoke all on function app.today(), app.box_days(int), app.can_read_set(uuid) from public;
grant execute on function app.can_read_set(uuid) to authenticated;

alter table public.word_sets enable row level security;
alter table public.words enable row level security;
alter table public.word_reviews enable row level security;
alter table public.word_sentences enable row level security;
revoke all on public.word_sets, public.words, public.word_reviews, public.word_sentences from anon, authenticated;
grant select, insert, update, delete on public.word_sets, public.words to authenticated;
grant select on public.word_reviews to authenticated;
grant select, insert, delete on public.word_sentences to authenticated;
grant update (feedback, checked_at) on public.word_sentences to authenticated;

create policy "sets: teacher all" on public.word_sets for all to authenticated using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "sets: learner reads" on public.word_sets for select to authenticated using ((select app.can_read_set(id)));
create policy "words: teacher all" on public.words for all to authenticated using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "words: learner reads" on public.words for select to authenticated using ((select app.can_read_set(set_id)));
create policy "reviews: teacher reads" on public.word_reviews for select to authenticated using ((select app.is_teacher()));
create policy "reviews: own" on public.word_reviews for select to authenticated using (student_id = (select auth.uid()));
create policy "reviews: parent" on public.word_reviews for select to authenticated using ((select app.is_parent_of(student_id)));
create policy "sentences: teacher all" on public.word_sentences for all to authenticated using ((select app.is_teacher())) with check ((select app.is_teacher()));
create policy "sentences: own read" on public.word_sentences for select to authenticated using (student_id = (select auth.uid()));
create policy "sentences: parent read" on public.word_sentences for select to authenticated using ((select app.is_parent_of(student_id)));
create policy "sentences: own write" on public.word_sentences for insert to authenticated
  with check (student_id = (select auth.uid()) and feedback = '' and checked_at is null
              and exists (select 1 from public.word_reviews r where r.student_id = (select auth.uid()) and r.word_id = word_sentences.word_id));

-- End of class: put the set into each student's deck. p_known = words answered right in the exit check.
create or replace function public.finish_word_class(p_set uuid, p_students uuid[], p_known uuid[]) returns int
language plpgsql security definer set search_path = '' as $$
declare s uuid; n int; t text;
begin
  if not app.is_teacher() then raise exception 'Teachers only'; end if;
  select title into t from public.word_sets where id = p_set;
  select count(*) into n from public.words where set_id = p_set;
  if t is null or n = 0 then raise exception 'ชุดคำศัพท์นี้ยังไม่มีคำ'; end if;
  for s in select p.id from public.profiles p where p.id = any (p_students) and p.role = 'student' loop
    insert into public.word_reviews as r (student_id, word_id, box, due_on, seen, correct)
    select s, w.id, b.box, app.today() + app.box_days(b.box), 1, b.box - 1
    from public.words w cross join lateral (select case when w.id = any (p_known) then 2 else 1 end as box) b
    where w.set_id = p_set
    on conflict (student_id, word_id) do update set
      box = case when excluded.box = 1 then 1 else greatest(r.box, 2) end,
      due_on = app.today() + app.box_days(case when excluded.box = 1 then 1 else greatest(r.box, 2) end),
      seen = r.seen + 1, correct = r.correct + excluded.correct, updated_at = now();
    perform app.notify(s, 'มีคำศัพท์ใหม่ให้ทบทวน', t || ' · ' || n || ' คำ', '/student/words');
  end loop;
  return n;
end $$;

-- One answer. Students answer for themselves; a teacher can answer for a student during the warm-up.
create or replace function public.review_word(p_word uuid, p_ok boolean, p_student uuid default null) returns date
language plpgsql security definer set search_path = '' as $$
declare who uuid := coalesce(p_student, auth.uid()); r public.word_reviews;
begin
  if who <> auth.uid() and not app.is_teacher() then raise exception 'Not allowed'; end if;
  select * into r from public.word_reviews where student_id = who and word_id = p_word for update;
  if not found then raise exception 'Word is not in this deck'; end if;
  if p_ok and r.due_on > app.today() then return r.due_on; end if;  -- extra practice does not skip ahead
  r.box := case when p_ok then least(r.box + 1, 5) else 1 end;
  update public.word_reviews set box = r.box, due_on = app.today() + app.box_days(r.box),
    seen = seen + 1, correct = correct + p_ok::int, updated_at = now()
  where student_id = who and word_id = p_word returning due_on into r.due_on;
  return r.due_on;
end $$;
revoke all on function public.finish_word_class(uuid, uuid[], uuid[]), public.review_word(uuid, boolean, uuid) from public, anon;
grant execute on function public.finish_word_class(uuid, uuid[], uuid[]), public.review_word(uuid, boolean, uuid) to authenticated;

create or replace function app.sentence_checked() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.checked_at is not null and old.checked_at is null then
    perform app.notify(new.student_id, 'ครูตรวจประโยคของคุณแล้ว', left(new.sentence, 80), '/student/words');
  end if;
  return new;
end $$;
create trigger sentence_checked after update on public.word_sentences for each row execute function app.sentence_checked();
revoke all on function app.sentence_checked() from public;

-- 17:00 Thai time: remind students who have words due, unless the last reminder is still unread
create or replace function app.send_word_reminders() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  insert into public.notifications (user_id, title, body, link)
  select r.student_id, 'ถึงเวลาทบทวนคำศัพท์', count(*) || ' คำ ใช้เวลาไม่กี่นาที', '/student/words'
  from public.word_reviews r where r.due_on <= app.today()
    and not exists (select 1 from public.notifications x where x.user_id = r.student_id and x.title = 'ถึงเวลาทบทวนคำศัพท์' and x.read_at is null)
  group by r.student_id;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function app.send_word_reminders() from public;
select cron.schedule('word-reminders', '0 10 * * *', 'select app.send_word_reminders()');
