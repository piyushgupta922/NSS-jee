-- Return only the authenticated student's own submitted attempts.
create or replace function public.student_list_attempt_history()
returns table (
  attempt_id uuid,
  test_name text,
  exam_type text,
  started_at timestamptz,
  submitted_at timestamptz,
  status text,
  score numeric,
  total_marks integer,
  correct_count integer,
  incorrect_count integer,
  unattempted_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select a.id, t.name, t.exam_type, a.started_at, a.submitted_at, a.status,
    a.score, t.total_marks, a.correct_count, a.incorrect_count, a.unattempted_count
  from public.attempts a
  join public.tests t on t.id = a.test_id
  where a.student_id = auth.uid()
    and a.status in ('submitted', 'evaluated')
  order by a.submitted_at desc nulls last, a.started_at desc
  limit 50;
$$;

revoke all on function public.student_list_attempt_history() from public;
grant execute on function public.student_list_attempt_history() to authenticated;