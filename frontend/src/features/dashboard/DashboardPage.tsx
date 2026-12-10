import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth/AuthContext'
import { CourseGlyph } from '../courses/CourseGlyph'
import { formatDay } from '../courses/presentation'
import { formatClock, formatDuration } from '../study/format'
import { StudyNowButton } from '../study/StudyNowButton'
import { useLiveTimer, useTimerStatus } from '../study/useTimer'
import { dashboardApi, dashboardKey, type Dashboard, type DashboardCourse, type PaceStatus } from './api'

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
const SHORT_WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

function parseDay(day: string) {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

/** "Quinta, 10 de dezembro" */
function longDate(day: string) {
  const date = parseDay(day)
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} de ${MONTHS[date.getMonth()]}`
}

function greeting(hour: number) {
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** RF09: the home screen. The week, the streak, the active courses and the hours per day, at a glance (HU04). */
export function DashboardPage() {
  const { user, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const [hour] = useState(() => new Date().getHours())
  // Read again whenever the screen opens, so a session that just ended shows up.
  const dashboard = useQuery({ queryKey: dashboardKey, queryFn: dashboardApi.get, staleTime: 0 })
  const firstName = user?.name.split(' ')[0] ?? ''

  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-4 px-5 pt-5">
      <header className="animate-rise flex items-center gap-3">
        <span aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[17px] font-bold text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          {dashboard.data && <p className="text-[13px] text-slate-500">{longDate(dashboard.data.today)}</p>}
          <h1 className="text-[21px] font-bold tracking-tight">
            {greeting(hour)}, {firstName}
          </h1>
        </div>
        <Button
          variant="secondary"
          size="sm"
          loading={leaving}
          aria-label="Sair"
          onClick={() => {
            setLeaving(true)
            void signOut()
          }}
          className="size-11 rounded-[14px] px-0"
        >
          {!leaving && (
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l4-4-4-4M14 12H4" />
            </svg>
          )}
        </Button>
      </header>

      {dashboard.isError && (
        <div className="flex flex-col gap-3">
          <Alert title="Não foi possível carregar o painel">Tente de novo em instantes.</Alert>
          <Button variant="secondary" size="sm" onClick={() => dashboard.refetch()} className="self-start">
            Tentar de novo
          </Button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4">
          <WeekCard dashboard={dashboard.data} />
          {dashboard.data ? <HoursChart dashboard={dashboard.data} /> : <div className="h-52 animate-pulse rounded-[20px] bg-white" />}
        </div>
        {dashboard.data ? <ActiveCourses courses={dashboard.data.courses} /> : <div className="h-64 animate-pulse rounded-[20px] bg-white" />}
      </div>
    </main>
  )
}

function WeekCard({ dashboard }: { dashboard: Dashboard | undefined }) {
  const status = useTimerStatus()
  const timer = status.data?.timer
  const live = useLiveTimer(timer, status.dataUpdatedAt)
  const streak = dashboard?.streak

  return (
    <section
      aria-labelledby="week-title"
      className="animate-rise flex flex-col gap-4 rounded-3xl bg-slate-900 p-5 text-white shadow-[0_20px_40px_-24px_rgba(15,23,42,0.7)] [animation-delay:60ms]"
    >
      <div>
        <h2 id="week-title" className="text-[13px] font-medium text-slate-300">
          Sua semana
        </h2>
        {dashboard ? (
          <>
            <p className="mt-1 text-4xl font-extrabold tracking-tight tabular-nums">{formatDuration(dashboard.weekSeconds)}</p>
            <p className="mt-0.5 text-sm text-slate-300">
              {dashboard.lastWeekSeconds > 0 ? `Semana passada: ${formatDuration(dashboard.lastWeekSeconds)}` : 'Nada registrado na semana passada'}
            </p>
          </>
        ) : (
          <div className="mt-2 h-14 w-40 animate-pulse rounded-xl bg-white/10" />
        )}
      </div>

      {streak && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-orange-400/15 px-2.5 py-1.5 text-[13px] font-semibold text-orange-300">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
              <path d="M12 2c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.2.4-2.2 1-3 .2 1.2 1 2 2 2-1.5-3 0-5.5 1-7.5zM7 14.5C7 18 9.2 21 12 21s5-3 5-6.5c0 2-1.5 3.5-3 3.5 1-2-.5-3.5-2-4.5.3 1.5-.5 2.8-2 3-1.5.2-2.8-1-3-2.5z" />
            </svg>
            {streak.days === 0 ? 'Comece uma sequência hoje' : `${streak.days} ${streak.days === 1 ? 'dia seguido' : 'dias seguidos'}`}
          </span>
          <span className="text-[13px] text-slate-400">
            {streak.days > 0 && !streak.todayCounts
              ? `Estude ${streak.minMinutesPerDay} min hoje para manter`
              : `mín. ${streak.minMinutesPerDay} min/dia`}
          </span>
        </div>
      )}

      {timer ? (
        <Link
          to="/estudar"
          className="flex min-h-13 items-center justify-center gap-2.5 rounded-2xl bg-blue-400/15 px-4 text-[15px] font-semibold text-blue-200 transition hover:bg-blue-400/25"
        >
          <span aria-hidden="true" className={`size-2 rounded-full bg-blue-400 ${timer.paused ? '' : 'animate-breathe'}`} />
          {timer.paused ? 'Pausado' : 'Estudando'} {timer.courseName} · {formatClock(timer.pomodoro ? live.phaseRemaining : live.study)}
        </Link>
      ) : (
        <StudyNowButton tone="light" className="w-full" />
      )}
    </section>
  )
}

/** Short label above a bar: "1h30", "40min". */
function barLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}min`
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`
}

function HoursChart({ dashboard }: { dashboard: Dashboard }) {
  const studied = dashboard.days.filter((day) => day.seconds > 0)
  const average = studied.length > 0 ? Math.round(dashboard.weekSeconds / studied.length) : 0
  // At least one hour of scale, so five minutes do not look like a full day.
  const scale = Math.max(3600, ...dashboard.days.map((day) => day.seconds))
  const summary = dashboard.days
    .map((day, index) => `${WEEKDAYS[(index + 1) % 7].toLowerCase()} ${day.seconds > 0 ? formatDuration(day.seconds) : 'nada'}`)
    .join(', ')

  return (
    <section aria-labelledby="hours-title" className="animate-rise flex flex-col gap-3.5 rounded-[20px] border border-slate-200/70 bg-white p-4 [animation-delay:200ms]">
      <div className="flex items-baseline justify-between">
        <h2 id="hours-title" className="text-[17px] font-bold">
          Horas por dia
        </h2>
        {average > 0 && <span className="text-[13px] text-slate-500">média {formatDuration(average)} por dia estudado</span>}
      </div>
      <div role="img" aria-label={`Horas por dia nesta semana: ${summary}.`} className="flex h-36 items-end gap-2.5">
        {dashboard.days.map((day, index) => {
          const isToday = day.date === dashboard.today
          const future = day.date > dashboard.today
          return (
            <div key={day.date} aria-hidden="true" className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              {day.seconds > 0 && <span className={`text-[11px] ${isToday ? 'font-bold text-slate-900' : 'text-slate-500'}`}>{barLabel(day.seconds)}</span>}
              <div
                className={`animate-grow-y w-full origin-bottom rounded-[10px] ${day.seconds > 0 ? (isToday ? 'bg-blue-600' : 'bg-blue-500/80') : future ? 'bg-slate-100' : 'bg-slate-200/70'}`}
                style={{ height: day.seconds > 0 ? `${Math.max(8, (day.seconds / scale) * 100)}%` : '6px', animationDelay: `${260 + index * 50}ms` }}
              />
              <span className={`text-xs ${isToday ? 'font-bold text-slate-900' : 'text-slate-500'}`}>{isToday ? 'Hoje' : SHORT_WEEKDAYS[index]}</span>
            </div>
          )
        })}
      </div>
      {studied.length === 0 && <p className="text-sm text-slate-500">Nenhuma sessão nesta semana ainda. Cada sessão aparece aqui como uma barra.</p>}
    </section>
  )
}

const PACE_BADGE: Record<PaceStatus, { label: string; className: string } | null> = {
  ON_TRACK: { label: 'No ritmo', className: 'bg-blue-100 text-blue-800' },
  BEHIND: { label: 'Atrasado', className: 'bg-orange-100 text-orange-800' },
  NO_DEADLINE: null,
  NO_LESSONS: { label: 'Sem aulas', className: 'bg-slate-100 text-slate-600' },
  FINISHED: { label: 'Tudo feito', className: 'bg-green-100 text-green-800' },
}

function perWeek(value: number) {
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${value === 1 ? 'aula' : 'aulas'}/semana`
}

