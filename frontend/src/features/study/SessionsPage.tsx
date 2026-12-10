import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useToast } from '../../components/ui/ToastContext'
import { courseKeys } from '../courses/api'
import { CourseGlyph } from '../courses/CourseGlyph'
import { sessionsApi, studyKeys, type StudySession } from './api'
import { dayLabel, formatDuration, formatTime, localDay, pomodoroCount, startOfWeek } from './format'

/** Waits for the undo window of the toast before really deleting (Nielsen 3, user control). */
const DELETE_DELAY_MS = 4600

/** RF07: the study history of the last 30 days, grouped by day. */
export function SessionsPage() {
  const sessions = useQuery({ queryKey: studyKeys.sessions, queryFn: sessionsApi.list })
  const queryClient = useQueryClient()
  const toast = useToast()
  const [hidden, setHidden] = useState<Set<string>>(() => new Set())
  const pending = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const visible = (sessions.data ?? []).filter((session) => !hidden.has(session.id))
  const weekStart = startOfWeek().getTime()
  const thisWeek = visible.filter((session) => new Date(session.startedAt).getTime() >= weekStart)
  const weekSeconds = thisWeek.reduce((sum, session) => sum + session.durationSeconds, 0)

  function remove(session: StudySession) {
    setHidden((current) => new Set(current).add(session.id))
    const unhide = () =>
      setHidden((current) => {
        const next = new Set(current)
        next.delete(session.id)
        return next
      })

    pending.current.set(
      session.id,
      setTimeout(() => {
        pending.current.delete(session.id)
        sessionsApi
          .remove(session.id)
          .then(() => {
            void queryClient.invalidateQueries({ queryKey: studyKeys.sessions })
            void queryClient.invalidateQueries({ queryKey: courseKeys.all })
          })
          .catch(() => {
            unhide()
            toast({ message: 'Não foi possível excluir a sessão.' })
          })
      }, DELETE_DELAY_MS),
    )

    toast({
      message: 'Sessão excluída.',
      action: {
        label: 'Desfazer',
        onClick: () => {
          clearTimeout(pending.current.get(session.id))
          pending.current.delete(session.id)
          unhide()
        },
      },
    })
  }

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-5 pt-6">
      <header className="animate-rise flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-extrabold tracking-tight">Sessões</h1>
        <Link
          to="/sessoes/nova"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border border-slate-300 bg-white pr-3.5 pl-2.5 text-sm font-bold transition hover:bg-slate-50 active:scale-[0.97]"
        >
          <svg viewBox="0 0 24 24" className="size-[17px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Lançar manual
        </Link>
      </header>

      {sessions.isPending && (
        <div role="status" aria-label="Carregando sessões" className="flex flex-col gap-3">
          <div className="h-20 animate-pulse rounded-[18px] bg-white" />
          <div className="h-16 animate-pulse rounded-[18px] bg-white" />
          <div className="h-16 animate-pulse rounded-[18px] bg-white" />
        </div>
      )}

      {sessions.isError && (
        <div className="flex flex-col gap-3">
          <Alert title="Não foi possível carregar suas sessões">Tente de novo em instantes.</Alert>
          <Button variant="secondary" size="sm" onClick={() => sessions.refetch()} className="self-start">
            Tentar de novo
          </Button>
        </div>
      )}

      {sessions.data && (
        <>
          <section className="animate-rise grid grid-cols-2 gap-2.5 [animation-delay:60ms]">
            <Stat label="Esta semana" value={formatDuration(weekSeconds)} />
            <Stat label="Sessões na semana" value={String(thisWeek.length)} />
          </section>

          {visible.length === 0 ? (
            <div className="animate-rise flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-slate-300 px-6 py-10 text-center">
              <p className="text-lg font-bold">Nenhuma sessão nos últimos 30 dias</p>
              <p className="max-w-sm text-slate-500">Use o cronômetro no Painel ou lance uma sessão que você esqueceu de cronometrar.</p>
            </div>
          ) : (
            groupByDay(visible).map((group, index) => (
              <section key={group.day} aria-labelledby={`day-${group.day}`} className="animate-rise flex flex-col gap-2" style={{ animationDelay: `${100 + index * 50}ms` }}>
                <div className="flex items-baseline justify-between px-1">
                  <h2 id={`day-${group.day}`} className="text-[13px] font-bold tracking-wide text-slate-600 uppercase">
                    {dayLabel(group.day)}
                  </h2>
                  <span className="text-[13px] font-bold text-slate-600">{formatDuration(group.seconds)}</span>
                </div>
                <ul className="flex flex-col gap-2">
                  {group.sessions.map((session) => (
                    <SessionRow key={session.id} session={session} onDelete={() => remove(session)} />
                  ))}
                </ul>
              </section>
            ))
          )}
          {visible.length > 0 && <p className="text-center text-sm text-slate-500">Mostrando os últimos 30 dias.</p>}
        </>
      )}
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] border border-slate-200/70 bg-white px-4 py-3.5">
      <p className="text-[13px] text-slate-500">{label}</p>
      <p className="mt-1 text-[26px] font-extrabold tracking-tight tabular-nums">{value}</p>
    </div>
  )
}


function SessionRow({ session, onDelete }: { session: StudySession; onDelete: () => void }) {
  const name = session.courseName ?? 'Curso excluído'
  const meta = [
    `${formatTime(session.startedAt)}–${formatTime(session.endedAt)}`,
    formatDuration(session.durationSeconds),
    session.lessonTitle,
    session.source === 'MANUAL' ? 'Manual' : session.source === 'POMODORO' ? pomodoroCount(session.pomodorosCompleted) : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li className="flex items-center gap-3 rounded-[18px] border border-slate-200/70 bg-white py-1 pr-1 pl-3">
      <CourseGlyph name={name} color={session.courseColor ?? '#64748B'} />
      <div className="min-w-0 flex-1 py-2">
        <p className="line-clamp-2 leading-snug font-bold">{name}</p>
        <p className="mt-0.5 text-[13px] text-slate-500">{meta}</p>
      </div>
      <Link
        to={`/sessoes/${session.id}/editar`}
        aria-label={`Editar sessão de ${name} às ${formatTime(session.startedAt)}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 active:scale-90"
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 20h4L19 9l-4-4L4 16z" />
        </svg>
      </Link>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Excluir sessão de ${name} às ${formatTime(session.startedAt)}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-xl text-red-700 transition hover:bg-red-50 active:scale-90"
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
        </svg>
      </button>
    </li>
  )
}

function groupByDay(sessions: StudySession[]) {
  const groups: { day: string; seconds: number; sessions: StudySession[] }[] = []
  for (const session of sessions) {
    const day = localDay(new Date(session.startedAt))
    const last = groups[groups.length - 1]
    if (last?.day === day) {
      last.sessions.push(session)
      last.seconds += session.durationSeconds
    } else {
      groups.push({ day, seconds: session.durationSeconds, sessions: [session] })
    }
  }
  return groups
}
