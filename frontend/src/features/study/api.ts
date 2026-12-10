import { apiRequest } from '../../lib/api'

export type TimerMode = 'FREE' | 'POMODORO'
export type PomodoroPhase = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK'

export type PomodoroState = {
  phase: PomodoroPhase
  /** Seconds done in the current phase when the server answered (pauses excluded). */
  phaseElapsedSeconds: number
  phaseLengthSeconds: number
  /** Pomodoros finished in this session (RN12, RN13). */
  completed: number
  longBreakEvery: number
  autoStart: boolean
}

export type Timer = {
  courseId: string
  courseName: string | null
  courseColor: string | null
  lessonId: string | null
  lessonTitle: string | null
  mode: TimerMode
  startedAt: string
  /** Also true while a Pomodoro phase waits for "Começar". */
  paused: boolean
  /** Study seconds when the server answered: pauses and Pomodoro breaks excluded (RN11). */
  elapsedSeconds: number
  serverTime: string
  /** RN04: the app must ask "still studying?". */
  confirmationRequired: boolean
  confirmationDeadline: string | null
  pomodoro: PomodoroState | null
}

export type StudySettings = {
  focusMinutes: number
  shortBreakMinutes: number
  longBreakMinutes: number
  autoStartNextPhase: boolean
  /** RN06: minutes a day needs for the streak. */
  streakMinMinutes: number
  /** HU07: the mode offered next time. */
  lastMode: TimerMode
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
  start: (courseId: string, lessonId: string | null, mode: TimerMode) =>
    apiRequest<Timer>('/timer', { method: 'POST', body: { courseId, lessonId, mode } }),
  pause: () => apiRequest<Timer>('/timer/pause', { method: 'POST' }),
  resume: () => apiRequest<Timer>('/timer/resume', { method: 'POST' }),
  confirm: () => apiRequest<Timer>('/timer/confirm', { method: 'POST' }),
  skipBreak: () => apiRequest<Timer>('/timer/skip-break', { method: 'POST' }),
  interrupt: () => apiRequest<Timer>('/timer/interrupt', { method: 'POST' }),
  stop: () => apiRequest<StopResult>('/timer/stop', { method: 'POST' }),
  discard: () => apiRequest<void>('/timer', { method: 'DELETE' }),
}

export const sessionsApi = {
  list: () => apiRequest<StudySession[]>('/sessions'),
  create: (input: SessionInput) => apiRequest<StudySession>('/sessions', { method: 'POST', body: input }),
  update: (id: string, input: SessionInput) => apiRequest<StudySession>(`/sessions/${id}`, { method: 'PUT', body: input }),
  remove: (id: string) => apiRequest<void>(`/sessions/${id}`, { method: 'DELETE' }),
}

export const settingsApi = {
  get: () => apiRequest<StudySettings>('/settings/study'),
  update: (input: Omit<StudySettings, 'lastMode'>) => apiRequest<StudySettings>('/settings/study', { method: 'PUT', body: input }),
}

export const studyKeys = {
  timer: ['timer'] as const,
  sessions: ['sessions'] as const,
  settings: ['settings', 'study'] as const,
  /** The session that was just saved, waiting for its optional note (RF08). */
  notePrompt: ['notePrompt'] as const,
}
