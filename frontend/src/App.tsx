import { Navigate, Route, Routes } from 'react-router'
import { AuthProvider } from './features/auth/AuthProvider'
import { LoginPage } from './features/auth/LoginPage'
import { RegisterPage } from './features/auth/RegisterPage'
import { PublicOnly, RequireAuth } from './features/auth/routeGuards'
import { HomePage } from './features/home/HomePage'

/** Routes of the app. The router itself is created in main.tsx, so tests can use a memory router. */
function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/entrar" element={<PublicOnly><LoginPage /></PublicOnly>} />
        <Route path="/cadastro" element={<PublicOnly><RegisterPage /></PublicOnly>} />
        <Route path="/" element={<RequireAuth><HomePage /></RequireAuth>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
