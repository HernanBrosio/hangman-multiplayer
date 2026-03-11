import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import LoginPage    from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import LobbyPage    from './pages/LobbyPage'
import RoomPage     from './pages/RoomPage'
import GamePage     from './pages/GamePage'
import SoloPage     from './pages/SoloPage'

// Redirige a /login si el usuario no está autenticado
function Protected({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token)
  return token ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"          element={<Navigate to="/login" replace />} />
        <Route path="/login"     element={<LoginPage />} />
        <Route path="/register"  element={<RegisterPage />} />

        <Route path="/lobby" element={
          <Protected><LobbyPage /></Protected>
        }/>
        <Route path="/room/:code" element={
          <Protected><RoomPage /></Protected>
        }/>
        <Route path="/game/:sessionId" element={
          <Protected><GamePage /></Protected>
        }/>
        <Route path="/solo/:id" element={
          <Protected><SoloPage /></Protected>
        }/>

        {/* Cualquier ruta desconocida → login */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
