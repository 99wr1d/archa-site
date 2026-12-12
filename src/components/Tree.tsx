import type { CSSProperties } from 'react'
import { useMemo, useState } from 'react'
import { namesFit, ornamentRadius, scoreLayout } from '../treeLayout'

type Props = {
  attempts: { id: string; friend_name: string; score: number }[]
  total: number
  zoomable?: boolean
}

// Три гирлянды: начало, изгиб, конец (квадратичные кривые по ширине ёлки на этой высоте).
const SWAGS: [number, number, number, number, number, number][] = [
  [118, 124, 150, 148, 182, 124],
  [95, 205, 150, 237, 205, 205],
  [65, 292, 150, 332, 235, 292],
]
const LIGHT_COLORS = ['#ffd166', '#ff6b6b', '#4cc9f0', '#b8f2a1']

function bulbs() {
  const out: { x: number; y: number; color: string }[] = []
  SWAGS.forEach(([x0, y0, cx, cy, x1, y1], s) => {
    for (let k = 1; k <= 5; k++) {
      const t = k / 6
      const u = 1 - t
      out.push({
        x: u * u * x0 + 2 * u * t * cx + t * t * x1,
        y: u * u * y0 + 2 * u * t * cy + t * t * y1,
        color: LIGHT_COLORS[(s + k) % LIGHT_COLORS.length],
      })
    }
  })
  return out
}
const BULBS = bulbs()

const shortName = (name: string) => (name.length > 10 ? `${name.slice(0, 9)}…` : name)
const ZOOMS = [1, 1.5, 2, 3]

export default function Tree({ attempts, total, zoomable = true }: Props) {
  const labeled = namesFit(attempts.length)
  const [picked, setPicked] = useState<string | null>(null)
  const [zoom, setZoom] = useState(0)
  const spots = useMemo(
    () =>
      scoreLayout(
        attempts.map((a) => a.score),
        total,
      ),
    [attempts, total],
  )
  const r = ornamentRadius(attempts.length)
  return (
    <div className="tree-wrap">
      {zoomable && (
        <div className="tree-zoom">
          <button
            type="button"
            aria-label="Приблизить"
            disabled={zoom === ZOOMS.length - 1}
            onClick={() => setZoom(zoom + 1)}
          >
            +
          </button>
          <button type="button" aria-label="Отдалить" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}>
            −
          </button>
        </div>
      )}
      <div className="tree-scroll">
        <svg
          viewBox="0 0 300 410"
          role="img"
          aria-label="Новогодняя ёлка"
          className="tree"
          style={{ width: `${ZOOMS[zoom] * 100}%` }}
        >
          <defs>
            <radialGradient id="starGlow">
              <stop offset="0" stopColor="#ffe28a" stopOpacity="0.9" />
              <stop offset="1" stopColor="#ffe28a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="150" cy="22" r="34" fill="url(#starGlow)" className="glow" />
          <polygon points="150,70 52,250 248,250" fill="#238a41" />
          <polygon points="150,110 26,360 274,360" fill="#1b7f3b" />
          <polygon points="150,20 88,140 212,140" fill="#2e9e4f" />
          <rect x="132" y="358" width="36" height="34" rx="3" fill="#6b4226" />
          <ellipse cx="150" cy="394" rx="118" ry="9" fill="#e8f1ff" />
          {SWAGS.map(([x0, y0, cx, cy, x1, y1], i) => (
            <path
              key={i}
              d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`}
              fill="none"
              stroke="#f4c430"
              strokeWidth="1.6"
              opacity="0.85"
            />
          ))}
          {BULBS.map((b, i) => (
            <circle
              key={i}
              cx={b.x}
              cy={b.y}
              r={2.8}
              fill={b.color}
              className="bulb"
              style={{ '--i': i } as CSSProperties}
            />
          ))}
          <polygon
            points="150,2 156,16 171,16 159,25 163,40 150,31 137,40 141,25 129,16 144,16"
            fill="#ffd34d"
            stroke="#f4a300"
            strokeWidth="0.8"
          />
          {spots.map((p, i) => {
            const a = attempts[i]
            const name = shortName(a.friend_name)
            const fs = Math.max(2.5, Math.min(r * 0.8, (r * 1.85) / (Math.max(name.length, 1) * 0.56)))
            const showName = labeled || picked === a.id
            return (
              <g
                key={a.id}
                data-testid="ornament"
                className="ornament"
                style={{ '--i': i } as CSSProperties}
                onClick={() => setPicked(a.id === picked ? null : a.id)}
              >
                <title>{`${a.friend_name} — ${a.score}/${total}`}</title>
                <rect x={p.x - r * 0.28} y={p.y - r - 3} width={r * 0.56} height={3.5} rx={1} fill="#d9a520" />
                <circle cx={p.x} cy={p.y} r={r} fill={p.color} stroke="#ffffff99" strokeWidth={0.8} />
                <circle cx={p.x - r * 0.32} cy={p.y - r * 0.4} r={r * 0.22} fill="#ffffff66" />
                {showName ? (
                  <text
                    data-testid={`label-${a.id}`}
                    className="ornament-name"
                    x={p.x}
                    y={p.y + fs * 0.35}
                    fontSize={fs}
                    textAnchor="middle"
                  >
                    {name}
                  </text>
                ) : (
                  <text x={p.x} y={p.y + r * 0.45} fontSize={r * 1.3} textAnchor="middle" fill="#111" fontWeight="bold">
                    {a.score}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
