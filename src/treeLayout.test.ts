import { ornamentPositions } from './treeLayout'

const halfWidthAt = (y: number) => (120 * (y - 20)) / 340

test('count 0 returns empty array', () => {
  expect(ornamentPositions(0)).toEqual([])
})

test('is deterministic for the same count', () => {
  expect(ornamentPositions(25)).toEqual(ornamentPositions(25))
})

test.each([1, 10, 60, 80])('all points are inside the tree triangle for count %i', (n) => {
  const pts = ornamentPositions(n)
  expect(pts).toHaveLength(n)
  for (const p of pts) {
    expect(p.y).toBeGreaterThan(20)
    expect(p.y).toBeLessThan(360)
    expect(Math.abs(p.x - 150)).toBeLessThanOrEqual(halfWidthAt(p.y))
  }
})

test('no two ornaments overlap for count 80 (centres at least 10 apart)', () => {
  const pts = ornamentPositions(80)
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      expect(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)).toBeGreaterThanOrEqual(10)
})

test('every ornament has a colour', () => {
  expect(ornamentPositions(7).every((p) => /^#[0-9a-f]{6}$/i.test(p.color))).toBe(true)
})

test('a few ornaments are spread down the tree, not bunched at the top', () => {
  const lowest = Math.max(...ornamentPositions(6).map((p) => p.y))
  expect(lowest).toBeGreaterThan(140)
})