function ActiveCourses({ courses }: { courses: DashboardCourse[] }) {
  return (
    <section aria-labelledby="courses-title" className="flex flex-col gap-2.5">
      <div className="animate-rise flex items-center justify-between [animation-delay:120ms]">
        <h2 id="courses-title" className="text-[17px] font-bold">
          Cursos ativos
        </h2>
        <Link to="/cursos" className="flex min-h-9 items-center gap-1 rounded-full bg-blue-50 px-3 text-[13px] font-semibold text-blue-700 transition hover:bg-blue-100">
          Ver todos
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
          </svg>
        </Link>
      </div>

      {courses.length === 0 && (
        <div className="animate-rise flex flex-col items-center gap-2 rounded-[20px] border-2 border-dashed border-slate-300 px-6 py-8 text-center">
          <p className="font-bold">Nenhum curso ativo</p>
          <p className="max-w-xs text-sm text-slate-500">Cadastre um curso ou ative um da fila para acompanhar o progresso aqui.</p>
          <Link to="/cursos" className="mt-1 font-bold text-blue-700 underline-offset-4 hover:underline">
            Ir para Cursos
          </Link>
        </div>
      )}

      {courses.map((course, index) => {
        const badge = PACE_BADGE[course.pace]
        const lessons = course.lessonCount === 0 ? 'Importe as aulas para acompanhar' : `${course.completedLessonCount} de ${course.lessonCount} aulas`
        const deadline = course.targetDate ? `prazo ${formatDay(course.targetDate)}` : course.lessonCount > 0 ? 'sem prazo' : null
        return (
          <Link
            key={course.id}
            to={`/cursos/${course.id}`}
            className="animate-rise flex flex-col gap-3 rounded-[20px] border border-slate-200/70 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(15,23,42,0.3)]"
            style={{ animationDelay: `${160 + index * 60}ms` }}
          >
            <div className="flex items-center gap-3">
              <CourseGlyph name={course.name} color={course.color} />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 leading-snug font-semibold">{course.name}</p>
                <p className="mt-0.5 text-[13px] text-slate-500">{[lessons, deadline].filter(Boolean).join(' · ')}</p>
                {course.pace === 'BEHIND' && course.requiredPerWeek !== null && (
                  <p className="mt-0.5 text-[13px] text-orange-800">
                    Precisa de {perWeek(course.requiredPerWeek)}; nas últimas 2 semanas: {perWeek(course.recentPerWeek)}
                  </p>
                )}
              </div>
              {badge ? (
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${badge.className}`}>{badge.label}</span>
              ) : (
                <span className="shrink-0 text-[13px] font-bold" style={{ color: course.color }}>
                  {course.progress}%
                </span>
              )}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={course.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.name}: ${course.progress}% concluído`}>
              <div className="animate-grow-x h-full origin-left rounded-full" style={{ width: `${course.progress}%`, backgroundColor: course.color, animationDelay: `${300 + index * 60}ms` }} />
            </div>
          </Link>
        )
      })}
    </section>
  )
}
