/** Field name → message, as returned by the API for invalid input. */
export type FieldErrors = Record<string, string>

/** An API failure carrying a message that can be shown to the user as is. */
export class ApiError extends Error {
  readonly status: number
  readonly title: string
  readonly fieldErrors: FieldErrors

  constructor(status: number, title: string, message: string, fieldErrors: FieldErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.fieldErrors = fieldErrors
  }
}

const TOKEN_KEY = 'studyflow.token'

/** Where the access token lives between visits. Storage can throw (private mode), so every call is guarded. */
export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY)
    } catch {
      return null
    }
  },
  set(token: string): void {
    try {
      localStorage.setItem(TOKEN_KEY, token)
    } catch {
      // Without storage the user stays signed in only until the page reloads.
    }
  },
  clear(): void {
    try {
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      // Nothing to clear.
    }
  },
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
}

/** Calls the StudyFlow API (`/api/v1`), sending the access token when there is one. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`/api/v1${path}`, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
  } catch {
    throw new ApiError(0, 'Sem conexão', 'Não foi possível falar com o servidor. Verifique sua internet e tente de novo.')
  }

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T
  }
  throw await toApiError(response)
}

/** Reads an RFC 9457 problem detail, falling back to a generic message if the body is not one. */
async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // Not JSON: keep the generic message.
  }
  const problem = isRecord(body) ? body : {}
  const title = typeof problem.title === 'string' ? problem.title : 'Erro'
  const detail = typeof problem.detail === 'string' ? problem.detail : 'Algo deu errado. Tente de novo em instantes.'
  const errors = isRecord(problem.errors) ? toFieldErrors(problem.errors) : {}
  return new ApiError(response.status, title, detail, errors)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function toFieldErrors(errors: Record<string, unknown>): FieldErrors {
  const result: FieldErrors = {}
  for (const [field, message] of Object.entries(errors)) {
    if (typeof message === 'string') result[field] = message
  }
  return result
}
