import type { ReactNode } from 'react'

type AuthLayoutProps = {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10">
      <div className="w-full max-w-md">
        <div className="animate-rise mb-8 flex items-center gap-3">
          <span aria-hidden="true" className="flex size-11 items-center justify-center rounded-2xl bg-blue-600 text-xl font-extrabold text-white shadow-[0_12px_24px_-12px_rgba(37,99,235,0.9)]">
            S
          </span>
          <span className="text-xl font-extrabold tracking-tight">StudyFlow</span>
        </div>

        <section className="animate-rise rounded-3xl border border-slate-200/70 bg-white p-6 shadow-[0_24px_48px_-32px_rgba(15,23,42,0.35)] [animation-delay:80ms] sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1 text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </section>

        <p className="animate-rise mt-6 text-center text-sm text-slate-600 [animation-delay:160ms]">{footer}</p>
      </div>
    </main>
  )
}
