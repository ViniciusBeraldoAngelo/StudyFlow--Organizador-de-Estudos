import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockApi, renderApp, sampleAuth, sampleUser } from '../../test/renderApp'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('sign-in', () => {
  it('points at each empty field instead of calling the API', async () => {
    const fetchMock = mockApi({})
    const { user } = renderApp('/entrar')

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the API message when the password is wrong', async () => {
    mockApi({
      'POST /auth/login': { status: 401, body: { title: 'Não foi possível entrar', detail: 'E-mail ou senha incorretos.' } },
    })
    const { user } = renderApp('/entrar')

    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('opens the app and keeps the token after a successful sign-in', async () => {
    const fetchMock = mockApi({ 'POST /auth/login': { status: 200, body: sampleAuth } })
    const { user } = renderApp('/entrar')

    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: 'Olá, Vinicius!' })).toBeInTheDocument()
    expect(localStorage.getItem('studyflow.token')).toBe('token-123')
    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'vinicius@example.com', password: 'senha-forte-123' })
  })

  it('lets the user reveal the password to check it', async () => {
    mockApi({})
    const { user } = renderApp('/entrar')
    const password = screen.getByLabelText('Senha')

    await user.click(screen.getByRole('button', { name: 'Mostrar' }))

    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('sign-up', () => {
  it('shows a taken e-mail on the e-mail field', async () => {
    mockApi({
      'POST /auth/register': {
        status: 409,
        body: { title: 'E-mail já cadastrado', detail: 'Este e-mail já está cadastrado. Entre com sua senha ou use outro e-mail.' },
      },
    })
    const { user } = renderApp('/cadastro')

    await user.type(screen.getByLabelText('Nome'), 'Vinicius')
    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText(/Este e-mail já está cadastrado/)).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('refuses a short password before calling the API', async () => {
    const fetchMock = mockApi({})
    const { user } = renderApp('/cadastro')

    await user.type(screen.getByLabelText('Nome'), 'Vinicius')
    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'curta')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(screen.getByText('A senha precisa ter pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('session', () => {
  it('sends visitors to sign-in', async () => {
    mockApi({})
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })

  it('restores the session from a saved token', async () => {
    localStorage.setItem('studyflow.token', 'token-123')
    const fetchMock = mockApi({ 'GET /users/me': { status: 200, body: sampleUser } })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Olá, Vinicius!' })).toBeInTheDocument()
    const [, init] = fetchMock.mock.calls[0]
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer token-123')
  })

  it('drops an expired token and asks to sign in again', async () => {
    localStorage.setItem('studyflow.token', 'expired')
    mockApi({ 'GET /users/me': { status: 401 } })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
    await waitFor(() => expect(localStorage.getItem('studyflow.token')).toBeNull())
  })

  it('signs out', async () => {
    localStorage.setItem('studyflow.token', 'token-123')
    mockApi({ 'GET /users/me': { status: 200, body: sampleUser } })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
    expect(localStorage.getItem('studyflow.token')).toBeNull()
  })
})
