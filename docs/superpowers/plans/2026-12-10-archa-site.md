# Новогодний тест «Насколько ты меня знаешь» — план реализации

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Публичный русскоязычный новогодний тест: автор отвечает на 10 вопросов из пула в 45, друзья угадывают его ответы по ссылке, на ёлке автора появляются игрушки с баллами и рейтинг.

**Architecture:** Статичный SPA (Vite + React + TS) ходит в Supabase только через RPC-функции Postgres. Правильные ответы лежат в закрытой таблице, балл считает сервер. Автор опознаётся анонимным входом Supabase, друг — случайным UUID в `localStorage`.

**Tech Stack:** Vite, React 18, TypeScript, react-router-dom, @supabase/supabase-js, Vitest + Testing Library, Supabase CLI (локальный стек в Docker, pgTAP для тестов БД).

**Spec:** `docs/superpowers/specs/2026-12-10-archa-site-design.md`

## Global Constraints

- Пул вопросов: ровно **45** вопросов (допустимо 40–50), у каждого стабильный числовой `id`, ровно **4** варианта ответа. `id` не меняются и не переиспользуются.
- В тесте ровно **10** вопросов, выбранных случайно без повторов; набор и порядок хранятся в `quizzes.question_ids` и одинаковы для всех друзей.
- Имя автора и друга: после `trim` длина от 1 до **30** символов.
- Правильные ответы (`quiz_answers`) недоступны клиенту ни напрямую, ни через RPC; балл считается только на сервере.
- Одна попытка на пару `(quiz_id, client_key)`.
- Весь интерфейс на русском, новогоднее оформление, без UI-библиотек.
- Ключи Supabase только в `.env` (в `.gitignore`), в репозитории лишь `.env.example`.
- Только локальные коммиты. Пуш на GitHub только в окна 08:00, 15:00, 22:00 и только по явной просьбе пользователя.

## Review Focus

- Друг присылает не 10 догадок, а 9 или 11, либо значение вне 0–3: сервер отказывает (`invalid_guesses`), счёт не записывается.
- Несуществующий или битый `slug`: страница теста показывает понятное «такой ёлки нет», а не белый экран.
- Друг открывает ссылку повторно (тот же браузер): видит рейтинг и сообщение «ты уже проходил», а не ошибку.
- Автор открывает свою же публичную ссылку: попытка не засчитывается (`own_quiz`), показывается переход на `/me`.
- Имя вида `<script>alert(1)</script>`, эмодзи, пробелы по краям, имя из одних пробелов: хранится как текст, отображается экранированным, пустое после `trim` отклоняется.
- `/me` открыт в браузере без созданной ёлки: предложение «Нарядить ёлку», а не ошибка.
- Игрушек очень много (60+) на одной ёлке: все помещаются в контур и не накладываются друг на друга.

---

## File Structure

```
package.json, vite.config.ts, tsconfig.json, index.html, .gitignore, .env.example, README.md
src/main.tsx                 точка входа, роутер
src/App.tsx                  маршруты /, /create, /t/:slug, /me
src/questions.ts             пул из 45 вопросов + pickQuestionIds, replaceQuestionId
src/api.ts                   обёртки над Supabase (RPC) и getClientKey
src/supabase.ts              createClient из VITE_* переменных
src/treeLayout.ts            ornamentPositions(count)
src/components/Tree.tsx      SVG-ёлка с игрушками
src/components/Leaderboard.tsx
src/components/QuestionCard.tsx   один вопрос с 4 кнопками
src/pages/Home.tsx, Create.tsx, Quiz.tsx, MyTree.tsx
src/styles.css
supabase/config.toml, supabase/migrations/0001_init.sql
supabase/tests/quiz.test.sql      pgTAP
src/**/*.test.ts(x)               Vitest
```

---

### Task 1: Каркас проекта

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `.gitignore`, `.env.example`, `src/main.tsx`, `src/App.tsx`, `src/styles.css`, `src/smoke.test.tsx`
- Modify: —

