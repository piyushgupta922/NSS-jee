-- Admin test list includes attempt counts so attempted tests can be locked in the UI.
create or replace function public.admin_list_tests_with_attempts()
returns table (
  id uuid,
  name text,
  exam_type text,
  duration_minutes integer,
  total_marks integer,
  status text,
  question_count bigint,
  created_at timestamptz,
  attempt_count bigint
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return query
    select t.id, t.name, t.exam_type, t.duration_minutes, t.total_marks,
      t.status, count(distinct tq.question_id), t.created_at,
      (select count(*) from public.attempts a where a.test_id = t.id)
    from public.tests t
    left join public.test_questions tq on tq.test_id = t.id
    group by t.id
    order by t.created_at desc;
end;
$$;

-- Published test totals must agree with the sum of the marks of their questions.
-- Deferred checks run after admin_save_test has finished replacing question links.
create or replace function public.validate_published_test_configuration()
returns trigger
language plpgsql
security definer
set search_path = public, private
as $$
declare
  target_test_id uuid;
  test_status text;
  configured_total integer;
  question_total numeric;
  question_count integer;
  answer_count integer;
begin
  if tg_table_name = 'tests' then
    if tg_op = 'DELETE' then target_test_id := old.id;
    else target_test_id := new.id;
    end if;
  else
    if tg_op = 'DELETE' then target_test_id := old.test_id;
    else target_test_id := new.test_id;
    end if;
  end if;

  select t.status, t.total_marks
    into test_status, configured_total
  from public.tests t where t.id = target_test_id;

  if not found or test_status <> 'published' then
    return null;
  end if;

  select count(*), coalesce(sum(q.marks), 0),
    count(*) filter (where a.question_id is not null)
    into question_count, question_total, answer_count
  from public.test_questions tq
  join public.questions q on q.id = tq.question_id
  left join private.question_answers a on a.question_id = q.id
  where tq.test_id = target_test_id;

  if question_count = 0 then
    raise exception 'A published test must contain at least one question';
  end if;
  if question_total <> configured_total then
    raise exception 'Published test total marks (%) must equal the sum of question marks (%)', configured_total, question_total;
  end if;
  if answer_count <> question_count then
    raise exception 'Every question in a published test must have a verified answer key';
  end if;
  return null;
end;
$$;

drop trigger if exists validate_published_test_total on public.tests;
create constraint trigger validate_published_test_total
after insert or update on public.tests
deferrable initially deferred
for each row execute function public.validate_published_test_configuration();

drop trigger if exists validate_published_test_questions on public.test_questions;
create constraint trigger validate_published_test_questions
after insert or update or delete on public.test_questions
deferrable initially deferred
for each row execute function public.validate_published_test_configuration();

revoke all on function public.admin_list_tests_with_attempts() from public;
grant execute on function public.admin_list_tests_with_attempts() to authenticated;
