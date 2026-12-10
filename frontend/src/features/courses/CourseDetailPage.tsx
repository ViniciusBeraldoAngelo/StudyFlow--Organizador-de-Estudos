import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { Spinner } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { coursesApi, courseKeys, lessonsApi, type Course, type CourseStatus, type Lesson } from './api'
import { CourseGlyph } from './CourseGlyph'
import { LessonNoteDialog } from './LessonNoteDialog'
import { formatDay, STATUS_LABELS } from './presentation'
import { useStudySettings, useTimerActions, useTimerStatus } from '../study/useTimer'

export function CourseDetailPage() {
  const { id = '' } = useParams()
  const course = useQuery({ queryKey: courseKeys.detail(id), queryFn: () => coursesApi.get(id) })
  const lessons = useQuery({ queryKey: courseKeys.lessons(id), queryFn: () => lessonsApi.list(id) })

  if (course.isPending) {
    return (
      <div role="status" className="flex justify-center py-20 text-blue-600">
        <Spinner className="size-7" />
        <span className="sr-only">Carregando curso…</span>
      </div>
    )
  }
  if (course.isError) {
    const notFound = course.error instanceof ApiError && course.error.status === 404
    return (
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-5 pt-8">
        <Alert title={notFound ? 'Curso não encontrado' : 'Não foi possível abrir o curso'}>
          {notFound ? 'Ele pode ter sido excluído.' : 'Tente de novo em instantes.'}
        </Alert>
        <Link to="/cursos" className="font-semibold text-blue-700 underline-offset-4 hover:underline">
          Voltar para Cursos
        </Link>
      </main>
    )
  }

  return <CourseDetail course={course.data} lessons={lessons} />
}

type LessonsQuery = ReturnType<typeof useQuery<Lesson[]>>

function CourseDetail({ course, lessons }: { course: Course; lessons: LessonsQuery }) {
  const allDone = course.lessonCount > 0 && course.completedLessonCount === course.lessonCount

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-5 pt-4">
      <Link to="/cursos" className="inline-flex min-h-11 items-center gap-1 self-start rounded-full border border-slate-200 bg-white pr-4 pl-2 font-semibold transition active:scale-95">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        Cursos
      </Link>

      <section className="animate-rise rounded-3xl border border-slate-200/70 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex items-start gap-3.5">
          <CourseGlyph name={course.name} color={course.color} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl leading-tight font-extrabold tracking-tight">{course.name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {[course.institution, STATUS_LABELS[course.status]].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
          <div className="flex flex-col items-center gap-1 rounded-2xl bg-slate-50 p-3">
            <dt className="sr-only">Progresso</dt>
            <dd>
              <ProgressRing value={course.progress} color={course.color} size={52} label={`${course.progress}% concluído`} />
            </dd>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-slate-50 p-3">
            <dt className="text-xs font-semibold text-slate-500">Aulas</dt>
            <dd className="text-lg font-extrabold">
              {course.completedLessonCount}
              <span className="text-slate-400">/{course.lessonCount}</span>
            </dd>
          </div>
          <div className="flex flex-col justify-center rounded-2xl bg-slate-50 p-3">
            <dt className="text-xs font-semibold text-slate-500">Prazo</dt>
            <dd className="text-base font-extrabold whitespace-nowrap sm:text-lg">{course.targetDate ? formatDay(course.targetDate) : '—'}</dd>
          </div>
        </dl>

        <StudyCourseButton course={course} nextLessonId={lessons.data?.find((lesson) => !lesson.completed)?.id ?? null} />

        <div className="mt-2 flex flex-wrap gap-2">
          {course.link && (
            <a
              href={course.link}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-3 font-bold whitespace-nowrap transition hover:bg-slate-50 active:scale-[0.97]"
            >
              Abrir no site
              <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
              </svg>
              <span className="sr-only">(abre em nova aba)</span>
            </a>
          )}
          <Link
            to={`/cursos/${course.id}/importar`}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-300 bg-white px-3 font-bold whitespace-nowrap transition hover:bg-slate-50 active:scale-[0.97]"
          >
            Importar aulas
          </Link>
        </div>
      </section>

      {allDone && course.status !== 'COMPLETED' && <CompleteCourseSuggestion course={course} />}

      <section aria-labelledby="lessons-title" className="animate-rise flex flex-col gap-2 [animation-delay:80ms]">
        <h2 id="lessons-title" className="px-1 text-sm font-bold tracking-wide text-slate-500 uppercase">
          Aulas
        </h2>
        <LessonList course={course} lessons={lessons} />
      </section>

      <CourseActions course={course} />
    </main>
  )
}

