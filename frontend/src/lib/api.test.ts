import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './api'

afterEach(() => vi.unstubAllGlobals())

describe('apiRequest', () => {
  it('turns a problem detail into an ApiError with field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(JSON.stringify({ title: 'Dados inválidos', detail: 'Revise os campos destacados.', errors: { email: 'Informe um e-mail válido.' } }), {
          status: 400,
        }),
      ),
    )

    const error = await apiRequest('/auth/register', { method: 'POST', body: {} }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, title: 'Dados inválidos', message: 'Revise os campos destacados.', fieldErrors: { email: 'Informe um e-mail válido.' } })
  })

  it('explains a network failure in plain words', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))))

    await expect(apiRequest('/users/me')).rejects.toMatchObject({ status: 0, title: 'Sem conexão' })
  })
})
