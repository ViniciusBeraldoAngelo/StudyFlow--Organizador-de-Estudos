import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Spinner } from '../../components/ui/Spinner'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { focusFirstInvalid } from '../auth/validation'
import { coursesApi, courseKeys, type Course, type CourseStatus } from './api'
import { COURSE_COLORS } from './presentation'

/** `/cursos/novo` creates a course; `/cursos/:id/editar` edits one, after loading it. */
export function CourseFormPage() {
  const { id } = useParams()
  const course = useQuery({ queryKey: courseKeys.detail(id ?? ''), queryFn: () => coursesApi.get(id!), enabled: Boolean(id) })

  if (id && course.isPending) {
    return (
      <div role="status" className="flex justify-center py-20 text-blue-600">
        <Spinner className="size-7" />
        <span className="sr-only">Carregando curso…</span>
      </div>
    )
  }
  if (id && course.isError) {
    return (
      <main className="mx-auto max-w-xl px-5 pt-8">
        <Alert title="Não foi possível abrir o curso">
          {course.error instanceof ApiError ? course.error.message : 'Tente de novo em instantes.'}
        </Alert>
      </main>
    )
  }
  // The key remounts the form with the loaded values.
  return <CourseForm key={course.data?.id ?? 'new'} existing={course.data} />
}

type Errors = Partial<Record<'name' | 'institution' | 'link' | 'color' | 'targetDate', string>>

function CourseForm({ existing }: { existing?: Course }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const toast = useToast()
  const formRef = useRef<HTMLFormElement>(null)
  const editing = Boolean(existing)

  const [name, setName] = useState(existing?.name ?? '')
  const [institution, setInstitution] = useState(existing?.institution ?? '')
  const [link, setLink] = useState(existing?.link ?? '')
  const [color, setColor] = useState(existing?.color ?? COURSE_COLORS[0].value)
  const [targetDate, setTargetDate] = useState(existing?.targetDate ?? '')
  const [status, setStatus] = useState<CourseStatus>('ACTIVE')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => {
      const details = { name, institution: institution || null, link: link || null, color, targetDate: targetDate || null }
      return existing ? coursesApi.update(existing.id, details) : coursesApi.create({ ...details, status })
    },
    onSuccess: (saved) => {
      queryClient.setQueryData(courseKeys.detail(saved.id), saved)
      void queryClient.invalidateQueries({ queryKey: courseKeys.all })
      toast({ message: editing ? 'Alterações salvas.' : 'Curso criado. Agora importe as aulas.' })
      navigate(`/cursos/${saved.id}`, { replace: true })
    },
    onError: (error) => {
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors)
        focusFirstInvalid(formRef.current)
      } else {
        setFailure(error instanceof ApiError ? error.message : 'Algo deu errado. Tente de novo em instantes.')
      }
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = {}
    if (!name.trim()) found.name = 'Informe o nome do curso.'
    else if (name.trim().length > 200) found.name = 'O nome pode ter no máximo 200 caracteres.'
    if (link.trim() && !/^https?:\/\/\S+$/.test(link.trim())) found.link = 'Informe um link que comece com http:// ou https://.'
    setErrors(found)
    setFailure(null)
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(formRef.current)
      return
    }
    save.mutate()
  }

  const backTo = existing ? `/cursos/${existing.id}` : '/cursos'

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 px-5 pt-4">
      <Link to={backTo} className="inline-flex min-h-11 items-center gap-1 self-start rounded-full border border-slate-200 bg-white pr-4 pl-2 font-semibold transition active:scale-95">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
        {existing ? 'Curso' : 'Cursos'}
      </Link>

      <section className="animate-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_48px_-32px_rgba(15,23,42,0.35)]">
        <h1 className="text-2xl font-extrabold tracking-tight">{existing ? 'Editar curso' : 'Novo curso'}</h1>
        <p className="mt-1 text-slate-600">{existing ? 'Ajuste os dados do curso.' : 'Só o nome é obrigatório. O resto dá para completar depois.'}</p>

        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-5">
          {failure && <Alert title="Não foi possível salvar">{failure}</Alert>}
          <TextField label="Nome do curso" value={name} onChange={(event) => setName(event.target.value)} error={errors.name} placeholder="Ex.: CS50x" />
          <TextField label="Instituição" value={institution} onChange={(event) => setInstitution(event.target.value)} error={errors.institution} placeholder="Ex.: HarvardX" />
          <TextField label="Link do curso" type="url" inputMode="url" value={link} onChange={(event) => setLink(event.target.value)} error={errors.link} hint="Opcional. Vira o botão “Abrir no site”." />

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm font-semibold text-slate-800">Cor</legend>
            <div className="flex flex-wrap gap-2.5">
              {COURSE_COLORS.map((option) => {
                const selected = option.value === color
                return (
                  <label key={option.value} className="relative cursor-pointer">
                    <input type="radio" name="color" value={option.value} checked={selected} onChange={() => setColor(option.value)} className="peer sr-only" />
                    <span className="sr-only">{option.label}</span>
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: option.value, boxShadow: selected ? `0 0 0 3px white, 0 0 0 5px ${option.value}` : undefined }}
                      className={`flex size-10 items-center justify-center rounded-full transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-blue-600 ${
                        selected ? 'scale-105' : 'hover:scale-105'
                      }`}
                    >
                      {selected && (
                        <svg viewBox="0 0 24 24" className="animate-pop size-5" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12l5 5 9-10" />
                        </svg>
                      )}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          <TextField label="Data-alvo para terminar" type="date" value={targetDate} onChange={(event) => setTargetDate(event.target.value)} error={errors.targetDate} hint="Opcional. Usada para saber se você está no ritmo." className="sm:max-w-xs" />

          {!existing && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-slate-800">Quando começar?</legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { value: 'ACTIVE', label: 'Começar agora' },
                    { value: 'QUEUED', label: 'Deixar na fila' },
                  ] as const
                ).map((option) => (
                  <label key={option.value} className="cursor-pointer">
                    <input type="radio" name="status" value={option.value} checked={status === option.value} onChange={() => setStatus(option.value)} className="peer sr-only" />
                    <span className="flex min-h-12 items-center justify-center rounded-2xl border border-slate-300 font-semibold text-slate-700 transition peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-700 peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600">
                      {option.label}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <Button type="submit" loading={save.isPending} className="mt-1 w-full">
            {existing ? 'Salvar alterações' : 'Criar curso'}
          </Button>
        </form>
      </section>
    </main>
  )
}
