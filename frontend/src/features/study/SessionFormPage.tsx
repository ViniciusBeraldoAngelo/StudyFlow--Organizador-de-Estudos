import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { focusFirstInvalid } from '../auth/validation'
import { coursesApi, courseKeys, lessonsApi, type Course } from '../courses/api'
import { sessionsApi, studyKeys, type StudySession } from './api'
import { localDay } from './format'

/** `/sessoes/nova` enters a forgotten session; `/sessoes/:id/editar` corrects one (RF07). */
export function SessionFormPage() {
  const { id } = useParams()
  const sessions = useQuery({ queryKey: studyKeys.sessions, queryFn: sessionsApi.list, enabled: Boolean(id) })
  const courses = useQuery({ queryKey: courseKeys.all, queryFn: coursesApi.list })
  const existing = id ? sessions.data?.find((session) => session.id === id) : undefined

  if (courses.isPending || (id && sessions.isPending)) {
    return (
      <div role="status" className="flex justify-center py-20 text-blue-600">
        <Spinner className="size-7" />
        <span className="sr-only">Carregando…</span>
      </div>
    )
  }
  if (courses.isError || (id && !existing)) {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-4 px-5 pt-8">
        <Alert title={id ? 'Sessão não encontrada' : 'Não foi possível carregar seus cursos'}>
          {id ? 'Ela pode ter sido excluída.' : 'Tente de novo em instantes.'}
        </Alert>
        <Link to="/sessoes" className="font-semibold text-blue-700 underline-offset-4 hover:underline">
          Voltar para Sessões
        </Link>
      </main>
    )
  }
  return <SessionForm courses={courses.data ?? []} existing={existing} />
}

type Field = 'courseId' | 'date' | 'time' | 'durationMinutes'
type Errors = Partial<Record<Field, string>>

const pad = (value: number) => String(value).padStart(2, '0')

/** A sensible default for a forgotten session: started an hour ago, on a 5-minute mark. */
function defaultStart() {
  const start = new Date(Date.now() - 60 * 60 * 1000)
  start.setMinutes(Math.floor(start.getMinutes() / 5) * 5, 0, 0)
  return start
}

