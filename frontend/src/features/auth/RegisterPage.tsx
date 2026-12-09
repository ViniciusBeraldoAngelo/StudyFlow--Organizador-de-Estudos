import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert } from '../../components/ui/Alert'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import { ApiError } from '../../lib/api'
import { useAuth } from './AuthContext'
import { AuthLayout } from './AuthLayout'
import { checkEmail, checkName, checkNewPassword, focusFirstInvalid } from './validation'

type Errors = { name?: string; email?: string; password?: string }
type Failure = { title: string; message: string; attempt: number }

export function RegisterPage() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const formRef = useRef<HTMLFormElement>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<Failure | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const found: Errors = { name: checkName(name), email: checkEmail(email), password: checkNewPassword(password) }
    setErrors(found)
    if (found.name || found.email || found.password) {
      focusFirstInvalid(formRef.current)
      return
    }

    setSubmitting(true)
    try {
      await signUp(name, email, password)
      navigate('/', { replace: true })
    } catch (error) {
      setSubmitting(false)
      if (error instanceof ApiError && error.status === 409) {
        // The e-mail is taken: point at that field instead of a generic alert.
        setErrors({ email: error.message })
        focusFirstInvalid(formRef.current)
        return
      }
      if (error instanceof ApiError && Object.keys(error.fieldErrors).length > 0) {
        setErrors(error.fieldErrors)
        focusFirstInvalid(formRef.current)
        return
      }
      setFailure((previous) => ({
        title: error instanceof ApiError ? error.title : 'Não foi possível criar a conta',
        message: error instanceof ApiError ? error.message : 'Algo deu errado. Tente de novo em instantes.',
        attempt: (previous?.attempt ?? 0) + 1,
      }))
    }
  }

  return (
    <AuthLayout
      title="Crie sua conta"
      subtitle="Organize seus cursos e acompanhe cada hora de estudo."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-semibold text-blue-700 underline-offset-4 hover:underline">
            Entrar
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
          label="Nome"
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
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
          autoComplete="new-password"
          hint="Entre 8 e 72 caracteres."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
        <Button type="submit" loading={submitting} className="mt-1 w-full">
          {submitting ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </AuthLayout>
  )
}
