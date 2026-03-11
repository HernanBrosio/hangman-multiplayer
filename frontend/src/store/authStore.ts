import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthUser {
  id: number
  username: string
}

interface AuthState {
  user: AuthUser | null
  token: string | null
  login:  (token: string, userId: number, username: string) => void
  logout: () => void
}

// persist() guarda el estado en localStorage automáticamente
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user:  null,
      token: null,

      login: (token, userId, username) => {
        localStorage.setItem('token', token)
        set({ token, user: { id: userId, username } })
      },

      logout: () => {
        localStorage.removeItem('token')
        set({ token: null, user: null })
      },
    }),
    { name: 'hangman-auth' }  // clave en localStorage
  )
)
