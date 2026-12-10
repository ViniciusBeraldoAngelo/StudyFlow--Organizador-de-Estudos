import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockApi, noSession, renderApp, sampleSession, sampleUser } from '../../test/renderApp'

afterEach(() => {
  vi.unstubAllGlobals()
})

/** The calls made after the app's first "who is signed in?" request. */
function callsAfterStart(fetchMock: ReturnType<typeof mockApi>) {
  return fetchMock.mock.calls.filter(([url]) => !String(url).endsWith('/users/me'))
}

describe('sign-in', () => {
  it('points at each empty field instead of calling the API', async () => {
    const fetchMock = mockApi(noSession)
    const { user } = renderApp('/entrar')

    await user.click(await screen.findByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Informe seu e-mail.')).toBeInTheDocument()
    expect(screen.getByText('Informe sua senha.')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
    expect(callsAfterStart(fetchMock)).toHaveLength(0)
  })

  it('shows the API message when the password is wrong', async () => {
    mockApi({
      ...noSession,
      'POST /auth/login': { status: 401, body: { title: 'Não foi possível entrar', detail: 'E-mail ou senha incorretos.' } },
    })
    const { user } = renderApp('/entrar')

    await user.type(await screen.findByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  })

  it('opens the app after a successful sign-in, without storing any token', async () => {
    const fetchMock = mockApi({ ...noSession, 'POST /auth/login': { status: 200, body: sampleSession } })
    const { user } = renderApp('/entrar')

    await user.type(await screen.findByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: /^(Bom dia|Boa tarde|Boa noite), Vinicius$/ })).toBeInTheDocument()
    const [, init] = callsAfterStart(fetchMock)[0]
    expect(JSON.parse(String(init?.body))).toEqual({ email: 'vinicius@example.com', password: 'senha-forte-123' })
    expect(new Headers(init?.headers).get('X-Requested-With')).toBe('XMLHttpRequest')
    expect(init?.credentials).toBe('same-origin')
    expect(localStorage.length).toBe(0)
  })

  it('lets the user reveal the password to check it', async () => {
    mockApi(noSession)
    const { user } = renderApp('/entrar')
    const password = await screen.findByLabelText('Senha')

    await user.click(screen.getByRole('button', { name: 'Mostrar' }))

    expect(password).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Ocultar' })).toHaveAttribute('aria-pressed', 'true')
  })
})

describe('sign-up', () => {
  it('shows a taken e-mail on the e-mail field', async () => {
    mockApi({
      ...noSession,
      'POST /auth/register': {
        status: 409,
        body: { title: 'E-mail já cadastrado', detail: 'Este e-mail já está cadastrado. Entre com sua senha ou use outro e-mail.' },
      },
    })
    const { user } = renderApp('/cadastro')

    await user.type(await screen.findByLabelText('Nome'), 'Vinicius')
    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByText(/Este e-mail já está cadastrado/)).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true')
  })

  it('refuses a short password before calling the API', async () => {
    const fetchMock = mockApi(noSession)
    const { user } = renderApp('/cadastro')

    await user.type(await screen.findByLabelText('Nome'), 'Vinicius')
    await user.type(screen.getByLabelText('E-mail'), 'vinicius@example.com')
    await user.type(screen.getByLabelText('Senha'), 'curta')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(screen.getByText('A senha precisa ter pelo menos 8 caracteres.')).toBeInTheDocument()
    expect(callsAfterStart(fetchMock)).toHaveLength(0)
  })
})

describe('session', () => {
  it('sends visitors to sign-in', async () => {
    mockApi(noSession)
    renderApp('/')

    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
  })

  it('restores the session from the cookie', async () => {
    mockApi({ 'GET /users/me': { status: 200, body: sampleUser } })
    renderApp('/')

    expect(await screen.findByRole('heading', { name: /^(Bom dia|Boa tarde|Boa noite), Vinicius$/ })).toBeInTheDocument()
  })

  it('signs out through the API, which deletes the cookie', async () => {
    const fetchMock = mockApi({ 'GET /users/me': { status: 200, body: sampleUser }, 'POST /auth/logout': { status: 204 } })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(await screen.findByRole('heading', { name: 'Bem-vindo de volta' })).toBeInTheDocument()
    expect(callsAfterStart(fetchMock).map(([url, init]) => `${init?.method ?? 'GET'} ${url}`)).toContain('POST /api/v1/auth/logout')
  })
})
