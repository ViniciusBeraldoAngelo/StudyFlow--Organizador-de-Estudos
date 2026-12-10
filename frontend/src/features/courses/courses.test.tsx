import { screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mockApi, renderApp, sampleUser } from '../../test/renderApp'
import type { Course, Lesson } from './api'

const signedIn = { 'GET /users/me': { status: 200, body: sampleUser } }

function course(overrides: Partial<Course>): Course {
  return {
    id: 'c1',
    name: "CS50's Introduction to Computer Science",
    institution: 'HarvardX',
    link: 'https://learning.edx.org/course/cs50',
    color: '#2563EB',
    status: 'ACTIVE',
    targetDate: '2027-03-31',
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-01T10:00:00Z',
    lessonCount: 3,
    completedLessonCount: 1,
    progress: 33,
    ...overrides,
  }
}

const cs50 = course({})
const sql = course({ id: 'c2', name: "CS50's Introduction to Databases with SQL", status: 'QUEUED', color: '#D97706', lessonCount: 0, completedLessonCount: 0, progress: 0, targetDate: null })
const lessons: Lesson[] = [
  { id: 'l1', title: 'Semana 0 – Scratch', position: 1, completed: true, completedAt: '2026-12-02T10:00:00Z', note: null, noteUpdatedAt: null },
  { id: 'l2', title: 'Semana 1 – C', position: 2, completed: false, completedAt: null, note: null, noteUpdatedAt: null },
  { id: 'l3', title: 'Semana 2 – Arrays', position: 3, completed: false, completedAt: null, note: null, noteUpdatedAt: null },
]

function bodyOf(fetchMock: ReturnType<typeof mockApi>, method: string, path: string) {
  const call = fetchMock.mock.calls.find(([url, init]) => String(url) === `/api/v1${path}` && init?.method === method)
  return call?.[1]?.body ? JSON.parse(String(call[1].body)) : undefined
}

afterEach(() => vi.unstubAllGlobals())

describe('courses list', () => {
  it('shows active courses with progress and switches tabs', async () => {
    mockApi({ ...signedIn, 'GET /courses': { status: 200, body: [cs50, sql] } })
    const { user } = renderApp('/cursos')

    expect(await screen.findByRole('link', { name: cs50.name })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '33% concluído' })).toBeInTheDocument()
    expect(screen.getByText(/1 de 3 aulas/)).toBeInTheDocument()
    expect(screen.queryByText(sql.name)).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Na fila/ }))
    expect(screen.getByRole('tab', { name: /Na fila/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('link', { name: sql.name })).toBeInTheDocument()
    expect(screen.queryByText(cs50.name)).not.toBeInTheDocument()
  })

  it('activates a queued course', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses': { status: 200, body: [sql] },
      'PATCH /courses/c2/status': { status: 200, body: { ...sql, status: 'ACTIVE' } },
    })
    const { user } = renderApp('/cursos?status=QUEUED')

    await user.click(await screen.findByRole('button', { name: 'Ativar' }))

    expect(await screen.findByRole('status')).toHaveTextContent('agora está entre os ativos')
    expect(bodyOf(fetchMock, 'PATCH', '/courses/c2/status')).toEqual({ status: 'ACTIVE' })
  })

  it('invites to create the first course when there is none', async () => {
    mockApi({ ...signedIn, 'GET /courses': { status: 200, body: [] } })
    renderApp('/cursos')
    expect(await screen.findByText('Cadastre seu primeiro curso')).toBeInTheDocument()
  })
})

