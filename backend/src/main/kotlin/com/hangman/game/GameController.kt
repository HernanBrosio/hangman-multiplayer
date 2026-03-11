package com.hangman.game

import com.hangman.user.User
import org.slf4j.LoggerFactory
import org.springframework.messaging.handler.annotation.MessageExceptionHandler
import org.springframework.messaging.handler.annotation.MessageMapping
import org.springframework.messaging.handler.annotation.Payload
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.stereotype.Controller
import java.security.Principal

@Controller
class GameController(
    private val gameService: GameService
) {
    private val log = LoggerFactory.getLogger(GameController::class.java)

    // Extrae el User cargado por WebSocketAuthInterceptor desde el Principal STOMP
    private fun Principal.asUser(): User =
        (this as UsernamePasswordAuthenticationToken).principal as User

    /**
     * Cliente envía: { "roomCode": "ABC123", "word": "PYTHON" }
     * Solo aplica en modo CUSTOM.
     * Canal: /app/room.submitWord
     */
    @MessageMapping("/room.submitWord")
    fun submitWord(
        @Payload msg: SubmitWordMessage,
        principal: Principal
    ) {
        gameService.submitCustomWord(msg.roomCode, principal.asUser().id, msg.word)
    }

    /**
     * El host indica que todos están listos en modo BANK.
     * Si ya hay dos jugadores, arranca la partida con palabras del banco.
     * Canal: /app/room.start
     */
    @MessageMapping("/room.start")
    fun startGame(
        @Payload msg: StartGameMessage,
        principal: Principal
    ) {
        log.info("[WS] room.start recibido — roomCode=${msg.roomCode} category=${msg.category} user=${principal.name}")
        gameService.startGameWithBank(msg.roomCode, principal.asUser().id, msg.category)
    }

    /**
     * Cliente envía: { "sessionId": 1, "letter": "A" }
     * Canal: /app/game.guess
     */
    @MessageMapping("/game.guess")
    fun guessLetter(
        @Payload msg: GuessMessage,
        principal: Principal
    ) {
        val letter = msg.letter.trim().uppercase().firstOrNull()
            ?: throw IllegalArgumentException("Letra inválida")

        gameService.processGuess(msg.sessionId, principal.asUser().id, letter)
    }

    /**
     * Captura cualquier excepción lanzada dentro de un @MessageMapping.
     * Sin esto, las excepciones se tragan silenciosamente (no llegan al @RestControllerAdvice).
     */
    @MessageExceptionHandler
    fun handleException(ex: Exception) {
        log.error("[WS] ❌ Excepción en @MessageMapping: ${ex.javaClass.simpleName}: ${ex.message}", ex)
    }
}
