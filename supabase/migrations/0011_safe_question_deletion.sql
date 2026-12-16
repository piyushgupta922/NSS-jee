-- Delete questions safely: detach from drafts, but preserve published papers and attempts.
create or replace function public.admin_delete_question(p_question_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if not exists (select 1 from public.questions where id = p_question_id) then
    raise exception 'Question not found';
  end if;

  if exists (
    select 1 from public.test_questions tq
    join public.tests t on t.id = tq.test_id
    where tq.question_id = p_question_id and t.status = 'published'
  ) then
    raise exception 'This question belongs to a published test. Close the test before deleting the question.';
  end if;

  if exists (
    select 1 from public.test_questions tq
    join public.attempts a on a.test_id = tq.test_id
    where tq.question_id = p_question_id
  ) then
    raise exception 'This question has student attempt history and cannot be deleted.';
  end if;

  delete from public.test_questions where question_id = p_question_id;
  delete from public.questions where id = p_question_id;
end;
$$;

revoke all on function public.admin_delete_question(uuid) from public;
grant execute on function public.admin_delete_question(uuid) to authenticated;
