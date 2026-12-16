-- Resume the most recent in-progress attempt, including expired attempts awaiting submission.
create or replace function public.student_get_active_attempt()
returns table (
  attempt_id uuid,
  test_id uuid,
  test_name text,
  exam_type text,
  duration_minutes integer,
  total_marks integer,
  started_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, t.id, t.name, t.exam_type, t.duration_minutes, t.total_marks, a.started_at
  from public.attempts a
  join public.tests t on t.id = a.test_id
  where a.student_id = auth.uid()
    and a.status = 'in_progress'
  order by a.started_at desc
  limit 1;
$$;

create or replace function public.student_get_attempt_answers(p_attempt_id uuid)
returns table (
  question_id uuid,
  answer text,
  marked_for_review boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.attempts a
    join public.tests t on t.id = a.test_id
    where a.id = p_attempt_id
      and a.student_id = auth.uid()
      and a.status = 'in_progress'
  ) then
    raise exception 'Active attempt not found';
  end if;

  return query
    select aa.question_id, aa.answer, aa.marked_for_review
    from public.attempt_answers aa
    where aa.attempt_id = p_attempt_id;
end;
$$;

revoke all on function public.student_get_active_attempt() from public;
revoke all on function public.student_get_attempt_answers(uuid) from public;
grant execute on function public.student_get_active_attempt() to authenticated;
grant execute on function public.student_get_attempt_answers(uuid) to authenticated;

-- Allow an expired in-progress attempt to be loaded so the client can submit it
-- automatically. Answer writes remain blocked after the server-side deadline.
create or replace function public.student_get_attempt_questions(p_attempt_id uuid)
returns table (
  question_id uuid,
  question_position integer,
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
  ) then
    raise exception 'Active attempt not found';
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
