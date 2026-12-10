import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultStudySettings, mockApi, renderApp, sampleUser } from '../../test/renderApp'
import type { Course } from '../courses/api'
import type { PomodoroState, StudySession, Timer } from './api'

const signedIn = { 'GET /users/me': { status: 200, body: sampleUser } }

const course: Course = {
  id: 'c1',
  name: "CS50's Introduction to Computer Science",
  institution: 'HarvardX',
  link: null,
  color: '#2563EB',
  status: 'ACTIVE',
  targetDate: null,
  createdAt: '2026-12-01T10:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  lessonCount: 0,
  completedLessonCount: 0,
  progress: 0,
}

function pomodoroTimer(state: Partial<PomodoroState> = {}, overrides: Partial<Timer> = {}): Timer {
  return {
    courseId: 'c1',
    courseName: 'CS50x',
    courseColor: '#2563EB',
    lessonId: null,
    lessonTitle: null,
    mode: 'POMODORO',
    startedAt: '2026-12-10T13:00:00Z',
    paused: false,
    elapsedSeconds: 2 * 1500 + 600,
    serverTime: new Date().toISOString(),
    confirmationRequired: false,
    confirmationDeadline: null,
    pomodoro: {
      phase: 'FOCUS',
      phaseElapsedSeconds: 600,
      phaseLengthSeconds: 1500,
      completed: 2,
      longBreakEvery: 4,
      autoStart: false,
      ...state,
    },
    ...overrides,
  }
}

const running = (value: Timer | null) => ({ status: 200, body: { timer: value, autoStopped: null } })

function calls(fetchMock: ReturnType<typeof mockApi>, method: string, path: string) {
  return fetchMock.mock.calls.filter(([url, init]) => String(url) === `/api/v1${path}` && (init?.method ?? 'GET') === method)
}

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('starting in Pomodoro mode', () => {
  it('offers the mode used last time, with its lengths', async () => {
    let current: Timer | null = null
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': () => running(current),
      'GET /settings/study': { status: 200, body: { ...defaultStudySettings, lastMode: 'POMODORO' } },
      'GET /courses': { status: 200, body: [course] },
      'GET /courses/c1/lessons': { status: 200, body: [] },
      'POST /timer': () => {
        current = pomodoroTimer({ phaseElapsedSeconds: 0, completed: 0 }, { elapsedSeconds: 0 })
        return { status: 201, body: current }
      },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Estudar agora' }))
    const dialog = await screen.findByRole('dialog', { name: 'Estudar agora' })
    expect(within(dialog).getByRole('radio', { name: 'Pomodoro' })).toBeChecked()
    expect(dialog).toHaveTextContent('25 min de foco · 5 de pausa · 15 de pausa longa')

    await user.click(within(dialog).getByRole('button', { name: 'Começar' }))

    // The study screen opens. Its clock is already running, so only the phase length is checked.
    expect(await screen.findByText('de 25:00')).toBeInTheDocument()
    expect(screen.getByText('Foco')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(JSON.parse(String(calls(fetchMock, 'POST', '/timer')[0][1]?.body))).toMatchObject({ mode: 'POMODORO' })
  })

  it('adjusts the lengths without losing the chosen mode', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses': { status: 200, body: [course] },
      'GET /courses/c1/lessons': { status: 200, body: [] },
      'PUT /settings/study': {
        status: 200,
        body: { ...defaultStudySettings, focusMinutes: 50, shortBreakMinutes: 10, autoStartNextPhase: true },
      },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Estudar agora' }))
    await user.click(await screen.findByRole('radio', { name: 'Pomodoro' }))
    await user.click(screen.getByRole('button', { name: 'Ajustar' }))

    const form = await screen.findByRole('dialog', { name: 'Ajustes do Pomodoro' })
    await user.clear(within(form).getByLabelText('Foco (min)'))
    await user.type(within(form).getByLabelText('Foco (min)'), '120')
    await user.click(within(form).getByRole('button', { name: 'Salvar' }))
    expect(within(form).getByText('Foco: de 5 a 90 minutos.')).toBeInTheDocument()

    await user.clear(within(form).getByLabelText('Foco (min)'))
    await user.type(within(form).getByLabelText('Foco (min)'), '50')
    await user.clear(within(form).getByLabelText('Pausa curta (min)'))
    await user.type(within(form).getByLabelText('Pausa curta (min)'), '10')
    await user.click(within(form).getByRole('switch', { name: /Começar a próxima fase sozinha/ }))
    await user.click(within(form).getByRole('button', { name: 'Salvar' }))

    const dialog = await screen.findByRole('dialog', { name: 'Estudar agora' })
    expect(within(dialog).getByRole('radio', { name: 'Pomodoro' })).toBeChecked()
    expect(dialog).toHaveTextContent('50 min de foco · 10 de pausa')
    expect(JSON.parse(String(calls(fetchMock, 'PUT', '/settings/study')[0][1]?.body))).toEqual({
      focusMinutes: 50,
      shortBreakMinutes: 10,
      longBreakMinutes: 15,
      autoStartNextPhase: true,
      streakMinMinutes: 15,
    })
  })
})

