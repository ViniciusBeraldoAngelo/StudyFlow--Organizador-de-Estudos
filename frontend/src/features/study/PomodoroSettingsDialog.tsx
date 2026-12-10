import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/ToastContext'
import { ApiError } from '../../lib/api'
import { settingsApi, studyKeys, type StudySettings } from './api'

type Field = 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes'

const LIMITS: Record<Field, { min: number; max: number; label: string }> = {
  focusMinutes: { min: 5, max: 90, label: 'Foco' },
  shortBreakMinutes: { min: 1, max: 30, label: 'Pausa curta' },
  longBreakMinutes: { min: 5, max: 60, label: 'Pausa longa' },
}

/** RF17: the Pomodoro lengths and whether the next phase starts by itself. Applies from the next start. */
export function PomodoroSettingsDialog({ settings, onClose }: { settings: StudySettings; onClose: () => void }) {
  return (
    <Dialog title="Ajustes do Pomodoro" description="Valem a partir do próximo Pomodoro que você começar." onClose={onClose}>
      <PomodoroSettingsForm settings={settings} onDone={onClose} />
    </Dialog>
  )
}

/** The form alone, to show inside another dialog without stacking two. */
export function PomodoroSettingsForm({ settings, onDone }: { settings: StudySettings; onDone: () => void }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [values, setValues] = useState<Record<Field, string>>({
    focusMinutes: String(settings.focusMinutes),
    shortBreakMinutes: String(settings.shortBreakMinutes),
    longBreakMinutes: String(settings.longBreakMinutes),
  })
  const [autoStart, setAutoStart] = useState(settings.autoStartNextPhase)
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})

  const save = useMutation({
    mutationFn: () =>
      settingsApi.update({
        focusMinutes: Number(values.focusMinutes),
        shortBreakMinutes: Number(values.shortBreakMinutes),
        longBreakMinutes: Number(values.longBreakMinutes),
        autoStartNextPhase: autoStart,
        streakMinMinutes: settings.streakMinMinutes,
      }),
    onSuccess: (saved) => {
      queryClient.setQueryData(studyKeys.settings, saved)
      toast({ message: 'Ajustes do Pomodoro salvos.' })
      onDone()
    },
    onError: (error) => {
      if (error instanceof ApiError) setErrors(error.fieldErrors)
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Partial<Record<Field, string>> = {}
    for (const field of Object.keys(LIMITS) as Field[]) {
      const value = Number(values[field])
      const { min, max, label } = LIMITS[field]
      if (!Number.isInteger(value) || value < min || value > max) found[field] = `${label}: de ${min} a ${max} minutos.`
    }
    setErrors(found)
    if (Object.keys(found).length === 0) save.mutate()
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {save.isError && !(save.error instanceof ApiError && Object.keys(save.error.fieldErrors).length > 0) && (
          <Alert title="Não foi possível salvar">Tente de novo em instantes.</Alert>
        )}
        <div className="grid grid-cols-3 items-end gap-2.5">
          {(Object.keys(LIMITS) as Field[]).map((field) => (
            <TextField
              key={field}
              label={`${LIMITS[field].label} (min)`}
              type="number"
              inputMode="numeric"
              min={LIMITS[field].min}
              max={LIMITS[field].max}
              value={values[field]}
              onChange={(event) => setValues((current) => ({ ...current, [field]: event.target.value }))}
              error={errors[field]}
            />
          ))}
        </div>
        <p className="text-sm text-slate-500">A cada 4 pomodoros, a pausa é longa.</p>
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 px-4 py-3">
          <span>
            <span className="block font-semibold">Começar a próxima fase sozinha</span>
            <span className="block text-sm text-slate-500">Senão, o app espera você tocar em Começar.</span>
          </span>
          <input type="checkbox" role="switch" checked={autoStart} onChange={(event) => setAutoStart(event.target.checked)} className="peer sr-only" />
          <span
            aria-hidden="true"
            className="relative h-7 w-12 shrink-0 rounded-full bg-slate-300 transition-colors peer-checked:bg-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-600 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onDone}>
            Cancelar
          </Button>
          <Button type="submit" loading={save.isPending}>
            Salvar
          </Button>
        </div>
      </form>
  )
}
