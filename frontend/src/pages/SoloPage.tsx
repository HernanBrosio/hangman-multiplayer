import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { soloApi } from '../services/api'
import { useAuthStore } from '../store/authStore'
import type { SoloStateResponse } from '../types'
import HangmanDrawing from '../components/game/HangmanDrawing'
import WordDisplay    from '../components/game/WordDisplay'
import Keyboard       from '../components/game/Keyboard'
import Button         from '../components/ui/Button'
import { CATEGORY_EMOJI } from '../constants'

export default function SoloPage() {
  const { id }   = useParams<{ id: string }>()
  const navigate = useNavigate()
  const user     = useAuthStore((s) => s.user)

  const [game,    setGame]    = useState<SoloStateResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [guessing, setGuessing] = useState(false)

  // Letras intentadas localmente (para el teclado)
  const [attempted, setAttempted] = useState<string[]>([])

  // Toast: { msg, correct } | null
  const [toast, setToast] = useState<{ msg: string; correct: boolean } | null>(null)
  const toastTimerRef     = useRef<ReturnType<typeof setTimeout> | null>(null)

  const showToast = useCallback((msg: string, correct: boolean) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ msg, correct })
    toastTimerRef.current = setTimeout(() => setToast(null), 2000)
  }, [])

  // Limpiar timer al desmontar
  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  // ── Cargar estado inicial ─────────────────────────────────────────────────
  useEffect(() => {
    if (!id) return
    soloApi.get(id)
      .then(({ data }) => {
        setGame(data)
        setAttempted(data.guessedLetters.split('').filter(Boolean))
      })
      .catch(() => navigate('/lobby'))
      .finally(() => setLoading(false))
  }, [id])

  // ── Manejar adivinanza ────────────────────────────────────────────────────
  const handleGuess = async (letter: string) => {
    if (!game || game.status !== 'IN_PROGRESS' || guessing) return
    setGuessing(true)
    try {
      const { data } = await soloApi.guess(game.id, letter)
      setAttempted((prev) =>
        prev.includes(letter.toUpperCase()) ? prev : [...prev, letter.toUpperCase()]
      )
      showToast(
        data.wrongGuesses > (game.wrongGuesses)
          ? `❌ La letra ${letter} no está`
          : `✅ ¡Bien! La letra ${letter} está en la palabra`,
        data.wrongGuesses === game.wrongGuesses
      )
      setGame(data)
    } finally {
      setGuessing(false)
    }
  }

  const handlePlayAgain = async () => {
    try {
      const { data } = await soloApi.start(game?.category)
      navigate(`/solo/${data.id}`)
      setGame(data)
      setAttempted([])
    } catch {
      navigate('/lobby')
    }
  }

  const handleLobby = () => navigate('/lobby')

  // Letras correctas (para colorear en verde en el teclado)
  const correctLetters = (game?.maskedWord ?? '')
    .split(' ')
    .filter((c) => c !== '_' && c.trim() !== '')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Cargando partida...
      </div>
    )
  }

  if (!game) return null

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">🪢</span>
          <span className="font-bold">Hangman</span>
          <span className="text-xs text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full">Solo</span>
        </div>
        <button
          onClick={handleLobby}
          className="text-xs text-slate-400 hover:text-white transition-colors"
        >
          ← Lobby
        </button>
      </header>

      {/* Toast flotante */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key="toast"
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-16 left-1/2 z-50 px-4 py-2 rounded-xl text-sm font-medium shadow-lg ${
              toast.correct
                ? 'bg-green-900/90 border border-green-700 text-green-300'
                : 'bg-red-900/90 border border-red-800 text-red-300'
            }`}
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main */}
      <main className="flex-1 flex flex-col items-center justify-center gap-6 px-4 py-6">

        {/* Panel de juego */}
        <div className="w-full max-w-sm">
          <div className="card flex flex-col items-center gap-3">
            {/* Cabecera del panel */}
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-sm font-medium">{user?.username}</span>
              </div>
              {game.category && (
                <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded-full">
                  {CATEGORY_EMOJI[game.category] ?? '📝'} {game.category}
                </span>
              )}
            </div>

            <HangmanDrawing wrongGuesses={game.wrongGuesses} />

            {/* Indicador de errores */}
            <div className="flex gap-1">
              {Array.from({ length: 6 }).map((_, i) => (
                <motion.div
                  key={i}
                  initial={i === game.wrongGuesses - 1 ? { scale: 1.5 } : {}}
                  animate={{ scale: 1 }}
                  className={`w-3 h-3 rounded-full ${i < game.wrongGuesses ? 'bg-red-500' : 'bg-slate-700'}`}
                />
              ))}
            </div>

            <WordDisplay maskedWord={game.maskedWord} compact />
          </div>
        </div>

        {/* Teclado */}
        {game.status === 'IN_PROGRESS' && (
          <div className="w-full max-w-lg">
            <p className="text-center text-xs text-indigo-400 mb-3 font-medium">
              Elegí una letra
            </p>
            <Keyboard
              guessedLetters={attempted}
              correctLetters={correctLetters}
              disabled={guessing}
              onGuess={handleGuess}
            />
          </div>
        )}
      </main>

      {/* Overlay Game Over */}
      <AnimatePresence>
        {game.status !== 'IN_PROGRESS' && (
          <SoloGameOverOverlay
            game={game}
            onPlayAgain={handlePlayAgain}
            onLobby={handleLobby}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Game Over Overlay ──────────────────────────────────────────────────────
function SoloGameOverOverlay({
  game, onPlayAgain, onLobby
}: {
  game: SoloStateResponse
  onPlayAgain: () => void
  onLobby: () => void
}) {
  const won = game.status === 'WON'

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 px-4"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 15 }}
        className="card w-full max-w-sm text-center space-y-5"
      >
        <div>
          <div className="text-5xl mb-2">{won ? '🏆' : '💀'}</div>
          <h2 className="text-2xl font-bold">{won ? '¡Ganaste!' : '¡Perdiste!'}</h2>
          <p className="text-slate-400 text-sm mt-1">
            {won
              ? '¡Adivinaste la palabra!'
              : `La palabra era: `}
            {!won && (
              <span className="font-bold font-mono text-red-400">{game.word}</span>
            )}
          </p>
        </div>

        {/* Palabra revelada */}
        <div className="bg-slate-700/50 rounded-xl px-4 py-3">
          <p className="text-xs text-slate-400 mb-1">
            {CATEGORY_EMOJI[game.category] ?? '📝'} {game.category}
          </p>
          <p className={`font-bold font-mono tracking-widest text-xl ${
            won ? 'text-green-400' : 'text-red-400'
          }`}>
            {game.word}
          </p>
          <p className="text-xs text-slate-500 mt-1">{game.wrongGuesses} errores de 6</p>
        </div>

        <div className="flex gap-2">
          <Button variant="ghost" onClick={onLobby} className="flex-1">
            🏠 Lobby
          </Button>
          <Button onClick={onPlayAgain} className="flex-1">
            🔄 Jugar de nuevo
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}
