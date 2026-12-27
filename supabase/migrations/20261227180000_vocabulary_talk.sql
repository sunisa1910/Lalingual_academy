-- Conversation material for vocabulary classes.
alter table public.words add column question text not null default '';        -- asked by teacher and student in turn
alter table public.word_sets add column role_play text not null default '';  -- situation | role A | role B
