import type { Course, CourseStatus } from './api'

/** Colors offered when creating or editing a course (the same palette the API uses by default). */
export const COURSE_COLORS = [
  { value: '#2563EB', label: 'Azul' },
  { value: '#D97706', label: 'Âmbar' },
  { value: '#0D9488', label: 'Verde-azulado' },
  { value: '#7C3AED', label: 'Roxo' },
  { value: '#DB2777', label: 'Rosa' },
  { value: '#16A34A', label: 'Verde' },
] as const

export const STATUS_LABELS: Record<CourseStatus, string> = {
  ACTIVE: 'Ativo',
  QUEUED: 'Na fila',
  PAUSED: 'Pausado',
  COMPLETED: 'Concluído',
}

/** Two or three letters that identify a course in its tile: "CS50x" → "CS", "Conceitos Básicos…" → "CB". */
export function courseGlyph(name: string): string {
  const words = name.split(/\s+/).filter(Boolean)
  const first = words[0] ?? ''
  if (/\d/.test(first)) {
    return (first.match(/^[A-Za-zÀ-ÿ]+/)?.[0] ?? first).slice(0, 3).toUpperCase()
  }
  const significant = words.filter((word) => word.length > 2)
  return significant
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

/** Light background and readable ink derived from the course color. */
export function courseTint(color: string) {
  return {
    background: `color-mix(in srgb, ${color} 16%, white)`,
    color: `color-mix(in srgb, ${color} 72%, black)`,
  }
}

/** "2027-01-31" → "31 de jan." (the date is a calendar day, so no time-zone conversion). */
export function formatDay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(new Date(year, month - 1, day))
}

/** Second line of a course card: lessons and deadline. */
export function courseSummary(course: Course): string {
  const lessons =
    course.lessonCount === 0
      ? 'Nenhuma aula ainda'
      : `${course.completedLessonCount} de ${course.lessonCount} ${course.lessonCount === 1 ? 'aula' : 'aulas'}`
  return course.targetDate ? `${lessons} · prazo ${formatDay(course.targetDate)}` : lessons
}
