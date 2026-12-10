import { QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/ToastProvider'
import { AuthProvider } from './features/auth/AuthProvider'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { PublicOnly, RequireAuth } from './features/auth/routeGuards'
import { CourseDetailPage } from './features/courses/CourseDetailPage'
import { CourseFormPage } from './features/courses/CourseFormPage'
import { CoursesPage } from './features/courses/CoursesPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { ImportLessonsPage } from './features/courses/ImportLessonsPage'
import { FocusPage } from './features/study/FocusPage'
import { SessionFormPage } from './features/study/SessionFormPage'
import { SessionsPage } from './features/study/SessionsPage'
import { TimerEffects } from './features/study/TimerEffects'
import { createQueryClient } from './lib/queryClient'

/** Routes of the app. The router itself is created in main.tsx, so tests can use a memory router. */
function App() {
  // One cache per app instance (and per test render).
  const [queryClient] = useState(createQueryClient)

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/entrar" element={<PublicOnly><LoginPage /></PublicOnly>} />
            <Route path="/cadastro" element={<PublicOnly><RegisterPage /></PublicOnly>} />
            <Route element={<RequireAuth><TimerEffects /><Outlet /></RequireAuth>}>
              <Route path="estudar" element={<FocusPage />} />
              <Route element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="cursos" element={<CoursesPage />} />
                <Route path="cursos/novo" element={<CourseFormPage />} />
                <Route path="cursos/:id" element={<CourseDetailPage />} />
                <Route path="cursos/:id/editar" element={<CourseFormPage />} />
                <Route path="cursos/:id/importar" element={<ImportLessonsPage />} />
                <Route path="sessoes" element={<SessionsPage />} />
                <Route path="sessoes/nova" element={<SessionFormPage />} />
                <Route path="sessoes/:id/editar" element={<SessionFormPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  )
}

export default App
