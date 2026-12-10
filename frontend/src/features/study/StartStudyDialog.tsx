import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Spinner } from '../../components/ui/Spinner'
import { coursesApi, courseKeys, lessonsApi, type Course } from '../courses/api'
import { CourseGlyph } from '../courses/CourseGlyph'
import type { StudySettings, TimerMode } from './api'
import { PomodoroSettingsForm } from './PomodoroSettingsDialog'
import { lastCourseId, useStudySettings, useTimerActions } from './useTimer'

/**
 * HU02 and HU07: choose the course (the last one used comes selected) and the mode (the last one used,
 * too), then start. From the dashboard that is two taps: "Estudar agora", then "Começar" (RNF01).
 */
export function StartStudyDialog({ onClose }: { onClose: () => void }) {
  const courses = useQuery({ queryKey: courseKeys.all, queryFn: coursesApi.list })
  const settings = useStudySettings()
  const [adjusting, setAdjusting] = useState(false)
  // Kept here so it survives a trip to the Pomodoro settings.
  const [modeChoice, setModeChoice] = useState<TimerMode | null>(null)
  const mode = modeChoice ?? settings.data?.lastMode ?? 'FREE'
  const active = courses.data?.filter((course) => course.status === 'ACTIVE') ?? []

  if (adjusting && settings.data) {
    return (
      <Dialog title="Ajustes do Pomodoro" description="Valem a partir do próximo Pomodoro que você começar." onClose={() => setAdjusting(false)}>
        <PomodoroSettingsForm settings={settings.data} onDone={() => setAdjusting(false)} />
      </Dialog>
    )
  }

  return (
    <Dialog title="Estudar agora" description="O cronômetro continua contando mesmo se você fechar o app." onClose={onClose}>
      {(courses.isPending || settings.isPending) && (
        <div role="status" className="flex justify-center py-6 text-blue-600">
          <Spinner className="size-6" />
          <span className="sr-only">Carregando…</span>
        </div>
      )}
      {courses.isError && <p className="text-red-700">Não foi possível carregar seus cursos. Tente de novo.</p>}
      {courses.data && active.length === 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-slate-600">Você não tem cursos ativos. Ative um curso da fila ou cadastre um novo.</p>
          <Link to="/cursos" onClick={onClose} className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-blue-600 px-5 font-bold text-white transition hover:bg-blue-700">
            Ir para Cursos
          </Link>
        </div>
      )}
      {active.length > 0 && !settings.isPending && (
        <StartForm courses={active} settings={settings.data} mode={mode} onModeChange={setModeChoice} onAdjust={() => setAdjusting(true)} />
      )}
    </Dialog>
  )
}

const MODES: { value: TimerMode; label: string }[] = [
  { value: 'FREE', label: 'Livre' },
  { value: 'POMODORO', label: 'Pomodoro' },
]

type StartFormProps = {
  courses: Course[]
  settings: StudySettings | undefined
  mode: TimerMode
  onModeChange: (mode: TimerMode) => void
  onAdjust: () => void
}

function StartForm({ courses, settings, mode, onModeChange, onAdjust }: StartFormProps) {
  const navigate = useNavigate()
  const remembered = lastCourseId()
  const [courseId, setCourseId] = useState(courses.find((course) => course.id === remembered)?.id ?? courses[0].id)
  const [lessonChoice, setLessonChoice] = useState<string | null>(null)
  const lessonFieldId = useId()
  const { start } = useTimerActions()

  const lessons = useQuery({ queryKey: courseKeys.lessons(courseId), queryFn: () => lessonsApi.list(courseId) })
  const nextLesson = lessons.data?.find((lesson) => !lesson.completed)
  // Until the user picks one, the next unfinished lesson is suggested.
  const lessonId = lessonChoice ?? nextLesson?.id ?? ''
  const modeIndex = MODES.findIndex((item) => item.value === mode)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        start.mutate({ courseId, lessonId: lessonId || null, mode }, { onSuccess: () => navigate('/estudar') })
      }}
    >
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Modo</legend>
        <div className="relative grid grid-cols-2 rounded-2xl bg-slate-100 p-1">
          <span
            aria-hidden="true"
            className="absolute inset-y-1 rounded-xl bg-white shadow-[0_2px_6px_rgba(15,23,42,0.12)] transition-[left] duration-300 ease-out"
            style={{ left: `calc(4px + ${modeIndex} * (100% - 8px) / 2)`, width: 'calc((100% - 8px) / 2)' }}
          />
          {MODES.map((option) => (
            <label key={option.value} className="relative cursor-pointer">
              <input type="radio" name="mode" value={option.value} checked={mode === option.value} onChange={() => onModeChange(option.value)} className="peer sr-only" />
              <span className="flex min-h-10 items-center justify-center rounded-xl text-sm font-bold text-slate-500 transition-colors peer-checked:text-slate-900 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600">
                {option.label}
              </span>
            </label>
          ))}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-500">
          {mode === 'POMODORO' && settings
            ? `${settings.focusMinutes} min de foco · ${settings.shortBreakMinutes} de pausa · ${settings.longBreakMinutes} de pausa longa`
            : 'Todo o tempo conta como estudo.'}
          {mode === 'POMODORO' && settings && (
            <button type="button" onClick={onAdjust} className="min-h-8 font-semibold text-blue-700 underline-offset-4 hover:underline">
              Ajustar
            </button>
          )}
        </p>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-slate-800">Curso</legend>
        {courses.map((course) => (
          <label key={course.id} className="cursor-pointer">
            <input
              type="radio"
              name="course"
              value={course.id}
              checked={course.id === courseId}
              onChange={() => {
                setCourseId(course.id)
                setLessonChoice(null)
              }}
              className="peer sr-only"
            />
            <span className="flex min-h-14 items-center gap-3 rounded-2xl border border-slate-200 p-2.5 pr-4 transition peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600">
              <CourseGlyph name={course.name} color={course.color} />
              <span className="flex-1 leading-snug font-semibold">{course.name}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {lessons.data && lessons.data.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={lessonFieldId} className="text-sm font-semibold text-slate-800">
            Aula
          </label>
          <select
            id={lessonFieldId}
            value={lessonId}
            onChange={(event) => setLessonChoice(event.target.value)}
            className="h-12 rounded-2xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          >
            <option value="">Sem aula específica</option>
            {lessons.data.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.position}. {lesson.title}
                {lesson.completed ? ' (concluída)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}

      <Button type="submit" loading={start.isPending} data-autofocus>
        Começar
      </Button>
    </form>
  )
}
