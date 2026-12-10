import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './api'

/** Server state cache. Errors the user caused (4xx) are not retried; network blips are, once. */
export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) =>
          failureCount < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { retry: false },
    },
  })
}