function SessionForm({ courses, existing }: { courses: Course[]; existing?: StudySession }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const courseFieldId = useId()
  const lessonFieldId = useId()

  // Worked out once: what the fields start with, and today's date for the date picker's limit.
  const [initial] = useState(() => {
    const start = existing ? new Date(existing.startedAt) : defaultStart()
    return {
      date: localDay(start),
      time: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
      minutes: existing ? String(Math.floor(existing.durationSeconds / 60)) : '30',
      today: localDay(new Date()),
    }
  })
  const { date: initialDate, time: initialTime, minutes: initialMinutes } = initial
  // Courses that can get time: the session's own course stays available even if it was finished.
  const options = courses.filter((course) => course.status !== 'COMPLETED' || course.id === existing?.courseId)

  const [courseId, setCourseId] = useState(existing?.courseId ?? options[0]?.id ?? '')
  const [lessonId, setLessonId] = useState(existing?.lessonId ?? '')
  const [date, setDate] = useState(initialDate)
  const [time, setTime] = useState(initialTime)
  const [minutes, setMinutes] = useState(initialMinutes)
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<string | null>(null)

  // Editing a field clears its error, so the hint (like the end time) shows again.
  const clearError = (field: Field) => setErrors((current) => ({ ...current, [field]: undefined }))

  const lessons = useQuery({
    queryKey: courseKeys.lessons(courseId),
    queryFn: () => lessonsApi.list(courseId),
    enabled: Boolean(courseId),
  })

  const save = useMutation({
    mutationFn: () => {
      // Untouched start: send the original instant, so the exact time of a timed session is kept.
      const startedAt =
        existing && date === initialDate && time === initialTime
          ? existing.startedAt
          : new Date(`${date}T${time}`).toISOString()
      const input = { courseId, lessonId: lessonId || null, startedAt, durationMinutes: Number(minutes) }
      return existing ? sessionsApi.update(existing.id, input) : sessionsApi.create(input)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: studyKeys.sessions })
      toast({ message: existing ? 'Sessão corrigida.' : 'Sessão lançada.' })
      navigate('/sessoes', { replace: true })
    },
    onError: (error) => {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setErrors({ courseId: error.fieldErrors.courseId, durationMinutes: error.fieldErrors.durationMinutes, time: error.fieldErrors.startedAt })
        focusFirstInvalid(formRef.current)
      } else {
        setFailure(error instanceof ApiError ? error.message : 'Algo deu errado. Tente de novo em instantes.')
      }
    },
  })

  const duration = Number(minutes)
  const start = date && time ? new Date(`${date}T${time}`) : null
  const end = start && Number.isInteger(duration) && duration > 0 ? new Date(start.getTime() + duration * 60_000) : null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = {}
    if (!courseId) found.courseId = 'Escolha o curso.'
    if (!date) found.date = 'Informe o dia.'
    if (!time) found.time = 'Informe o horário de início.'
    if (!Number.isInteger(duration) || duration < 1) found.durationMinutes = 'A sessão precisa ter pelo menos 1 minuto.'
    else if (duration > 720) found.durationMinutes = 'A sessão pode ter no máximo 12 horas.'
    else if (end && end.getTime() > Date.now() + 60_000) found.durationMinutes = 'A sessão não pode terminar no futuro.'
    setErrors(found)
    setFailure(null)
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(formRef.current)
      return
    }
    save.mutate()
  }

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 px-5 pt-4">
      <Link to="/sessoes" className="inline-flex min-h-11 items-center gap-1 self-start rounded-full border border-slate-200 bg-white pr-4 pl-2 font-semibold transition active:scale-95">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        Sessões
      </Link>

      <section className="animate-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_48px_-32px_rgba(15,23,42,0.35)]">
        <h1 className="text-2xl font-extrabold tracking-tight">{existing ? 'Corrigir sessão' : 'Lançar sessão'}</h1>
        <p className="mt-1 text-slate-600">
          {existing ? 'Ajuste o curso, o horário ou a duração.' : 'Para quando você estudou e esqueceu de ligar o cronômetro.'}
        </p>

        {options.length === 0 ? (
          <div className="mt-6 flex flex-col gap-3">
            <p className="text-slate-600">Cadastre um curso antes de lançar sessões.</p>
            <Link to="/cursos/novo" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-blue-600 px-5 font-bold text-white">
              Novo curso
            </Link>
          </div>
        ) : (
          <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
            {failure && <Alert title="Não foi possível salvar">{failure}</Alert>}

            <SelectField id={courseFieldId} label="Curso" error={errors.courseId} value={courseId} onChange={(value) => { setCourseId(value); setLessonId(''); clearError('courseId') }}>
              {options.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name}
                </option>
              ))}
            </SelectField>

            {lessons.data && lessons.data.length > 0 && (
              <SelectField id={lessonFieldId} label="Aula (opcional)" value={lessonId} onChange={setLessonId}>
                <option value="">Sem aula específica</option>
                {lessons.data.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.position}. {lesson.title}
                  </option>
                ))}
              </SelectField>
            )}

            <div className="grid grid-cols-2 gap-3">
              <TextField label="Dia" type="date" value={date} max={initial.today} onChange={(event) => { setDate(event.target.value); clearError('date') }} error={errors.date} />
              <TextField label="Início" type="time" value={time} onChange={(event) => { setTime(event.target.value); clearError('time') }} error={errors.time} />
            </div>

            <TextField
              label="Duração (minutos)"
              type="number"
              inputMode="numeric"
              min={1}
              max={720}
              value={minutes}
              onChange={(event) => { setMinutes(event.target.value); clearError('durationMinutes') }}
              error={errors.durationMinutes}
              hint={end ? `Termina às ${pad(end.getHours())}:${pad(end.getMinutes())}.` : undefined}
              className="sm:max-w-xs"
            />

            <Button type="submit" loading={save.isPending} className="mt-1 w-full">
              {existing ? 'Salvar correção' : 'Lançar sessão'}
            </Button>
          </form>
        )}
      </section>
    </main>
  )
}

type SelectFieldProps = {
  id: string
  label: string
  value: string
  error?: string
  onChange: (value: string) => void
  children: ReactNode
}

function SelectField({ id, label, value, error, onChange, children }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-slate-800">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-12 w-full rounded-2xl border bg-white px-3 text-base outline-none focus:ring-4 ${
          error ? 'border-red-600 focus:ring-red-600/15' : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/15'
        }`}
      >
        {children}
      </select>
      {error && (
        <p id={`${id}-error`} className="animate-rise text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