**Interfaces:**
- Produces: рабочие команды `npm run dev`, `npm test` (Vitest, окружение jsdom), `npm run build`; `App` с `react-router-dom` и четырьмя маршрутами-заглушками `/`, `/create`, `/t/:slug`, `/me`.

- [ ] **Step 1:** `git init` в `~/projects/archa-site`; создать Vite-проект React+TS в этой папке (не затирая `docs/`), добавить зависимости `react-router-dom`, `@supabase/supabase-js`, dev: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`.
- [ ] **Step 2:** Написать падающий тест `src/smoke.test.tsx`: `renders home route` — рендер `<App />` в `MemoryRouter` с путём `/` находит текст «Нарядить ёлку».
- [ ] **Step 3:** Запустить `npx vitest run src/smoke.test.tsx`. Ожидается FAIL (текста нет).
- [ ] **Step 4:** Реализовать `App` с заглушками страниц; на `/` кнопка-ссылка «Нарядить ёлку» ведёт на `/create`. Добавить `.gitignore` (`node_modules`, `dist`, `.env`, `supabase/.temp`) и `.env.example` с `VITE_SUPABASE_URL=` и `VITE_SUPABASE_ANON_KEY=`.
- [ ] **Step 5:** `npx vitest run` — PASS; `npm run build` — без ошибок.
- [ ] **Step 6:** Коммит `chore: scaffold vite react ts app`.

---

### Task 2: Пул вопросов и выбор десятки

**Files:**
- Create: `src/questions.ts`, `src/questions.test.ts`

**Interfaces:**
- Produces:
  - `type Question = { id: number; self: string; friend: string; options: [string, string, string, string] }` (`self` — формулировка для автора во втором лице; `friend` — для друга, с подстановкой `{name}`).
  - `const QUESTIONS: Question[]` — 45 элементов, `id` от 1 до 45 без пропусков.
  - `pickQuestionIds(pool: Question[], count: number, rng?: () => number): number[]` — `count` уникальных `id` в случайном порядке; `rng` по умолчанию `Math.random`.
  - `replaceQuestionId(pool: Question[], current: number[], index: number, rng?: () => number): number[]` — новый массив, где элемент `index` заменён вопросом из пула, которого нет в `current`; кидает ошибку, если свободных не осталось.
  - `questionById(id: number): Question`.

- [ ] **Step 1:** Написать падающие тесты: `pool has 45 questions with unique ids` (длина 45, `new Set(ids).size === 45`); `every question has 4 non-empty options and {name} in friend text`; `pickQuestionIds returns 10 unique ids from pool`; `pickQuestionIds is deterministic with a seeded rng`; `different rng seeds give different sets` (на 50 разных сидах получается более одного уникального набора); `replaceQuestionId keeps length and uniqueness and never reuses current ids`; `questionById throws for unknown id`.
- [ ] **Step 2:** `npx vitest run src/questions.test.ts` — FAIL.
- [ ] **Step 3:** Написать 45 вопросов о вкусах и привычках в нейтральном весёлом тоне (еда, сова/жаворонок, как встречает Новый год, кино/сериалы, лето/зима, музыка, путешествия, питомцы, телефон, мандарины/оливье и т. п.). Реализовать функции; перемешивание — Фишер–Йетс по копии.
- [ ] **Step 4:** Тесты — PASS.
- [ ] **Step 5:** Коммит `feat: question pool and random pick`.

---

### Task 3: База данных: схема, RLS, RPC

**Files:**
- Create: `supabase/config.toml` (через `supabase init`), `supabase/migrations/0001_init.sql`, `supabase/tests/quiz.test.sql`

**Interfaces:**
- Produces (все функции `security definer`, `set search_path = public`, права `execute` только для `anon, authenticated`):
  - `create_quiz(p_author_name text, p_question_ids int[], p_answers int[]) returns text` — slug (8 символов a–z0–9). Требует `auth.uid()` (анонимная сессия).
  - `get_quiz(p_slug text) returns table(author_name text, question_ids int[])`.
  - `submit_attempt(p_slug text, p_friend_name text, p_client_key uuid, p_guesses int[]) returns json` — `{ "score": int, "leaderboard": [{ "friend_name": text, "score": int }] }`.
  - `get_leaderboard(p_slug text) returns json` — массив как выше, по убыванию балла, затем по времени.
  - `my_tree() returns json` — `null`, если у пользователя нет теста; иначе `{ "slug", "author_name", "question_ids", "attempts": [{ "id", "friend_name", "score", "created_at" }] }` для самого свежего теста пользователя.
  - `stats() returns bigint` — число тестов плюс число попыток.
- Ошибки — `raise exception` с одним из кодов в сообщении: `not_authenticated`, `invalid_name`, `invalid_questions` (не 10, дубли или не целые >0), `invalid_answers` (не 10 значений или вне 0–3), `invalid_guesses` (то же для догадок), `quiz_not_found`, `already_attempted`, `own_quiz`, `rate_limited` (20 и более попыток на тест за последнюю минуту).
- Таблицы: `quizzes(id uuid pk, slug text unique, owner_id uuid, author_name text, question_ids int[], created_at)`, `quiz_answers(quiz_id uuid pk references quizzes, answers int[])`, `attempts(id uuid pk, quiz_id uuid, friend_name text, score int, client_key uuid, created_at, unique(quiz_id, client_key))`. RLS включён на всех трёх, политик для `anon` и `authenticated` нет (доступ только через RPC).

- [ ] **Step 1:** `supabase init`, затем написать pgTAP-тесты `supabase/tests/quiz.test.sql`: `create_quiz` возвращает slug из 8 символов; `quiz_answers` недоступна прямым `select` для `anon` и `authenticated`; `get_quiz` не содержит ответов; `submit_attempt` считает балл (все верно = 10, все мимо = 0, 7 верных = 7); `invalid_guesses` на 9 и 11 элементов и на значение 4 и -1; `already_attempted` на повтор с тем же `client_key`; другой `client_key` проходит; `own_quiz`, когда вызывает владелец; `invalid_name` на пустое, из пробелов и 31 символ; имя с `<script>` сохраняется как есть; `quiz_not_found`; `invalid_questions` на дубли и 9 элементов; `rate_limited` после 20 попыток; `my_tree` возвращает `null` для пользователя без теста и попытки владельца для его теста; `get_leaderboard` отсортирован; `stats` растёт.
- [ ] **Step 2:** `supabase start && supabase test db` — FAIL (функций нет).
- [ ] **Step 3:** Написать миграцию `0001_init.sql` по интерфейсам выше. Подсчёт балла: число совпадений `guesses[i] = answers[i]`. Имя нормализуется `btrim`. Slug генерируется случайно с повтором при коллизии.
- [ ] **Step 4:** `supabase db reset && supabase test db` — все тесты PASS.
- [ ] **Step 5:** Коммит `feat(db): schema, rls and rpc for quizzes and attempts`.

---

### Task 4: API-слой и клиентский ключ

**Files:**
- Create: `src/supabase.ts`, `src/api.ts`, `src/api.test.ts`

**Interfaces:**
- Consumes: RPC из Task 3.
- Produces:
  - `type LeaderRow = { friend_name: string; score: number }`
  - `type MyTree = { slug: string; author_name: string; question_ids: number[]; attempts: { id: string; friend_name: string; score: number; created_at: string }[] } | null`
  - `type ApiErrorCode = 'not_authenticated' | 'invalid_name' | 'invalid_questions' | 'invalid_answers' | 'invalid_guesses' | 'quiz_not_found' | 'already_attempted' | 'own_quiz' | 'rate_limited' | 'unknown'`
  - `class ApiError extends Error { code: ApiErrorCode }`
  - `ensureSession(): Promise<void>` — анонимный вход, если сессии нет.
  - `getClientKey(): string` — UUID из `localStorage['archa_client_key']`, создаётся при первом вызове.
  - `createQuiz(authorName: string, questionIds: number[], answers: number[]): Promise<string>`
  - `getQuiz(slug: string): Promise<{ author_name: string; question_ids: number[] } | null>`
  - `submitAttempt(slug: string, friendName: string, guesses: number[]): Promise<{ score: number; leaderboard: LeaderRow[] }>` (ключ подставляется внутри)
  - `getLeaderboard(slug: string): Promise<LeaderRow[]>`
  - `getMyTree(): Promise<MyTree>`, `getStats(): Promise<number>`.

- [ ] **Step 1:** Падающие тесты (клиент Supabase мокается): `getClientKey returns same uuid on repeated calls`; `getClientKey creates uuid when storage empty`; `maps postgres error message already_attempted to ApiError code`; `maps unknown error to code unknown`; `getQuiz returns null when no rows`; `submitAttempt passes the stored client key`.
- [ ] **Step 2:** `npx vitest run src/api.test.ts` — FAIL.
- [ ] **Step 3:** Реализовать `supabase.ts` (`createClient` из `import.meta.env.VITE_*`, с `persistSession: true`) и `api.ts`. Код ошибки выбирается по вхождению известного кода в `error.message`.
- [ ] **Step 4:** Тесты — PASS.
- [ ] **Step 5:** Коммит `feat: api layer with typed rpc wrappers`.

---

### Task 5: Главная страница

**Files:**
- Create: `src/pages/Home.tsx`, `src/pages/Home.test.tsx`
- Modify: `src/App.tsx`

**Interfaces:**
- Consumes: `getStats()` (Task 4).
- Produces: страница `/`: заголовок, кнопка «Нарядить ёлку» → `/create`, строка «{N} человек уже прошли»; при ошибке или загрузке счётчик скрыт, страница работает.

- [ ] **Step 1:** Тесты (`getStats` мокается): `shows counter with formatted number` (значение 5569781 даёт «5 569 781» с узким неразрывным пробелом или обычным пробелом, выбрать один и зафиксировать в тесте); `hides counter when stats fails and keeps cta`.
- [ ] **Step 2:** Запуск — FAIL.
- [ ] **Step 3:** Реализовать, форматирование через `Intl.NumberFormat('ru-RU')`.
- [ ] **Step 4:** PASS. Коммит `feat: home page with counter`.

---

### Task 6: Создание ёлки автором

**Files:**
- Create: `src/components/QuestionCard.tsx`, `src/pages/Create.tsx`, `src/pages/Create.test.tsx`

**Interfaces:**
- Consumes: `QUESTIONS`, `pickQuestionIds`, `replaceQuestionId`, `questionById` (Task 2); `ensureSession`, `createQuiz`, `ApiError` (Task 4).
- Produces:
  - `QuestionCard({ text: string, options: string[], selected: number | null, onSelect(i: number): void, onReplace?(): void })`.
  - Страница `/create`: шаг 1 — ввод имени; шаги 2–11 — вопросы (формулировка `self`) по одному с индикатором «3 из 10» и кнопкой «Заменить вопрос»; финал — вызов `createQuiz`, затем экран со ссылкой `${location.origin}/t/${slug}`, кнопками «Скопировать» и «Отправить в Telegram» (`https://t.me/share/url?url=...&text=...`) и ссылкой на `/me`.

