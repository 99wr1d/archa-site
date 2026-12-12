export type Ornament = { x: number; y: number; color: string }

const COLORS = ['#e63946', '#f4c430', '#4cc9f0', '#f78fb3', '#ffffff', '#ff9f1c']

// Рабочая область ёлки: самый высокий результат у верхушки, нулевой у нижних лап.
const Y_TOP = 66
const Y_BOTTOM = 344

/** Радиус игрушки: крупные, пока их мало; мелкие, когда ёлка густо увешана. */
export const ornamentRadius = (count: number) => (count > 55 ? 5 : 7)

/** До скольких друзей имена подписаны прямо на ёлке; дальше имя видно по нажатию. */
export const LABEL_LIMIT = 20
/** Место под подпись: ширина и высота «игрушка + имя» (в единицах viewBox). */
export const LABEL_W = 32
export const LABEL_H = 21

const halfWidthAt = (y: number) => (120 * (y - 20)) / 340

/** Сдвиг от оси ёлки для игрушки номер i: от -48 до +48, детерминированно. */
const prefer = (i: number) => (((i * 5) % 9) - 4) * 12

/**
 * Игрушки по результатам: чем лучше результат, тем выше игрушка. Результат делит ёлку на
 * горизонтальные «этажи» (от 0 до total); если на этаже тесно, игрушка занимает ближайшее
 * свободное место рядом. Итоговый массив — в том же порядке, что и scores.
 */
export function scoreLayout(scores: number[], total: number, labeled = false): Ornament[] {
  const n = scores.length
  const r = ornamentRadius(n)
  const gap = 2 * r + 1
  const placed: { x: number; y: number }[] = []
  const out: Ornament[] = new Array(n)

  const apart = (p: { x: number; y: number }, x: number, y: number) =>
    labeled ? Math.abs(p.x - x) >= LABEL_W || Math.abs(p.y - y) >= LABEL_H : Math.hypot(p.x - x, p.y - y) >= gap
  const fits = (x: number, y: number) =>
    Math.abs(x - 150) <= halfWidthAt(y) - r - 1 && placed.every((p) => apart(p, x, y))

  // Лучшие результаты размещаем первыми: у верхушки места меньше всего.
  const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a] || a - b)
  for (const i of order) {
    const clamped = Math.min(Math.max(scores[i], 0), total)
    const targetY = Y_BOTTOM - (clamped / Math.max(total, 1)) * (Y_BOTTOM - Y_TOP)
    let spot: { x: number; y: number } | null = null
    for (let d = 0; d <= Y_BOTTOM - Y_TOP && !spot; d += 2) {
      for (const y of d === 0 ? [targetY] : [targetY + d, targetY - d]) {
        if (y < Y_TOP || y > Y_BOTTOM) continue
        const half = halfWidthAt(y) - r - 1
        // Предпочитаемая сторона зависит от номера игрушки: они раскладываются по лапам, а не в столбик.
        const x0 = 150 + Math.max(-half, Math.min(half, prefer(i)))
        for (let dx = 0; dx <= 2 * half && !spot; dx += 2) {
          for (const x of dx === 0 ? [x0] : [x0 + dx, x0 - dx]) {
            if (fits(x, y)) {
              spot = { x, y }
              break
            }
          }
        }
        if (spot) break
      }
    }
    // Ёлка переполнена: ставим на свой этаж поверх остальных, но игрушка не пропадает.
    const p = spot ?? { x: 150, y: targetY }
    placed.push(p)
    out[i] = { ...p, color: COLORS[i % COLORS.length] }
  }
  return out
}
