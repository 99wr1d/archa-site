export type Ornament = { x: number; y: number; color: string }

const COLORS = ['#e63946', '#f4c430', '#4cc9f0', '#f78fb3', '#ffffff', '#ff9f1c']
const MAX_ROWS = 16 // вместимость 136 игрушек

/** Радиус игрушки: крупные, пока их мало; мелкие, когда ёлка густо увешана. */
export const ornamentRadius = (count: number) => (count > 55 ? 5 : 7)

/**
 * Игрушки рядами сверху вниз: в ряду r их r + 1, по 80% ширины ёлки на этой высоте.
 * Рядов ровно столько, сколько нужно; шаг между ними растягивается, чтобы немногочисленные
 * игрушки занимали всю ёлку, а не жались к верхушке.
 */
export function ornamentPositions(count: number): Ornament[] {
  const rows = Math.min(MAX_ROWS, Math.ceil((Math.sqrt(8 * count + 1) - 1) / 2))
  const rowStep = Math.min(45, 280 / Math.max(rows, 1))
  const out: Ornament[] = []
  for (let r = 0; r < rows && out.length < count; r++) {
    const y = 70 + r * rowStep
    const halfWidth = (120 * (y - 20)) / 340
    const step = r === 0 ? 0 : (1.6 * halfWidth) / r
    for (let k = 0; k <= r && out.length < count; k++) {
      out.push({ x: 150 + (k - r / 2) * step, y, color: COLORS[out.length % COLORS.length] })
    }
  }
  return out
}
