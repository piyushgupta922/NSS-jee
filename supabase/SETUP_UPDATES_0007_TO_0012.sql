-- Convenience bundle for an existing NSS JEE database where migrations 0001-0006 are already applied.
-- Apply this file once in Supabase SQL Editor. It contains migrations 0007 through 0012 in order.
-- The individual migration files remain the source of truth; do not run this bundle if you have custom edits to any of them.

-- ===== BEGIN 0007_admin_lifecycle_and_shared_resources.sql =====
-- Admin test lifecycle and shared study resources.
create or replace function public.admin_get_test_for_edit(p_test_id uuid)
returns table (
  id uuid, name text, exam_type text, duration_minutes integer,
  total_marks integer, status text, question_ids uuid[], attempt_count bigint
)
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return query
    select t.id, t.name, t.exam_type, t.duration_minutes, t.total_marks, t.status,
      coalesce(array_agg(tq.question_id order by tq.position) filter (where tq.question_id is not null), '{}'::uuid[]),
      (select count(*) from public.attempts a where a.test_id = t.id)
    from public.tests t left join public.test_questions tq on tq.test_id = t.id
    where t.id = p_test_id group by t.id;
end;
$$;

create or replace function public.admin_delete_test(p_test_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if exists (select 1 from public.attempts where test_id = p_test_id) then
    raise exception 'This test has student attempts. Close it instead of deleting it.';
  end if;
  delete from public.test_questions where test_id = p_test_id;
  delete from public.tests where id = p_test_id;
  if not found then raise exception 'Test not found'; end if;
end;
$$;

create or replace function public.admin_set_test_status(p_test_id uuid, p_status text)
returns void language plpgsql security definer set search_path = public, private
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_status is null or p_status not in ('draft','published','closed') then raise exception 'Invalid test status'; end if;
  if p_status = 'published' and not exists (select 1 from public.test_questions where test_id = p_test_id) then
    raise exception 'Add at least one question before publishing';
  end if;
  if p_status = 'published' and exists (
    select 1 from public.test_questions tq
    left join private.question_answers a on a.question_id = tq.question_id
    where tq.test_id = p_test_id and a.question_id is null
  ) then raise exception 'Every question must have an answer key before publishing'; end if;
  update public.tests set status = p_status where id = p_test_id;
  if not found then raise exception 'Test not found'; end if;
end;
$$;

-- Prevent changing the contents or marking scheme of a test after students have attempted it.
create or replace function public.guard_test_changes_after_attempts()
returns trigger language plpgsql set search_path = public
as $$
begin
  if exists (select 1 from public.attempts where test_id = coalesce(new.id, old.id))
    and (new.name is distinct from old.name
      or new.exam_type is distinct from old.exam_type
      or new.duration_minutes is distinct from old.duration_minutes
      or new.total_marks is distinct from old.total_marks
      or new.starts_at is distinct from old.starts_at
      or new.ends_at is distinct from old.ends_at) then
    raise exception 'A test with student attempts cannot have its content or settings edited. Close it instead.';
  end if;
  return new;
end;
$$;
drop trigger if exists protect_test_after_attempts on public.tests;
create trigger protect_test_after_attempts before update on public.tests
for each row execute function public.guard_test_changes_after_attempts();

create or replace function public.guard_test_questions_after_attempts()
returns trigger language plpgsql set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if exists (select 1 from public.attempts where test_id = new.test_id) then
      raise exception 'Questions cannot be changed after students have attempted this test. Close it instead.';
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    if exists (select 1 from public.attempts where test_id = old.test_id) then
      raise exception 'Questions cannot be changed after students have attempted this test. Close it instead.';
    end if;
    return old;
  else
    if exists (select 1 from public.attempts where test_id in (old.test_id,new.test_id)) then
      raise exception 'Questions cannot be changed after students have attempted this test. Close it instead.';
    end if;
    return new;
  end if;
end;
$$;
drop trigger if exists protect_test_questions_after_attempts on public.test_questions;
create trigger protect_test_questions_after_attempts before insert or update or delete on public.test_questions
for each row execute function public.guard_test_questions_after_attempts();

create or replace function public.admin_list_resources()
returns table (id uuid, subject text, chapter text, title text, url text, is_published boolean, created_at timestamptz)
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  return query select r.id,r.subject,r.chapter,r.title,r.url,r.is_published,r.created_at
    from public.resources r order by r.subject,r.chapter,r.created_at desc;
end;
$$;

create or replace function public.admin_save_resource(p_resource_id uuid, p_payload jsonb)
returns uuid language plpgsql security definer set search_path = public
as $$
declare saved_id uuid;
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  if p_payload is null or p_payload->>'subject' not in ('Physics','Chemistry','Mathematics')
    or coalesce(trim(p_payload->>'chapter'),'') = ''
    or coalesce(trim(p_payload->>'title'),'') = ''
    or coalesce(p_payload->>'url','') !~ '^https?://' then
    raise exception 'Enter a valid subject, chapter, title and HTTP(S) resource URL';
  end if;
  if p_resource_id is null then
    insert into public.resources(subject,chapter,title,url,is_published,created_by)
    values (p_payload->>'subject',trim(p_payload->>'chapter'),trim(p_payload->>'title'),
      p_payload->>'url',coalesce((p_payload->>'isPublished')::boolean,true),auth.uid())
    returning id into saved_id;
  else
    update public.resources set subject=p_payload->>'subject', chapter=trim(p_payload->>'chapter'),
      title=trim(p_payload->>'title'), url=p_payload->>'url',
      is_published=coalesce((p_payload->>'isPublished')::boolean,true)
    where id=p_resource_id returning id into saved_id;
    if saved_id is null then raise exception 'Resource not found'; end if;
  end if;
  return saved_id;
end;
$$;

create or replace function public.admin_delete_resource(p_resource_id uuid)
returns void language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'Administrator access required' using errcode = '42501'; end if;
  delete from public.resources where id=p_resource_id;
end;
$$;

create or replace function public.student_list_published_resources()
returns table (id uuid, subject text, chapter text, title text, url text)
language sql stable security definer set search_path = public
as $$
  select r.id,r.subject,r.chapter,r.title,r.url from public.resources r
  where r.is_published order by r.subject,r.chapter,r.title;
$$;

revoke all on function public.admin_get_test_for_edit(uuid) from public;
revoke all on function public.admin_delete_test(uuid) from public;
revoke all on function public.admin_set_test_status(uuid,text) from public;
revoke all on function public.admin_list_resources() from public;
revoke all on function public.admin_save_resource(uuid,jsonb) from public;
revoke all on function public.admin_delete_resource(uuid) from public;
revoke all on function public.student_list_published_resources() from public;
grant execute on function public.admin_get_test_for_edit(uuid) to authenticated;
grant execute on function public.admin_delete_test(uuid) to authenticated;
grant execute on function public.admin_set_test_status(uuid,text) to authenticated;
grant execute on function public.admin_list_resources() to authenticated;
grant execute on function public.admin_save_resource(uuid,jsonb) to authenticated;
grant execute on function public.admin_delete_resource(uuid) to authenticated;
grant execute on function public.student_list_published_resources() to authenticated;


-- Preserve historical scoring: once a question has been attempted, its statement,
-- options and answer key cannot be changed or removed.
create or replace function public.guard_question_changes_after_attempts()
returns trigger language plpgsql set search_path = public
as $$
declare new_question uuid; old_question uuid;
begin
  if tg_table_schema = 'private' then
    if tg_op <> 'DELETE' then new_question := (to_jsonb(new)->>'question_id')::uuid; end if;
    if tg_op <> 'INSERT' then old_question := (to_jsonb(old)->>'question_id')::uuid; end if;
  else
    if tg_op <> 'DELETE' then new_question := (to_jsonb(new)->>'id')::uuid; end if;
    if tg_op <> 'INSERT' then old_question := (to_jsonb(old)->>'id')::uuid; end if;
  end if;
  if exists (
    select 1 from public.test_questions tq
    join public.attempts a on a.test_id = tq.test_id
    where tq.question_id = new_question or tq.question_id = old_question
  ) then
    raise exception 'This question belongs to a test with student attempts. Its content and answer key are locked to preserve historical scoring.';
  end if;
  if tg_op = 'DELETE' then return old; else return new; end if;
end;
$$;
drop trigger if exists protect_question_after_attempts on public.questions;
create trigger protect_question_after_attempts before update or delete on public.questions
for each row execute function public.guard_question_changes_after_attempts();
drop trigger if exists protect_answer_key_after_attempts on private.question_answers;
create trigger protect_answer_key_after_attempts before insert or update or delete on private.question_answers
for each row execute function public.guard_question_changes_after_attempts();

-- ===== END 0007_admin_lifecycle_and_shared_resources.sql =====

-- ===== BEGIN 0008_student_attempt_review.sql =====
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

-- ===== END 0008_student_attempt_review.sql =====

-- ===== BEGIN 0009_single_active_attempt.sql =====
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

-- ===== END 0009_single_active_attempt.sql =====

-- ===== BEGIN 0010_test_integrity_and_attempt_counts.sql =====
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

-- ===== END 0010_test_integrity_and_attempt_counts.sql =====

-- ===== BEGIN 0011_safe_question_deletion.sql =====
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

-- ===== END 0011_safe_question_deletion.sql =====

-- ===== BEGIN 0012_freeze_published_question_content.sql =====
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


-- ===== END 0012_freeze_published_question_content.sql =====


-- ===== BEGIN 0013_lock_down_attempt_table_writes.sql =====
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

-- ===== END 0013_lock_down_attempt_table_writes.sql =====
