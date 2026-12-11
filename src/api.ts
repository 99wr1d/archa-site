import { supabase } from './supabase'

export type LeaderRow = { friend_name: string; score: number }
export type MyTree = {
  slug: string
  author_name: string
  question_ids: number[]
  owner_key: string
  attempts: { id: string; friend_name: string; score: number; created_at: string }[]
} | null

const CODES = [
  'not_authenticated',
  'invalid_name',
  'invalid_questions',
  'invalid_answers',
  'invalid_guesses',
  'quiz_not_found',
  'already_attempted',
  'own_quiz',
  'rate_limited',
] as const
export type ApiErrorCode = (typeof CODES)[number] | 'unknown'

export class ApiError extends Error {
  code: ApiErrorCode
  constructor(code: ApiErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}

function toApiError(err: { message?: string }): ApiError {
  const msg = err.message ?? ''
  const code = CODES.find((c) => msg.includes(c)) ?? 'unknown'
  return new ApiError(code, msg)
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(name, args)
  if (error) throw toApiError(error)
  return data as T
}

export function getClientKey(): string {
  const KEY = 'archa_client_key'
  let key = localStorage.getItem(KEY)
  if (!key) {
    key = crypto.randomUUID()
    localStorage.setItem(KEY, key)
  }
  return key
}

export async function ensureSession(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  if (data.session) return
  const { error } = await supabase.auth.signInAnonymously()
  if (error) throw toApiError(error)
}

export function createQuiz(authorName: string, questionIds: number[], answers: number[]): Promise<string> {
  return rpc<string>('create_quiz', {
    p_author_name: authorName,
    p_question_ids: questionIds,
    p_answers: answers,
  })
}

export async function getQuiz(slug: string): Promise<{ author_name: string; question_ids: number[] } | null> {
  const rows = await rpc<{ author_name: string; question_ids: number[] }[]>('get_quiz', { p_slug: slug })
  return rows[0] ?? null
}

export function submitAttempt(
  slug: string,
  friendName: string,
  guesses: number[],
): Promise<{ score: number; leaderboard: LeaderRow[] }> {
  return rpc('submit_attempt', {
    p_slug: slug,
    p_friend_name: friendName,
    p_client_key: getClientKey(),
    p_guesses: guesses,
  })
}

export async function getLeaderboard(slug: string): Promise<LeaderRow[]> {
  return (await rpc<LeaderRow[] | null>('get_leaderboard', { p_slug: slug })) ?? []
}

export function getMyTree(): Promise<MyTree> {
  return rpc<MyTree>('my_tree')
}

export function getResults(key: string): Promise<MyTree> {
  return rpc<MyTree>('get_results', { p_key: key })
}

export async function getStats(): Promise<number> {
  return Number(await rpc<string | number>('stats'))
}
