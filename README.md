# Новогодний тест «Насколько друзья тебя знают» 🎄

Автор отвечает на 10 вопросов о себе, друзья угадывают его ответы по ссылке, а на ёлке автора появляются игрушки с баллами и рейтингом.
Дизайн: `docs/superpowers/specs/2026-12-10-archa-site-design.md`, план: `docs/superpowers/plans/2026-12-10-archa-site.md`.

## Локальный запуск

Нужны Node 20+ и Docker.

```bash
npm install
npx supabase start -x studio,logflare,vector,imgproxy,edge-runtime,realtime,storage-api,mailpit,postgres-meta,supavisor
cp .env.example .env.local   # впиши API_URL и ANON_KEY из вывода supabase start
npm run dev
```

Проверки: `npm test` (интерфейс), `npx supabase test db` (база, pgTAP), `npm run build`.

## Боевой Supabase

1. Создай проект на supabase.com.
2. Authentication → Providers → включи **Anonymous sign-ins**.
3. `npx supabase link --project-ref <ref>` и `npx supabase db push` (применит `supabase/migrations`).
4. Project Settings → API: скопируй URL и anon (publishable) ключ.

## Деплой

Cloudflare Pages или Vercel: команда сборки `npm run build`, папка `dist`, переменные окружения `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.
Для адресов вида `/t/<slug>` включи SPA-фолбэк: в Cloudflare Pages он включён по умолчанию, во Vercel добавь rewrite всех путей на `/index.html`.
