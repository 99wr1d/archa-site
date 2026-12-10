import { createClient } from '@supabase/supabase-js'

// Без .env createClient падает на пустом URL; подставляем заглушку, чтобы страница хотя бы открылась.
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || 'http://127.0.0.1:54321',
  import.meta.env.VITE_SUPABASE_ANON_KEY || 'missing-anon-key',
  { auth: { persistSession: true, autoRefreshToken: true } },
)
