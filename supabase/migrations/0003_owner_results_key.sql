-- Личная ссылка автора на результаты: секретный ключ теста, по которому
-- результаты открываются с любого устройства, без входа в аккаунт.

alter table public.quizzes add column owner_key uuid not null default gen_random_uuid();
create unique index quizzes_owner_key_idx on public.quizzes (owner_key);

-- Общий JSON ёлки автора (без правильных ответов).
create function public._tree(p_quiz uuid) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'slug', q.slug,
    'author_name', q.author_name,
    'question_ids', q.question_ids,
    'owner_key', q.owner_key,
    'attempts', coalesce((
      select json_agg(json_build_object(
        'id', a.id, 'friend_name', a.friend_name, 'score', a.score, 'created_at', a.created_at)
        order by a.created_at asc)
      from attempts a where a.quiz_id = q.id), '[]'::json))
  from quizzes q where q.id = p_quiz
$$;

create or replace function public.my_tree()
returns json
language sql stable security definer set search_path = public as $$
  select _tree(q.id) from quizzes q
  where q.owner_id = auth.uid()
  order by q.created_at desc
  limit 1
$$;

create function public.get_results(p_key uuid)
returns json
language sql stable security definer set search_path = public as $$
  select _tree(q.id) from quizzes q where q.owner_key = p_key
$$;

revoke all on function public._tree(uuid) from public, anon, authenticated;
revoke all on function public.get_results(uuid) from public;
grant execute on function public.get_results(uuid) to anon, authenticated;
