package com.hangman.game

// ── Mensajes Cliente → Servidor (via WebSocket /app/...) ───────────────────

data class GuessMessage(
    val sessionId: Long,
    val letter: String   // el cliente manda String, convertimos a Char en el controller
)

data class SubmitWordMessage(
    val roomCode: String,
    val word: String     // palabra elegida para el rival
)

data class StartGameMessage(
    val roomCode: String,
    val category: String? = null   // categoría opcional para modo BANK
)

// ── Mensajes Servidor → Clientes (via /topic/...) ──────────────────────────

// Evento genérico con un tipo para que el cliente sepa cómo procesarlo
data class RoomEvent(
    val type: String,       // "PLAYER_JOINED", "GAME_STARTED", "WORD_SUBMITTED"
    val payload: Any
)

data class GameEvent(
    val type: String,       // "LETTER_RESULT", "GAME_OVER"
    val payload: Any
)

// Payload de LETTER_RESULT
data class LetterResultPayload(
    val userId: Long,           // quién adivinó
    val letter: String,         // la letra intentada
    val correct: Boolean,       // ¿estaba en la palabra?
    val maskedWord: String,     // estado actual: "K O _ _ I N"
    val wrongGuesses: Int,      // errores del jugador
    val playerStatus: String,   // PLAYING / WON / LOST
    val nextTurnUserId: Long?,  // null si la partida terminó
    val result: String          // CORRECT / CORRECT_WIN / WRONG / WRONG_LOSE / ALREADY_GUESSED
)

// Payload de GAME_OVER
data class GameOverPayload(
    val winnerId: Long?,        // null si empate
    val players: List<PlayerEndState>
)

data class PlayerEndState(
    val userId: Long,
    val username: String,
    val word: String,           // revelamos la palabra al final
    val maskedWord: String,
    val wrongGuesses: Int,
    val status: String
)

// Payload de GAME_STARTED (lo reciben ambos jugadores)
data class GameStartedPayload(
    val sessionId: Long,
    val firstTurnUserId: Long,
    val yourMaskedWord: String,      // personalizado por jugador (enviamos uno a cada uno)
    val opponentMaskedWord: String,  // palabra del rival (solo underscores al inicio)
    val category: String?
)

// Payload cuando alguien envió su palabra en modo CUSTOM
data class WordSubmittedPayload(
    val submitterUserId: Long,
    val bothReady: Boolean      // true = ambos enviaron → arranca el juego
)

// ── REST response for GET /api/sessions/{sessionId} ────────────────────────

data class PlayerStateDto(
    val maskedWord: String,
    val wrongGuesses: Int,
    val status: String,
    val guessedLetters: String   // e.g. "AEI" – to restore keyboard state
)

data class OpponentStateDto(
    val userId: Long,
    val username: String,
    val maskedWord: String,
    val wrongGuesses: Int,
    val status: String,
    val guessedLetters: String   // letras que el rival ya intentó (para mostrar su teclado)
)

data class SessionStateResponse(
    val sessionId: Long,
    val sessionStatus: String,
    val currentTurnUserId: Long,
    val myState: PlayerStateDto,
    val opponentState: OpponentStateDto,
    val roomCode: String
)
