-- Reveal the answer key and explanations only after the student's attempt is evaluated.
create or replace function public.student_get_attempt_review(p_attempt_id uuid)
returns table (
  question_id uuid,
  "position" integer,
  subject text,
  chapter text,
  question_type text,
  statement text,
  options jsonb,
  marks numeric,
  negative_marks numeric,
  correct_answer text,
  student_answer text,
  is_correct boolean,
  solution text
)
language plpgsql
stable
security definer
set search_path = public, private
as $$
begin
  if auth.uid() is null or not exists (
    select 1 from public.attempts a
    where a.id = p_attempt_id and a.student_id = auth.uid()
      and a.status in ('submitted','evaluated')
  ) then
    raise exception 'Completed attempt not found';
  end if;

  return query
    select q.id, tq.position, q.subject, q.chapter, q.question_type,
      q.statement, q.options, q.marks, q.negative_marks, ak.correct_answer,
      aa.answer,
      coalesce(aa.answer is not null and (
        case
          when q.question_type = 'MCQ' then
            upper(aa.answer) = upper(ak.correct_answer)
            or (aa.answer ~ '^[0-3]$' and ak.correct_answer ~ '^[A-D]$'
              and aa.answer::integer = ascii(upper(ak.correct_answer)) - ascii('A'))
          else
            aa.answer ~ '^-?[0-9]+([.][0-9]+)?$'
            and ak.correct_answer ~ '^-?[0-9]+([.][0-9]+)?$'
            and aa.answer::numeric = ak.correct_answer::numeric
        end
      ), false),
      q.solution
    from public.attempts a
    join public.test_questions tq on tq.test_id = a.test_id
    join public.questions q on q.id = tq.question_id
    join private.question_answers ak on ak.question_id = q.id
    left join public.attempt_answers aa
      on aa.attempt_id = a.id and aa.question_id = q.id
    where a.id = p_attempt_id and a.student_id = auth.uid()
    order by tq.position;
end;
$$;

revoke all on function public.student_get_attempt_review(uuid) from public;
grant execute on function public.student_get_attempt_review(uuid) to authenticated;
