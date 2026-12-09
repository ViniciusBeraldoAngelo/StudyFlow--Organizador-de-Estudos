import { apiRequest } from '../../lib/api'

export type User = {
  id: string
  name: string
  email: string
  timeZone: string
}

export type AuthResponse = {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: User
}

export const authApi = {
  register: (name: string, email: string, password: string) =>
    apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: { name, email, password } }),

  login: (email: string, password: string) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),

  me: () => apiRequest<User>('/users/me'),
}
