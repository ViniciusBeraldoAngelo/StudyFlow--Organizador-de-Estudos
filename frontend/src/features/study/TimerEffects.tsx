import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { useToast } from '../../components/ui/ToastContext'
import { LessonNoteDialog } from '../courses/LessonNoteDialog'
import { studyKeys, type PomodoroState, type StudySession } from './api'
import { playChime } from './chime'
import { formatDuration, formatTime } from './format'
import { useLiveTimer, useTimerActions, useTimerStatus } from './useTimer'

/**
 * Timer behaviour that must happen once, whatever the screen: the end-of-phase chime and message
 * (RF17), the "still studying?" question (RN04), the notice of a session closed without an answer, and
 * the optional note right after stopping (HU03).
 */
export function TimerEffects() {
  const status = useTimerStatus()
  const queryClient = useQueryClient()
  const toast = useToast()
  const actions = useTimerActions()
  const timer = status.data?.timer ?? null
  const live = useLiveTimer(timer, status.dataUpdatedAt)

  const autoStopped = status.data?.autoStopped
  useEffect(() => {
    if (autoStopped) {
      toast({
        message: `Passaram 4 horas sem resposta, então a sessão foi salva até o aviso (${formatDuration(autoStopped.durationSeconds)}).`,
      })
    }
  }, [autoStopped, toast])

  // A phase ran out on screen: signal it and ask the server for the next phase.
  const pomodoro = timer?.pomodoro
  const phaseKey = pomodoro ? `${timer.startedAt}|${pomodoro.completed}|${pomodoro.phase}` : null
  const signalled = useRef<string | null>(null)
  const ending = phaseKey !== null && !timer?.paused && live.phaseRemaining === 0
  const updatedAt = status.dataUpdatedAt
  useEffect(() => {
    if (!ending) return
    const refresh = () => void queryClient.invalidateQueries({ queryKey: studyKeys.timer })
    if (signalled.current !== phaseKey) {
      signalled.current = phaseKey
      playChime()
      refresh()
      return
    }
    // The server's clock may be a second behind: ask again until the next phase shows up.
    const retry = setTimeout(refresh, 2000)
    return () => clearTimeout(retry)
  }, [ending, phaseKey, updatedAt, queryClient])

  // When the next phase arrives after a signal, say what comes now.
  const previous = useRef<PomodoroState | null>(null)
  useEffect(() => {
    const before = previous.current
    previous.current = pomodoro ?? null
    if (!before || !pomodoro || before.phase === pomodoro.phase) return
    if (signalled.current === null) return
    signalled.current = null
    toast({ message: phaseMessage(pomodoro) })
  }, [pomodoro, toast])

  // Set by "Parar"/"Encerrar" when a session was saved; cleared when the note is saved or skipped.
  const notePrompt = useQuery<StudySession | null>({ queryKey: studyKeys.notePrompt, queryFn: () => null, enabled: false })
  const closeNote = useCallback(() => queryClient.setQueryData(studyKeys.notePrompt, null), [queryClient])

  if (!timer?.confirmationRequired) {
    const saved = notePrompt.data
    if (!saved) return null
    return <LessonNoteDialog key={saved.id} courseId={saved.courseId} lessonId={saved.lessonId} savedSeconds={saved.durationSeconds} onClose={closeNote} />
  }

  return (
    <Dialog
      role="alertdialog"
      title="Ainda estudando?"
      description={
        <>
          O cronômetro passou de 4 horas de estudo. Se você não responder
          {timer.confirmationDeadline ? ` até ${formatTime(timer.confirmationDeadline)}` : ''}, a sessão é salva até o
          momento deste aviso.
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Button data-autofocus loading={actions.confirm.isPending} onClick={() => actions.confirm.mutate()}>
          Sim, continuar
        </Button>
        <Button variant="secondary" loading={actions.stop.isPending} onClick={() => actions.stop.mutate({})}>
          Encerrar sessão
        </Button>
      </div>
    </Dialog>
  )
}

function phaseMessage(pomodoro: PomodoroState): string {
  const minutes = Math.round(pomodoro.phaseLengthSeconds / 60)
  const waiting = pomodoro.autoStart ? '' : ' Toque em Começar quando quiser.'
  if (pomodoro.phase === 'LONG_BREAK') return `${pomodoro.longBreakEvery} pomodoros! Hora de uma pausa longa de ${minutes} min.${waiting}`
  if (pomodoro.phase === 'SHORT_BREAK') return `Pomodoro concluído! Pausa curta de ${minutes} min.${waiting}`
  return `Pausa encerrada. Próximo pomodoro de foco.${waiting}`
}
