import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastOptions } from './ToastContext'

const DURATION_MS = 4500

type ActiveToast = ToastOptions & { id: number }

/** One toast at a time: a new one replaces the current, which keeps the screen calm. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ActiveToast | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const nextId = useRef(0)

  const show = useCallback((options: ToastOptions) => {
    clearTimeout(timer.current)
    nextId.current += 1
    setToast({ ...options, id: nextId.current })
    timer.current = setTimeout(() => setToast(null), DURATION_MS)
  }, [])

  useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center in-data-timer:bottom-44 lg:bottom-6 lg:in-data-timer:bottom-28">
        {toast && (
          <div
            key={toast.id}
            role="status"
            className="animate-slide-up pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-slate-800 py-1 pr-1 pl-4 text-sm text-white shadow-[0_16px_32px_-16px_rgba(15,23,42,0.6)]"
          >
            <span className="flex-1 py-3">{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => {
                  toast.action?.onClick()
                  setToast(null)
                }}
                className="min-h-11 rounded-xl px-4 font-bold text-blue-300 transition hover:bg-white/10 active:scale-95"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
