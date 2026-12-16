-- Correct decimal answer validation for databases that already applied migration 0003.
-- The character class [.] matches a literal decimal point without backslash escaping.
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

