import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { useAuth } from '../auth/AuthContext'
import { StudyNowButton } from '../study/StudyNowButton'

/** Temporary home until the dashboard (RF09) arrives: greeting and the main action, studying. */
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

      <section className="animate-rise flex flex-col gap-3 rounded-3xl bg-slate-900 p-6 text-white [animation-delay:80ms]">
        <h2 className="text-lg font-bold">Pronto para estudar?</h2>
        <p className="text-slate-300">O cronômetro fica no servidor: pode fechar o app ou bloquear o celular que ele continua contando.</p>
        <div className="flex flex-col gap-2 [&_p]:text-slate-300">
          <StudyNowButton className="w-full sm:w-auto sm:self-start" />
        </div>
      </section>

      <p className="animate-rise text-slate-600 [animation-delay:120ms]">
        O painel com horas da semana e sequência de dias chega nos próximos passos da versão R1.
      </p>
      <div className="animate-rise flex flex-wrap gap-2 [animation-delay:160ms]">
        <Link to="/cursos" className="inline-flex min-h-12 items-center rounded-2xl border border-slate-300 bg-white px-5 font-bold transition hover:bg-slate-50 active:scale-[0.97]">
          Meus cursos
        </Link>
        <Link to="/sessoes" className="inline-flex min-h-12 items-center rounded-2xl border border-slate-300 bg-white px-5 font-bold transition hover:bg-slate-50 active:scale-[0.97]">
          Sessões
        </Link>
        <Button
          variant="ghost"
          loading={leaving}
          onClick={() => {
            setLeaving(true)
            void signOut()
          }}
        >
          Sair
        </Button>
      </div>
    </main>
  )
}
