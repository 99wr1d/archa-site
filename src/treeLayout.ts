export type Ornament = { x: number; y: number; color: string }

const COLORS = ['#e63946', '#f4c430', '#4cc9f0', '#f78fb3', '#ffffff', '#ff9f1c']
const MAX_ROWS = 16 // ряд r = 50 + 20r по высоте, до y = 350; вместимость 136 игрушек

/** Игрушки рядами сверху вниз: в ряду r их r + 1, равномерно по 80% ширины ёлки на этой высоте. */
export function ornamentPositions(count: number): Ornament[] {
  const out: Ornament[] = []
  for (let r = 0; r < MAX_ROWS && out.length < count; r++) {
    const y = 50 + 20 * r
    const halfWidth = (120 * (y - 20)) / 340
    const step = r === 0 ? 0 : (1.6 * halfWidth) / r
    for (let k = 0; k <= r && out.length < count; k++) {
      out.push({ x: 150 + (k - r / 2) * step, y, color: COLORS[out.length % COLORS.length] })
    }
  }
  return out
}
