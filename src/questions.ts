import { ROWS } from './questionData'

export type Question = {
  id: number
  /** Формулировка для автора (второе лицо). */
  self: string
  /** Формулировка для друга; {name} — имя автора. */
  friend: string
  options: [string, string, string, string]
  /** По одной картинке-эмодзи на вариант ответа, в том же порядке. */
  icons: [string, string, string, string]
}

export const QUESTIONS: Question[] = ROWS.map(([self, friend, options, icons], i) => ({
  id: i + 1,
  self,
  friend,
  options,
  icons,
}))

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function pickQuestionIds(pool: Question[], count: number, rng: () => number = Math.random): number[] {
  return shuffle(pool, rng).slice(0, count).map((q) => q.id)
}

export function replaceQuestionId(
  pool: Question[],
  current: number[],
  index: number,
  rng: () => number = Math.random,
): number[] {
  const free = pool.filter((q) => !current.includes(q.id))
  if (free.length === 0) throw new Error('no unused questions left')
  const next = [...current]
  next[index] = free[Math.floor(rng() * free.length)].id
  return next
}

export function questionById(id: number): Question {
  const q = QUESTIONS.find((x) => x.id === id)
  if (!q) throw new Error(`unknown question id ${id}`)
  return q
}
