import { QUESTIONS, pickQuestionIds, replaceQuestionId, questionById } from './questions'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('pool has 45 questions with unique ids', () => {
  expect(QUESTIONS).toHaveLength(45)
  expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(45)
})

test('every question has 4 non-empty options and {name} in friend text', () => {
  for (const q of QUESTIONS) {
    expect(q.options).toHaveLength(4)
    expect(q.options.every((o) => o.trim().length > 0)).toBe(true)
    expect(q.friend).toContain('{name}')
    expect(q.self.trim().length).toBeGreaterThan(0)
  }
})

test('pickQuestionIds returns 10 unique ids from pool', () => {
  const ids = pickQuestionIds(QUESTIONS, 10)
  expect(ids).toHaveLength(10)
  expect(new Set(ids).size).toBe(10)
  const poolIds = new Set(QUESTIONS.map((q) => q.id))
  expect(ids.every((id) => poolIds.has(id))).toBe(true)
})

test('pickQuestionIds is deterministic with a seeded rng', () => {
  expect(pickQuestionIds(QUESTIONS, 10, seeded(7))).toEqual(pickQuestionIds(QUESTIONS, 10, seeded(7)))
})

test('different rng seeds give different sets', () => {
  const sets = new Set<string>()
  for (let i = 1; i <= 50; i++) sets.add(pickQuestionIds(QUESTIONS, 10, seeded(i)).join(','))
  expect(sets.size).toBeGreaterThan(1)
})

test('replaceQuestionId keeps length and uniqueness and never reuses current ids', () => {
  const current = pickQuestionIds(QUESTIONS, 10, seeded(3))
  const next = replaceQuestionId(QUESTIONS, current, 4, seeded(9))
  expect(next).toHaveLength(10)
  expect(new Set(next).size).toBe(10)
  expect(current).toContain(current[4])
  expect(current.includes(next[4])).toBe(false)
  expect(next.filter((_, i) => i !== 4)).toEqual(current.filter((_, i) => i !== 4))
})

test('replaceQuestionId throws when no unused question is left', () => {
  const all = QUESTIONS.map((q) => q.id)
  expect(() => replaceQuestionId(QUESTIONS, all, 0)).toThrow()
})

test('questionById throws for unknown id', () => {
  expect(() => questionById(9999)).toThrow()
  expect(questionById(1).id).toBe(1)
})

test('every option has its own emoji, unique within the question', () => {
  for (const q of QUESTIONS) {
    expect(q.icons).toHaveLength(4)
    expect(q.icons.every((i) => i.trim().length > 0)).toBe(true)
    expect(new Set(q.icons).size).toBe(4)
  }
})
