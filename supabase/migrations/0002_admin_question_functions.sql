-- Secure admin-only question writes.
-- The answer key stays in the private schema and is never returned to students.

create or replace function public.admin_save_question(
  p_question_id uuid,
  p_payload jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, private
as $$
declare
  saved_id uuid;
  answer_value text;
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if coalesce(trim(p_payload->>'statement'), '') = '' then
    raise exception 'Question statement is required';
  end if;
  if coalesce(trim(p_payload->>'chapter'), '') = '' then
    raise exception 'Question chapter is required';
  end if;

  answer_value := nullif(trim(p_payload->>'correctAnswer'), '');
  if answer_value is null then
    raise exception 'Correct answer is required';
  end if;

  if p_question_id is null then
    insert into public.questions (
      subject, chapter, topic, difficulty, question_type, statement,
      options, marks, negative_marks, solution, image_url, created_by
    ) values (
      p_payload->>'subject',
      p_payload->>'chapter',
      nullif(p_payload->>'topic', ''),
      coalesce(p_payload->>'difficulty', 'Medium'),
      coalesce(p_payload->>'type', 'MCQ'),
      p_payload->>'statement',
      coalesce(p_payload->'options', '[]'::jsonb),
      coalesce((p_payload->>'marks')::numeric, 4),
      coalesce((p_payload->>'negativeMarks')::numeric, 1),
      nullif(p_payload->>'solution', ''),
      nullif(p_payload->>'imageUrl', ''),
      auth.uid()
    )
    returning id into saved_id;
  else
    update public.questions set
      subject = p_payload->>'subject',
      chapter = p_payload->>'chapter',
      topic = nullif(p_payload->>'topic', ''),
      difficulty = coalesce(p_payload->>'difficulty', 'Medium'),
      question_type = coalesce(p_payload->>'type', 'MCQ'),
      statement = p_payload->>'statement',
      options = coalesce(p_payload->'options', '[]'::jsonb),
      marks = coalesce((p_payload->>'marks')::numeric, 4),
      negative_marks = coalesce((p_payload->>'negativeMarks')::numeric, 1),
      solution = nullif(p_payload->>'solution', ''),
      image_url = nullif(p_payload->>'imageUrl', '')
    where id = p_question_id
    returning id into saved_id;

    if saved_id is null then
      raise exception 'Question not found';
    end if;
  end if;

  insert into private.question_answers (question_id, correct_answer, updated_at)
  values (saved_id, answer_value, now())
  on conflict (question_id) do update
    set correct_answer = excluded.correct_answer, updated_at = now();

  return saved_id;
end;
$$;

create or replace function public.admin_delete_question(p_question_id uuid)
returns void
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  delete from public.questions where id = p_question_id;
end;
$$;

revoke all on function public.admin_save_question(uuid, jsonb) from public;
revoke all on function public.admin_delete_question(uuid) from public;
grant execute on function public.admin_save_question(uuid, jsonb) to authenticated;
grant execute on function public.admin_delete_question(uuid) to authenticated;

create or replace function public.admin_list_questions()
returns table (
  id uuid,
  subject text,
  chapter text,
  topic text,
  difficulty text,
  type text,
  statement text,
  options jsonb,
  correct_answer text,
  marks numeric,
  negative_marks numeric,
  solution text,
  image_url text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, private
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return query
    select q.id, q.subject, q.chapter, q.topic, q.difficulty,
      q.question_type, q.statement, q.options, a.correct_answer,
      q.marks, q.negative_marks, q.solution, q.image_url, q.created_at
    from public.questions q
    left join private.question_answers a on a.question_id = q.id
    order by q.created_at desc;
end;
$$;

revoke all on function public.admin_list_questions() from public;
grant execute on function public.admin_list_questions() to authenticated;