- [ ] **Step 1:** Тесты: `blocks next step until name is 1..30 chars after trim`; `shows 10 questions in the chosen order`; `replace question swaps one question for an unused one`; `submits question ids and answers to createQuiz after the last answer`; `shows share link and telegram url on success`; `shows readable message when createQuiz rejects with invalid_name`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Реализовать; набор из 10 вопросов выбирается один раз при входе на страницу (`useState` с ленивой инициализацией).
- [ ] **Step 4:** PASS. Коммит `feat: quiz creation flow`.

---

### Task 7: Прохождение теста другом

**Files:**
- Create: `src/pages/Quiz.tsx`, `src/components/Leaderboard.tsx`, `src/pages/Quiz.test.tsx`

**Interfaces:**
- Consumes: `getQuiz`, `submitAttempt`, `getLeaderboard`, `ApiError` (Task 4); `questionById` (Task 2).
- Produces:
  - `Leaderboard({ rows: LeaderRow[], highlight?: string })`.
  - Страница `/t/:slug`: состояния «загрузка» → «нет такой ёлки» (если `getQuiz` вернул `null`) → ввод имени → 10 вопросов (формулировка `friend` с именем автора) → результат «N/10», рейтинг и кнопка «Сделай свою ёлку» → `/create`. При `already_attempted` показывается рейтинг и текст «Ты уже проходил этот тест». При `own_quiz` показывается ссылка на `/me`. При `rate_limited` и неизвестной ошибке — сообщение «Попробуй ещё раз чуть позже».

