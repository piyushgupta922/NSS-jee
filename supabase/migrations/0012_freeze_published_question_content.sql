-- Freeze question content and answer keys while any published test uses them.
-- Close the affected test before making corrections, then republish after verification.
create or replace function public.guard_published_question_content()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_question_id uuid;
begin
  if tg_table_schema = 'private' then
    if tg_op = 'DELETE' then target_question_id := old.question_id;
    else target_question_id := new.question_id;
    end if;
  else
    if tg_op = 'DELETE' then target_question_id := old.id;
    else target_question_id := new.id;
    end if;
  end if;

  if exists (
    select 1
    from public.test_questions tq
    join public.tests t on t.id = tq.test_id
    where tq.question_id = target_question_id
      and t.status = 'published'
  ) then
    raise exception 'This question belongs to a published test. Close the test before editing its content or answer key.';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;

drop trigger if exists freeze_published_question_content on public.questions;
create trigger freeze_published_question_content
before update or delete on public.questions
for each row execute function public.guard_published_question_content();

drop trigger if exists freeze_published_question_answer_key on private.question_answers;
create trigger freeze_published_question_answer_key
before update or delete on private.question_answers
for each row execute function public.guard_published_question_content();

