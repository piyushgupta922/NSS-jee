-- Prevent multiple simultaneous in-progress attempts for one student.
-- A row lock on the student's profile serializes concurrent start requests.
create or replace function public.student_start_test(p_test_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_attempt_id uuid;
  active_attempt_id uuid;
  active_test_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in required' using errcode = '28000';
  end if;

  perform 1 from public.profiles where id = auth.uid() for update;

  select a.id, a.test_id
    into active_attempt_id, active_test_id
  from public.attempts a
  where a.student_id = auth.uid() and a.status = 'in_progress'
  order by a.started_at desc
  limit 1;

  if active_attempt_id is not null then
    if active_test_id = p_test_id then
      return active_attempt_id;
    end if;
    raise exception 'You already have an unfinished test. Resume or submit it before starting another test.';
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

revoke all on function public.student_start_test(uuid) from public;
grant execute on function public.student_start_test(uuid) to authenticated;
