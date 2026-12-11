import type { LeaderRow } from '../api'

export default function Leaderboard({ rows, total, highlight }: { rows: LeaderRow[]; total: number; highlight?: string }) {
  if (rows.length === 0) return <p>Пока никто не проходил.</p>
  return (
    <ol className="leaderboard">
      {rows.map((r, i) => (
        <li key={i} className={r.friend_name === highlight ? 'me' : undefined}>
          {r.friend_name} — {r.score}/{total}
        </li>
      ))}
    </ol>
  )
}
