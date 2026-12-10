import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Spinner } from '../../components/ui/Spinner'
import { CourseGlyph } from '../courses/CourseGlyph'
import type { PomodoroPhase, StopResult, Timer } from './api'
import { formatClock, formatDuration, PHASE_LABELS, pomodoroCount } from './format'
import { PomodoroSettingsDialog } from './PomodoroSettingsDialog'
import { StudyNowButton } from './StudyNowButton'
import { useLiveTimer, useStudySettings, useTimerActions, useTimerStatus } from './useTimer'

/** Background and accent per phase, as in the approved prototype. */
const TONES: Record<PomodoroPhase | 'FREE', { background: string; accent: string; pill: string; ink: string }> = {
  FOCUS: { background: '#EEF4FF', accent: '#2563EB', pill: '#DBEAFE', ink: '#1E40AF' },
  SHORT_BREAK: { background: '#E9FBF6', accent: '#0D9488', pill: '#CCFBF1', ink: '#115E59' },
  LONG_BREAK: { background: '#F3F0FF', accent: '#7C3AED', pill: '#EDE9FE', ink: '#5B21B6' },
  FREE: { background: '#F4F6FA', accent: '#0F172A', pill: '#E2E8F0', ink: '#0F172A' },
}

const RING = 2 * Math.PI * 28

/** The study screen (RF05, RF17): one big clock, the phase, and the controls, with nothing else around. */
export function FocusPage() {
  const status = useTimerStatus()
  const [result, setResult] = useState<{ stop: StopResult; courseName: string | null } | null>(null)

  if (result) return <Summary result={result.stop} courseName={result.courseName} />
  if (status.isPending) {
    return (
      <div role="status" className="flex min-h-dvh items-center justify-center text-blue-600">
        <Spinner className="size-7" />
        <span className="sr-only">Carregando cronômetro…</span>
      </div>
    )
  }
  const timer = status.data?.timer
  if (!timer) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-extrabold tracking-tight">Nenhum cronômetro rodando</h1>
        <p className="text-slate-600">Escolha um curso para começar a estudar.</p>
        <StudyNowButton />
        <Link to="/" className="font-semibold text-blue-700 underline-offset-4 hover:underline">
          Voltar ao painel
        </Link>
      </main>
    )
  }
  return (
    <RunningTimer
      timer={timer}
      receivedAt={status.dataUpdatedAt}
      onStopped={(stop) => setResult({ stop, courseName: timer.courseName })}
    />
  )
}

