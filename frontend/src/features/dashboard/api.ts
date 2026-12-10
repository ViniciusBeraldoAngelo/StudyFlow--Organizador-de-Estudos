import { apiRequest } from '../../lib/api'

export type PaceStatus = 'ON_TRACK' | 'BEHIND' | 'NO_DEADLINE' | 'NO_LESSONS' | 'FINISHED'

export type DashboardCourse = {
  id: string
  name: string
  institution: string | null
  color: string
  lessonCount: number
  completedLessonCount: number
  progress: number
  targetDate: string | null
  /** RN08 */
  pace: PaceStatus
  requiredPerWeek: number | null
  recentPerWeek: number
}

export type Dashboard = {
  /** Calendar days in the user's time zone (RN07), as "2026-12-10". */
  today: string
  weekStart: string
  weekSeconds: number
  lastWeekSeconds: number
  /** RN06 */
  streak: { days: number; minMinutesPerDay: number; todayCounts: boolean }
  /** Monday to Sunday. */
  days: { date: string; seconds: number }[]
  courses: DashboardCourse[]
}

export const dashboardApi = {
  get: () => apiRequest<Dashboard>('/dashboard'),
}

export const dashboardKey = ['dashboard'] as const