- [ ] **Step 1:** Тесты: `shows not found for unknown slug`; `name <script> is rendered as text`; `submits 10 guesses in question order`; `shows score and leaderboard after submit`; `already_attempted shows leaderboard and notice`; `own_quiz shows link to /me`; `result screen has create-your-own link`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Реализовать; ответы друга накапливаются в массиве, отправка после десятого.
- [ ] **Step 4:** PASS. Коммит `feat: friend quiz flow and leaderboard`.

---

### Task 8: Ёлка автора с игрушками

**Files:**
- Create: `src/treeLayout.ts`, `src/treeLayout.test.ts`, `src/components/Tree.tsx`, `src/pages/MyTree.tsx`, `src/pages/MyTree.test.tsx`

**Interfaces:**
- Consumes: `getMyTree`, `ensureSession` (Task 4); `Leaderboard` (Task 7).
- Produces:
  - `type Ornament = { x: number; y: number; color: string }`; `ornamentPositions(count: number): Ornament[]` — детерминированно по индексу, координаты в системе `viewBox="0 0 300 400"`, все внутри контура ёлки (равнобедренный треугольник: вершина (150, 20), основание от (30, 360) до (270, 360)), без совпадающих точек при `count` до 80.
  - `Tree({ attempts: { id: string; friend_name: string; score: number }[] })` — SVG: ёлка, ствол, игрушки в позициях `ornamentPositions`; у каждой игрушки `<title>` «Имя — N/10» и подпись с баллом.
  - Страница `/me`: рейтинг по убыванию балла, ссылка для друзей, кнопка «Скопировать»; если `getMyTree()` вернул `null`, показывается призыв «Нарядить ёлку» → `/create`.

