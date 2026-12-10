import { useQuery } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Spinner } from '../../components/ui/Spinner'
import { coursesApi, courseKeys, lessonsApi, type Course } from '../courses/api'
import { CourseGlyph } from '../courses/CourseGlyph'
import { lastCourseId, useTimerActions } from './useTimer'

/**
 * HU02: choose the course (the last one used comes selected) and start. From the dashboard that is
 * two taps: "Estudar agora", then "Começar" (RNF01).
 */
export function StartStudyDialog({ onClose }: { onClose: () => void }) {
  const courses = useQuery({ queryKey: courseKeys.all, queryFn: coursesApi.list })
  const active = courses.data?.filter((course) => course.status === 'ACTIVE') ?? []

  return (
    <Dialog title="Estudar agora" description="Escolha o curso. O cronômetro continua contando mesmo se você fechar o app." onClose={onClose}>
      {courses.isPending && (
        <div role="status" className="flex justify-center py-6 text-blue-600">
          <Spinner className="size-6" />
          <span className="sr-only">Carregando cursos…</span>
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
      {active.length > 0 && <StartForm courses={active} onStarted={onClose} />}
    </Dialog>
  )
}

function StartForm({ courses, onStarted }: { courses: Course[]; onStarted: () => void }) {
  const remembered = lastCourseId()
  const [courseId, setCourseId] = useState(courses.find((course) => course.id === remembered)?.id ?? courses[0].id)
  const [lessonChoice, setLessonChoice] = useState<string | null>(null)
  const lessonFieldId = useId()
  const { start } = useTimerActions()

  const lessons = useQuery({ queryKey: courseKeys.lessons(courseId), queryFn: () => lessonsApi.list(courseId) })
  const nextLesson = lessons.data?.find((lesson) => !lesson.completed)
  // Until the user picks one, the next unfinished lesson is suggested.
  const lessonId = lessonChoice ?? nextLesson?.id ?? ''

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        start.mutate({ courseId, lessonId: lessonId || null }, { onSuccess: onStarted })
      }}
    >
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
