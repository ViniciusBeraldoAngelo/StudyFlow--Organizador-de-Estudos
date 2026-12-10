import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import App from '../App'

type MockResponse = { status: number; body?: unknown }

/**
 * Replaces fetch with a function that answers by "METHOD /path".
 * A route may be a function, for answers that change as the test goes (server state).
 * Returns the mock, so tests can check what was sent.
 */
/** The API's defaults for a user who never changed the study settings. */
export const defaultStudySettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  autoStartNextPhase: false,
  streakMinMinutes: 15,
  lastMode: 'FREE',
}

/** A dashboard with no study yet, Wednesday of a week starting on Monday 7 December 2026. */
export const emptyDashboard = {
  today: '2026-12-09',
  weekStart: '2026-12-07',
  weekSeconds: 0,
  lastWeekSeconds: 0,
  streak: { days: 0, minMinutesPerDay: 15, todayCounts: false },
  days: [7, 8, 9, 10, 11, 12, 13].map((day) => ({ date: `2026-12-${String(day).padStart(2, '0')}`, seconds: 0 })),
  courses: [],
}

export function mockApi(input: Record<string, MockResponse | (() => MockResponse)>) {
  // Signed-in screens always ask for the running timer; by default there is none.
  const routes: Record<string, MockResponse | (() => MockResponse)> = {
    'GET /timer': { status: 200, body: { timer: null, autoStopped: null } },
    'GET /settings/study': { status: 200, body: defaultStudySettings },
    'GET /dashboard': { status: 200, body: emptyDashboard },
    ...input,
  }
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString()
    const key = `${init?.method ?? 'GET'} ${url.replace('/api/v1', '')}`
    const entry = routes[key]
    if (!entry) throw new TypeError(`No mock for ${key}`)
    const route = typeof entry === 'function' ? entry() : entry
    return new Response(route.body === undefined ? null : JSON.stringify(route.body), {
      status: route.status,
      headers: { 'Content-Type': 'application/json' },
    })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function renderApp(path: string) {
  const user = userEvent.setup()
  const result = render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  return { user, ...result }
}

export const sampleUser = {
  id: '0b6f1c2e-0000-4000-8000-000000000001',
  name: 'Vinicius Beraldo',
  email: 'vinicius@example.com',
  timeZone: 'America/Sao_Paulo',
}

export const sampleSession = { user: sampleUser, expiresIn: 604800 }

/** The app always starts by asking who is signed in; this answer means nobody. */
export const noSession = { 'GET /users/me': { status: 401 } }