- [ ] **Step 1:** Тесты `treeLayout`: `is deterministic for the same count`; `all points are inside the tree triangle for counts 1, 10, 60, 80`; `no two ornaments share a position for count 80`; `count 0 returns empty array`. Тесты страницы: `shows empty-state cta when user has no tree`; `renders one ornament per attempt`; `lists friends by score descending`; `friend name with html is rendered as text`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Реализовать раскладку рядами сверху вниз: на ряд `r` помещается `r + 1` игрушек, ряды заполняются по порядку, цвет берётся из палитры из 6 цветов по `index % 6`.
- [ ] **Step 4:** PASS. Коммит `feat: tree page with ornaments and leaderboard`.

---

### Task 9: Оформление, запуск и деплой

**Files:**
- Modify: `src/styles.css`, `index.html` (title, meta description, og-теги), `README.md`
- Create: `README.md`, если нет

**Interfaces:**
- Consumes: все страницы.
- Produces: README с пошаговым запуском: создать проект в Supabase, скопировать URL и anon-ключ в `.env`, включить анонимный вход (Authentication → Providers → Anonymous sign-ins), применить миграцию (`supabase link` + `supabase db push`), `npm run dev`, деплой на Cloudflare Pages или Vercel с теми же двумя переменными окружения.

- [ ] **Step 1:** Оформить в едином новогоднем стиле (тёмно-синий фон, снег CSS-анимацией, крупные кнопки, мобильная вёрстка от 360 px). Проверить визуально на локальном стеке в браузере на ширине 375 и 1280.
- [ ] **Step 2:** Прогнать полный набор: `npx vitest run`, `supabase test db`, `npm run build` — всё без ошибок.
- [ ] **Step 3:** Сквозная ручная проверка на локальном стеке: создать ёлку, в другом профиле браузера пройти тест, увидеть игрушку и рейтинг на `/me`, повторить попытку и увидеть «уже проходил».
- [ ] **Step 4:** Коммит `docs: readme, styling and deploy notes`.
