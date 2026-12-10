import { useEffect } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { useToast } from '../../components/ui/ToastContext'
import { formatClock, formatDuration, formatTime } from './format'
import { useElapsedSeconds, useTimerActions, useTimerStatus } from './useTimer'

/**
 * The running timer, fixed above the navigation on every screen (RNF02), with pause and stop
 * always one tap away. It also asks "still studying?" after four hours (RN04).
 */
export function TimerBar() {
  const status = useTimerStatus()
  const toast = useToast()
  const actions = useTimerActions()
  const timer = status.data?.timer ?? null
  const elapsed = useElapsedSeconds(timer, status.dataUpdatedAt)

  const autoStopped = status.data?.autoStopped
  useEffect(() => {
    if (autoStopped) {
      toast({
        message: `Passaram 4 horas sem resposta, então a sessão foi salva até o aviso (${formatDuration(autoStopped.durationSeconds)}).`,
      })
    }
  }, [autoStopped, toast])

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

  const busy = actions.pause.isPending || actions.resume.isPending || actions.stop.isPending
  const label = [timer.courseName, timer.lessonTitle].filter(Boolean).join(' · ')

  return (
    <>
      <section
        aria-label="Cronômetro em andamento"
        className="animate-slide-up fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-30 lg:inset-x-auto lg:right-0 lg:bottom-6 lg:left-60 lg:px-6"
      >
        <div className="mx-auto flex max-w-2xl items-center gap-3 rounded-[20px] bg-slate-900 py-2.5 pr-2.5 pl-4 text-white shadow-[0_18px_36px_-18px_rgba(15,23,42,0.8)]">
          <span
            aria-hidden="true"
            className={`size-2.5 shrink-0 rounded-full ${timer.paused ? 'bg-slate-500' : 'animate-breathe bg-blue-400'}`}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-slate-300">
              {timer.paused ? 'Pausado · ' : ''}
              {label}
            </p>
            <p className="text-xl font-bold tabular-nums" aria-label={`Tempo de estudo: ${formatDuration(elapsed)}`}>
              {formatClock(elapsed)}
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => (timer.paused ? actions.resume.mutate() : actions.pause.mutate())}
            className="min-h-11 rounded-xl border border-slate-600 px-3.5 text-sm font-semibold transition hover:bg-white/10 active:scale-95 disabled:opacity-60"
          >
            {timer.paused ? 'Retomar' : 'Pausar'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => actions.stop.mutate()}
            className="min-h-11 rounded-xl bg-white px-3.5 text-sm font-bold text-slate-900 transition hover:bg-slate-100 active:scale-95 disabled:opacity-60"
          >
            Parar
          </button>
        </div>
      </section>

      {timer.confirmationRequired && (
        <Dialog
          role="alertdialog"
          title="Ainda estudando?"
          description={
            <>
              O cronômetro passou de 4 horas. Se você não responder
              {timer.confirmationDeadline ? ` até ${formatTime(timer.confirmationDeadline)}` : ''}, a sessão é salva até o
              momento deste aviso.
            </>
          }
        >
          <div className="grid gap-2 sm:grid-cols-2">
            <Button data-autofocus loading={actions.confirm.isPending} onClick={() => actions.confirm.mutate()}>
              Sim, continuar
            </Button>
            <Button variant="secondary" loading={actions.stop.isPending} onClick={() => actions.stop.mutate()}>
              Encerrar sessão
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}
