import { ornamentPositions, ornamentRadius } from '../treeLayout'

type Props = { attempts: { id: string; friend_name: string; score: number }[] }

export default function Tree({ attempts }: Props) {
  const spots = ornamentPositions(attempts.length)
  const r = ornamentRadius(attempts.length)
  return (
    <svg viewBox="0 0 300 400" role="img" aria-label="Новогодняя ёлка" className="tree">
      <polygon points="150,20 270,360 30,360" fill="#1b7f3b" />
      <rect x="135" y="360" width="30" height="30" fill="#6b4226" />
      <polygon points="150,2 156,16 171,16 159,25 163,40 150,31 137,40 141,25 129,16 144,16" fill="#f4c430" />
      {spots.map((p, i) => (
        <g key={attempts[i].id} data-testid="ornament">
          <title>{`${attempts[i].friend_name} — ${attempts[i].score}/10`}</title>
          <circle cx={p.x} cy={p.y} r={r} fill={p.color} stroke="#00000055" strokeWidth={0.5} />
          <text x={p.x} y={p.y + r * 0.5} fontSize={r * 1.4} textAnchor="middle" fill="#111" fontWeight="bold">
            {attempts[i].score}
          </text>
        </g>
      ))}
    </svg>
  )
}