/** Starts the timer on this course and its next unfinished lesson in one tap (RF05). */
function StudyCourseButton({ course, nextLessonId }: { course: Course; nextLessonId: string | null }) {
  const status = useTimerStatus()
  const settings = useStudySettings()
  const { start } = useTimerActions()
  const running = status.data?.timer
  // HU07: the mode used last time.
  const mode = settings.data?.lastMode ?? 'FREE'
  const runningHere = running?.courseId === course.id

  if (running) {
    return (
      <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
        {runningHere ? 'O cronômetro está contando para este curso.' : 'Já tem um cronômetro rodando. Pare o atual para estudar este curso.'}
      </p>
    )
  }
  return (
    <Button
      onClick={() => start.mutate({ courseId: course.id, lessonId: nextLessonId, mode })}
      loading={start.isPending}
      className="mt-4 w-full"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
      </svg>
      {mode === 'POMODORO' ? 'Estudar em pomodoros' : 'Estudar agora'}
    </Button>
  )
}

function LessonList({ course, lessons }: { course: Course; lessons: LessonsQuery }) {
  if (lessons.isPending) {
    return (
      <div role="status" aria-label="Carregando aulas" className="flex flex-col gap-2">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-14 animate-pulse rounded-2xl bg-white" />
        ))}
      </div>
    )
  }
  if (lessons.isError) {
    return (
      <div className="flex flex-col gap-3">
        <Alert title="Não foi possível carregar as aulas">Tente de novo em instantes.</Alert>
        <Button variant="secondary" size="sm" onClick={() => lessons.refetch()} className="self-start">
          Tentar de novo
        </Button>
      </div>
    )
  }
  if (lessons.data.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-slate-300 px-6 py-8 text-center">
        <p className="font-bold">Nenhuma aula ainda</p>
        <p className="max-w-xs text-sm text-slate-500">Copie o índice do curso no site e cole aqui. A gente separa uma aula por linha.</p>
        <Link to={`/cursos/${course.id}/importar`} className="mt-1 font-bold text-blue-700 underline-offset-4 hover:underline">
          Importar aulas
        </Link>
      </div>
    )
  }
  return (
    <ol className="flex flex-col overflow-hidden rounded-3xl border border-slate-200/70 bg-white">
      {lessons.data.map((lesson) => (
        <LessonRow key={lesson.id} course={course} lesson={lesson} />
      ))}
    </ol>
  )
}

/** Applies a completion change to the cached lessons and course counters, so the screen reacts at once. */
function useLessonCompletion(course: Course) {
  const queryClient = useQueryClient()
  const toast = useToast()

  const mutation = useMutation({
    mutationFn: ({ lesson, completed }: { lesson: Lesson; completed: boolean }) =>
      completed ? lessonsApi.complete(course.id, lesson.id) : lessonsApi.reopen(course.id, lesson.id),
    onMutate: async ({ lesson, completed }) => {
      await queryClient.cancelQueries({ queryKey: courseKeys.lessons(course.id) })
      const previousLessons = queryClient.getQueryData<Lesson[]>(courseKeys.lessons(course.id))
      const previousCourse = queryClient.getQueryData<Course>(courseKeys.detail(course.id))
      queryClient.setQueryData<Lesson[]>(courseKeys.lessons(course.id), (current) =>
        current?.map((item) => (item.id === lesson.id ? { ...item, completed } : item)),
      )
      queryClient.setQueryData<Course>(courseKeys.detail(course.id), (current) => {
        if (!current) return current
        const done = current.completedLessonCount + (completed ? 1 : -1)
        return { ...current, completedLessonCount: done, progress: Math.round((done * 100) / Math.max(1, current.lessonCount)) }
      })
      return { previousLessons, previousCourse }
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(courseKeys.lessons(course.id), context?.previousLessons)
      queryClient.setQueryData(courseKeys.detail(course.id), context?.previousCourse)
      toast({ message: 'Não foi possível salvar. Verifique sua conexão.' })
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: courseKeys.detail(course.id) })
      void queryClient.invalidateQueries({ queryKey: courseKeys.lessons(course.id) })
      void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
    },
  })

  return (lesson: Lesson, completed: boolean) => {
    mutation.mutate({ lesson, completed })
    if (completed) {
      toast({
        message: `Aula ${lesson.position} concluída.`,
        action: { label: 'Desfazer', onClick: () => mutation.mutate({ lesson, completed: false }) },
      })
    }
  }
}

