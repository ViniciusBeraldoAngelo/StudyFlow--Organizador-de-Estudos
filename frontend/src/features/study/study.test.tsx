import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockApi, renderApp, sampleUser } from '../../test/renderApp'
import type { Course, Lesson } from '../courses/api'
import type { StudySession, Timer } from './api'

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
  lessonCount: 2,
  completedLessonCount: 1,
  progress: 50,
}
const redes: Course = { ...course, id: 'c2', name: 'Conceitos Básicos de Redes', color: '#0D9488' }
const lessons: Lesson[] = [
  { id: 'l1', title: 'Semana 0 – Scratch', position: 1, completed: true, completedAt: '2026-12-02T10:00:00Z', note: null, noteUpdatedAt: null },
  { id: 'l2', title: 'Semana 1 – C', position: 2, completed: false, completedAt: null, note: null, noteUpdatedAt: null },
]

function timer(overrides: Partial<Timer> = {}): Timer {
  return {
    courseId: 'c1',
    courseName: course.name,
    courseColor: course.color,
    lessonId: 'l2',
    lessonTitle: 'Semana 1 – C',
    startedAt: new Date(Date.now() - 300_000).toISOString(),
    mode: 'FREE',
    paused: false,
    elapsedSeconds: 300,
    serverTime: new Date().toISOString(),
    confirmationRequired: false,
    confirmationDeadline: null,
    pomodoro: null,
    ...overrides,
  }
}

