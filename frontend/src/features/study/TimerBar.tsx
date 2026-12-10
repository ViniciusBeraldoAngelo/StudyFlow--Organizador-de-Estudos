import { useEffect } from 'react'
import { Link } from 'react-router'
import { formatClock, formatDuration, PHASE_LABELS } from './format'
import { useLiveTimer, useTimerActions, useTimerStatus } from './useTimer'

/**
 * The running timer, fixed above the navigation on every screen (RNF02), with pause and stop
 * always one tap away. Tapping the time opens the full study screen.
 */
export function TimerBar() {
  const status = useTimerStatus()
  const actions = useTimerActions()
  const timer = status.data?.timer ?? null
  const live = useLiveTimer(timer, status.dataUpdatedAt)

  // Lets the page and the toasts make room for the bar.
  const visible = Boolean(timer)
  useEffect(() => {
    if (!visible) return
    document.body.dataset.timer = 'on'
    return () => {
      delete document.body.dataset.timer
    }
  }, [visible])

  if (!timer) return null

  const pomodoro = timer.pomodoro
  const busy = actions.pause.isPending || actions.resume.isPending || actions.stop.isPending
  const waiting = Boolean(pomodoro && timer.paused && live.phaseElapsed === 0)
  const state = pomodoro ? `${PHASE_LABELS[pomodoro.phase]}${waiting ? ' · aguardando' : timer.paused ? ' · pausado' : ''}` : timer.paused ? 'Pausado' : null
  const label = [state, timer.courseName, timer.lessonTitle].filter(Boolean).join(' · ')
  const shown = pomodoro ? live.phaseRemaining : live.study
  const spoken = pomodoro ? `${PHASE_LABELS[pomodoro.phase]}: faltam ${formatDuration(shown)}` : `Tempo de estudo: ${formatDuration(shown)}`
  const breakTone = pomodoro && pomodoro.phase !== 'FOCUS'

  return (
    <section
      aria-label="Cronômetro em andamento"
      className="animate-slide-up fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 lg:inset-x-auto lg:right-0 lg:bottom-6 lg:left-60 lg:px-6"
    >
      <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-[20px] bg-slate-900 py-2.5 pr-2.5 pl-4 text-white shadow-[0_18px_36px_-18px_rgba(15,23,42,0.8)]">
        <span
          aria-hidden="true"
          className={`size-2.5 shrink-0 rounded-full ${timer.paused ? 'bg-slate-500' : breakTone ? 'animate-breathe bg-teal-300' : 'animate-breathe bg-blue-400'}`}
        />
        <Link to="/estudar" aria-label={`Abrir o cronômetro. ${spoken}`} className="min-w-0 flex-1 rounded-lg focus-visible:outline-2 focus-visible:outline-blue-400">
          <p className="truncate text-xs text-slate-300">{label}</p>
          <p className="text-xl font-bold tabular-nums">{formatClock(shown)}</p>
        </Link>
        <button
          type="button"
          disabled={busy}
          onClick={() => (timer.paused ? actions.resume.mutate() : actions.pause.mutate())}
          className="min-h-11 rounded-xl border border-slate-600 px-3.5 text-sm font-semibold transition hover:bg-white/10 active:scale-95 disabled:opacity-60"
        >
          {waiting ? 'Começar' : timer.paused ? 'Retomar' : 'Pausar'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => actions.stop.mutate({})}
          className="min-h-11 rounded-xl bg-white px-3.5 text-sm font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95 disabled:opacity-60"
        >
          Parar
        </button>
      </div>
    </section>
  )
}
