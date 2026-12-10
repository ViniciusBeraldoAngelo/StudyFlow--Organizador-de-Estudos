/** Stopwatch display: "07:05" under an hour, "1:02:03" after. */
export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

/** Study time in words: "45 min", "2h", "1h05". */
export function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h}h` : `${h}h${String(m).padStart(2, '0')}`
}

const timeFormat = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })

/** "14:05" in the browser's time zone. */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

/** Calendar day of an instant in the browser's time zone, as "2026-12-09". */
export function localDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "Hoje", "Ontem" or "seg., 7 de dez." */
export function dayLabel(day: string, today: Date = new Date()): string {
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (day === localDay(today)) return 'Hoje'
  if (day === localDay(yesterday)) return 'Ontem'
  const [year, month, date] = day.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(year, month - 1, date),
  )
}

/** Monday 00:00 of the current week (RN07: weeks run Monday to Sunday). */
export function startOfWeek(today: Date = new Date()): Date {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const daysSinceMonday = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - daysSinceMonday)
  return start
}

/** "1 pomodoro", "3 pomodoros". */
export function pomodoroCount(count: number): string {
  return `${count} ${count === 1 ? 'pomodoro' : 'pomodoros'}`
}

export const PHASE_LABELS = {
  FOCUS: 'Foco',
  SHORT_BREAK: 'Pausa curta',
  LONG_BREAK: 'Pausa longa',
} as const
