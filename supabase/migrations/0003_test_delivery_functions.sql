-- NSS JEE test publishing, delivery, answer saving and evaluation.
-- Apply only after migrations 0001 and 0002 are present.

create or replace function public.admin_save_test(
  p_test_id uuid,
  p_payload jsonb,
  p_question_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public, private
as $$
declare
  saved_id uuid;
  question_total integer;
  next_status text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if coalesce(trim(p_payload->>'name'), '') = '' then
    raise exception 'Test name is required';
  end if;
  if p_payload->>'examType' not in ('JEE Main', 'JEE Advanced') then
    raise exception 'Invalid exam type';
  end if;
  if coalesce((p_payload->>'duration')::integer, 0) <= 0 then
    raise exception 'Duration must be greater than zero';
  end if;
  if coalesce((p_payload->>'marks')::integer, 0) <= 0 then
    raise exception 'Total marks must be greater than zero';
  end if;

  question_total := coalesce(cardinality(p_question_ids), 0);
  if question_total = 0 then
    raise exception 'Select at least one question';
  end if;
  if (select count(distinct x) from unnest(p_question_ids) x) <> question_total then
    raise exception 'A question cannot be added more than once';
  end if;
  if (select count(*) from public.questions q where q.id = any(p_question_ids) and q.is_active) <> question_total then
    raise exception 'One or more selected questions do not exist or are inactive';
  end if;
  if (select count(*) from public.questions q
      join private.question_answers a on a.question_id = q.id
      where q.id = any(p_question_ids) and q.is_active) <> question_total then
    raise exception 'Every selected question must have a verified answer key before the test can be saved or published';
  end if;

  next_status := case when p_payload->>'status' = 'published' then 'published' else 'draft' end;

  if p_test_id is null then
    insert into public.tests(name, exam_type, duration_minutes, total_marks, status, starts_at, ends_at, created_by)
    values (
      trim(p_payload->>'name'),
      p_payload->>'examType',
      (p_payload->>'duration')::integer,
      (p_payload->>'marks')::integer,
      next_status,
      nullif(p_payload->>'startsAt', '')::timestamptz,
      nullif(p_payload->>'endsAt', '')::timestamptz,
      auth.uid()
    ) returning id into saved_id;
  else
    update public.tests set
      name = trim(p_payload->>'name'),
      exam_type = p_payload->>'examType',
      duration_minutes = (p_payload->>'duration')::integer,
      total_marks = (p_payload->>'marks')::integer,
      status = next_status,
      starts_at = nullif(p_payload->>'startsAt', '')::timestamptz,
      ends_at = nullif(p_payload->>'endsAt', '')::timestamptz
    where id = p_test_id
    returning id into saved_id;
    if saved_id is null then
      raise exception 'Test not found';
    end if;
  end if;

  delete from public.test_questions where test_id = saved_id;
  insert into public.test_questions(test_id, question_id, position)
  select saved_id, selected.question_id, selected.position
  from unnest(p_question_ids) with ordinality as selected(question_id, position);

  return saved_id;
end;
$$;

create or replace function public.admin_list_tests()
returns table (
  id uuid,
  name text,
  exam_type text,
  duration_minutes integer,
  total_marks integer,
  status text,
  question_count bigint,
  created_at timestamptz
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
      t.status, count(tq.question_id), t.created_at
    from public.tests t
    left join public.test_questions tq on tq.test_id = t.id
    group by t.id
    order by t.created_at desc;
end;
$$;

create or replace function public.student_list_published_tests()
returns table (
  id uuid,
  name text,
  exam_type text,
  duration_minutes integer,
  total_marks integer,
  question_count bigint,
  starts_at timestamptz,
  ends_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select t.id, t.name, t.exam_type, t.duration_minutes, t.total_marks,
    count(tq.question_id), t.starts_at, t.ends_at
  from public.tests t
  left join public.test_questions tq on tq.test_id = t.id
  where t.status = 'published'
    and (t.starts_at is null or t.starts_at <= now())
    and (t.ends_at is null or t.ends_at > now())
  group by t.id
  order by t.created_at desc;
$$;

create or replace function public.student_start_test(p_test_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_attempt_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.tests t
    where t.id = p_test_id and t.status = 'published'
      and (t.starts_at is null or t.starts_at <= now())
      and (t.ends_at is null or t.ends_at > now())
  ) then
    raise exception 'This test is not currently available';
  end if;
  if not exists (select 1 from public.test_questions where test_id = p_test_id) then
    raise exception 'This test has no questions';
  end if;

  insert into public.attempts(test_id, student_id)
  values (p_test_id, auth.uid())
  returning id into new_attempt_id;
  return new_attempt_id;
end;
$$;

create or replace function public.student_save_attempt_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_answer text,
  p_marked_for_review boolean default false
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  attempt_row public.attempts%rowtype;
begin
  select * into attempt_row
  from public.attempts
  where id = p_attempt_id and student_id = auth.uid()
  for update;

  if not found or attempt_row.status <> 'in_progress' then
    raise exception 'Active attempt not found';
  end if;
  if now() >= attempt_row.started_at + (
    select make_interval(mins => t.duration_minutes)
    from public.tests t where t.id = attempt_row.test_id
  ) then
    raise exception 'Test time has expired';
  end if;
  if not exists (
    select 1 from public.test_questions
    where test_id = attempt_row.test_id and question_id = p_question_id
  ) then
    raise exception 'Question does not belong to this test';
  end if;

  insert into public.attempt_answers(attempt_id, question_id, answer, marked_for_review, updated_at)
  values (p_attempt_id, p_question_id, nullif(p_answer, ''), coalesce(p_marked_for_review, false), now())
  on conflict (attempt_id, question_id) do update
    set answer = excluded.answer,
        marked_for_review = excluded.marked_for_review,
        updated_at = now();
end;
$$;

create or replace function public.student_submit_attempt(p_attempt_id uuid)
returns table (
  score numeric,
  correct_count integer,
  incorrect_count integer,
  unattempted_count integer,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = public, private
as $$
declare
  attempt_row public.attempts%rowtype;
  total_questions integer;
  correct_total integer;
  incorrect_total integer;
  unanswered_total integer;
  score_total numeric(8,2);
  earned numeric(8,2);
begin
  select * into attempt_row
  from public.attempts
  where id = p_attempt_id and student_id = auth.uid()
  for update;

  if not found then
    raise exception 'Attempt not found';
  end if;
  if attempt_row.status <> 'in_progress' then
    raise exception 'Attempt has already been submitted';
  end if;

  select count(*) into total_questions
  from public.test_questions where test_id = attempt_row.test_id;

  select
    count(*) filter (where aa.answer is not null and (
      case
        when q.question_type = 'MCQ' then
          upper(aa.answer) = upper(a.correct_answer)
          or (aa.answer ~ '^[0-3]$' and a.correct_answer ~ '^[A-D]$'
              and aa.answer::integer = ascii(upper(a.correct_answer)) - ascii('A'))
        else
          aa.answer ~ '^-?[0-9]+([.][0-9]+)?$'
          and a.correct_answer ~ '^-?[0-9]+([.][0-9]+)?$'
          and aa.answer::numeric = a.correct_answer::numeric
      end
    )),
    count(*) filter (where aa.answer is not null and not (
      case
        when q.question_type = 'MCQ' then
          upper(aa.answer) = upper(a.correct_answer)
          or (aa.answer ~ '^[0-3]$' and a.correct_answer ~ '^[A-D]$'
              and aa.answer::integer = ascii(upper(a.correct_answer)) - ascii('A'))
        else
          aa.answer ~ '^-?[0-9]+([.][0-9]+)?$'
          and a.correct_answer ~ '^-?[0-9]+([.][0-9]+)?$'
          and aa.answer::numeric = a.correct_answer::numeric
      end
    )),
    count(*) filter (where aa.answer is null)
  into correct_total, incorrect_total, unanswered_total
  from public.test_questions tq
  join public.questions q on q.id = tq.question_id
  left join private.question_answers a on a.question_id = q.id
  left join public.attempt_answers aa
    on aa.attempt_id = p_attempt_id and aa.question_id = q.id
  where tq.test_id = attempt_row.test_id;

  select coalesce(sum(
    case
      when aa.answer is null then 0
      when (
        case
          when q.question_type = 'MCQ' then
            upper(aa.answer) = upper(a.correct_answer)
            or (aa.answer ~ '^[0-3]$' and a.correct_answer ~ '^[A-D]$'
                and aa.answer::integer = ascii(upper(a.correct_answer)) - ascii('A'))
          else
            aa.answer ~ '^-?[0-9]+([.][0-9]+)?$'
            and a.correct_answer ~ '^-?[0-9]+([.][0-9]+)?$'
            and aa.answer::numeric = a.correct_answer::numeric
        end
      ) then q.marks
      else -q.negative_marks
    end
  ), 0)
  into score_total
  from public.test_questions tq
  join public.questions q on q.id = tq.question_id
  left join private.question_answers a on a.question_id = q.id
  left join public.attempt_answers aa
    on aa.attempt_id = p_attempt_id and aa.question_id = q.id
  where tq.test_id = attempt_row.test_id;

  update public.attempts set
    submitted_at = now(),
    score = score_total,
    correct_count = correct_total,
    incorrect_count = incorrect_total,
    unattempted_count = unanswered_total,
    status = 'evaluated'
  where id = p_attempt_id;

  return query select score_total, correct_total, incorrect_total,
    unanswered_total, now();
end;
$$;

revoke all on function public.admin_save_test(uuid, jsonb, uuid[]) from public;
revoke all on function public.admin_list_tests() from public;
revoke all on function public.student_list_published_tests() from public;
revoke all on function public.student_start_test(uuid) from public;
revoke all on function public.student_save_attempt_answer(uuid, uuid, text, boolean) from public;
revoke all on function public.student_submit_attempt(uuid) from public;

grant execute on function public.admin_save_test(uuid, jsonb, uuid[]) to authenticated;
grant execute on function public.admin_list_tests() to authenticated;
grant execute on function public.student_list_published_tests() to authenticated;
grant execute on function public.student_start_test(uuid) to authenticated;
grant execute on function public.student_save_attempt_answer(uuid, uuid, text, boolean) to authenticated;
grant execute on function public.student_submit_attempt(uuid) to authenticated;

-- Return only question content for the authenticated owner of an active attempt.
-- Correct answers and private answer keys are deliberately excluded.
create or replace function public.student_get_attempt_questions(p_attempt_id uuid)
returns table (
  question_id uuid,
  "position" integer,
  subject text,
  chapter text,
  question_type text,
  statement text,
  options jsonb,
  marks numeric,
  negative_marks numeric
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.attempts a
    where a.id = p_attempt_id
      and a.student_id = auth.uid()
      and a.status = 'in_progress'
      and now() < a.started_at + make_interval(mins => (
        select t.duration_minutes from public.tests t where t.id = a.test_id
      ))
  ) then
    raise exception 'Active attempt not found or time has expired';
  end if;

  return query
    select q.id, tq.position, q.subject, q.chapter, q.question_type,
      q.statement, q.options, q.marks, q.negative_marks
    from public.test_questions tq
    join public.questions q on q.id = tq.question_id
    where tq.test_id = (select a.test_id from public.attempts a where a.id = p_attempt_id)
      and q.is_active
    order by tq.position;
end;
$$;

revoke all on function public.student_get_attempt_questions(uuid) from public;
grant execute on function public.student_get_attempt_questions(uuid) to authenticated;
