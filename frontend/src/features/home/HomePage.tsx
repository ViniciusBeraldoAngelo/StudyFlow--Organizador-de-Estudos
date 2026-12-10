import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth/AuthContext'

/** Temporary home until the dashboard (RF09) arrives. */
export function HomePage() {
  const { user, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const firstName = user?.name.split(' ')[0] ?? ''

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 px-6 pt-16">
      <div className="animate-rise flex items-center gap-3">
        <span aria-hidden="true" className="animate-pop flex size-12 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-sm text-slate-500">Bem-vindo de volta</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Olá, {firstName}!</h1>
        </div>
      </div>
      <p className="animate-rise text-slate-600 [animation-delay:80ms]">
        Seu painel com horas e sequência de dias chega nos próximos passos da versão R1. Enquanto isso, cadastre seus cursos.
      </p>
      <Link
        to="/cursos"
        className="animate-rise inline-flex min-h-12 items-center self-start rounded-2xl bg-blue-600 px-5 font-bold text-white transition hover:bg-blue-700 active:scale-[0.97] [animation-delay:120ms]"
      >
        Ver meus cursos
      </Link>
      <Button
        variant="secondary"
        loading={leaving}
        onClick={() => {
          setLeaving(true)
          void signOut()
        }}
        className="animate-rise self-start [animation-delay:160ms]"
      >
        Sair
      </Button>
    </main>
  )
}