describe('course form', () => {
  it('validates, creates the course and opens it', async () => {
    const created = course({ id: 'c9', name: 'Conceitos Básicos de Redes', institution: 'Cisco', lessonCount: 0, completedLessonCount: 0, progress: 0 })
    const fetchMock = mockApi({
      ...signedIn,
      'POST /courses': { status: 201, body: created },
      'GET /courses/c9': { status: 200, body: created },
      'GET /courses/c9/lessons': { status: 200, body: [] },
    })
    const { user } = renderApp('/cursos/novo')

    await user.click(await screen.findByRole('button', { name: 'Criar curso' }))
    expect(screen.getByText('Informe o nome do curso.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Nome do curso'), 'Conceitos Básicos de Redes')
    await user.type(screen.getByLabelText('Instituição'), 'Cisco')
    await user.type(screen.getByLabelText('Link do curso'), 'cisco.com')
    await user.click(screen.getByRole('button', { name: 'Criar curso' }))
    expect(screen.getByText(/comece com http/)).toBeInTheDocument()

    await user.clear(screen.getByLabelText('Link do curso'))
    await user.click(screen.getByRole('radio', { name: 'Verde-azulado' }))
    await user.click(screen.getByRole('radio', { name: 'Deixar na fila' }))
    await user.click(screen.getByRole('button', { name: 'Criar curso' }))

    expect(await screen.findByRole('heading', { name: 'Conceitos Básicos de Redes' })).toBeInTheDocument()
    expect(bodyOf(fetchMock, 'POST', '/courses')).toEqual({
      name: 'Conceitos Básicos de Redes',
      institution: 'Cisco',
      link: null,
      color: '#0D9488',
      targetDate: null,
      status: 'QUEUED',
    })
  })

  it('shows field errors returned by the API', async () => {
    mockApi({
      ...signedIn,
      'POST /courses': { status: 400, body: { title: 'Dados inválidos', detail: 'Corrija os campos.', errors: { name: 'Nome muito longo.' } } },
    })
    const { user } = renderApp('/cursos/novo')
    await user.type(await screen.findByLabelText('Nome do curso'), 'Curso')
    await user.click(screen.getByRole('button', { name: 'Criar curso' }))
    expect(await screen.findByText('Nome muito longo.')).toBeInTheDocument()
  })
})

describe('course detail', () => {
  it('shows the course, opens the site and marks a lesson with undo', async () => {
    let serverLessons = lessons
    const setDone = (completed: boolean) => {
      serverLessons = serverLessons.map((item) => (item.id === 'l2' ? { ...item, completed } : item))
      return { status: 200, body: serverLessons[1] }
    }
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses/c1': { status: 200, body: cs50 },
      'GET /courses/c1/lessons': () => ({ status: 200, body: serverLessons }),
      'GET /courses': { status: 200, body: [cs50] },
      'PUT /courses/c1/lessons/l2/completion': () => setDone(true),
      'DELETE /courses/c1/lessons/l2/completion': () => setDone(false),
    })
    const { user } = renderApp('/cursos/c1')

    expect(await screen.findByRole('heading', { name: cs50.name })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Abrir no site/ })).toHaveAttribute('href', cs50.link)

    const lesson = await screen.findByRole('checkbox', { name: /Semana 1 – C/ })
    await user.click(lesson)
    await waitFor(() => expect(lesson).toBeChecked())

    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('Aula 2 concluída.')
    await user.click(within(toast).getByRole('button', { name: 'Desfazer' }))
    await waitFor(() => expect(screen.getByRole('checkbox', { name: /Semana 1 – C/ })).not.toBeChecked())
    expect(fetchMock.mock.calls.some(([url, init]) => String(url).endsWith('/l2/completion') && init?.method === 'DELETE')).toBe(true)
  })

  it('suggests completing the course when every lesson is done', async () => {
    const finished = course({ completedLessonCount: 3, progress: 100 })
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses/c1': { status: 200, body: finished },
      'GET /courses/c1/lessons': { status: 200, body: lessons.map((item) => ({ ...item, completed: true })) },
      'GET /courses': { status: 200, body: [finished] },
      'PATCH /courses/c1/status': { status: 200, body: { ...finished, status: 'COMPLETED' } },
    })
    const { user } = renderApp('/cursos/c1')

    await user.click(await screen.findByRole('button', { name: 'Concluir curso' }))
    expect(await screen.findByText('Parabéns! Curso concluído.')).toBeInTheDocument()
    expect(bodyOf(fetchMock, 'PATCH', '/courses/c1/status')).toEqual({ status: 'COMPLETED' })
  })

  it('asks before deleting', async () => {
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses/c1': { status: 200, body: cs50 },
      'GET /courses/c1/lessons': { status: 200, body: lessons },
      'DELETE /courses/c1': { status: 204 },
      'GET /courses': { status: 200, body: [] },
    })
    const { user } = renderApp('/cursos/c1')

    await user.click(await screen.findByRole('button', { name: 'Excluir curso' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('não pode ser desfeito')
    await user.click(screen.getByRole('button', { name: 'Excluir' }))

    expect(await screen.findByRole('heading', { name: 'Cursos' })).toBeInTheDocument()
    expect(fetchMock.mock.calls.some(([url, init]) => String(url) === '/api/v1/courses/c1' && init?.method === 'DELETE')).toBe(true)
  })

  it('says when the course does not exist', async () => {
    mockApi({
      ...signedIn,
      'GET /courses/zz': { status: 404, body: { title: 'Curso não encontrado', detail: 'Curso não encontrado' } },
      'GET /courses/zz/lessons': { status: 404, body: { title: 'Curso não encontrado' } },
    })
    renderApp('/cursos/zz')
    expect(await screen.findByText('Ele pode ter sido excluído.')).toBeInTheDocument()
  })
})

