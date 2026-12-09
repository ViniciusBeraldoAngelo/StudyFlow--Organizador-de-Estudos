import { useRef, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { useAuth } from './AuthContext'
import { AuthLayout } from './AuthLayout'
import { checkEmail, checkPassword, focusFirstInvalid } from './validation'

type Errors = { email?: string; password?: string }
type Failure = { title: string; message: string; attempt: number }

export function LoginPage() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const formRef = useRef<HTMLFormElement>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<Failure | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = { email: checkEmail(email), password: checkPassword(password) }
    setErrors(found)
    if (found.email || found.password) {
      focusFirstInvalid(formRef.current)
      return
    }

    setSubmitting(true)
    try {
      await signIn(email, password)
      const from = (location.state as { from?: string } | null)?.from
      navigate(from ?? '/', { replace: true })
    } catch (error) {
      const apiError = error instanceof ApiError ? error : null
      setFailure((previous) => ({
        title: apiError?.title ?? 'Não foi possível entrar',
        message: apiError?.message ?? 'Algo deu errado. Tente de novo em instantes.',
        // A new key remounts the alert, so it shakes again on every failed attempt.
        attempt: (previous?.attempt ?? 0) + 1,
      }))
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Bem-vindo de volta"
      subtitle="Entre para continuar seus estudos."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-semibold text-blue-700 underline-offset-4 hover:underline">
            Criar conta
          </Link>
        </>
      }
    >
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {failure && (
          <Alert key={failure.attempt} title={failure.title}>
            {failure.message}
          </Alert>
        )}
        <TextField
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <TextField
          label="Senha"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          {submitting ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>
    </AuthLayout>
  )
}
