import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth/AuthContext'

/** Temporary home until the dashboard (RF09) arrives. */
export function HomePage() {
  const { user, signOut } = useAuth()
  const [leaving, setLeaving] = useState(false)
  const firstName = user?.name.split(' ')[0] ?? ''

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-6 px-6">
      <div className="animate-rise flex items-center gap-3">
        <span aria-hidden="true" className="animate-pop flex size-12 items-center justify-center rounded-full bg-slate-900 text-lg font-bold text-white">
          {firstName.charAt(0).toUpperCase()}
        </span>
        <div>
          <p className="text-sm text-slate-500">Conta criada e conectada</p>
          <h1 className="text-2xl font-extrabold tracking-tight">Olá, {firstName}!</h1>
        </div>
      </div>
      <p className="animate-rise text-slate-600 [animation-delay:80ms]">
        Seu painel com cursos, horas e sequência de dias chega nos próximos passos da versão R1.
      </p>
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
