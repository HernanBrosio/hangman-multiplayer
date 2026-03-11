import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { socketService } from '../services/socket'
import { useAuthStore } from '../store/authStore'
import { useGameStore } from '../store/gameStore'
import { roomApi } from '../services/api'
import type { RoomEvent, RoomResponse, GameStartedPayload, WordSubmittedPayload } from '../types'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'

export default function RoomPage() {
  const { code }   = useParams<{ code: string }>()
  const navigate   = useNavigate()
  const user       = useAuthStore((s) => s.user)
  const token      = useAuthStore((s) => s.token)
  const { room, setRoom, setSessionStarted } = useGameStore()

  // Carga inicial: si el store está vacío (ej: navegación directa), pedimos la sala por REST
  useEffect(() => {
    if (!code || room?.code === code) return
    roomApi.get(code).then(r => setRoom(r.data)).catch(() => navigate('/lobby'))
  }, [code])

  const [customWord,   setCustomWord]   = useState('')
  const [wordSent,     setWordSent]     = useState(false)
  const [rivalSent,    setRivalSent]    = useState(false)
  const [wordError,    setWordError]    = useState('')
  const [copied,       setCopied]       = useState(false)
  const [category,     setCategory]     = useState('')
  // Siempre inicia en false y se confirma después de verificar/establecer la conexión
  const [socketReady,  setSocketReady]  = useState(false)

  const isHost = room?.host.id === user?.id
  const rival  = isHost ? room?.guest : room?.host

  // ── Asegurar conexión WebSocket antes de suscribirse ───────────────────────
  useEffect(() => {
    if (!token) { navigate('/login'); return }
    let cancelled = false

    const ensureConnected = async () => {
      if (!socketService.isConnected) {
        try {
          await socketService.connect(token)
        } catch {
          if (!cancelled) navigate('/login')
          return
        }
      }
      if (!cancelled) setSocketReady(true)
    }

    ensureConnected()
    return () => { cancelled = true }
  }, [token])

  // ── Suscripción al canal de la sala ────────────────────────────────────────
  useEffect(() => {
    if (!code || !socketReady) return

    const unsub = socketService.subscribe(`/topic/room/${code}`, (raw) => {
      const event = raw as RoomEvent

      if (event.type === 'PLAYER_JOINED') {
        setRoom(event.payload as RoomResponse)
      }

      if (event.type === 'WORD_SUBMITTED') {
        const p = event.payload as WordSubmittedPayload
        if (p.submitterUserId !== user?.id) setRivalSent(true)
      }

      if (event.type === 'GAME_STARTED') {
        // El backend manda GAME_STARTED vía /user/queue/game, no por aquí
        // Este canal solo recibe confirmaciones de sala
      }
    })

    // Canal privado: GAME_STARTED llega aquí (personalizado por jugador)
    const unsubGame = socketService.subscribe('/user/queue/game', (raw: any) => {
      if (raw.type === 'GAME_STARTED') {
        const p = raw.payload as GameStartedPayload
        setSessionStarted(p.sessionId, p.firstTurnUserId, p.yourMaskedWord, p.opponentMaskedWord, p.category)
        navigate(`/game/${p.sessionId}`)
      }
    })

    return () => { unsub(); unsubGame() }
  }, [code, user?.id, socketReady])

  // ── Acciones ────────────────────────────────────────────────────────────────

  const handleStart = () => {
    // Solo modo BANK: el host arranca manualmente
    socketService.send('/app/room.start', { roomCode: code, category: category || null })
  }

  const handleSubmitWord = () => {
    setWordError('')
    const trimmed = customWord.trim().toUpperCase()
    if (trimmed.length < 3 || trimmed.length > 15) {
      setWordError('La palabra debe tener entre 3 y 15 letras')
      return
    }
    if (!/^[A-Z]+$/.test(trimmed)) {
      setWordError('Solo letras, sin números ni espacios')
      return
    }
    socketService.send('/app/room.submitWord', { roomCode: code, word: trimmed })
    setWordSent(true)
  }

  const copyCode = () => {
    navigator.clipboard.writeText(code ?? '')
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!room) return <div className="min-h-screen flex items-center justify-center text-slate-400">Cargando sala...</div>

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        {/* Header de sala */}
        <div className="text-center mb-8">
          <p className="text-slate-400 text-sm mb-2">Código de sala</p>
          <button
            onClick={copyCode}
            className="text-4xl font-bold tracking-widest text-white font-mono hover:text-indigo-300 transition-colors"
          >
            {code}
          </button>
          <AnimatePresence>
            {copied && (
              <motion.p
                initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="text-xs text-green-400 mt-1"
              >
                ¡Copiado!
              </motion.p>
            )}
          </AnimatePresence>
          <p className="text-slate-500 text-xs mt-2">Hacé click para copiar y compartirlo con tu rival</p>
        </div>

        <div className="card space-y-6">
          {/* Jugadores */}
          <div>
            <p className="label">Jugadores</p>
            <div className="flex gap-3 mt-2">
              <PlayerSlot name={room.host.username} label="Host" filled />
              <PlayerSlot name={room.guest?.username} label="Rival" filled={!!room.guest} />
            </div>
          </div>

          {/* Estado según modo */}
          {room.status === 'WAITING' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-4">
              <div className="flex justify-center gap-1 mb-3">
                {[0,1,2].map(i => (
                  <motion.span key={i} className="w-2 h-2 rounded-full bg-indigo-500"
                    animate={{ opacity: [1, 0.3, 1] }} transition={{ repeat: Infinity, delay: i * 0.2, duration: 1 }}
                  />
                ))}
              </div>
              <p className="text-slate-400 text-sm">Esperando rival...</p>
            </motion.div>
          )}

          {/* Modo BANK: host puede iniciar cuando llegó el rival */}
          {room.status === 'IN_PROGRESS' && room.mode === 'BANK' && isHost && (
            <div className="space-y-3">
              <div>
                <p className="label text-xs mb-1">Categoría de palabras</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { value: '',           label: '🎲 Random' },
                    { value: 'TECNOLOGIA', label: '💻 Tecno' },
                    { value: 'ANIMALES',   label: '🐾 Animales' },
                    { value: 'PAISES',     label: '🌍 Países' },
                    { value: 'DEPORTES',   label: '⚽ Deportes' },
                    { value: 'CIENCIA',    label: '🔬 Ciencia' },
                  ].map((cat) => (
                    <button
                      key={cat.value}
                      onClick={() => setCategory(cat.value)}
                      className={`p-1.5 rounded-lg border text-xs font-medium transition-colors ${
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
              <Button onClick={handleStart} className="w-full">
                🎮 Iniciar partida
              </Button>
            </div>
          )}

          {/* Modo CUSTOM: cada jugador envía su palabra */}
          {room.status === 'SELECTING_WORDS' && (
            <div className="space-y-4">
              <div className="bg-indigo-950/40 border border-indigo-900 rounded-xl px-4 py-3 text-sm text-indigo-300">
                ✏️ Elegí una palabra para que adivine <strong>{rival?.username ?? 'tu rival'}</strong>
              </div>

              {!wordSent ? (
                <>
                  <Input
                    label="Palabra para el rival"
                    placeholder="KOTLIN"
                    value={customWord}
                    onChange={(e) => setCustomWord(e.target.value)}
                    error={wordError}
                    className="uppercase"
                    maxLength={15}
                  />
                  <Button onClick={handleSubmitWord} className="w-full">Enviar palabra</Button>
                </>
              ) : (
                <motion.div
                  initial={{ scale: 0.9 }} animate={{ scale: 1 }}
                  className="bg-green-950/40 border border-green-900 rounded-xl px-4 py-3 text-sm text-green-400 text-center"
                >
                  ✅ Tu palabra fue enviada
                </motion.div>
              )}

              {rivalSent && (
                <motion.div
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="text-center text-xs text-slate-400"
                >
                  {rival?.username} ya envió su palabra
                </motion.div>
              )}

              {wordSent && !rivalSent && (
                <div className="text-center text-sm text-slate-400">
                  Esperando que {rival?.username ?? 'el rival'} envíe su palabra...
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}

function PlayerSlot({ name, label, filled }: { name?: string; label: string; filled: boolean }) {
  return (
    <div className={`flex-1 rounded-xl border p-3 text-center transition-colors ${
      filled ? 'border-indigo-600 bg-indigo-600/10' : 'border-dashed border-slate-700'
    }`}>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      {filled
        ? <p className="font-semibold text-white">{name}</p>
        : <p className="text-slate-600 text-sm">—</p>
      }
    </div>
  )
}
