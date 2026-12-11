begin;
select * from no_plan();

create temp table ctx(slug text, slug2 text);
grant all on ctx to public;

-- helpers: act as a given user / as nobody
create function pg_temp.as_user(uid text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  set local role authenticated;
end $$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
end $$;

-- ---- create_quiz ----
select pg_temp.as_anon();
select throws_ok(
  $$select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0,1}')$$,
  'P0001', 'not_authenticated', 'create_quiz needs a session');

select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into ctx(slug) select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0,1}');
select is((select length(slug) from ctx), 8, 'slug has 8 chars');
select matches((select slug from ctx), '^[a-z0-9]{8}$', 'slug alphabet');

select throws_ok($$select create_quiz('', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_name', 'empty author name');
select throws_ok($$select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9,9}', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_questions', 'duplicate question ids');
select throws_ok($$select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9}', '{0,1,2,3,0,1,2,3,0}')$$, 'P0001', 'invalid_questions', 'only 9 questions');
select throws_ok($$select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0,4}')$$, 'P0001', 'invalid_answers', 'answer out of range');
select throws_ok($$select create_quiz('Аня', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0}')$$, 'P0001', 'invalid_answers', 'answers length mismatch');

-- ---- secrecy of correct answers ----
select throws_ok($$select * from quiz_answers$$, '42501', null, 'owner cannot read quiz_answers directly');
select pg_temp.as_anon();
select throws_ok($$select * from quiz_answers$$, '42501', null, 'anon cannot read quiz_answers');
select throws_ok($$select * from quizzes$$, '42501', null, 'anon cannot read quizzes directly');
select throws_ok($$select * from attempts$$, '42501', null, 'anon cannot read attempts directly');

-- ---- get_quiz ----
select is((select author_name from get_quiz((select slug from ctx))), 'Аня', 'get_quiz returns author name');
select is((select question_ids from get_quiz((select slug from ctx))), '{1,2,3,4,5,6,7,8,9,10}'::int[], 'get_quiz returns question ids');
select doesnt_match((select row_to_json(g)::text from get_quiz((select slug from ctx)) g), 'answers', 'get_quiz exposes no answers');
select is((select count(*)::int from get_quiz('nosuchslug')), 0, 'get_quiz unknown slug returns no rows');

-- ---- submit_attempt: scoring ----
select is((submit_attempt((select slug from ctx), 'Боря', '10000000-0000-0000-0000-000000000001', '{0,1,2,3,0,1,2,3,0,1}')->>'score')::int, 10, 'all right = 10');
select is((submit_attempt((select slug from ctx), 'Вика', '10000000-0000-0000-0000-000000000002', '{3,3,3,2,1,0,1,0,3,2}')->>'score')::int, 0, 'all wrong = 0');
select is((submit_attempt((select slug from ctx), 'Гена', '10000000-0000-0000-0000-000000000003', '{0,1,2,3,0,1,2,0,3,3}')->>'score')::int, 7, '7 right = 7');

-- ---- submit_attempt: validation ----
select throws_ok($$select submit_attempt((select slug from ctx), 'Дима', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0}')$$, 'P0001', 'invalid_guesses', '9 guesses');
select throws_ok($$select submit_attempt((select slug from ctx), 'Дима', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1,2}')$$, 'P0001', 'invalid_guesses', '11 guesses');
select throws_ok($$select submit_attempt((select slug from ctx), 'Дима', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,4}')$$, 'P0001', 'invalid_guesses', 'guess = 4');
select throws_ok($$select submit_attempt((select slug from ctx), 'Дима', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,-1}')$$, 'P0001', 'invalid_guesses', 'guess = -1');
select throws_ok($$select submit_attempt((select slug from ctx), '', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_name', 'empty friend name');
select throws_ok($$select submit_attempt((select slug from ctx), '    ', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_name', 'whitespace-only name');
select throws_ok($$select submit_attempt((select slug from ctx), repeat('я', 31), '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_name', '31-char name');
select throws_ok($$select submit_attempt('nosuchslug', 'Дима', '10000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'quiz_not_found', 'unknown slug');
select throws_ok($$select submit_attempt((select slug from ctx), 'Боря', '10000000-0000-0000-0000-000000000001', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'already_attempted', 'same client_key twice');
select lives_ok($$select submit_attempt((select slug from ctx), '<script>alert(1)</script>', '10000000-0000-0000-0000-000000000005', '{0,1,2,3,0,1,2,3,0,1}')$$, 'html-looking name is accepted as plain text');
select is(
  (select count(*)::int from jsonb_array_elements(get_leaderboard((select slug from ctx))::jsonb) e where e->>'friend_name' = '<script>alert(1)</script>'),
  1, 'html-looking name stored verbatim');

-- ---- leaderboard / own quiz / my_tree ----
select is((get_leaderboard((select slug from ctx))::jsonb->0->>'score')::int, 10, 'leaderboard sorted desc: first is top score');
select is(jsonb_array_length(get_leaderboard((select slug from ctx))::jsonb), 4, 'leaderboard has 4 rows');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select throws_ok($$select submit_attempt((select slug from ctx), 'Аня', '10000000-0000-0000-0000-000000000009', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'own_quiz', 'owner cannot answer own quiz');
select is(jsonb_array_length((my_tree()::jsonb)->'attempts'), 4, 'my_tree shows attempts to owner');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select ok(my_tree() is null, 'my_tree is null for user without quiz');

-- ---- rate limit ----
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into ctx(slug2) select create_quiz('Аня2', '{11,12,13,14,15,16,17,18,19,20}', '{0,1,2,3,0,1,2,3,0,1}');
reset role;
insert into attempts(quiz_id, friend_name, score, client_key)
  select q.id, 'бот'||g, 0, gen_random_uuid() from quizzes q, generate_series(1,20) g where q.slug = (select max(slug2) from ctx);
select pg_temp.as_anon();
select throws_ok($$select submit_attempt((select max(slug2) from ctx), 'Лишний', '10000000-0000-0000-0000-000000000077', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'rate_limited', '21st attempt within a minute');

-- ---- quiz lengths: 10 / 15 / 20 ----
create temp table ctx2(slug15 text, slug20 text);
grant all on ctx2 to public;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c3');
insert into ctx2(slug15) select create_quiz('Лена', '{21,22,23,24,25,26,27,28,29,30,31,32,33,34,35}', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2}');
select ok((select slug15 from ctx2) is not null, '15-question quiz is created');
select is(cardinality((select question_ids from get_quiz((select slug15 from ctx2)))), 15, 'get_quiz returns 15 ids');
select lives_ok(
  $$select create_quiz('Лена', '{41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60}', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3,0,1,2,3}')$$,
  '20-question quiz is created');
select throws_ok($$select create_quiz('Лена', '{1,2,3,4,5,6,7,8,9,10,11,12}', '{0,1,2,3,0,1,2,3,0,1,2,3}')$$, 'P0001', 'invalid_questions', '12 questions is not an allowed size');
select throws_ok($$select create_quiz('Лена', '{1,2,3,4,5,6,7,8,9,10,11,12,13,14,15}', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_answers', '15 questions need 15 answers');
select throws_ok($$select create_quiz('Лена', '{1,2,3,4,5,6,7,8,9,10}', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2}')$$, 'P0001', 'invalid_answers', '10 questions need 10 answers');
select throws_ok($$select create_quiz('Лена', '{1,2,3,4,5,6,7,8,9,10,11,12,13,14,14}', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2}')$$, 'P0001', 'invalid_questions', 'duplicate ids in 15 questions');
select pg_temp.as_anon();
select is((submit_attempt((select slug15 from ctx2), 'Ира', '20000000-0000-0000-0000-000000000001', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2}')->>'score')::int, 15, '15 right of 15');
select is((submit_attempt((select slug15 from ctx2), 'Оля', '20000000-0000-0000-0000-000000000002', '{0,1,2,3,0,1,2,3,0,1,2,3,0,0,0}')->>'score')::int, 13, '13 right of 15');
select throws_ok($$select submit_attempt((select slug15 from ctx2), 'Паша', '20000000-0000-0000-0000-000000000003', '{0,1,2,3,0,1,2,3,0,1}')$$, 'P0001', 'invalid_guesses', '10 guesses for a 15-question quiz');
select throws_ok($$select submit_attempt((select slug from ctx where slug is not null), 'Паша', '20000000-0000-0000-0000-000000000004', '{0,1,2,3,0,1,2,3,0,1,2,3,0,1,2}')$$, 'P0001', 'invalid_guesses', '15 guesses for a 10-question quiz');

-- ---- owner results by secret key (any device) ----
create temp table ctx3(k uuid);
grant all on ctx3 to public;
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select ok((my_tree()::jsonb->>'owner_key') is not null, 'my_tree exposes owner_key to the owner');
reset role;
insert into ctx3(k) select owner_key from quizzes where slug = (select slug from ctx where slug is not null);
select pg_temp.as_anon();
select is((get_results((select k from ctx3))::jsonb->>'slug'), (select slug from ctx where slug is not null), 'anon opens results by owner key');
select is(jsonb_array_length(get_results((select k from ctx3))::jsonb->'attempts'), 4, 'results include all attempts');
select ok(get_results(gen_random_uuid()) is null, 'unknown key gives null');
select ok(not ((get_results((select k from ctx3))::jsonb) ? 'answers'), 'results never expose correct answers');
select throws_ok($$select owner_key from quizzes$$, '42501', null, 'owner_key is not readable directly');

-- ---- stats ----
select ok(stats() >= 6, 'stats counts quizzes and attempts');

select * from finish();
rollback;
