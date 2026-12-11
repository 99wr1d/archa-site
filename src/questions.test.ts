import { QUESTIONS, pickQuestionIds, replaceQuestionId, questionById } from './questions'

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

test('pool has 200 questions with ids 1..200 in order', () => {
  expect(QUESTIONS).toHaveLength(200)
  expect(QUESTIONS.map((q) => q.id)).toEqual(Array.from({ length: 200 }, (_, i) => i + 1))
})

test('question texts are unique and each option has its own emoji', () => {
  expect(new Set(QUESTIONS.map((q) => q.self)).size).toBe(200)
  for (const q of QUESTIONS) {
    expect(new Set(q.options).size).toBe(4)
    expect(q.icons.every((i) => i.trim().length > 0)).toBe(true)
    expect(new Set(q.icons).size).toBe(4)
  }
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

test('texts are gender-neutral: no "(а)"-style endings', () => {
  const bad = /\((а|ла|ась|ка|ца|на|ая|ой|ую)\)|\(пошла\)|\(ся\)/i
  for (const q of QUESTIONS) {
    expect([q.id, q.self, q.friend, ...q.options].filter((t) => typeof t === 'string' && bad.test(t))).toEqual([])
  }
})

test('every friend question mentions the author exactly through {name}', () => {
  for (const q of QUESTIONS) {
    expect(q.friend.split('{name}').length - 1).toBeGreaterThanOrEqual(1)
    expect(q.friend).not.toContain('ты ')
  }
})

test('self questions are addressed with "ты"-forms, not the author name', () => {
  for (const q of QUESTIONS) expect(q.self).not.toContain('{name}')
})
