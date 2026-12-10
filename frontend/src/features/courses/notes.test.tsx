import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockApi, renderApp, sampleUser } from '../../test/renderApp'
import type { StudySession, Timer } from '../study/api'
import type { Course, Lesson } from './api'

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
  lessonCount: 3,
  completedLessonCount: 1,
  progress: 33,
}

function lesson(overrides: Partial<Lesson>): Lesson {
  return { id: 'l1', title: 'Week 0 – Scratch', position: 1, completed: false, completedAt: null, note: null, noteUpdatedAt: null, ...overrides }
}

const lessons = [
  lesson({ completed: true, completedAt: '2026-12-02T10:00:00Z', note: 'Blocos ajudam a pensar em laços.', noteUpdatedAt: '2026-12-02T10:00:00Z' }),
  lesson({ id: 'l2', title: 'Week 1 – C', position: 2 }),
  lesson({ id: 'l3', title: 'Week 2 – Arrays', position: 3 }),
]

const timer: Timer = {
  courseId: 'c1',
  courseName: course.name,
  courseColor: course.color,
  lessonId: 'l2',
  lessonTitle: 'Week 1 – C',
  mode: 'FREE',
  startedAt: '2026-12-10T13:00:00Z',
  paused: true,
  elapsedSeconds: 1500,
  serverTime: new Date().toISOString(),
  confirmationRequired: false,
  confirmationDeadline: null,
  pomodoro: null,
}

function savedSession(overrides: Partial<StudySession> = {}): StudySession {
  return {
    id: 's1',
    courseId: 'c1',
    courseName: course.name,
    courseColor: course.color,
    lessonId: 'l2',
    lessonTitle: 'Week 1 – C',
    startedAt: '2026-12-10T13:00:00Z',
    endedAt: '2026-12-10T13:25:00Z',
    durationSeconds: 1500,
    source: 'TIMER',
    pomodorosCompleted: 0,
    ...overrides,
  }
}

/** A running timer that a "Parar" turns into the given session. */
function stoppable(session: StudySession) {
  let current: Timer | null = { ...timer, lessonId: session.lessonId, lessonTitle: session.lessonTitle }
  return {
    'GET /timer': () => ({ status: 200, body: { timer: current, autoStopped: null } }),
    'POST /timer/stop': () => {
      current = null
      return { status: 200, body: { session, discarded: false, elapsedSeconds: session.durationSeconds } }
    },
  }
}

function bodyOf(fetchMock: ReturnType<typeof mockApi>, method: string, path: string) {
  const call = fetchMock.mock.calls.find(([url, init]) => String(url) === `/api/v1${path}` && init?.method === method)
  return call?.[1]?.body ? JSON.parse(String(call[1].body)) : undefined
}

afterEach(() => vi.unstubAllGlobals())

describe('note after stopping the timer', () => {
  it('offers a note about the lesson, and can mark it as done', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      ...stoppable(savedSession()),
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'PUT /courses/c1/lessons/l2/note': { status: 200, body: { ...lessons[1], note: 'Ponteiros com o swap.' } },
      'PUT /courses/c1/lessons/l2/completion': { status: 200, body: { ...lessons[1], note: 'Ponteiros com o swap.', completed: true } },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))

    const dialog = await screen.findByRole('dialog', { name: 'Sessão salva: 25 min' })
    expect(dialog).toHaveAccessibleDescription('Week 1 – C')
    const text = within(dialog).getByLabelText(/O que você achou ou aprendeu nessa aula/)
    expect(text).toHaveFocus()
    await user.type(text, 'Ponteiros com o swap.')
    await user.click(within(dialog).getByRole('checkbox', { name: 'Marcar a aula como concluída' }))
    await user.click(within(dialog).getByRole('button', { name: 'Salvar anotação' }))

    expect(await screen.findByText('Anotação salva.')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(bodyOf(fetchMock, 'PUT', '/courses/c1/lessons/l2/note')).toEqual({ text: 'Ponteiros com o swap.' })
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/l2/completion') && init?.method === 'PUT')).toBe(true)
  })

  it('can be skipped', async () => {
    const fetchMock = mockApi({ ...signedIn, ...stoppable(savedSession()), 'GET /courses/c1/lessons': { status: 200, body: lessons } })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Pular' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/note'))).toBe(false)
  })

  it('lets the user pick the lesson when the session had none', async () => {
    mockApi({
      ...signedIn,
      ...stoppable(savedSession({ lessonId: null, lessonTitle: null })),
      'GET /courses/c1/lessons': { status: 200, body: lessons },
    })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))

    const dialog = await screen.findByRole('dialog', { name: 'Sessão salva: 25 min' })
    expect(within(dialog).getByRole('combobox', { name: 'Aula' })).toHaveValue('l2')
  })

  it('is not offered when the course has no lessons', async () => {
    mockApi({ ...signedIn, ...stoppable(savedSession({ lessonId: null, lessonTitle: null })), 'GET /courses/c1/lessons': { status: 200, body: [] } })
    const { user } = renderApp('/')

    await user.click(await screen.findByRole('button', { name: 'Parar' }))

    expect(await screen.findByText(/Sessão salva: 25 min de estudo/)).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

describe('notes on the course page', () => {
  const routes = {
    ...signedIn,
    'GET /courses/c1': { status: 200, body: course },
    'GET /courses/c1/lessons': { status: 200, body: lessons },
  }

  it('shows the note under its lesson and edits it', async () => {
    const fetchMock = mockApi({ ...routes, 'PUT /courses/c1/lessons/l1/note': { status: 200, body: { ...lessons[0], note: null, noteUpdatedAt: null } } })
    const { user } = renderApp('/cursos/c1')

    expect(await screen.findByText('Blocos ajudam a pensar em laços.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Editar anotação da aula 1' }))

    const dialog = await screen.findByRole('dialog', { name: 'Anotação da aula' })
    const text = within(dialog).getByLabelText('O que você achou ou aprendeu nessa aula?')
    expect(text).toHaveValue('Blocos ajudam a pensar em laços.')
    expect(within(dialog).queryByRole('checkbox')).not.toBeInTheDocument()
    await user.clear(text)
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Anotação apagada.')).toBeInTheDocument()
    expect(bodyOf(fetchMock, 'PUT', '/courses/c1/lessons/l1/note')).toEqual({ text: '' })
    await waitFor(() => expect(screen.queryByText('Blocos ajudam a pensar em laços.')).not.toBeInTheDocument())
  })

  it('writes a new note', async () => {
    const fetchMock = mockApi({ ...routes, 'PUT /courses/c1/lessons/l3/note': { status: 200, body: { ...lessons[2], note: 'Revisar busca binária.' } } })
    const { user } = renderApp('/cursos/c1')

    await user.click(await screen.findByRole('button', { name: 'Escrever anotação da aula 3' }))
    const dialog = await screen.findByRole('dialog', { name: 'Anotação da aula' })
    expect(dialog).toHaveAccessibleDescription('Week 2 – Arrays')
    await user.type(within(dialog).getByRole('textbox'), 'Revisar busca binária.')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Revisar busca binária.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar anotação da aula 3' })).toBeInTheDocument()
    expect(bodyOf(fetchMock, 'PUT', '/courses/c1/lessons/l3/note')).toEqual({ text: 'Revisar busca binária.' })
  })
})
