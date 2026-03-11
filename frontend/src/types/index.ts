// ── Auth ────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  token: string
  username: string
  userId: number
}

// ── Room ────────────────────────────────────────────────────────────────────

export type RoomMode   = 'BANK' | 'CUSTOM'
export type RoomStatus = 'WAITING' | 'SELECTING_WORDS' | 'IN_PROGRESS' | 'FINISHED'

export interface PlayerInfo {
  id: number
  username: string
}

export interface RoomResponse {
  id: number
  code: string
  mode: RoomMode
  status: RoomStatus
  host: PlayerInfo
  guest: PlayerInfo | null
}

// ── Game ─────────────────────────────────────────────────────────────────────

export type PlayerStatus  = 'PLAYING' | 'WON' | 'LOST'
export type SessionStatus = 'IN_PROGRESS' | 'FINISHED'
export type GuessResult   = 'CORRECT' | 'CORRECT_WIN' | 'WRONG' | 'WRONG_LOSE' | 'ALREADY_GUESSED'

// ── WebSocket Events (Servidor → Cliente) ────────────────────────────────────

export type RoomEventType = 'PLAYER_JOINED' | 'GAME_STARTED' | 'WORD_SUBMITTED'
export type GameEventType = 'LETTER_RESULT' | 'GAME_OVER'

export interface RoomEvent {
  type: RoomEventType
  payload: RoomResponse | GameStartedPayload | WordSubmittedPayload
}

export interface GameEvent {
  type: GameEventType
  payload: LetterResultPayload | GameOverPayload
}

export interface GameStartedPayload {
  sessionId: number
  firstTurnUserId: number
  yourMaskedWord: string       // solo contiene la palabra de ESTE jugador
  opponentMaskedWord: string   // palabra del rival (solo underscores al inicio)
  category: string | null
}

export interface WordSubmittedPayload {
  submitterUserId: number
  bothReady: boolean
}

export interface LetterResultPayload {
  userId: number
  letter: string
  correct: boolean
  maskedWord: string       // estado actualizado de la palabra del jugador que adivinó
  wrongGuesses: number
  playerStatus: PlayerStatus
  nextTurnUserId: number | null
  result: GuessResult
}

export interface PlayerEndState {
  userId: number
  username: string
  word: string             // revelada al final
  maskedWord: string
  wrongGuesses: number
  status: PlayerStatus
}

export interface GameOverPayload {
  winnerId: number | null  // null = empate
  players: PlayerEndState[]
}

// ── WebSocket Messages (Cliente → Servidor) ───────────────────────────────────

export interface GuessMessage {
  sessionId: number
  letter: string
}

export interface SubmitWordMessage {
  roomCode: string
  word: string
}

// ── Session State (REST GET /api/sessions/{id}) ───────────────────────────────

export interface PlayerStateDto {
  maskedWord: string
  wrongGuesses: number
  status: PlayerStatus
  guessedLetters: string   // e.g. "AEI" – to restore local keyboard state
}

export interface OpponentStateDto {
  userId: number
  username: string
  maskedWord: string
  wrongGuesses: number
  status: PlayerStatus
  guessedLetters: string   // letras que el rival ya intentó
}

// ── Solo Game (REST /api/solo) ────────────────────────────────────────────────

export interface SoloStateResponse {
  id: number
  status: 'IN_PROGRESS' | 'WON' | 'LOST'
  category: string
  maskedWord: string
  wrongGuesses: number
  guessedLetters: string
  word?: string   // solo incluido cuando status != IN_PROGRESS
}

export interface SessionStateResponse {
  sessionId: number
  sessionStatus: SessionStatus
  currentTurnUserId: number
  myState: PlayerStateDto
  opponentState: OpponentStateDto
  roomCode: string
}
