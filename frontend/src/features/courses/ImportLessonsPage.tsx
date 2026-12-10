import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { ApiError } from '../../lib/api'
import { coursesApi, courseKeys, lessonsApi } from './api'

type Step = 'paste' | 'review' | 'done'
type Draft = { key: number; title: string; leaving?: boolean }

const STEPS: { id: Step; label: string }[] = [
  { id: 'paste', label: 'Colar' },
  { id: 'review', label: 'Revisar' },
  { id: 'done', label: 'Pronto' },
]

const EXAMPLE = `Semana 0 – Scratch
Semana 1 – C
Semana 2 – Arrays`

/** RF04: paste the course index, review the lines, create the lessons. */
export function ImportLessonsPage() {
  const { id = '' } = useParams()
  const queryClient = useQueryClient()
  const course = useQuery({ queryKey: courseKeys.detail(id), queryFn: () => coursesApi.get(id) })
  const textId = useId()
  const nextKey = useRef(0)

  const [step, setStep] = useState<Step>('paste')
  const [text, setText] = useState('')
  const [textError, setTextError] = useState<string | null>(null)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [skipped, setSkipped] = useState(0)
  const [created, setCreated] = useState(0)

  const preview = useMutation({
    mutationFn: () => lessonsApi.preview(id, text),
    onSuccess: (result) => {
      if (result.titles.length === 0) {
        setTextError('Não encontramos nenhuma aula no texto. Cole uma aula por linha.')
        return
      }
      setDrafts(result.titles.map((title) => ({ key: nextKey.current++, title })))
      setSkipped(result.skippedLines)
      setStep('review')
    },
  })

  const titles = drafts.filter((draft) => !draft.leaving).map((draft) => draft.title.trim())
  const hasBlank = titles.some((title) => title.length === 0)

  const importLessons = useMutation({
    mutationFn: () => lessonsApi.import(id, titles),
    onSuccess: (lessons) => {
      queryClient.setQueryData(courseKeys.lessons(id), lessons)
      void queryClient.invalidateQueries({ queryKey: courseKeys.detail(id) })
      void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
      setCreated(titles.length)
      setStep('done')
    },
  })

  function handlePreview() {
    if (!text.trim()) {
      setTextError('Cole o índice do curso para continuar.')
      return
    }
    setTextError(null)
    preview.mutate()
  }

  function removeDraft(key: number) {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      setDrafts((current) => current.filter((draft) => draft.key !== key))
      return
    }
    setDrafts((current) => current.map((draft) => (draft.key === key ? { ...draft, leaving: true } : draft)))
    setTimeout(() => setDrafts((current) => current.filter((draft) => draft.key !== key)), 250)
  }

  const failure = preview.error ?? importLessons.error
  const stepIndex = STEPS.findIndex((item) => item.id === step)

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-5 pt-4">
      <Link to={`/cursos/${id}`} className="inline-flex min-h-11 items-center gap-1 self-start rounded-full border border-slate-200 bg-white pr-4 pl-2 font-semibold transition active:scale-95">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        Curso
      </Link>

      <header className="animate-rise">
        <h1 className="text-2xl font-extrabold tracking-tight">Importar aulas</h1>
        {course.data && <p className="text-slate-500">{course.data.name}</p>}
      </header>

      <ol aria-label="Etapas" className="grid grid-cols-3 gap-2">
        {STEPS.map((item, index) => (
          <li key={item.id} aria-current={index === stepIndex ? 'step' : undefined} className="flex flex-col gap-1.5">
            <span className="h-1.5 overflow-hidden rounded-full bg-slate-200">
              <span className={`block h-full rounded-full bg-blue-600 transition-[width] duration-500 ease-out ${index <= stepIndex ? 'w-full' : 'w-0'}`} />
            </span>
            <span className={`text-xs font-bold ${index <= stepIndex ? 'text-blue-700' : 'text-slate-400'}`}>
              {index + 1}. {item.label}
            </span>
          </li>
        ))}
      </ol>

      {failure && (
        <Alert title="Não foi possível continuar">
          {failure instanceof ApiError ? failure.message : 'Tente de novo em instantes.'}
        </Alert>
      )}

      {step === 'paste' && (
        <section key="paste" className="animate-rise flex flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white p-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={textId} className="text-sm font-semibold text-slate-800">
              Índice do curso
            </label>
            <p id={`${textId}-hint`} className="text-sm text-slate-500">
              Copie a lista de aulas no site do curso e cole abaixo. Cada linha vira uma aula; marcadores e números são removidos.
            </p>
            <textarea
              id={textId}
              value={text}
              onChange={(event) => setText(event.target.value)}
              rows={10}
              placeholder={EXAMPLE}
              aria-invalid={textError ? true : undefined}
              aria-describedby={`${textId}-hint${textError ? ` ${textId}-error` : ''}`}
              className={`mt-1 w-full resize-y rounded-2xl border bg-white px-4 py-3 text-base leading-relaxed transition outline-none placeholder:text-slate-400 focus:ring-4 ${
                textError ? 'border-red-600 focus:ring-red-600/15' : 'border-slate-300 focus:border-blue-600 focus:ring-blue-600/15'
              }`}
            />
            {textError && (
              <p id={`${textId}-error`} className="animate-rise text-sm font-medium text-red-700">
                {textError}
              </p>
            )}
          </div>
          <Button onClick={handlePreview} loading={preview.isPending}>
            Pré-visualizar
          </Button>
        </section>
      )}

      {step === 'review' && (
        <section key="review" className="animate-rise flex flex-col gap-4 rounded-3xl border border-slate-200/70 bg-white p-5">
          <div>
            <h2 className="text-lg font-bold">
              {titles.length} {titles.length === 1 ? 'aula encontrada' : 'aulas encontradas'}
            </h2>
            <p className="text-sm text-slate-500">
              Corrija os nomes ou remova o que não for aula.
              {skipped > 0 && ` ${skipped} ${skipped === 1 ? 'linha foi ignorada' : 'linhas foram ignoradas'}.`}
            </p>
          </div>
          <ol className="flex flex-col gap-2">
            {drafts.map((draft, index) => (
              <li key={draft.key} className={`flex items-center gap-2 ${draft.leaving ? 'animate-leave' : ''}`}>
                <span className="w-6 shrink-0 text-right text-xs font-bold text-slate-400 tabular-nums">{index + 1}</span>
                <input
                  aria-label={`Aula ${index + 1}`}
                  value={draft.title}
                  maxLength={300}
                  aria-invalid={draft.title.trim() ? undefined : true}
                  onChange={(event) =>
                    setDrafts((current) => current.map((item) => (item.key === draft.key ? { ...item, title: event.target.value } : item)))
                  }
                  className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 transition outline-none focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/15 aria-invalid:border-red-600"
                />
                <button
                  type="button"
                  onClick={() => removeDraft(draft.key)}
                  aria-label={`Remover aula ${index + 1}: ${draft.title}`}
                  className="flex size-11 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-red-700 active:scale-90"
                >
                  <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </li>
            ))}
          </ol>
          {hasBlank && <p className="text-sm font-medium text-red-700">Preencha ou remova as aulas sem nome.</p>}
          <div className="grid grid-cols-[auto_1fr] gap-2">
            <Button variant="secondary" onClick={() => setStep('paste')}>
              Voltar
            </Button>
            <Button onClick={() => importLessons.mutate()} loading={importLessons.isPending} disabled={titles.length === 0 || hasBlank}>
              Criar {titles.length} {titles.length === 1 ? 'aula' : 'aulas'}
            </Button>
          </div>
        </section>
      )}

      {step === 'done' && (
        <section key="done" role="status" className="animate-pop flex flex-col items-center gap-3 rounded-3xl border border-slate-200/70 bg-white px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-blue-600 text-white">
            <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12l5 5 9-10" />
            </svg>
          </span>
          <p className="text-xl font-extrabold">
            {created} {created === 1 ? 'aula criada' : 'aulas criadas'}!
          </p>
          <p className="text-slate-500">Agora é só ir marcando conforme você assiste.</p>
          <Link to={`/cursos/${id}`} className="mt-2 inline-flex min-h-12 items-center rounded-2xl bg-blue-600 px-6 font-bold text-white transition hover:bg-blue-700 active:scale-[0.97]">
            Ver curso
          </Link>
        </section>
      )}
    </main>
  )
}
