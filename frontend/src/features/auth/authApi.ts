import { apiRequest } from '../../lib/api'

export type User = {
  id: string
  name: string
  email: string
  timeZone: string
}

/** Returned by sign-up and sign-in. The token itself stays in the HttpOnly cookie. */
export type SessionResponse = {
  user: User
  expiresIn: number
}

export const authApi = {
  register: (name: string, email: string, password: string) =>
    apiRequest<SessionResponse>('/auth/register', { method: 'POST', body: { name, email, password } }),

  login: (email: string, password: string) =>
    apiRequest<SessionResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),

  me: () => apiRequest<User>('/users/me'),
}
