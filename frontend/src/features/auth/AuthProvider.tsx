import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { ApiError, tokenStore } from '../../lib/api'
import { AuthContext, type AuthContextValue, type AuthState } from './AuthContext'
import { authApi, type AuthResponse } from './authApi'

/** Keeps who is signed in. On start it trades a saved token for the user's profile. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() =>
    tokenStore.get() ? { status: 'loading', user: null } : { status: 'signedOut', user: null },
  )

  useEffect(() => {
    if (state.status !== 'loading') return
    let cancelled = false
    authApi
      .me()
      .then((user) => {
        if (!cancelled) setState({ status: 'signedIn', user })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        // An expired or invalid token signs the user out; a network failure keeps the token for later.
        if (error instanceof ApiError && error.status === 401) tokenStore.clear()
        setState({ status: 'signedOut', user: null })
      })
    return () => {
      cancelled = true
    }
  }, [state.status])

  const accept = useCallback((response: AuthResponse) => {
    tokenStore.set(response.accessToken)
    setState({ status: 'signedIn', user: response.user })
  }, [])

  const signIn = useCallback(
    async (email: string, password: string) => accept(await authApi.login(email, password)),
    [accept],
  )

  const signUp = useCallback(
    async (name: string, email: string, password: string) => accept(await authApi.register(name, email, password)),
    [accept],
  )

  const signOut = useCallback(() => {
    tokenStore.clear()
    setState({ status: 'signedOut', user: null })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signUp, signOut }),
    [state, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
