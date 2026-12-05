const ROAD: Array<[number, number]> = [
  [40, 250],
  [90, 230],
  [130, 180],
  [180, 190],
  [230, 140],
  [280, 150],
  [340, 100],
  [420, 86],
  [500, 120],
  [560, 70],
]

const STOPS = [
  { at: 0.08, label: 'Depot' },
  { at: 0.32, label: 'Indiranagar' },
  { at: 0.55, label: 'Domlur' },
  { at: 0.78, label: 'School gate' },
]

function pointAt(progress: number) {
  const t = Math.min(0.999, Math.max(0, progress))
  const scaled = t * (ROAD.length - 1)
  const index = Math.floor(scaled)
  const local = scaled - index
  const start = ROAD[index]
  const end = ROAD[Math.min(ROAD.length - 1, index + 1)]
  return [start[0] + (end[0] - start[0]) * local, start[1] + (end[1] - start[1]) * local]
}

export function RouteMap({
  progress,
  compact = false,
}: {
  progress: number
  compact?: boolean
}) {
  const [x, y] = pointAt(progress)
  const path = ROAD.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point[0]} ${point[1]}`).join(' ')

  return (
    <svg viewBox="0 0 600 300" role="img" aria-label="Simulated route map">
      <rect width="600" height="300" fill="#0b121b" />
      <g opacity="0.35" stroke="#223044" strokeWidth="10" fill="none">
        <path d="M0 80 H600 M0 160 H600 M0 240 H600 M80 0 V300 M200 0 V300 M340 0 V300 M480 0 V300" />
      </g>
      <path d={path} stroke="rgba(126,231,240,0.25)" strokeWidth="10" fill="none" strokeLinecap="round" />
      <path d={path} stroke="#7ee7f0" strokeWidth="2.5" fill="none" strokeDasharray="7 8" />
      {STOPS.map(stop => {
        const [sx, sy] = pointAt(stop.at)
        return (
          <g key={stop.label}>
            <circle cx={sx} cy={sy} r={compact ? 4 : 5} fill="#f4f7fb" />
            {!compact && (
              <text x={sx + 8} y={sy - 8} fill="#93a0b5" fontSize="11" fontFamily="Inter, sans-serif">
                {stop.label}
              </text>
            )}
          </g>
        )
      })}
      <g transform={`translate(${x} ${y})`}>
        <circle r="11" fill="#7ee7f0" opacity="0.25" />
        <circle r="6" fill="#7ee7f0" />
      </g>
    </svg>
  )
}
