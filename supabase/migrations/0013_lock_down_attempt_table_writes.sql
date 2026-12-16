-- Lock student attempt writes to the validated SECURITY DEFINER RPC functions.
-- Direct table writes would let a student forge attempt metadata or bypass the
-- question-membership checks in student_save_attempt_answer.

drop policy if exists "Students create own attempts" on public.attempts;
drop policy if exists "Students write own in-progress answers" on public.attempt_answers;
drop policy if exists "Students update own in-progress answers" on public.attempt_answers;

-- RLS remains enabled for reads. Writes must go through the exam RPCs, which
-- validate ownership, attempt status, deadline, and question membership.
revoke insert, update, delete on public.attempts from anon, authenticated;
revoke insert, update, delete on public.attempt_answers from anon, authenticated;

-- Admin/student workflows use SECURITY DEFINER functions; callers still need
-- authenticated EXECUTE grants and the functions enforce their own role checks.
