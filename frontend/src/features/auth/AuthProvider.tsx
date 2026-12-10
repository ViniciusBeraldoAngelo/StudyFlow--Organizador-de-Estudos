import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { AuthContext, type AuthContextValue, type AuthState } from './AuthContext'
import { authApi } from './authApi'

/**
 * Keeps who is signed in. The session is an HttpOnly cookie the app cannot read,
 * so on start it simply asks the API who the current user is.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ status: 'loading', user: null })
  const queryClient = useQueryClient()

  useEffect(() => {
    let cancelled = false
    authApi
      .me()
      .then((user) => {
        if (!cancelled) setState({ status: 'signedIn', user })
      })
      .catch(() => {
        // No session, an expired one, or no connection: show sign-in.
        if (!cancelled) setState({ status: 'signedOut', user: null })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { user } = await authApi.login(email, password)
    setState({ status: 'signedIn', user })
  }, [])

  const signUp = useCallback(async (name: string, email: string, password: string) => {
    const { user } = await authApi.register(name, email, password)
    setState({ status: 'signedIn', user })
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      // Even if the request fails, leave the app; the cookie expires on its own.
      // Cached data belongs to this user, so it goes too (RN10).
      queryClient.clear()
      setState({ status: 'signedOut', user: null })
    }
  }, [queryClient])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signUp, signOut }),
    [state, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
