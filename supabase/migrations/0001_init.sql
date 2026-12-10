-- Новогодний тест: схема, закрытый доступ к таблицам, RPC.
-- Клиент ходит ТОЛЬКО через функции ниже; прямого доступа к таблицам нет.

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  owner_id uuid not null,
  author_name text not null,
  question_ids int[] not null,
  created_at timestamptz not null default now()
);
create index quizzes_owner_idx on public.quizzes (owner_id, created_at desc);

create table public.quiz_answers (
  quiz_id uuid primary key references public.quizzes (id) on delete cascade,
  answers int[] not null
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.quizzes (id) on delete cascade,
  friend_name text not null,
  score int not null,
  client_key uuid not null,
  created_at timestamptz not null default now(),
  unique (quiz_id, client_key)
);
create index attempts_quiz_idx on public.attempts (quiz_id, created_at desc);

alter table public.quizzes enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.attempts enable row level security;

-- Политик нет, а права на таблицы отзываем явно: прямой select даёт 42501.
revoke all on public.quizzes, public.quiz_answers, public.attempts from anon, authenticated;

-- ---------- helpers ----------

create function public._valid_name(p text) returns boolean
language sql immutable as $$
  select p is not null and char_length(btrim(p)) between 1 and 30
$$;

create function public._valid_choices(p int[]) returns boolean
language sql immutable as $$
  select p is not null
     and cardinality(p) = 10
     and array_ndims(p) = 1
     and not exists (select 1 from unnest(p) v where v is null or v < 0 or v > 3)
$$;

create function public._leaderboard(p_quiz uuid) returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('friend_name', friend_name, 'score', score)
                           order by score desc, created_at asc), '[]'::json)
  from attempts where quiz_id = p_quiz
$$;

-- ---------- RPC ----------

create function public.create_quiz(p_author_name text, p_question_ids int[], p_answers int[])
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
     or cardinality(p_question_ids) <> 10
     or array_ndims(p_question_ids) <> 1
     or exists (select 1 from unnest(p_question_ids) v where v is null or v < 1)
     or (select count(distinct v) from unnest(p_question_ids) v) <> 10 then
    raise exception 'invalid_questions';
  end if;
  if not _valid_choices(p_answers) then raise exception 'invalid_answers'; end if;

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

create function public.get_quiz(p_slug text)
returns table (author_name text, question_ids int[])
language sql stable security definer set search_path = public as $$
  select q.author_name, q.question_ids from quizzes q where q.slug = p_slug
$$;

create function public.submit_attempt(p_slug text, p_friend_name text, p_client_key uuid, p_guesses int[])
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

create function public.get_leaderboard(p_slug text)
returns json
language sql stable security definer set search_path = public as $$
  select _leaderboard(q.id) from quizzes q where q.slug = p_slug
$$;

create function public.my_tree()
returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'slug', q.slug,
    'author_name', q.author_name,
    'question_ids', q.question_ids,
    'attempts', coalesce((
      select json_agg(json_build_object(
        'id', a.id, 'friend_name', a.friend_name, 'score', a.score, 'created_at', a.created_at)
        order by a.created_at asc)
      from attempts a where a.quiz_id = q.id), '[]'::json))
  from quizzes q
  where q.owner_id = auth.uid()
  order by q.created_at desc
  limit 1
$$;

create function public.stats()
returns bigint
language sql stable security definer set search_path = public as $$
  select (select count(*) from quizzes) + (select count(*) from attempts)
$$;

-- Внутренние помощники не публикуем; публичные функции доступны anon и authenticated.
revoke all on function public._valid_name(text), public._valid_choices(int[]), public._leaderboard(uuid) from public, anon, authenticated;
revoke all on function public.create_quiz(text, int[], int[]),
                       public.get_quiz(text),
                       public.submit_attempt(text, text, uuid, int[]),
                       public.get_leaderboard(text),
                       public.my_tree(),
                       public.stats() from public;
grant execute on function public.create_quiz(text, int[], int[]),
                          public.get_quiz(text),
                          public.submit_attempt(text, text, uuid, int[]),
                          public.get_leaderboard(text),
                          public.my_tree(),
                          public.stats() to anon, authenticated;
