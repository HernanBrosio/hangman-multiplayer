import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { roomApi, soloApi } from '../services/api'
import { useAuthStore } from '../store/authStore'
import { useGameStore } from '../store/gameStore'
import { socketService } from '../services/socket'
import type { RoomMode } from '../types'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import { CATEGORIES as BASE_CATEGORIES } from '../constants'

// ── Categorías disponibles (agrega "Cualquiera" al inicio) ───────────────
const CATEGORIES = [
  { value: '', label: '🎲 Cualquiera' },
  ...BASE_CATEGORIES.map((c) => ({ value: c.value, label: `${c.emoji} ${c.label}` })),
]

export default function LobbyPage() {
  const navigate  = useNavigate()
  const { user, logout } = useAuthStore()
  const setRoom   = useGameStore((s) => s.setRoom)
  const reset     = useGameStore((s) => s.reset)

  const [modal, setModal]       = useState<'create' | 'join' | 'solo' | null>(null)
  const [mode, setMode]         = useState<RoomMode>('BANK')
  const [category, setCategory] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  const handleCreate = async () => {
    setError('')
    setLoading(true)
    try {
      const { data } = await roomApi.create(mode)
      reset()
      setRoom(data)
      navigate(`/room/${data.code}`)
    } catch (e: any) {
      setError(e.response?.data?.error ?? 'Error al crear sala')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async () => {
    setError('')
    if (joinCode.length !== 6) { setError('El código debe tener 6 caracteres'); return }
    setLoading(true)
    try {
      const { data } = await roomApi.join(joinCode.toUpperCase())
      reset()
      setRoom(data)
      navigate(`/room/${data.code}`)
    } catch (e: any) {
      setError(e.response?.data?.error ?? 'Sala no encontrada')
    } finally {
      setLoading(false)
    }
  }

  const handleStartSolo = async () => {
    setError('')
    setLoading(true)
    try {
      const { data } = await soloApi.start(category || null)
      navigate(`/solo/${data.id}`)
    } catch (e: any) {
      setError(e.response?.data?.error ?? 'Error al iniciar partida')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    socketService.disconnect()
    logout()
    navigate('/login')
  }

  const openModal = (m: 'create' | 'join' | 'solo') => {
    setModal(m)
    setError('')
    setCategory('')
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🪢</span>
          <span className="font-bold text-lg">Hangman</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-slate-400 text-sm">Hola, <span className="text-white font-medium">{user?.username}</span></span>
          <Button variant="ghost" onClick={handleLogout} className="text-xs px-3 py-1.5">
            Salir
          </Button>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-lg">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-10"
          >
            <h2 className="text-3xl font-bold text-white">Lobby</h2>
            <p className="text-slate-400 mt-2">¿Cómo querés jugar?</p>
          </motion.div>

          <div className="grid grid-cols-3 gap-4">
            {/* Crear sala */}
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => openModal('create')}
              className="card flex flex-col items-center gap-3 cursor-pointer hover:border-indigo-600 transition-colors text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 flex items-center justify-center text-2xl">
                ➕
              </div>
              <div>
                <p className="font-semibold">Crear sala</p>
                <p className="text-xs text-slate-400 mt-0.5">Jugá contra un amigo</p>
              </div>
            </motion.button>

            {/* Unirse */}
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => openModal('join')}
              className="card flex flex-col items-center gap-3 cursor-pointer hover:border-indigo-600 transition-colors text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-purple-600/20 flex items-center justify-center text-2xl">
                🔗
              </div>
              <div>
                <p className="font-semibold">Unirse</p>
                <p className="text-xs text-slate-400 mt-0.5">Ingresá el código de sala</p>
              </div>
            </motion.button>

            {/* Modo Solo */}
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              onClick={() => openModal('solo')}
              className="card flex flex-col items-center gap-3 cursor-pointer hover:border-green-600 transition-colors text-left"
            >
              <div className="w-14 h-14 rounded-2xl bg-green-600/20 flex items-center justify-center text-2xl">
                🎯
              </div>
              <div>
                <p className="font-semibold">Modo Solo</p>
                <p className="text-xs text-slate-400 mt-0.5">Adiviná sin rival</p>
              </div>
            </motion.button>
          </div>
        </div>
      </main>

      {/* Modales */}
      <AnimatePresence>
        {/* Modal Crear */}
        {modal === 'create' && (
          <Modal onClose={() => setModal(null)} title="Nueva sala">
            <div className="flex flex-col gap-4">
              <div>
                <p className="label">Modo de palabras</p>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {(['BANK', 'CUSTOM'] as RoomMode[]).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`p-3 rounded-xl border text-sm font-medium transition-colors ${
                        mode === m
                          ? 'border-indigo-500 bg-indigo-600/20 text-white'
                          : 'border-slate-600 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {m === 'BANK' ? '📚 Banco random' : '✏️ Elegir palabra'}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  {mode === 'BANK'
                    ? 'El sistema asigna una palabra aleatoria a cada jugador.'
                    : 'Cada jugador elige la palabra que va a adivinar el rival.'}
                </p>
              </div>

              {/* Selector de categoría (solo modo BANK) */}
              {mode === 'BANK' && (
                <div>
                  <p className="label">Categoría</p>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.value}
                        onClick={() => setCategory(cat.value)}
                        className={`p-2 rounded-xl border text-xs font-medium transition-colors ${
                          category === cat.value
                            ? 'border-indigo-500 bg-indigo-600/20 text-white'
                            : 'border-slate-600 text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && <p className="text-sm text-red-400">{error}</p>}

              <div className="flex gap-2 mt-2">
                <Button variant="ghost" onClick={() => setModal(null)} className="flex-1">Cancelar</Button>
                <Button onClick={handleCreate} loading={loading} className="flex-1">Crear</Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Modal Unirse */}
        {modal === 'join' && (
          <Modal onClose={() => setModal(null)} title="Unirse a sala">
            <div className="flex flex-col gap-4">
              <Input
                label="Código de sala"
                placeholder="ABC123"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="uppercase tracking-widest text-center text-xl font-bold"
              />
              {error && <p className="text-sm text-red-400">{error}</p>}
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setModal(null)} className="flex-1">Cancelar</Button>
                <Button onClick={handleJoin} loading={loading} className="flex-1">Unirse</Button>
              </div>
            </div>
          </Modal>
        )}

        {/* Modal Solo */}
        {modal === 'solo' && (
          <Modal onClose={() => setModal(null)} title="🎯 Modo Solo">
            <div className="flex flex-col gap-4">
              <p className="text-sm text-slate-400">
                Adiviná una palabra del sistema. Tenés 6 intentos fallidos antes de perder.
              </p>

              <div>
                <p className="label">Categoría</p>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => setCategory(cat.value)}
                      className={`p-2 rounded-xl border text-xs font-medium transition-colors ${
                        category === cat.value
                          ? 'border-green-500 bg-green-600/20 text-white'
                          : 'border-slate-600 text-slate-400 hover:border-slate-500'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {error && <p className="text-sm text-red-400">{error}</p>}

              <div className="flex gap-2 mt-2">
                <Button variant="ghost" onClick={() => setModal(null)} className="flex-1">Cancelar</Button>
                <Button onClick={handleStartSolo} loading={loading} className="flex-1 bg-green-600 hover:bg-green-500">
                  ¡Empezar!
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  )
}

// Modal reutilizable inline
function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
        className="card w-full max-w-sm"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        {children}
      </motion.div>
    </motion.div>
  )
}
