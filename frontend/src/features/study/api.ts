import { apiRequest } from '../../lib/api'

export type Timer = {
  courseId: string
  courseName: string | null
  courseColor: string | null
  lessonId: string | null
  lessonTitle: string | null
  startedAt: string
  paused: boolean
  pausedAt: string | null
  /** Study seconds when the server answered (pauses excluded). */
  elapsedSeconds: number
  serverTime: string
  /** RN04: the app must ask "still studying?". */
  confirmationRequired: boolean
  confirmationDeadline: string | null
}

export type SessionSource = 'TIMER' | 'POMODORO' | 'MANUAL'

export type StudySession = {
  id: string
  courseId: string
  courseName: string | null
  courseColor: string | null
  lessonId: string | null
  lessonTitle: string | null
  startedAt: string
  endedAt: string
  durationSeconds: number
  source: SessionSource
  pomodorosCompleted: number
}

export type TimerStatus = { timer: Timer | null; autoStopped: StudySession | null }
export type StopResult = { session: StudySession | null; discarded: boolean; elapsedSeconds: number }

export type SessionInput = {
  courseId: string
  lessonId: string | null
  startedAt: string
  durationMinutes: number
}

export const timerApi = {
  status: () => apiRequest<TimerStatus>('/timer'),
  start: (courseId: string, lessonId: string | null) =>
    apiRequest<Timer>('/timer', { method: 'POST', body: { courseId, lessonId } }),
  pause: () => apiRequest<Timer>('/timer/pause', { method: 'POST' }),
  resume: () => apiRequest<Timer>('/timer/resume', { method: 'POST' }),
  confirm: () => apiRequest<Timer>('/timer/confirm', { method: 'POST' }),
  stop: () => apiRequest<StopResult>('/timer/stop', { method: 'POST' }),
  discard: () => apiRequest<void>('/timer', { method: 'DELETE' }),
}

export const sessionsApi = {
  list: () => apiRequest<StudySession[]>('/sessions'),
  create: (input: SessionInput) => apiRequest<StudySession>('/sessions', { method: 'POST', body: input }),
  update: (id: string, input: SessionInput) => apiRequest<StudySession>(`/sessions/${id}`, { method: 'PUT', body: input }),
  remove: (id: string) => apiRequest<void>(`/sessions/${id}`, { method: 'DELETE' }),
}

export const studyKeys = {
  timer: ['timer'] as const,
  sessions: ['sessions'] as const,
}
