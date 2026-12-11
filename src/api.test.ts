import { vi } from 'vitest'

const { rpc, getSession, signInAnonymously } = vi.hoisted(() => ({
  rpc: vi.fn(),
  getSession: vi.fn(),
  signInAnonymously: vi.fn(),
}))

vi.mock('./supabase', () => ({
  supabase: { rpc, auth: { getSession, signInAnonymously } },
}))

import { ApiError, getClientKey, getQuiz, submitAttempt, ensureSession, getStats, createQuiz, getResults } from './api'

beforeEach(() => {
  rpc.mockReset()
  getSession.mockReset()
  signInAnonymously.mockReset()
  localStorage.clear()
})

test('getClientKey creates uuid when storage empty', () => {
  const key = getClientKey()
  expect(key).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
  expect(localStorage.getItem('archa_client_key')).toBe(key)
})

test('getClientKey returns same uuid on repeated calls', () => {
  expect(getClientKey()).toBe(getClientKey())
})

test('maps postgres error message already_attempted to ApiError code', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'already_attempted' } })
  const err = await submitAttempt('abc', 'Боря', new Array(10).fill(0)).catch((e) => e)
  expect(err).toBeInstanceOf(ApiError)
  expect(err.code).toBe('already_attempted')
})

test('maps unknown error to code unknown', async () => {
  rpc.mockResolvedValue({ data: null, error: { message: 'connection reset' } })
  const err = await getStats().catch((e) => e)
  expect(err).toBeInstanceOf(ApiError)
  expect(err.code).toBe('unknown')
})

test('getQuiz returns null when no rows', async () => {
  rpc.mockResolvedValue({ data: [], error: null })
  expect(await getQuiz('nope')).toBeNull()
})

test('getQuiz returns the first row', async () => {
  rpc.mockResolvedValue({ data: [{ author_name: 'Аня', question_ids: [1, 2] }], error: null })
  expect(await getQuiz('abc')).toEqual({ author_name: 'Аня', question_ids: [1, 2] })
})

test('submitAttempt passes the stored client key', async () => {
  rpc.mockResolvedValue({ data: { score: 7, leaderboard: [] }, error: null })
  const guesses = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1]
  const res = await submitAttempt('abc', 'Боря', guesses)
  expect(res.score).toBe(7)
  expect(rpc).toHaveBeenCalledWith('submit_attempt', {
    p_slug: 'abc',
    p_friend_name: 'Боря',
    p_client_key: getClientKey(),
    p_guesses: guesses,
  })
})

test('createQuiz returns the slug', async () => {
  rpc.mockResolvedValue({ data: 'abcd1234', error: null })
  expect(await createQuiz('Аня', [1, 2], [0, 1])).toBe('abcd1234')
})

test('ensureSession signs in anonymously only when there is no session', async () => {
  getSession.mockResolvedValue({ data: { session: { user: {} } } })
  await ensureSession()
  expect(signInAnonymously).not.toHaveBeenCalled()
  getSession.mockResolvedValue({ data: { session: null } })
  signInAnonymously.mockResolvedValue({ error: null })
  await ensureSession()
  expect(signInAnonymously).toHaveBeenCalledTimes(1)
})

test('getStats converts bigint string to number', async () => {
  rpc.mockResolvedValue({ data: '5569781', error: null })
  expect(await getStats()).toBe(5569781)
})

test('getResults passes the secret key and returns the tree', async () => {
  const tree = { slug: 'abc', author_name: 'Аня', question_ids: [1], owner_key: 'k', attempts: [] }
  rpc.mockResolvedValue({ data: tree, error: null })
  expect(await getResults('11111111-1111-1111-1111-111111111111')).toEqual(tree)
  expect(rpc).toHaveBeenCalledWith('get_results', { p_key: '11111111-1111-1111-1111-111111111111' })
})

test('getResults returns null for an unknown key', async () => {
  rpc.mockResolvedValue({ data: null, error: null })
  expect(await getResults('11111111-1111-1111-1111-111111111111')).toBeNull()
})
