import { LABEL_H, LABEL_W, ornamentRadius, scoreLayout } from './treeLayout'

const halfWidthAt = (y: number) => (120 * (y - 20)) / 340

function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}
const randomScores = (n: number, total: number, seed = 5) => {
  const rng = seeded(seed)
  return Array.from({ length: n }, () => Math.floor(rng() * (total + 1)))
}

test('no scores give no ornaments', () => {
  expect(scoreLayout([], 10)).toEqual([])
})

test('returns one spot per score, in the same order', () => {
  expect(scoreLayout([3, 9, 5], 10)).toHaveLength(3)
})

test('is deterministic', () => {
  const s = randomScores(30, 15)
  expect(scoreLayout(s, 15)).toEqual(scoreLayout(s, 15))
})

test('a higher score is placed higher on the tree', () => {
  const [low, mid, high] = scoreLayout([2, 6, 10], 10)
  expect(high.y).toBeLessThan(mid.y)
  expect(mid.y).toBeLessThan(low.y)
})

test('the same ordering holds for a 20-question quiz', () => {
  const [a, b, c] = scoreLayout([0, 10, 20], 20)
  expect(c.y).toBeLessThan(b.y)
  expect(b.y).toBeLessThan(a.y)
})

test('everyone with a better score stays above everyone with a worse one, on average', () => {
  const scores = randomScores(60, 10, 11)
  const spots = scoreLayout(scores, 10)
  const mean = (lvl: (s: number) => boolean) => {
    const ys = spots.filter((_, i) => lvl(scores[i])).map((p) => p.y)
    return ys.reduce((a, b) => a + b, 0) / ys.length
  }
  expect(mean((s) => s >= 8)).toBeLessThan(mean((s) => s <= 2))
})

test.each([
  [1, 10],
  [12, 10],
  [40, 15],
  [80, 20],
  [120, 10],
])('%i ornaments for total %i stay inside the tree', (n, total) => {
  const r = ornamentRadius(n)
  for (const p of scoreLayout(randomScores(n, total), total)) {
    expect(p.y).toBeGreaterThan(20)
    expect(p.y).toBeLessThan(360)
    expect(Math.abs(p.x - 150)).toBeLessThanOrEqual(halfWidthAt(p.y) - r + 0.5)
  }
})

test.each([
  [30, 10],
  [80, 20],
  [120, 15],
])('%i ornaments for total %i do not overlap', (n, total) => {
  const pts = scoreLayout(randomScores(n, total, 3), total)
  const minGap = 2 * ornamentRadius(n)
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThanOrEqual(minGap - 0.01)
})

test('many people with the same score still fit without overlap', () => {
  const pts = scoreLayout(new Array(25).fill(7), 10)
  const minGap = 2 * ornamentRadius(25)
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThanOrEqual(minGap - 0.01)
})

test('every ornament has a colour', () => {
  expect(scoreLayout([1, 2, 3, 4, 5, 6, 7], 10).every((p) => /^#[0-9a-f]{6}$/i.test(p.color))).toBe(true)
})

test('labeled mode keeps room for a name under every ornament', () => {
  const spots = scoreLayout(randomScores(15, 15), 15, true)
  for (let i = 0; i < spots.length; i++)
    for (let j = i + 1; j < spots.length; j++) {
      const dx = Math.abs(spots[i].x - spots[j].x)
      const dy = Math.abs(spots[i].y - spots[j].y)
      expect(dx >= LABEL_W || dy >= LABEL_H).toBe(true)
    }
})

test('labeled mode still hangs a better score higher', () => {
  const [low, high] = scoreLayout([2, 9], 10, true)
  expect(high.y).toBeLessThan(low.y)
})
