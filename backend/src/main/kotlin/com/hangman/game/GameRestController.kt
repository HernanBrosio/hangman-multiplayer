package com.hangman.game

import com.hangman.user.User
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/sessions")
class GameRestController(
    private val sessionRepository: GameSessionRepository,
    private val stateRepository: PlayerGameStateRepository
) {

    /**
     * GET /api/sessions/{sessionId}
     * Devuelve el estado actual de la partida para el jugador autenticado.
     * Permite restaurar la pantalla de juego tras un refresco de página.
     */
    @GetMapping("/{sessionId}")
    fun getSessionState(
        @PathVariable sessionId: Long,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<SessionStateResponse> {
        val session = sessionRepository.findById(sessionId)
            .orElseThrow { IllegalArgumentException("Sesión no encontrada") }

        val allStates = stateRepository.findBySessionId(sessionId)

        val myState = allStates.firstOrNull { it.user.id == user.id }
            ?: throw IllegalStateException("No pertenecés a esta partida")

        val opponentState = allStates.firstOrNull { it.user.id != user.id }
            ?: throw IllegalStateException("Estado del rival no encontrado")

        return ResponseEntity.ok(
            SessionStateResponse(
                sessionId         = sessionId,
                sessionStatus     = session.status.name,
                currentTurnUserId = session.currentTurnUser.id,
                myState = PlayerStateDto(
                    maskedWord     = myState.getMaskedWord(),
                    wrongGuesses   = myState.wrongGuesses,
                    status         = myState.status.name,
                    guessedLetters = myState.guessedLetters
                ),
                opponentState = OpponentStateDto(
                    userId         = opponentState.user.id,
                    username       = opponentState.user.username,
                    maskedWord     = opponentState.getMaskedWord(),
                    wrongGuesses   = opponentState.wrongGuesses,
                    status         = opponentState.status.name,
                    guessedLetters = opponentState.guessedLetters
                ),
                roomCode = session.room.code
            )
        )
    }
}