function session(overrides: Partial<StudySession> = {}): StudySession {
  const start = new Date()
  start.setHours(9, 0, 0, 0)
  return {
    id: 's1',
    courseId: 'c1',
    courseName: course.name,
    courseColor: course.color,
    lessonId: null,
    lessonTitle: null,
    startedAt: start.toISOString(),
    endedAt: new Date(start.getTime() + 50 * 60_000).toISOString(),
    durationSeconds: 50 * 60,
    source: 'TIMER',
    pomodorosCompleted: 0,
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

describe('timer bar', () => {
  it('is visible on every screen while a timer runs, with course and time', async () => {
    // Paused, so the clock does not move while the test reads it.
    mockApi({ ...signedIn, 'GET /timer': running(timer({ paused: true })), 'GET /courses': { status: 200, body: [course] } })
    renderApp('/cursos')

    const bar = await screen.findByRole('region', { name: 'Cronômetro em andamento' })
    expect(bar).toHaveTextContent("CS50's Introduction to Computer Science · Semana 1 – C")
    expect(bar).toHaveTextContent('05:00')
  })

  it('pauses and resumes', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': running(timer()),
      'POST /timer/pause': { status: 200, body: timer({ paused: true }) },
      'POST /timer/resume': { status: 200, body: timer() },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Pausar' }))
    expect(await screen.findByRole('button', { name: 'Retomar' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Cronômetro em andamento' })).toHaveTextContent('Pausado')

    await user.click(screen.getByRole('button', { name: 'Retomar' }))
    expect(await screen.findByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(calls(fetchMock, 'POST', '/timer/pause')).toHaveLength(1)
    expect(calls(fetchMock, 'POST', '/timer/resume')).toHaveLength(1)
  })

  it('stops and tells how long was saved', async () => {
    let current: Timer | null = timer({ elapsedSeconds: 1500 })
    mockApi({
      ...signedIn,
      'GET /timer': () => running(current),
      'POST /timer/stop': () => {
        current = null
        return { status: 200, body: { session: session({ durationSeconds: 1500 }), discarded: false, elapsedSeconds: 1500 } }
      },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))

    expect(await screen.findByText('Sessão salva: 25 min de estudo.')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Cronômetro em andamento' })).not.toBeInTheDocument())
  })

  it('explains that sessions under a minute are not saved', async () => {
    mockApi({
      ...signedIn,
      'GET /timer': running(timer({ elapsedSeconds: 20 })),
      'POST /timer/stop': { status: 200, body: { session: null, discarded: true, elapsedSeconds: 20 } },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))
    expect(await screen.findByText('Sessões com menos de 1 minuto não são salvas.')).toBeInTheDocument()
  })

  it('asks whether the study goes on after four hours', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': running(timer({ elapsedSeconds: 14_700, confirmationRequired: true, confirmationDeadline: new Date(Date.now() + 600_000).toISOString() })),
      'POST /timer/confirm': { status: 200, body: timer({ elapsedSeconds: 14_700 }) },
    })
    const { user } = renderApp('/')

    const question = await screen.findByRole('alertdialog', { name: 'Ainda estudando?' })
    expect(within(question).getByRole('button', { name: 'Sim, continuar' })).toHaveFocus()
    await user.click(within(question).getByRole('button', { name: 'Sim, continuar' }))

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(calls(fetchMock, 'POST', '/timer/confirm')).toHaveLength(1)
  })

  it('reports a session closed for lack of an answer', async () => {
    mockApi({ ...signedIn, 'GET /timer': { status: 200, body: { timer: null, autoStopped: session({ durationSeconds: 14_400 }) } } })
    renderApp('/')
    expect(await screen.findByText(/Passaram 4 horas sem resposta.*\(4h\)/)).toBeInTheDocument()
  })
})

describe('starting a session', () => {
  it('starts from the home screen in two taps, with the last course and next lesson selected', async () => {
    localStorage.setItem('studyflow:lastCourse', 'c2')
    let current: Timer | null = null
    const fetchMock = mockApi({
      ...signedIn,
      'GET /timer': () => running(current),
      'GET /courses': { status: 200, body: [course, redes, { ...course, id: 'c3', name: 'Na fila', status: 'QUEUED' }] },
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'GET /courses/c2/lessons': { status: 200, body: [] },
      'POST /timer': () => {
        current = timer()
        return { status: 201, body: current }
      },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Estudar agora' }))
    const dialog = await screen.findByRole('dialog', { name: 'Estudar agora' })
    expect(within(dialog).getByRole('radio', { name: 'Conceitos Básicos de Redes' })).toBeChecked()
    expect(within(dialog).queryByRole('radio', { name: 'Na fila' })).not.toBeInTheDocument()

    await user.click(within(dialog).getByRole('radio', { name: course.name }))
    expect(await within(dialog).findByRole('combobox', { name: 'Aula' })).toHaveValue('l2')
    await user.click(within(dialog).getByRole('button', { name: 'Começar' }))

    // The study screen opens, with the clock and nothing else around.
    expect(await screen.findByText('Modo livre')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(JSON.parse(String(calls(fetchMock, 'POST', '/timer')[0][1]?.body))).toEqual({ courseId: 'c1', lessonId: 'l2', mode: 'FREE' })
    expect(localStorage.getItem('studyflow:lastCourse')).toBe('c1')

    await user.click(screen.getByRole('link', { name: 'Fechar e voltar ao painel' }))
    expect(await screen.findByRole('region', { name: 'Cronômetro em andamento' })).toBeInTheDocument()
    // With a timer running, the dashboard shows it instead of a second "Estudar agora" (RN02).
    expect(screen.getByRole('link', { name: /^Estudando CS50's Introduction to Computer Science/ })).toHaveAttribute('href', '/estudar')
    expect(screen.queryByRole('button', { name: 'Estudar agora' })).not.toBeInTheDocument()
  })

  it('starts from the course page in one tap', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses/c1': { status: 200, body: course },
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'POST /timer': { status: 201, body: timer() },
    })
    const { user } = renderApp('/cursos/c1')

    await screen.findByRole('checkbox', { name: /Semana 1 – C/ })
    await user.click(screen.getByRole('button', { name: 'Estudar agora' }))

    expect(await screen.findByText('O cronômetro está contando para este curso.')).toBeInTheDocument()
    expect(JSON.parse(String(calls(fetchMock, 'POST', '/timer')[0][1]?.body))).toEqual({ courseId: 'c1', lessonId: 'l2', mode: 'FREE' })
  })
})

describe('sessions history', () => {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  yesterday.setHours(20, 0, 0, 0)
  const history = [
    session(),
    session({
      id: 's2',
      courseId: 'c2',
      courseName: redes.name,
      startedAt: yesterday.toISOString(),
      endedAt: new Date(yesterday.getTime() + 30 * 60_000).toISOString(),
      durationSeconds: 30 * 60,
      source: 'MANUAL',
    }),
  ]

  it('groups sessions by day with totals', async () => {
    mockApi({ ...signedIn, 'GET /sessions': { status: 200, body: history } })
    renderApp('/sessoes')

    const today = await screen.findByRole('region', { name: 'Hoje' })
    expect(today).toHaveTextContent('50 min')
    expect(today).toHaveTextContent(course.name)
    expect(screen.getByRole('region', { name: 'Ontem' })).toHaveTextContent(/Conceitos Básicos de Redes.*30 min · Manual/)
  })

  it('deletes with a chance to undo', async () => {
    const fetchMock = mockApi({ ...signedIn, 'GET /sessions': { status: 200, body: history }, 'DELETE /sessions/s1': { status: 204 } })
    const { user } = renderApp('/sessoes')

    await user.click(await screen.findByRole('button', { name: /Excluir sessão de CS50/ }))
    expect(screen.queryByRole('region', { name: 'Hoje' })).not.toBeInTheDocument()

    await user.click(within(await screen.findByRole('status')).getByRole('button', { name: 'Desfazer' }))
    expect(await screen.findByRole('region', { name: 'Hoje' })).toBeInTheDocument()
    expect(calls(fetchMock, 'DELETE', '/sessions/s1')).toHaveLength(0)
  })

  it('enters a forgotten session by hand', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses': { status: 200, body: [course, redes] },
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'GET /courses/c2/lessons': { status: 200, body: [] },
      'POST /sessions': { status: 201, body: session({ source: 'MANUAL' }) },
      'GET /sessions': { status: 200, body: [session({ source: 'MANUAL' })] },
    })
    const { user } = renderApp('/sessoes/nova')

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Curso' }), 'c2')
    await user.clear(screen.getByLabelText('Dia'))
    await user.type(screen.getByLabelText('Dia'), '2026-12-07')
    await user.clear(screen.getByLabelText('Início'))
    await user.type(screen.getByLabelText('Início'), '19:30')
    await user.clear(screen.getByLabelText('Duração (minutos)'))
    await user.click(screen.getByRole('button', { name: 'Lançar sessão' }))
    expect(screen.getByText('A sessão precisa ter pelo menos 1 minuto.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Duração (minutos)'), '45')
    expect(screen.getByText('Termina às 20:15.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Lançar sessão' }))

    expect(await screen.findByRole('heading', { name: 'Sessões' })).toBeInTheDocument()
    expect(JSON.parse(String(calls(fetchMock, 'POST', '/sessions')[0][1]?.body))).toEqual({
      courseId: 'c2',
      lessonId: null,
      startedAt: new Date('2026-12-07T19:30').toISOString(),
      durationMinutes: 45,
    })
  })

  it('keeps the exact start when correcting only the course', async () => {
    const timed = session({ startedAt: '2026-12-08T12:00:37.123Z', durationSeconds: 1530 })
    const fetchMock = mockApi({
      ...signedIn,
      'GET /sessions': { status: 200, body: [timed] },
      'GET /courses': { status: 200, body: [course, redes] },
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'GET /courses/c2/lessons': { status: 200, body: [] },
      'PUT /sessions/s1': { status: 200, body: timed },
    })
    const { user } = renderApp('/sessoes/s1/editar')

    expect(await screen.findByLabelText('Duração (minutos)')).toHaveValue(25)
    await user.selectOptions(screen.getByRole('combobox', { name: 'Curso' }), 'c2')
    await user.click(screen.getByRole('button', { name: 'Salvar correção' }))

    await screen.findByRole('heading', { name: 'Sessões' })
    expect(JSON.parse(String(calls(fetchMock, 'PUT', '/sessions/s1')[0][1]?.body))).toEqual({
      courseId: 'c2',
      lessonId: null,
      startedAt: '2026-12-08T12:00:37.123Z',
      durationMinutes: 25,
    })
  })

  it('shows the reason when the time is already taken', async () => {
    mockApi({
      ...signedIn,
      'GET /courses': { status: 200, body: [course] },
      'GET /courses/c1/lessons': { status: 200, body: [] },
      'POST /sessions': { status: 409, body: { title: 'Horário ocupado', detail: 'Já existe uma sessão nesse horário. Ajuste o início ou a duração.' } },
    })
    const { user } = renderApp('/sessoes/nova')

    await user.click(await screen.findByRole('button', { name: 'Lançar sessão' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe uma sessão nesse horário')
  })
})
