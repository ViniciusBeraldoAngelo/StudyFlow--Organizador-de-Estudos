import { useState } from 'react'
import { StartStudyDialog } from './StartStudyDialog'
import { useTimerStatus } from './useTimer'

/** The dashboard's main action. With a timer already running it explains why it is off (RN02). */
export function StudyNowButton({ className = '', tone = 'blue' }: { className?: string; tone?: 'blue' | 'light' }) {
  const [open, setOpen] = useState(false)
  const status = useTimerStatus()
  const running = Boolean(status.data?.timer)

  return (
    <>
      <button
        type="button"
        disabled={running}
        aria-describedby={running ? 'study-now-hint' : undefined}
        onClick={() => setOpen(true)}
        className={`inline-flex min-h-13 items-center justify-center gap-2.5 rounded-2xl px-6 text-[17px] font-bold transition active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-white disabled:shadow-none ${
          tone === 'light'
            ? 'bg-white text-slate-900 hover:bg-slate-100'
            : 'bg-blue-600 text-white shadow-[0_14px_28px_-14px_rgba(37,99,235,0.9)] hover:bg-blue-700'
        } ${className}`}
      >
        <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden="true">
          <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
        </svg>
        Estudar agora
      </button>
      {running && (
        <p id="study-now-hint" className="text-sm text-slate-500">
          Já tem um cronômetro rodando. Pare o atual para começar outro.
        </p>
      )}
      {open && <StartStudyDialog onClose={() => setOpen(false)} />}
    </>
  )
}
