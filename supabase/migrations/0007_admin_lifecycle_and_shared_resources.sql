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
