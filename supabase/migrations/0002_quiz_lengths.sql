-- Длина теста на выбор автора: 10 (знакомые), 15 (друзья) или 20 (лучшие друзья) вопросов.
-- Число ответов автора всегда равно числу вопросов; догадки друга сверяются с длиной конкретного теста.

create or replace function public._valid_choices(p int[]) returns boolean
language sql immutable as $$
  select p is not null
     and cardinality(p) in (10, 15, 20)
     and array_ndims(p) = 1
     and not exists (select 1 from unnest(p) v where v is null or v < 0 or v > 3)
$$;

create or replace function public.create_quiz(p_author_name text, p_question_ids int[], p_answers int[])
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_slug text;
  v_id uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not _valid_name(p_author_name) then raise exception 'invalid_name'; end if;
  if p_question_ids is null
     or cardinality(p_question_ids) not in (10, 15, 20)
     or array_ndims(p_question_ids) <> 1
     or exists (select 1 from unnest(p_question_ids) v where v is null or v < 1)
     or (select count(distinct v) from unnest(p_question_ids) v) <> cardinality(p_question_ids) then
    raise exception 'invalid_questions';
  end if;
  if not _valid_choices(p_answers) or cardinality(p_answers) <> cardinality(p_question_ids) then
    raise exception 'invalid_answers';
  end if;

  loop
    v_slug := (select string_agg(substr('abcdefghijklmnopqrstuvwxyz0123456789', 1 + floor(random() * 36)::int, 1), '')
               from generate_series(1, 8));
    exit when not exists (select 1 from quizzes where slug = v_slug);
  end loop;

  insert into quizzes (slug, owner_id, author_name, question_ids)
  values (v_slug, v_uid, btrim(p_author_name), p_question_ids)
  returning id into v_id;
  insert into quiz_answers (quiz_id, answers) values (v_id, p_answers);
  return v_slug;
end $$;

create or replace function public.submit_attempt(p_slug text, p_friend_name text, p_client_key uuid, p_guesses int[])
returns json
language plpgsql security definer set search_path = public as $$
declare
  v_quiz quizzes%rowtype;
  v_answers int[];
  v_score int;
begin
  if not _valid_name(p_friend_name) then raise exception 'invalid_name'; end if;
  if not _valid_choices(p_guesses) then raise exception 'invalid_guesses'; end if;
  if p_client_key is null then raise exception 'invalid_guesses'; end if;

  select * into v_quiz from quizzes where slug = p_slug;
  if not found then raise exception 'quiz_not_found'; end if;
  if cardinality(p_guesses) <> cardinality(v_quiz.question_ids) then raise exception 'invalid_guesses'; end if;
  if v_quiz.owner_id = auth.uid() then raise exception 'own_quiz'; end if;
  if exists (select 1 from attempts where quiz_id = v_quiz.id and client_key = p_client_key) then
    raise exception 'already_attempted';
  end if;
  if (select count(*) from attempts
      where quiz_id = v_quiz.id and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'rate_limited';
  end if;

  select answers into v_answers from quiz_answers where quiz_id = v_quiz.id;
  select count(*)::int into v_score
  from generate_subscripts(v_answers, 1) i
  where v_answers[i] = p_guesses[i];

  insert into attempts (quiz_id, friend_name, score, client_key)
  values (v_quiz.id, btrim(p_friend_name), v_score, p_client_key);

  return json_build_object('score', v_score, 'leaderboard', _leaderboard(v_quiz.id));
end $$;