function LessonRow({ course, lesson }: { course: Course; lesson: Lesson }) {
  const setCompleted = useLessonCompletion(course)
  const [writing, setWriting] = useState(false)
  return (
    <li className="border-b border-slate-100 last:border-b-0">
      <div className="flex items-center pr-2 transition hover:bg-slate-50">
        <label className="flex min-h-14 flex-1 cursor-pointer items-center gap-3 py-2.5 pl-4">
          <input type="checkbox" checked={lesson.completed} onChange={(event) => setCompleted(lesson, event.target.checked)} className="peer sr-only" />
          <span
            aria-hidden="true"
            style={lesson.completed ? { backgroundColor: course.color, borderColor: course.color } : undefined}
            className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-slate-300 transition duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 peer-active:scale-90"
          >
            {lesson.completed && (
              <svg viewBox="0 0 24 24" className="animate-pop size-4" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12l5 5 9-10" />
              </svg>
            )}
          </span>
          <span className="w-6 shrink-0 text-right text-xs font-bold text-slate-400 tabular-nums">{lesson.position}</span>
          <span className={`flex-1 transition-colors ${lesson.completed ? 'text-slate-400 line-through decoration-slate-300' : 'text-slate-800'}`}>
            {lesson.title}
          </span>
        </label>
        {lesson.note ? (
          <button
            type="button"
            onClick={() => setWriting(true)}
            aria-label={`Editar anotação da aula ${lesson.position}`}
            className="min-h-9 shrink-0 rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-200 active:scale-95"
          >
            Anotação
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setWriting(true)}
            aria-label={`Escrever anotação da aula ${lesson.position}`}
            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 active:scale-90"
          >
            <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16z" />
            </svg>
          </button>
        )}
      </div>
      {lesson.note && <p className="line-clamp-2 pr-4 pb-3 pl-[4.75rem] text-sm whitespace-pre-line text-slate-500">{lesson.note}</p>}
      {writing && <LessonNoteDialog courseId={course.id} lessonId={lesson.id} onClose={() => setWriting(false)} />}
    </li>
  )
}

function useChangeStatus(course: Course) {
  const queryClient = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: (status: CourseStatus) => coursesApi.changeStatus(course.id, status),
    onSuccess: (updated, status) => {
      queryClient.setQueryData(courseKeys.detail(course.id), updated)
      void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
      const messages: Record<CourseStatus, string> = {
        ACTIVE: 'Curso ativo. Bons estudos!',
        PAUSED: 'Curso pausado.',
        QUEUED: 'Curso voltou para a fila.',
        COMPLETED: 'Parabéns! Curso concluído.',
      }
      toast({
        message: messages[status],
        action: { label: 'Desfazer', onClick: () => coursesApi.changeStatus(course.id, course.status).then((back) => {
          queryClient.setQueryData(courseKeys.detail(course.id), back)
          void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
        }) },
      })
    },
    onError: (error) => toast({ message: error instanceof ApiError ? error.message : 'Não foi possível mudar o status.' }),
  })
}

/** RN05: when every lesson is done, suggest finishing the course (never automatic). */
function CompleteCourseSuggestion({ course }: { course: Course }) {
  const changeStatus = useChangeStatus(course)
  return (
    <section className="animate-pop flex flex-col gap-3 rounded-3xl bg-slate-900 p-5 text-white sm:flex-row sm:items-center">
      <div className="flex-1">
        <p className="font-bold">Todas as aulas concluídas!</p>
        <p className="text-sm text-slate-300">Quer marcar o curso como concluído?</p>
      </div>
      <Button onClick={() => changeStatus.mutate('COMPLETED')} loading={changeStatus.isPending}>
        Concluir curso
      </Button>
    </section>
  )
}

function CourseActions({ course }: { course: Course }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const changeStatus = useChangeStatus(course)
  const [confirming, setConfirming] = useState(false)

  const remove = useMutation({
    mutationFn: () => coursesApi.remove(course.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: courseKeys.detail(course.id) })
      void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
      toast({ message: 'Curso excluído.' })
      navigate('/cursos', { replace: true })
    },
    onError: () => toast({ message: 'Não foi possível excluir o curso.' }),
  })

  const statusAction: { label: string; status: CourseStatus } =
    course.status === 'ACTIVE'
      ? { label: 'Pausar curso', status: 'PAUSED' }
      : course.status === 'PAUSED'
        ? { label: 'Retomar curso', status: 'ACTIVE' }
        : course.status === 'QUEUED'
          ? { label: 'Ativar curso', status: 'ACTIVE' }
          : { label: 'Reabrir curso', status: 'ACTIVE' }

  return (
    <section aria-label="Ações do curso" className="mt-2 flex flex-col gap-2 border-t border-slate-200 pt-4">
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" loading={changeStatus.isPending} onClick={() => changeStatus.mutate(statusAction.status)}>
          {statusAction.label}
        </Button>
        <Link to={`/cursos/${course.id}/editar`} className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-bold transition hover:bg-slate-50 active:scale-[0.97]">
          Editar dados
        </Link>
      </div>

      {confirming ? (
        <div role="alertdialog" aria-labelledby="delete-title" aria-describedby="delete-text" className="animate-rise flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p id="delete-title" className="font-bold text-red-900">
            Excluir “{course.name}”?
          </p>
          <p id="delete-text" className="text-sm text-red-900">
            As aulas e o progresso deste curso serão apagados. Isso não pode ser desfeito.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="sm" onClick={() => setConfirming(false)} autoFocus>
              Cancelar
            </Button>
            <Button variant="danger" size="sm" loading={remove.isPending} onClick={() => remove.mutate()}>
              Excluir
            </Button>
          </div>
        </div>
      ) : (
        <Button variant="ghost" size="sm" onClick={() => setConfirming(true)} className="self-center text-red-700 hover:bg-red-50">
          Excluir curso
        </Button>
      )}
    </section>
  )
}
