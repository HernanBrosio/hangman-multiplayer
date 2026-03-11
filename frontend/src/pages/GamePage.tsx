import { useEffect, useState, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { socketService } from '../services/socket'
import { useAuthStore } from '../store/authStore'
import { useGameStore } from '../store/gameStore'
import { sessionApi, roomApi } from '../services/api'
import type { GameEvent, LetterResultPayload, GameOverPayload } from '../types'
import HangmanDrawing from '../components/game/HangmanDrawing'
import WordDisplay    from '../components/game/WordDisplay'
import Keyboard       from '../components/game/Keyboard'
import Button         from '../components/ui/Button'
import { CATEGORY_EMOJI } from '../constants'

export default function GamePage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate      = useNavigate()
  const user          = useAuthStore((s) => s.user)
  const token         = useAuthStore((s) => s.token)
  const {
    room, myState, opponentState, currentTurnUserId, gameOver, category,
    opponentGuessedLetters,
    setRoom, restoreSession, addOpponentLetter,
    updateMyState, updateOpponentState, setCurrentTurn, setGameOver, reset
  } = useGameStore()

  const isMyTurn = currentTurnUserId === user?.id
  const rival    = room ? (room.host.id === user?.id ? room.guest : room.host) : null

  // Letras que YO intenté (correctas + incorrectas) – acumuladas localmente
  const [myAttemptedLetters, setMyAttemptedLetters] = useState<string[]>([])
  const [socketReady,        setSocketReady]        = useState(false)
  // Toast: { msg, correct } | null
  const [toast, setToast]  = useState<{ msg: string; correct: boolean } | null>(null)
  const toastTimerRef      = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Mostrar toast y auto-ocultarlo a los 2 segundos (limpia el timer anterior)
  const showToast = useCallback((msg: string, correct: boolean) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
    setToast({ msg, correct })
    toastTimerRef.current = setTimeout(() => setToast(null), 2000)
  }, [])

  // Limpiar timer al desmontar para evitar setState en componente desmontado
  useEffect(() => () => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current)
  }, [])

  // ── Asegurar conexión WebSocket ────────────────────────────────────────────
  useEffect(() => {
    if (!token) { navigate('/login'); return }
    let cancelled = false

    const ensureConnected = async () => {
      if (!socketService.isConnected) {
        try { await socketService.connect(token) }
        catch { if (!cancelled) navigate('/login'); return }
      }
      if (!cancelled) setSocketReady(true)
    }

    ensureConnected()
    return () => { cancelled = true }
  }, [token])

  // ── Restaurar estado si el store está vacío (refresco/navegación directa) ──
  useEffect(() => {
    if (!sessionId || myState) return
    sessionApi.get(sessionId)
      .then(({ data }) => {
        restoreSession(data.sessionId, data.currentTurnUserId, data.myState, data.opponentState)
        setMyAttemptedLetters(data.myState.guessedLetters.split('').filter(Boolean))
        if (!room) roomApi.get(data.roomCode).then(r => setRoom(r.data)).catch(() => {})
      })
      .catch(() => navigate('/lobby'))
  }, [sessionId, myState])

  // ── Suscripción a eventos del juego ──────────────────────────────────────
  useEffect(() => {
    if (!sessionId || !socketReady) return

    const unsub = socketService.subscribe(`/topic/session/${sessionId}`, (raw) => {
      const event = raw as GameEvent

      if (event.type === 'LETTER_RESULT') {
        const p = event.payload as LetterResultPayload

        if (p.userId === user?.id) {
          updateMyState(p.maskedWord, p.wrongGuesses, p.playerStatus)
          setMyAttemptedLetters((prev) =>
            prev.includes(p.letter.toUpperCase()) ? prev : [...prev, p.letter.toUpperCase()]
          )
        } else {
          // Actualizar estado del rival + acumular su letra + mostrar toast
          updateOpponentState(p.maskedWord, p.wrongGuesses, p.playerStatus)
          addOpponentLetter(p.letter.toUpperCase())
          showToast(
            p.correct
              ? `✅ ${rival?.username ?? 'Rival'} adivinó la ${p.letter}`
              : `❌ ${rival?.username ?? 'Rival'} falló con la ${p.letter}`,
            p.correct
          )
        }

        if (p.nextTurnUserId !== null) setCurrentTurn(p.nextTurnUserId)
      }

      if (event.type === 'GAME_OVER') {
        setGameOver(event.payload as GameOverPayload)
      }
    })

    return () => unsub()
  }, [sessionId, user?.id, socketReady])

  const handleGuess = (letter: string) => {
    if (!isMyTurn || gameOver || myState?.status !== 'PLAYING') return
    socketService.send('/app/game.guess', { sessionId: Number(sessionId), letter })
  }

  const handlePlayAgain = () => { reset(); navigate('/lobby') }

  const myCorrectLetters = (myState?.maskedWord ?? '')
    .split(' ').filter((c) => c !== '_' && c.trim() !== '')

  // Letras correctas del rival (para colorear su mini-teclado en verde)
  const opponentCorrectLetters = (opponentState?.maskedWord ?? '')
    .split(' ').filter((c) => c !== '_' && c.trim() !== '')

  if (!myState) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Conectando partida...</div>
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xl">🪢</span>
          <span className="font-bold">Hangman</span>
        </div>
        <TurnIndicator isMyTurn={isMyTurn} rivalName={rival?.username ?? '?'} />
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

        {/* Paneles de juego */}
        <div className="w-full max-w-2xl grid grid-cols-2 gap-4">

          {/* MI PANEL */}
          <div className="card flex flex-col items-center gap-3">
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-indigo-500" />
                <span className="text-sm font-medium">{user?.username} (vos)</span>
              </div>
              {category && (
                <span className="text-xs text-slate-400 bg-slate-700/50 px-2 py-0.5 rounded-full">
                  {CATEGORY_EMOJI[category] ?? '📝'} {category}
                </span>
              )}
            </div>
            <HangmanDrawing wrongGuesses={myState.wrongGuesses} />
            <ErrorCount current={myState.wrongGuesses} />
            <WordDisplay maskedWord={myState.maskedWord} compact />
            <StatusBadge status={myState.status} />
          </div>

          {/* PANEL DEL RIVAL */}
          <div className="card flex flex-col items-center gap-3">
            <div className="w-full flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-purple-500" />
              <span className="text-sm font-medium">{rival?.username ?? 'Rival'}</span>
            </div>
            <HangmanDrawing wrongGuesses={opponentState?.wrongGuesses ?? 0} />
            <ErrorCount current={opponentState?.wrongGuesses ?? 0} />
            <WordDisplay maskedWord={opponentState?.maskedWord ?? ''} compact />
            <StatusBadge status={opponentState?.status ?? 'PLAYING'} />

            {/* Mini teclado del rival */}
            {opponentGuessedLetters.length > 0 && (
              <OpponentMiniKeyboard
                guessedLetters={opponentGuessedLetters}
                correctLetters={opponentCorrectLetters}
              />
            )}
          </div>
        </div>

        {/* Mi teclado */}
        {!gameOver && (
          <div className="w-full max-w-lg">
            {myState?.status !== 'PLAYING'
              ? <p className="text-center text-xs text-slate-500 mb-3">Ya terminaste tu palabra — esperando al rival...</p>
              : isMyTurn
                ? <p className="text-center text-xs text-indigo-400 mb-3 font-medium">¡Es tu turno! Elegí una letra</p>
                : <p className="text-center text-xs text-slate-500 mb-3">Turno de {rival?.username}...</p>
            }
            <Keyboard
              guessedLetters={myAttemptedLetters}
              correctLetters={myCorrectLetters}
              disabled={!isMyTurn || myState?.status !== 'PLAYING'}
              onGuess={handleGuess}
            />
          </div>
        )}
      </main>

      {/* Overlay Game Over */}
      <AnimatePresence>
        {gameOver && (
          <GameOverOverlay
            payload={gameOver}
            userId={user?.id ?? 0}
            onPlayAgain={handlePlayAgain}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

// ── Sub-componentes ───────────────────────────────────────────────────────────

function TurnIndicator({ isMyTurn, rivalName }: { isMyTurn: boolean; rivalName: string }) {
  return (
    <motion.div
      animate={isMyTurn ? { scale: [1, 1.05, 1] } : { scale: 1 }}
      transition={{ repeat: isMyTurn ? Infinity : 0, duration: 1.5 }}
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        isMyTurn ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-800'
                 : 'bg-slate-700 text-slate-400'
      }`}
    >
      {isMyTurn ? '⚡ Tu turno' : `⏳ Turno de ${rivalName}`}
    </motion.div>
  )
}

function ErrorCount({ current }: { current: number }) {
  return (
    <div className="flex gap-1">
      {Array.from({ length: 6 }).map((_, i) => (
        <motion.div
          key={i}
          initial={i === current - 1 ? { scale: 1.5 } : {}}
          animate={{ scale: 1 }}
          className={`w-3 h-3 rounded-full ${i < current ? 'bg-red-500' : 'bg-slate-700'}`}
        />
      ))}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'PLAYING') return null
  return (
    <motion.span
      initial={{ scale: 0 }} animate={{ scale: 1 }}
      className={`text-xs font-bold px-3 py-1 rounded-full ${
        status === 'WON'  ? 'bg-green-600/20 text-green-400 border border-green-800'
                          : 'bg-red-600/20   text-red-400   border border-red-800'
      }`}
    >
      {status === 'WON' ? '🏆 Ganó' : '💀 Perdió'}
    </motion.span>
  )
}

// Mini teclado de solo lectura que muestra las letras que intentó el rival
const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

function OpponentMiniKeyboard({ guessedLetters, correctLetters }:
  { guessedLetters: string[]; correctLetters: string[] }) {
  return (
    <div className="w-full space-y-1 pt-1 border-t border-slate-700/50">
      <p className="text-center text-xs text-slate-500 mb-1">Letras del rival</p>
      {ROWS.map((row) => (
        <div key={row} className="flex justify-center gap-0.5">
          {row.split('').map((letter) => {
            const tried   = guessedLetters.includes(letter)
            const correct = tried && correctLetters.includes(letter)
            return (
              <div
                key={letter}
                className={`w-5 h-5 rounded text-[9px] flex items-center justify-center font-bold transition-colors ${
                  !tried    ? 'bg-slate-800 text-slate-600' :
                  correct   ? 'bg-green-700/60 text-green-300' :
                              'bg-red-900/40 text-red-400'
                }`}
              >
                {letter}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

function GameOverOverlay({ payload, userId, onPlayAgain }:
  { payload: GameOverPayload; userId: number; onPlayAgain: () => void }) {

  const iWon   = payload.winnerId === userId
  const isDraw = payload.winnerId === null
  const rival  = payload.players.find(p => p.userId !== userId)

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
          <div className="text-5xl mb-2">{isDraw ? '🤝' : iWon ? '🏆' : '💀'}</div>
          <h2 className="text-2xl font-bold">
            {isDraw ? '¡Empate!' : iWon ? '¡Ganaste!' : '¡Perdiste!'}
          </h2>
          <p className="text-slate-400 text-sm mt-1">
            {isDraw ? 'Ambos llegaron a 6 errores'
            : iWon  ? `Adivinaste tu palabra antes que ${rival?.username}`
                    : `${rival?.username} adivinó primero`}
          </p>
        </div>

        {/* Palabras reveladas */}
        <div className="space-y-2">
          {payload.players.map((p) => (
            <div key={p.userId} className="bg-slate-700/50 rounded-xl px-4 py-2 flex justify-between items-center">
              <span className="text-sm text-slate-400">
                {p.userId === userId ? 'Tu palabra' : p.username}
              </span>
              <span className={`font-bold font-mono tracking-wider ${
                p.status === 'WON' ? 'text-green-400' : 'text-red-400'
              }`}>
                {p.word}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <Button variant="ghost" onClick={onPlayAgain} className="flex-1">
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
