const RADIUS = 26
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type ProgressRingProps = {
  /** 0 to 100 */
  value: number
  color: string
  size?: number
  label: string
  showValue?: boolean
}

/** Circular progress. The arc animates when the value changes (no motion under reduced-motion). */
export function ProgressRing({ value, color, size = 44, label, showValue = true }: ProgressRingProps) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={label} className="-rotate-90">
        <circle cx="32" cy="32" r={RADIUS} fill="none" stroke="#e8edf4" strokeWidth="8" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE * (1 - clamped / 100)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      {showValue && (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold">
          {clamped}%
        </span>
      )}
    </div>
  )
}
