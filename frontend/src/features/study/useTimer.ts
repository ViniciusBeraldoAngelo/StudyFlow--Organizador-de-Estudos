import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { courseKeys } from '../courses/api'
import { settingsApi, studyKeys, timerApi, type StopResult, type Timer, type TimerMode, type TimerStatus } from './api'
import { formatDuration, pomodoroCount } from './format'
import { unlockChime } from './chime'

const LAST_COURSE_KEY = 'studyflow:lastCourse'

/** The course used last, to preselect it next time (HU02). Storage may be unavailable, so failures are ignored. */
export function lastCourseId(): string | null {
  try {
    return localStorage.getItem(LAST_COURSE_KEY)
  } catch {
    return null
  }
}

function rememberCourse(courseId: string) {
  try {
    localStorage.setItem(LAST_COURSE_KEY, courseId)
  } catch {
    // Not important enough to bother the user.
  }
}

/**
 * The running timer, as known by the server (RF05). It is read again when the app comes back to the
 * foreground and once a minute, so the "still studying?" question (RN04) shows up on time.
 */
export function useTimerStatus() {
  return useQuery({
    queryKey: studyKeys.timer,
    queryFn: timerApi.status,
    staleTime: 0,
    refetchInterval: 60_000,
  })
}

/** Pomodoro lengths, auto-start and the last mode used (RF17, HU07). */
export function useStudySettings() {
  return useQuery({ queryKey: studyKeys.settings, queryFn: settingsApi.get, staleTime: 5 * 60_000 })
}

export type LiveTimer = {
  /** Study seconds (RN11: Pomodoro breaks excluded). */
  study: number
  /** Pomodoro only: seconds done and left in the current phase. */
  phaseElapsed: number
  phaseRemaining: number
}

/**
 * What the timer shows right now. The count starts from the server's numbers and adds the time passed
 * since the answer arrived, so a phone with the wrong clock still shows the right time.
 */
export function useLiveTimer(timer: Timer | null | undefined, receivedAt: number): LiveTimer {
  const [now, setNow] = useState(() => Date.now())
  const running = Boolean(timer && !timer.paused)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])

  if (!timer) return { study: 0, phaseElapsed: 0, phaseRemaining: 0 }
  const passed = timer.paused ? 0 : Math.max(0, Math.floor((Math.max(now, receivedAt) - receivedAt) / 1000))
  const pomodoro = timer.pomodoro
  if (!pomodoro) return { study: timer.elapsedSeconds + passed, phaseElapsed: 0, phaseRemaining: 0 }

  const phaseElapsed = Math.min(pomodoro.phaseLengthSeconds, pomodoro.phaseElapsedSeconds + passed)
  const focusGain = pomodoro.phase === 'FOCUS' ? phaseElapsed - pomodoro.phaseElapsedSeconds : 0
  return {
    study: timer.elapsedSeconds + focusGain,
    phaseElapsed,
    phaseRemaining: pomodoro.phaseLengthSeconds - phaseElapsed,
  }
}

/** The stopwatch seconds only (free-mode screens). */
export function useElapsedSeconds(timer: Timer | null | undefined, receivedAt: number): number {
  return useLiveTimer(timer, receivedAt).study
}

/** Start, pause, resume, confirm, skip, interrupt and stop, each updating the cached timer. */
export function useTimerActions() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const setTimer = (timer: Timer | null) =>
    queryClient.setQueryData<TimerStatus>(studyKeys.timer, { timer, autoStopped: null })

  const onError = (error: unknown) => {
    if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
      // The timer changed elsewhere (another device, or RN04 closed it): show the server's view.
      void queryClient.invalidateQueries({ queryKey: studyKeys.timer })
      void queryClient.invalidateQueries({ queryKey: studyKeys.sessions })
    }
    toast({ message: error instanceof ApiError ? error.message : 'Não foi possível falar com o servidor.' })
  }

  const start = useMutation({
    mutationFn: ({ courseId, lessonId, mode }: { courseId: string; lessonId: string | null; mode: TimerMode }) => {
      // A tap is the moment browsers allow sound, so the end-of-phase chime is prepared now.
      if (mode === 'POMODORO') unlockChime()
      return timerApi.start(courseId, lessonId, mode)
    },
    onSuccess: (timer) => {
      rememberCourse(timer.courseId)
      setTimer(timer)
      queryClient.setQueryData(studyKeys.settings, (current: unknown) =>
        current && typeof current === 'object' ? { ...current, lastMode: timer.mode } : current,
      )
    },
    onError,
  })
  const pause = useMutation({ mutationFn: timerApi.pause, onSuccess: setTimer, onError })
  const resume = useMutation({
    mutationFn: () => {
      unlockChime()
      return timerApi.resume()
    },
    onSuccess: setTimer,
    onError,
  })
  const confirm = useMutation({ mutationFn: timerApi.confirm, onSuccess: setTimer, onError })
  const skipBreak = useMutation({ mutationFn: timerApi.skipBreak, onSuccess: setTimer, onError })
  const interrupt = useMutation({
    mutationFn: timerApi.interrupt,
    onSuccess: (timer) => {
      setTimer(timer)
      toast({ message: 'Pomodoro interrompido: não conta como concluído, mas os minutos de foco valem como estudo.' })
    },
    onError,
  })

  const stop = useMutation({
    /** `quiet`: the caller shows its own summary instead of a toast. */
    mutationFn: (_options?: { quiet?: boolean }) => timerApi.stop(),
    onSuccess: (result: StopResult, options) => {
      setTimer(null)
      void queryClient.invalidateQueries({ queryKey: studyKeys.sessions })
      void queryClient.invalidateQueries({ queryKey: courseKeys.all })
      // HU03: right after stopping, offer to write about the lesson.
      if (result.session) queryClient.setQueryData(studyKeys.notePrompt, result.session)
      if (!options?.quiet) toast({ message: stopMessage(result) })
    },
    onError,
  })

  return { start, pause, resume, confirm, skipBreak, interrupt, stop }
}

/** What to tell the user after stopping. */
export function stopMessage(result: StopResult): string {
  if (result.discarded) return 'Sessões com menos de 1 minuto não são salvas.'
  const pomodoros = result.session?.source === 'POMODORO' ? `${pomodoroCount(result.session.pomodorosCompleted)} · ` : ''
  return `Sessão salva: ${pomodoros}${formatDuration(result.elapsedSeconds)} de estudo.`
}
