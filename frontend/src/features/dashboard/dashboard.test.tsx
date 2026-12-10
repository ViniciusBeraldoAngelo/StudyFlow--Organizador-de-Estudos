import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyDashboard, mockApi, renderApp, sampleUser } from '../../test/renderApp'
import type { Dashboard, DashboardCourse } from './api'

const signedIn = { 'GET /users/me': { status: 200, body: sampleUser } }

function course(overrides: Partial<DashboardCourse>): DashboardCourse {
  return {
    id: 'c1',
    name: "CS50's Introduction to Computer Science",
    institution: 'HarvardX',
    color: '#2563EB',
    lessonCount: 11,
    completedLessonCount: 4,
    progress: 36,
    targetDate: '2027-03-15',
    pace: 'ON_TRACK',
    requiredPerWeek: 0.5,
    recentPerWeek: 1,
    ...overrides,
  }
}

const busyWeek: Dashboard = {
  ...emptyDashboard,
  weekSeconds: 12_000,
  lastWeekSeconds: 7_800,
  streak: { days: 5, minMinutesPerDay: 15, todayCounts: true },
  days: emptyDashboard.days.map((day, index) => ({ ...day, seconds: [5400, 4200, 2400, 0, 0, 0, 0][index] })),
  courses: [
    course({}),
    course({ id: 'c2', name: "CS50's Introduction to Databases with SQL", color: '#D97706', lessonCount: 7, completedLessonCount: 1, progress: 14, targetDate: '2027-01-31', pace: 'BEHIND', requiredPerWeek: 2, recentPerWeek: 0.5 }),
    course({ id: 'c3', name: 'Conceitos Básicos de Redes', color: '#0D9488', lessonCount: 10, completedLessonCount: 3, progress: 30, targetDate: null, pace: 'NO_DEADLINE', requiredPerWeek: null }),
  ],
}

afterEach(() => vi.unstubAllGlobals())

describe('dashboard', () => {
  it('shows the week, the streak and the hours per day', async () => {
    mockApi({ ...signedIn, 'GET /dashboard': { status: 200, body: busyWeek } })
    renderApp('/')

    expect(await screen.findByText('Quarta, 9 de dezembro')).toBeInTheDocument()
    const week = screen.getByRole('region', { name: 'Sua semana' })
    expect(week).toHaveTextContent('3h20')
    expect(week).toHaveTextContent('Semana passada: 2h10')
    expect(week).toHaveTextContent('5 dias seguidos')
    expect(week).toHaveTextContent('mín. 15 min/dia')
    expect(within(week).getByRole('button', { name: 'Estudar agora' })).toBeEnabled()

    const chart = screen.getByRole('region', { name: 'Horas por dia' })
    expect(chart).toHaveTextContent('média 1h06 por dia estudado')
    expect(within(chart).getByRole('img')).toHaveAccessibleName(
      'Horas por dia nesta semana: segunda 1h30, terça 1h10, quarta 40 min, quinta nada, sexta nada, sábado nada, domingo nada.',
    )
    expect(chart).toHaveTextContent('Hoje')
  })

  it('lists the active courses with progress and pace', async () => {
    mockApi({ ...signedIn, 'GET /dashboard': { status: 200, body: busyWeek } })
    renderApp('/')

    const list = await screen.findByRole('region', { name: 'Cursos ativos' })
    const cs50 = within(list).getByRole('link', { name: /CS50's Introduction to Computer Science/ })
    expect(cs50).toHaveAttribute('href', '/cursos/c1')
    expect(cs50).toHaveTextContent('4 de 11 aulas · prazo 15 de mar.')
    expect(cs50).toHaveTextContent('No ritmo')
    expect(within(cs50).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '36')

    const sql = within(list).getByRole('link', { name: /Databases with SQL/ })
    expect(sql).toHaveTextContent('Atrasado')
    expect(sql).toHaveTextContent('Precisa de 2 aulas/semana; nas últimas 2 semanas: 0,5 aulas/semana')

    expect(within(list).getByRole('link', { name: /Conceitos Básicos de Redes/ })).toHaveTextContent('3 de 10 aulas · sem prazo30%')
  })

  it('tells what to do first when there is nothing yet', async () => {
    mockApi(signedIn)
    renderApp('/')

    const week = await screen.findByRole('region', { name: 'Sua semana' })
    expect(await within(week).findByText('0 min')).toBeInTheDocument()
    expect(week).toHaveTextContent('Nada registrado na semana passada')
    expect(week).toHaveTextContent('Comece uma sequência hoje')
    expect(screen.getByText('Nenhum curso ativo')).toBeInTheDocument()
    expect(screen.getByText(/Nenhuma sessão nesta semana ainda/)).toBeInTheDocument()
  })

  it('reminds how to keep the streak when today is not done yet', async () => {
    mockApi({ ...signedIn, 'GET /dashboard': { status: 200, body: { ...emptyDashboard, streak: { days: 3, minMinutesPerDay: 15, todayCounts: false } } } })
    renderApp('/')
    expect(await screen.findByText('Estude 15 min hoje para manter')).toBeInTheDocument()
    expect(screen.getByText('3 dias seguidos')).toBeInTheDocument()
  })

  it('offers to try again when it cannot load', async () => {
    mockApi({ ...signedIn, 'GET /dashboard': { status: 500, body: { title: 'Erro' } } })
    renderApp('/')
    // A server error is retried once before the message shows.
    expect(await screen.findByText('Não foi possível carregar o painel', undefined, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
  })
})
