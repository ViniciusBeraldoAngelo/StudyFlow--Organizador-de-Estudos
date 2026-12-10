import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { courseKeys } from '../courses/api'
import { studyKeys, timerApi, type StopResult, type Timer, type TimerStatus } from './api'
import { formatDuration } from './format'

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

/**
 * Seconds shown on the stopwatch. The count starts from the server's number and adds the time passed
 * since the answer arrived, so a phone with the wrong clock still shows the right time.
 */
export function useElapsedSeconds(timer: Timer | null | undefined, receivedAt: number): number {
  const [now, setNow] = useState(() => Date.now())
  const running = Boolean(timer && !timer.paused)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [running])

  if (!timer) return 0
  if (timer.paused) return timer.elapsedSeconds
  return timer.elapsedSeconds + Math.max(0, Math.floor((Math.max(now, receivedAt) - receivedAt) / 1000))
}

/** Start, pause, resume, confirm, stop and discard, each updating the cached timer. */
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
    mutationFn: ({ courseId, lessonId }: { courseId: string; lessonId: string | null }) => timerApi.start(courseId, lessonId),
    onSuccess: (timer) => {
      rememberCourse(timer.courseId)
      setTimer(timer)
    },
    onError,
  })
  const pause = useMutation({ mutationFn: timerApi.pause, onSuccess: setTimer, onError })
  const resume = useMutation({ mutationFn: timerApi.resume, onSuccess: setTimer, onError })
  const confirm = useMutation({ mutationFn: timerApi.confirm, onSuccess: setTimer, onError })

  const stop = useMutation({
    mutationFn: timerApi.stop,
    onSuccess: (result: StopResult) => {
      setTimer(null)
      void queryClient.invalidateQueries({ queryKey: studyKeys.sessions })
      void queryClient.invalidateQueries({ queryKey: courseKeys.all })
      toast({
        message: result.discarded
          ? 'Sessões com menos de 1 minuto não são salvas.'
          : `Sessão salva: ${formatDuration(result.elapsedSeconds)} de estudo.`,
      })
    },
    onError,
  })

  return { start, pause, resume, confirm, stop }
}
