import type { ReactNode } from 'react'

/** Form-level error. It shakes once when it appears, then stays readable. */
export function Alert({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="alert" className="animate-shake flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-900">
      <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v4M12 16h.01" />
      </svg>
      <div>
        <p className="font-bold">{title}</p>
        <p className="mt-0.5 text-sm">{children}</p>
      </div>
    </div>
  )
}
