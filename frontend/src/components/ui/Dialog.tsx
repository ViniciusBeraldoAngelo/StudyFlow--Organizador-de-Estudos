import { useEffect, useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type DialogProps = {
  title: string
  description?: ReactNode
  /** Without it the dialog can only be closed by its own buttons (used for questions that need an answer). */
  onClose?: () => void
  role?: 'dialog' | 'alertdialog'
  children: ReactNode
}

/**
 * A modal sheet: slides up from the bottom on phones, centered on large screens.
 * Focus moves inside, Tab stays inside, Escape closes it, and focus returns to where it was.
 * Rendered at the end of <body>, so animated or dark sections around the trigger do not affect it.
 */
export function Dialog({ title, description, onClose, role = 'dialog', children }: DialogProps) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  // The latest onClose, so the effect below runs once and focus is not moved on every render.
  const closeRef = useRef(onClose)
  useLayoutEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const focusable = () =>
      Array.from(panel.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea') ?? []).filter(
        (element) => !element.hasAttribute('disabled'),
      )
    ;(panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0])?.focus()

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && closeRef.current) {
        event.preventDefault()
        closeRef.current()
      }
      if (event.key === 'Tab') {
        const items = focusable()
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previous?.focus?.()
    }
  }, [])

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="animate-fade absolute inset-0 bg-slate-900/45" onClick={onClose} />
      <div
        ref={panel}
        role={role}
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-description` : undefined}
        className="animate-slide-up relative flex max-h-[90dvh] w-full flex-col gap-4 overflow-y-auto rounded-t-3xl bg-white p-6 text-slate-900 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-md sm:rounded-3xl"
      >
        <div>
          <h2 id={`${id}-title`} className="text-xl font-extrabold tracking-tight">
            {title}
          </h2>
          {description && (
            <p id={`${id}-description`} className="mt-1 text-slate-600">
              {description}
            </p>
          )}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  )
}