function RunningTimer({ timer, receivedAt, onStopped }: { timer: Timer; receivedAt: number; onStopped: (result: StopResult) => void }) {
  const live = useLiveTimer(timer, receivedAt)
  const actions = useTimerActions()
  const settings = useStudySettings()
  const [adjusting, setAdjusting] = useState(false)
  const pomodoro = timer.pomodoro
  const tone = TONES[pomodoro?.phase ?? 'FREE']
  const waiting = Boolean(pomodoro && timer.paused && live.phaseElapsed === 0)
  const inFocus = pomodoro?.phase === 'FOCUS'

  const clock = pomodoro ? formatClock(live.phaseRemaining) : formatClock(live.study)
  const hint = pomodoro ? `de ${formatClock(pomodoro.phaseLengthSeconds)}` : timer.paused ? 'pausado' : 'contando o tempo'
  const progress = pomodoro ? live.phaseElapsed / pomodoro.phaseLengthSeconds : (live.study % 3600) / 3600
  const phaseLabel = pomodoro ? PHASE_LABELS[pomodoro.phase] : 'Cronômetro livre'
  // Dots for the current set of four: right after the fourth pomodoro, all four stay filled during the long break.
  const every = pomodoro?.longBreakEvery ?? 4
  const setDone = pomodoro ? (pomodoro.phase === 'LONG_BREAK' && pomodoro.completed > 0 ? every : pomodoro.completed % every) : 0
  const busy = Object.values(actions).some((action) => action.isPending)

  return (
    <div className="flex min-h-dvh flex-col transition-colors duration-500" style={{ backgroundColor: tone.background }}>
      <header className="flex items-center gap-2.5 px-4 pt-3.5">
        <Link to="/" aria-label="Fechar e voltar ao painel" className="flex size-11 items-center justify-center rounded-full bg-white/80 text-slate-700 transition active:scale-95">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </Link>
        <p className="flex-1 text-center text-sm font-bold text-slate-600">{pomodoro ? 'Pomodoro' : 'Modo livre'}</p>
        {pomodoro && settings.data ? (
          <button type="button" onClick={() => setAdjusting(true)} aria-label="Ajustes do Pomodoro" className="flex size-11 items-center justify-center rounded-full bg-white/80 text-slate-700 transition active:scale-95">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
              <circle cx="16" cy="6" r="2" />
              <circle cx="10" cy="12" r="2" />
              <circle cx="18" cy="18" r="2" />
            </svg>
          </button>
        ) : (
          <span className="size-11" aria-hidden="true" />
        )}
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-5 px-6 pt-5 pb-8">
        <p className="flex max-w-full items-center gap-2 rounded-full border border-slate-900/10 bg-white py-1.5 pr-4 pl-1.5 text-sm font-semibold">
          <CourseGlyph name={timer.courseName ?? '?'} color={timer.courseColor ?? '#64748B'} />
          <span className="truncate">{[timer.courseName, timer.lessonTitle].filter(Boolean).join(' · ')}</span>
        </p>

        <p className="rounded-full px-3.5 py-1.5 text-sm font-extrabold tracking-wide transition-colors" style={{ backgroundColor: tone.pill, color: tone.ink }}>
          {phaseLabel}
          {waiting ? ' · aguardando' : timer.paused ? ' · pausado' : ''}
        </p>

        <div className="relative size-[min(272px,72vw)]">
          <svg viewBox="0 0 64 64" className="size-full -rotate-90" role="img" aria-label={pomodoro ? `${phaseLabel}: faltam ${formatDuration(live.phaseRemaining)}` : `Tempo de estudo: ${formatDuration(live.study)}`}>
            <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(15,23,42,0.07)" strokeWidth="3.2" />
            <circle
              cx="32"
              cy="32"
              r="28"
              fill="none"
              stroke={tone.accent}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray={RING}
              strokeDashoffset={RING * (1 - Math.min(1, progress))}
              className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
            />
          </svg>
          <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
            <span className="text-[clamp(2.75rem,14vw,3.75rem)] font-extrabold tracking-tighter tabular-nums">{clock}</span>
            <span className="text-sm text-slate-600">{hint}</span>
          </div>
        </div>

        {pomodoro && (
          <div role="img" aria-label={`${setDone} de ${every} pomodoros até a pausa longa`} className="flex gap-2.5">
            {Array.from({ length: every }, (_, index) => {
              const done = index < setDone
              const current = inFocus && index === setDone
              return (
                <span
                  key={index}
                  className={`size-3.5 rounded-full border-2 transition-colors duration-300 ${current && !timer.paused ? 'animate-breathe' : ''}`}
                  style={{ backgroundColor: done ? '#2563EB' : 'transparent', borderColor: done || current ? '#2563EB' : 'rgba(15,23,42,0.2)' }}
                />
              )
            })}
          </div>
        )}

        <div className="flex items-center gap-5">
          {pomodoro ? (
            inFocus ? (
              <SecondaryButton disabled={busy || live.phaseElapsed === 0} onClick={() => actions.interrupt.mutate()}>
                Interromper
              </SecondaryButton>
            ) : (
              <SecondaryButton disabled={busy} onClick={() => actions.skipBreak.mutate()}>
                Pular pausa
              </SecondaryButton>
            )
          ) : (
            <span className="w-24" aria-hidden="true" />
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => (timer.paused ? actions.resume.mutate() : actions.pause.mutate())}
            aria-label={waiting ? 'Começar' : timer.paused ? 'Retomar' : 'Pausar'}
            className="flex size-20 items-center justify-center rounded-full text-white transition active:scale-95 disabled:opacity-70"
            style={{ backgroundColor: tone.accent, boxShadow: `0 16px 30px -14px ${tone.accent}` }}
          >
            {timer.paused ? (
              <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="size-8" fill="currentColor" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            )}
          </button>

          <SecondaryButton
            disabled={busy}
            onClick={() => {
              // A promise, not a callback: this screen unmounts as soon as the timer is gone.
              actions.stop.mutateAsync({ quiet: true }).then(onStopped, () => undefined)
            }}
          >
            Encerrar
          </SecondaryButton>
        </div>

        <section aria-label="Nesta sessão" className="mt-auto w-full rounded-[20px] bg-white/80 px-5 py-4 text-center">
          <p className="text-[13px] font-semibold text-slate-500">Nesta sessão</p>
          <p className="mt-0.5 text-lg font-extrabold">
            {pomodoro ? `${pomodoroCount(pomodoro.completed)} · ` : ''}
            {formatDuration(live.study)} de {pomodoro ? 'foco' : 'estudo'}
          </p>
          <p className="mt-0.5 text-[13px] text-slate-500">{pomodoro ? 'Pausas não contam como horas de estudo' : 'Todo o tempo conta como estudo'}</p>
        </section>
      </main>

      {adjusting && settings.data && <PomodoroSettingsDialog settings={settings.data} onClose={() => setAdjusting(false)} />}
    </div>
  )
}

function SecondaryButton({ disabled, onClick, children }: { disabled?: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="h-12 w-24 rounded-2xl border border-slate-900/10 bg-white text-[13px] font-bold transition active:scale-95 disabled:opacity-45"
    >
      {children}
    </button>
  )
}

/** After "Encerrar": what was saved, and where to go next. */
function Summary({ result, courseName }: { result: StopResult; courseName: string | null }) {
  const navigate = useNavigate()
  const session = result.session
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 text-center">
      <span className="animate-pop mx-auto flex size-16 items-center justify-center rounded-full bg-blue-600 text-white">
        <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 12l5 5 9-10" />
        </svg>
      </span>
      <div role="status">
        <h1 className="text-2xl font-extrabold tracking-tight">{result.discarded ? 'Nada foi salvo' : 'Sessão salva'}</h1>
        <p className="mt-1 text-slate-600">
          {result.discarded || !session
            ? 'Sessões com menos de 1 minuto não são salvas.'
            : `${session.source === 'POMODORO' ? `${pomodoroCount(session.pomodorosCompleted)} · ` : ''}${formatDuration(session.durationSeconds)} de ${
                session.source === 'POMODORO' ? 'foco' : 'estudo'
              }${courseName ? ` em ${courseName}` : ''}`}
        </p>
      </div>
      <div className="mt-2 grid gap-2">
        <button type="button" onClick={() => navigate('/')} className="min-h-12 rounded-2xl bg-blue-600 px-5 font-bold text-white transition hover:bg-blue-700 active:scale-[0.97]">
          Ir ao painel
        </button>
        <Link to="/sessoes" className="inline-flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 bg-white px-5 font-bold transition hover:bg-slate-50 active:scale-[0.97]">
          Ver sessões
        </Link>
      </div>
    </main>
  )
}
