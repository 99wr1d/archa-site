/** «N человек уже прошёл / человека уже прошли / человек уже прошли» по правилам русского языка. */
export function peopleDone(n: number): string {
  const last = n % 10
  const lastTwo = n % 100
  if (last === 1 && lastTwo !== 11) return 'человек уже прошёл'
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'человека уже прошли'
  return 'человек уже прошли'
}