describe('the study screen', () => {
  it('shows the time left in the phase, the set of four and the focus done', async () => {
    // Paused, so the clock does not move while the test reads it.
    mockApi({ ...signedIn, 'GET /timer': running(pomodoroTimer({}, { paused: true })) })
    renderApp('/estudar')

    expect(await screen.findByRole('img', { name: 'Foco: faltam 15 min' })).toBeInTheDocument()
    expect(screen.getByText('15:00')).toBeInTheDocument()
    expect(screen.getByText('de 25:00')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '2 de 4 pomodoros até a pausa longa' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Nesta sessão' })).toHaveTextContent('2 pomodoros · 1h de foco')
    expect(screen.getByRole('region', { name: 'Nesta sessão' })).toHaveTextContent('Pausas não contam como horas de estudo')
  })

  it('interrupts a pomodoro and explains what counts', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': running(pomodoroTimer()),
      'POST /timer/interrupt': { status: 200, body: pomodoroTimer({ phaseElapsedSeconds: 0 }, { paused: true }) },
    })
    const { user } = renderApp('/estudar')

    await user.click(await screen.findByRole('button', { name: 'Interromper' }))

    expect(await screen.findByText(/não conta como concluído, mas os minutos de foco valem como estudo/)).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Começar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Interromper' })).toBeDisabled()
    expect(calls(fetchMock, 'POST', '/timer/interrupt')).toHaveLength(1)
  })

  it('skips a break', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': running(pomodoroTimer({ phase: 'LONG_BREAK', phaseLengthSeconds: 900, phaseElapsedSeconds: 60, completed: 4 })),
      'POST /timer/skip-break': { status: 200, body: pomodoroTimer({ phaseElapsedSeconds: 0, completed: 4 }) },
    })
    const { user } = renderApp('/estudar')

    expect(await screen.findByText('Pausa longa')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '4 de 4 pomodoros até a pausa longa' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Pular pausa' }))

    expect(await screen.findByRole('button', { name: 'Interromper' })).toBeInTheDocument()
    expect(calls(fetchMock, 'POST', '/timer/skip-break')).toHaveLength(1)
  })

  it('signals the end of a phase and says what comes next', async () => {
    // The first answer has the focus phase running out; the next one, after the signal, the break.
    const ending = pomodoroTimer({ phaseElapsedSeconds: 1500 })
    const onBreak = pomodoroTimer({ phase: 'SHORT_BREAK', phaseLengthSeconds: 300, phaseElapsedSeconds: 0, completed: 3 }, { paused: true })
    let reads = 0
    mockApi({ ...signedIn, 'GET /timer': () => running(reads++ === 0 ? ending : onBreak) })
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
    renderApp('/estudar')

    expect(await screen.findByText('Pomodoro concluído! Pausa curta de 5 min. Toque em Começar quando quiser.')).toBeInTheDocument()
    expect(vibrate).toHaveBeenCalled()
    expect(screen.getByText('Pausa curta · aguardando')).toBeInTheDocument()
  })

  it('shows a summary when the session ends', async () => {
    const session: StudySession = {
      id: 's1',
      courseId: 'c1',
      courseName: 'CS50x',
      courseColor: '#2563EB',
      lessonId: null,
      lessonTitle: null,
      startedAt: '2026-12-10T13:00:00Z',
      endedAt: '2026-12-10T14:05:00Z',
      durationSeconds: 3000,
      source: 'POMODORO',
      pomodorosCompleted: 2,
    }
    let current: Timer | null = pomodoroTimer()
    mockApi({
      ...signedIn,
      'GET /timer': () => running(current),
      'POST /timer/stop': () => {
        current = null
        return { status: 200, body: { session, discarded: false, elapsedSeconds: 3000 } }
      },
    })
    const { user } = renderApp('/estudar')

    await user.click(await screen.findByRole('button', { name: 'Encerrar' }))

    expect(await screen.findByRole('heading', { name: 'Sessão salva' })).toBeInTheDocument()
    expect(screen.getByText('2 pomodoros · 50 min de foco em CS50x')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ir ao painel' }))
    expect(await screen.findByRole('heading', { name: /^(Bom dia|Boa tarde|Boa noite), / })).toBeInTheDocument()
  })

  it('asks for a course when nothing is running', async () => {
    mockApi(signedIn)
    renderApp('/estudar')
    expect(await screen.findByRole('heading', { name: 'Nenhum cronômetro rodando' })).toBeInTheDocument()
  })
})

describe('elsewhere in the app', () => {
  it('the timer bar shows the phase and the time left', async () => {
    mockApi({ ...signedIn, 'GET /timer': running(pomodoroTimer({}, { paused: true })) })
    renderApp('/')

    const bar = await screen.findByRole('region', { name: 'Cronômetro em andamento' })
    expect(bar).toHaveTextContent('Foco · pausado · CS50x')
    expect(within(bar).getByRole('button', { name: 'Retomar' })).toBeInTheDocument()
    expect(bar).toHaveTextContent('15:00')
    expect(within(bar).getByRole('link', { name: /Abrir o cronômetro/ })).toHaveAttribute('href', '/estudar')
  })

  it('sessions list how many pomodoros were finished', async () => {
    mockApi({
      ...signedIn,
      'GET /sessions': {
        status: 200,
        body: [
          {
            id: 's1',
            courseId: 'c1',
            courseName: course.name,
            courseColor: '#2563EB',
            lessonId: null,
            lessonTitle: null,
            startedAt: new Date().toISOString(),
            endedAt: new Date().toISOString(),
            durationSeconds: 3000,
            source: 'POMODORO',
            pomodorosCompleted: 2,
          },
        ],
      },
    })
    renderApp('/sessoes')
    await waitFor(() => expect(screen.getByRole('region', { name: 'Hoje' })).toHaveTextContent('50 min · 2 pomodoros'))
  })
})
