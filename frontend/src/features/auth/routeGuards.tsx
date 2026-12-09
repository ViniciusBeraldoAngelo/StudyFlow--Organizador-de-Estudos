import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Spinner } from '../../components/ui/Spinner'
import { useAuth } from './AuthContext'

function FullScreenLoading() {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner className="size-7 text-blue-600" />
      <span className="text-sm">Carregando…</span>
    </div>
  )
}

/** Pages that need a signed-in user. Visitors go to sign-in and come back here afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return <FullScreenLoading />
  if (status === 'signedOut') return <Navigate to="/entrar" replace state={{ from: location.pathname }} />
  return children
}

/** Sign-in and sign-up: someone already signed in goes straight to the app. */
export function PublicOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  if (status === 'loading') return <FullScreenLoading />
  if (status === 'signedIn') return <Navigate to="/" replace />
  return children
}
