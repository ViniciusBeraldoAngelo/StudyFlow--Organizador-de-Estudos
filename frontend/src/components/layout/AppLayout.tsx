import type { ReactNode } from 'react'
import { NavLink, Outlet } from 'react-router'
import { TimerBar } from '../../features/study/TimerBar'

type NavItem = { to: string; label: string; icon: ReactNode; end?: boolean }

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.9,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

const NAV_ITEMS: NavItem[] = [
  {
    to: '/',
    label: 'Painel',
    end: true,
    icon: (
      <svg viewBox="0 0 24 24" className="size-[21px]" {...stroke} aria-hidden="true">
        <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    to: '/cursos',
    label: 'Cursos',
    icon: (
      <svg viewBox="0 0 24 24" className="size-[21px]" {...stroke} aria-hidden="true">
        <path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" />
        <path d="M8 8h6" />
      </svg>
    ),
  },
  {
    to: '/sessoes',
    label: 'Sessões',
    icon: (
      <svg viewBox="0 0 24 24" className="size-[21px]" {...stroke} aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M10 2h4" />
      </svg>
    ),
  },
]

/**
 * Signed-in screens: a bottom bar on phones and a sidebar on large screens (RNF04).
 * More items join as their screens ship (Agenda, Ajustes). The running timer sits above it (RNF02).
 */
export function AppLayout() {
  return (
    <div className="min-h-dvh lg:flex">
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-slate-200/80 bg-white/95 px-1 pt-1.5 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur lg:sticky lg:top-0 lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:justify-start lg:gap-1 lg:border-t-0 lg:border-r lg:px-3.5 lg:py-6"
      >
        <div className="mb-6 hidden items-center gap-2.5 px-2 lg:flex">
          <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-xl bg-blue-600 text-lg font-extrabold text-white">
            S
          </span>
          <span className="text-lg font-extrabold tracking-tight">StudyFlow</span>
        </div>
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `group flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] transition active:scale-95 lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:text-[15px] ${
                isActive ? 'font-bold text-blue-700 lg:bg-blue-50' : 'font-medium text-slate-500 hover:text-slate-800 lg:hover:bg-slate-50'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={`flex h-[30px] w-[52px] items-center justify-center rounded-full transition-colors lg:h-auto lg:w-auto ${
                    isActive ? 'bg-blue-100/80 lg:bg-transparent' : ''
                  }`}
                >
                  {item.icon}
                </span>
                {item.label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0 flex-1 pb-28 in-data-timer:pb-48 lg:pb-10 lg:in-data-timer:pb-32">
        <Outlet />
      </div>
      <TimerBar />
    </div>
  )
}
