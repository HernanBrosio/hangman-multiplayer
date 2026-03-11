import { create } from 'zustand'
import type { RoomResponse, GameOverPayload, PlayerStatus, PlayerStateDto, OpponentStateDto } from '../types'

// Estado del jugador durante la partida
interface PlayerState {
  maskedWord: string
  wrongGuesses: number
  status: PlayerStatus
}

interface GameState {
  room:            RoomResponse | null
  sessionId:       number | null
  currentTurnUserId: number | null
  category:        string | null          // categoría de mi palabra (recibida en GAME_STARTED)

  // Estado propio (completo)
  myState:         PlayerState | null
  // Estado del rival
  opponentState:   PlayerState | null
  // Letras que el rival ya intentó (acumuladas en tiempo real + restauradas en refresh)
  opponentGuessedLetters: string[]

  gameOver:        GameOverPayload | null

  // Setters
  setRoom:              (room: RoomResponse) => void
  setSessionStarted:    (sessionId: number, firstTurnUserId: number, myMaskedWord: string, opponentMaskedWord: string, category: string | null) => void
  restoreSession:       (sessionId: number, currentTurnUserId: number, my: PlayerStateDto, opp: OpponentStateDto) => void
  updateMyState:        (maskedWord: string, wrongGuesses: number, status: PlayerStatus) => void
  updateOpponentState:  (maskedWord: string, wrongGuesses: number, status: PlayerStatus) => void
  addOpponentLetter:    (letter: string) => void
  setCurrentTurn:       (userId: number) => void
  setGameOver:          (payload: GameOverPayload) => void
  reset:                () => void
}

export const useGameStore = create<GameState>()((set) => ({
  room:                   null,
  sessionId:              null,
  currentTurnUserId:      null,
  category:               null,
  myState:                null,
  opponentState:          null,
  opponentGuessedLetters: [],
  gameOver:               null,

  setRoom: (room) => set({ room }),

  setSessionStarted: (sessionId, firstTurnUserId, myMaskedWord, opponentMaskedWord, category) =>
    set({
      sessionId,
      currentTurnUserId:      firstTurnUserId,
      category,
      myState:                { maskedWord: myMaskedWord, wrongGuesses: 0, status: 'PLAYING' },
      opponentState:          { maskedWord: opponentMaskedWord, wrongGuesses: 0, status: 'PLAYING' },
      opponentGuessedLetters: [],
      gameOver:               null,
    }),

  // Restaura el estado completo de la partida tras un refresco de página
  restoreSession: (sessionId, currentTurnUserId, my, opp) =>
    set({
      sessionId,
      currentTurnUserId,
      myState:                { maskedWord: my.maskedWord, wrongGuesses: my.wrongGuesses, status: my.status },
      opponentState:          { maskedWord: opp.maskedWord, wrongGuesses: opp.wrongGuesses, status: opp.status },
      opponentGuessedLetters: opp.guessedLetters.split('').filter(Boolean),
      gameOver:               null,
    }),

  updateMyState: (maskedWord, wrongGuesses, status) =>
    set((s) => ({ myState: { ...s.myState!, maskedWord, wrongGuesses, status } })),

  updateOpponentState: (maskedWord, wrongGuesses, status) =>
    set((s) => ({ opponentState: { ...s.opponentState!, maskedWord, wrongGuesses, status } })),

  addOpponentLetter: (letter) =>
    set((s) => ({
      opponentGuessedLetters: s.opponentGuessedLetters.includes(letter)
        ? s.opponentGuessedLetters
        : [...s.opponentGuessedLetters, letter],
    })),

  setCurrentTurn: (userId) => set({ currentTurnUserId: userId }),

  setGameOver: (payload) => set({ gameOver: payload }),

  reset: () => set({
    room: null, sessionId: null, currentTurnUserId: null, category: null,
    myState: null, opponentState: null, opponentGuessedLetters: [], gameOver: null,
  }),
}))