describe('import lessons', () => {
  it('previews the pasted index, lets the user edit it and creates the lessons', async () => {
    const empty = course({ lessonCount: 0, completedLessonCount: 0, progress: 0 })
    const fetchMock = mockApi({
      ...signedIn,
      'GET /courses/c1': { status: 200, body: empty },
      'POST /courses/c1/lessons/preview': { status: 200, body: { titles: ['Semana 0 – Scratch', 'Anúncios', 'Semana 1 – C'], skippedLines: 2 } },
      'POST /courses/c1/lessons/import': { status: 201, body: lessons.slice(0, 2) },
      'GET /courses': { status: 200, body: [empty] },
    })
    const { user } = renderApp('/cursos/c1/importar')

    await user.click(await screen.findByRole('button', { name: 'Pré-visualizar' }))
    expect(screen.getByText('Cole o índice do curso para continuar.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Índice do curso'), '1. Semana 0 – Scratch{enter}Anúncios{enter}2. Semana 1 – C')
    await user.click(screen.getByRole('button', { name: 'Pré-visualizar' }))

    expect(await screen.findByText('3 aulas encontradas')).toBeInTheDocument()
    expect(screen.getByText(/2 linhas foram ignoradas/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Remover aula 2/ }))
    await waitFor(() => expect(screen.getByText('2 aulas encontradas')).toBeInTheDocument())
    const first = screen.getByRole('textbox', { name: 'Aula 1' })
    await user.clear(first)
    await user.type(first, 'Semana 0 – Scratch (revisada)')

    await user.click(screen.getByRole('button', { name: 'Criar 2 aulas' }))

    expect(await screen.findByText('2 aulas criadas!')).toBeInTheDocument()
    expect(bodyOf(fetchMock, 'POST', '/courses/c1/lessons/import')).toEqual({
      titles: ['Semana 0 – Scratch (revisada)', 'Semana 1 – C'],
    })
  })
})

describe('navigation', () => {
  it('marks the current section in the main navigation', async () => {
    mockApi({ ...signedIn, 'GET /courses': { status: 200, body: [] } })
    renderApp('/cursos')
    const nav = await screen.findByRole('navigation', { name: 'Navegação principal' })
    expect(within(nav).getByRole('link', { name: 'Cursos' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Painel' })).not.toHaveAttribute('aria-current')
  })
})
