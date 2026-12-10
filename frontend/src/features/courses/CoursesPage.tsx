import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { ProgressRing } from '../../components/ui/ProgressRing'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { coursesApi, courseKeys, type Course, type CourseStatus } from './api'
import { CourseGlyph } from './CourseGlyph'
import { courseSummary, STATUS_LABELS } from './presentation'

const TABS: { status: CourseStatus; label: string; empty: string }[] = [
  { status: 'ACTIVE', label: 'Ativos', empty: 'Nenhum curso ativo. Ative um curso da fila para começar.' },
  { status: 'QUEUED', label: 'Na fila', empty: 'A fila está vazia. Cadastre um curso para estudar depois.' },
  { status: 'PAUSED', label: 'Pausados', empty: 'Nenhum curso pausado.' },
  { status: 'COMPLETED', label: 'Concluídos', empty: 'Quando você terminar um curso, ele aparece aqui.' },
]

export function CoursesPage() {
  const [params, setParams] = useSearchParams()
  const current = TABS.find((tab) => tab.status === params.get('status')) ?? TABS[0]
  const tabIndex = TABS.indexOf(current)
  const courses = useQuery({ queryKey: courseKeys.all, queryFn: coursesApi.list })

  const count = (status: CourseStatus) => courses.data?.filter((course) => course.status === status).length ?? 0
  const visible = courses.data?.filter((course) => course.status === current.status) ?? []

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-5 px-5 pt-6">
      <header className="animate-rise flex items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight">Cursos</h1>
          {courses.data && (
            <p className="text-sm text-slate-500">
              {count('ACTIVE')} {count('ACTIVE') === 1 ? 'ativo' : 'ativos'} · {count('QUEUED')} na fila
            </p>
          )}
        </div>
        <Link
          to="/cursos/novo"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl bg-blue-600 pr-4 pl-3 font-bold text-white shadow-[0_10px_20px_-12px_rgba(37,99,235,0.9)] transition hover:bg-blue-700 active:scale-[0.97]"
        >
          <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Novo curso
        </Link>
      </header>

      <div role="tablist" aria-label="Filtrar cursos por status" className="animate-rise relative grid grid-cols-4 rounded-2xl bg-slate-200/70 p-1 [animation-delay:60ms]">
        <span
          aria-hidden="true"
          className="absolute inset-y-1 rounded-xl bg-white shadow-[0_2px_6px_rgba(15,23,42,0.10)] transition-[left] duration-300 ease-out"
          style={{ left: `calc(4px + ${tabIndex} * (100% - 8px) / 4)`, width: 'calc((100% - 8px) / 4)' }}
        />
        {TABS.map((tab) => {
          const selected = tab.status === current.status
          return (
            <button
              key={tab.status}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="courses-panel"
              onClick={() => setParams({ status: tab.status }, { replace: true })}
              className={`relative min-h-10 rounded-xl text-[13px] font-bold transition-colors sm:text-sm ${
                selected ? 'text-slate-900' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
              {courses.data && <span className="ml-1 hidden font-semibold text-slate-400 sm:inline">{count(tab.status)}</span>}
            </button>
          )
        })}
      </div>

      <section id="courses-panel" role="tabpanel" aria-label={current.label} className="flex flex-col gap-3">
        {courses.isPending && <CourseListSkeleton />}

        {courses.isError && (
          <div className="flex flex-col gap-3">
            <Alert title="Não foi possível carregar seus cursos">
              {courses.error instanceof ApiError ? courses.error.message : 'Tente de novo em instantes.'}
            </Alert>
            <Button variant="secondary" onClick={() => courses.refetch()} className="self-start">
              Tentar de novo
            </Button>
          </div>
        )}

        {courses.data?.length === 0 && <FirstCourseEmptyState />}

        {courses.data && courses.data.length > 0 && visible.length === 0 && (
          <p className="animate-rise rounded-3xl border-2 border-dashed border-slate-300 px-6 py-8 text-center text-slate-500">
            {current.empty}
          </p>
        )}

        {visible.map((course, index) => (
          <CourseCard key={course.id} course={course} delay={index * 60} />
        ))}
      </section>
    </main>
  )
}

function CourseCard({ course, delay }: { course: Course; delay: number }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const activate = useMutation({
    mutationFn: () => coursesApi.changeStatus(course.id, 'ACTIVE'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: courseKeys.all })
      toast({ message: `${course.name} agora está entre os ativos.` })
    },
    onError: (error) => toast({ message: error instanceof ApiError ? error.message : 'Não foi possível ativar o curso.' }),
  })

  return (
    <article
      className="animate-rise relative flex flex-col gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-16px_rgba(15,23,42,0.3)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center gap-3">
        <CourseGlyph name={course.name} color={course.color} />
        <div className="min-w-0 flex-1">
          <h2 className="leading-snug font-bold">
            <Link to={`/cursos/${course.id}`} className="after:absolute after:inset-0 after:rounded-[20px] focus-visible:outline-none">
              {course.name}
            </Link>
          </h2>
          {course.institution && <p className="mt-0.5 text-[13px] text-slate-500">{course.institution}</p>}
        </div>
        <ProgressRing value={course.progress} color={course.color} label={`${course.progress}% concluído`} />
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">{STATUS_LABELS[course.status]}</span>
        <span className="flex-1 text-[13px] text-slate-600">{courseSummary(course)}</span>
        {course.status === 'QUEUED' && (
          <Button variant="secondary" size="sm" loading={activate.isPending} onClick={() => activate.mutate()} className="relative z-10">
            Ativar
          </Button>
        )}
      </div>
    </article>
  )
}

function FirstCourseEmptyState() {
  return (
    <div className="animate-rise flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-slate-300 px-6 py-10 text-center">
      <svg viewBox="0 0 24 24" className="size-9 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" />
        <path d="M11 9v6M8 12h6" />
      </svg>
      <p className="text-lg font-bold">Cadastre seu primeiro curso</p>
      <p className="max-w-sm text-slate-500">Depois é só colar a lista de aulas e começar a acompanhar seu progresso.</p>
      <Link to="/cursos/novo" className="mt-1 inline-flex min-h-11 items-center rounded-2xl bg-blue-600 px-5 font-bold text-white transition hover:bg-blue-700 active:scale-[0.97]">
        Novo curso
      </Link>
    </div>
  )
}

function CourseListSkeleton() {
  return (
    <div role="status" aria-label="Carregando cursos" className="flex flex-col gap-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex animate-pulse items-center gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4">
          <div className="size-11 rounded-[14px] bg-slate-200" />
          <div className="flex flex-1 flex-col gap-2">
            <div className="h-4 w-3/4 rounded bg-slate-200" />
            <div className="h-3 w-1/3 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  )
}
