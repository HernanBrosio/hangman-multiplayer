import axios from 'axios'
import type { AuthResponse, RoomMode, RoomResponse, SessionStateResponse, SoloStateResponse } from '../types'

// Instancia base: todos los requests van a /api (el proxy de Vite los redirige al backend)
const api = axios.create({ baseURL: '/api' })

// Interceptor de request: agrega el token JWT automáticamente
api.interceptors.request.use((config) => {
  const raw   = localStorage.getItem('hangman-auth')
  const token = raw ? JSON.parse(raw)?.state?.token : null
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Interceptor de response: redirige al login cuando el token expira (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Borra el estado de auth de Zustand y redirige al login
      localStorage.removeItem('hangman-auth')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ── Auth ────────────────────────────────────────────────────────────────────

export const authApi = {
  register: (username: string, email: string, password: string) =>
    api.post<AuthResponse>('/auth/register', { username, email, password }),

  login: (username: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { username, password }),
}

// ── Rooms ───────────────────────────────────────────────────────────────────

export const roomApi = {
  create: (mode: RoomMode) =>
    api.post<RoomResponse>('/rooms', { mode }),

  join: (code: string) =>
    api.post<RoomResponse>('/rooms/join', { code }),

  get: (code: string) =>
    api.get<RoomResponse>(`/rooms/${code}`),
}

// ── Sessions ─────────────────────────────────────────────────────────────────

export const sessionApi = {
  get: (sessionId: string | number) =>
    api.get<SessionStateResponse>(`/sessions/${sessionId}`),
}

// ── Solo ─────────────────────────────────────────────────────────────────────

export const soloApi = {
  start: (category?: string | null) =>
    api.post<SoloStateResponse>('/solo', { category: category ?? null }),

  guess: (id: number, letter: string) =>
    api.post<SoloStateResponse>(`/solo/${id}/guess`, { letter }),

  get: (id: number | string) =>
    api.get<SoloStateResponse>(`/solo/${id}`),
}
