import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { formatDuration } from '../study/format'
import { courseKeys, lessonsApi, type Lesson } from './api'

const MAX_LENGTH = 2000

type LessonNoteDialogProps = {
  courseId: string
  /** The lesson to write about; without one, the user picks it (the next unfinished one is suggested). */
  lessonId: string | null
  /** Set when the dialog follows a stopped timer (HU03), to say what was saved. */
  savedSeconds?: number
  onClose: () => void
}

/**
 * RF08: "what did you think or learn in this lesson?". Optional: "Pular" closes it, and the note can be
 * written or changed later from the course page.
 */
export function LessonNoteDialog({ courseId, lessonId, savedSeconds, onClose }: LessonNoteDialogProps) {
  const lessons = useQuery({ queryKey: courseKeys.lessons(courseId), queryFn: () => lessonsApi.list(courseId) })

  // Nothing to attach a note to: there is no point in asking.
  const empty = lessons.data?.length === 0 || lessons.isError
  useEffect(() => {
    if (empty) onClose()
  }, [empty, onClose])
  if (!lessons.data || lessons.data.length === 0) return null

  const initial = lessons.data.find((lesson) => lesson.id === lessonId) ?? lessons.data.find((lesson) => !lesson.completed) ?? lessons.data[0]
  return <NoteForm courseId={courseId} lessons={lessons.data} initial={initial} fixed={Boolean(lessonId)} savedSeconds={savedSeconds} onClose={onClose} />
}

type NoteFormProps = {
  courseId: string
  lessons: Lesson[]
  initial: Lesson
  fixed: boolean
  savedSeconds?: number
  onClose: () => void
}

function NoteForm({ courseId, lessons, initial, fixed, savedSeconds, onClose }: NoteFormProps) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const textId = useId()
  const lessonFieldId = useId()
  const [lessonId, setLessonId] = useState(initial.id)
  const lesson = lessons.find((item) => item.id === lessonId) ?? initial
  const [text, setText] = useState(initial.note ?? '')
  const [markDone, setMarkDone] = useState(false)
  const afterSession = savedSeconds !== undefined

  const changed = text.trim() !== (lesson.note ?? '')

  const save = useMutation({
    mutationFn: async () => {
      let saved = lesson
      if (changed) saved = await lessonsApi.writeNote(courseId, lesson.id, text)
      if (markDone && !lesson.completed) saved = await lessonsApi.complete(courseId, lesson.id)
      return saved
    },
    onSuccess: (saved) => {
      queryClient.setQueryData<Lesson[]>(courseKeys.lessons(courseId), (current) =>
        current?.map((item) => (item.id === saved.id ? saved : item)),
      )
      if (markDone) {
        void queryClient.invalidateQueries({ queryKey: courseKeys.detail(courseId) })
        void queryClient.invalidateQueries({ queryKey: courseKeys.all, exact: true })
      }
      if (changed) toast({ message: text.trim() ? 'Anotação salva.' : 'Anotação apagada.' })
      else if (markDone) toast({ message: `Aula ${lesson.position} concluída.` })
      onClose()
    },
  })

  const title = afterSession ? `Sessão salva: ${formatDuration(savedSeconds)}` : 'Anotação da aula'

  return (
    <Dialog title={title} description={fixed || !afterSession ? lesson.title : undefined} onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        {!fixed && afterSession && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={lessonFieldId} className="text-sm font-semibold text-slate-800">
              Aula
            </label>
            <select
              id={lessonFieldId}
              value={lessonId}
              onChange={(event) => {
                const next = lessons.find((item) => item.id === event.target.value)
                setLessonId(event.target.value)
                setText(next?.note ?? '')
              }}
              className="h-12 rounded-2xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
            >
              {lessons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.position}. {item.title}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor={textId} className="text-sm font-semibold text-slate-800">
            O que você achou ou aprendeu nessa aula? {afterSession && <span className="font-normal text-slate-500">(opcional)</span>}
          </label>
          <textarea
            id={textId}
            data-autofocus
            rows={5}
            maxLength={MAX_LENGTH}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Ex.: ponteiros finalmente fizeram sentido com o exemplo do swap."
            aria-describedby={`${textId}-count`}
            className="w-full resize-y rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base leading-relaxed outline-none placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/15"
          />
          <p id={`${textId}-count`} className="text-right text-xs text-slate-500">
            {text.length}/{MAX_LENGTH}
          </p>
        </div>

        {!lesson.completed && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3">
            <input type="checkbox" checked={markDone} onChange={(event) => setMarkDone(event.target.checked)} className="size-5 accent-blue-600" />
            <span className="font-medium">Marcar a aula como concluída</span>
          </label>
        )}

        {save.isError && (
          <p role="alert" className="text-sm font-medium text-red-700">
            {save.error instanceof ApiError ? save.error.message : 'Não foi possível salvar. Tente de novo.'}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onClose}>
            {afterSession ? 'Pular' : 'Cancelar'}
          </Button>
          <Button type="submit" loading={save.isPending}>
            {afterSession ? 'Salvar anotação' : 'Salvar'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
