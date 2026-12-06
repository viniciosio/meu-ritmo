/** ECG trace: dim baseline + a bright pulse that travels along it, ending in a beating dot. Decorative. */
export const HEARTBEAT_POINTS = '0,40 110,40 128,40 140,12 154,70 168,-8 182,52 194,40 300,40'

export function HeartbeatPath({ x = 0, y = 0, id }: { x?: number; y?: number; id: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="var(--fytro-primary)" stopOpacity="0" />
          <stop offset="0.35" stopColor="var(--fytro-primary)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--fytro-primary)" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <polyline points={HEARTBEAT_POINTS} stroke={`url(#${id})`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <polyline
        className="pulse-trace"
        points={HEARTBEAT_POINTS}
        stroke="var(--fytro-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        style={{ filter: 'drop-shadow(0 0 4px var(--fytro-primary))' }}
      />
      <circle className="beat-dot" cx="300" cy="40" r="3.2" fill="var(--fytro-primary)" />
    </g>
  )
}

export function Heartbeat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 -12 306 92" fill="none" aria-hidden="true" className={className} preserveAspectRatio="xMidYMid meet">
      <HeartbeatPath id="hb-mobile" />
    </svg>
  )
}
