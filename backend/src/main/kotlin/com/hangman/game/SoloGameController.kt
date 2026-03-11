package com.hangman.game

import com.hangman.user.User
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/solo")
class SoloGameController(
    private val soloGameService: SoloGameService
) {

    /**
     * POST /api/solo
     * Inicia una nueva partida single player.
     * Body opcional: { "category": "TECNOLOGIA" } — null = categoría aleatoria.
     */
    @PostMapping
    fun startGame(
        @RequestBody(required = false) body: StartSoloRequest?,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<SoloStateResponse> =
        ResponseEntity.ok(soloGameService.startGame(user.id, body?.category))

    /**
     * POST /api/solo/{id}/guess
     * Intenta una letra. Body: { "letter": "A" }
     */
    @PostMapping("/{id}/guess")
    fun guess(
        @PathVariable id: Long,
        @RequestBody body: SoloGuessRequest,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<SoloStateResponse> {
        val letter = body.letter.trim().uppercase().firstOrNull()
            ?: throw IllegalArgumentException("Letra inválida")
        if (!letter.isLetter()) throw IllegalArgumentException("Solo se aceptan letras (A-Z)")
        return ResponseEntity.ok(soloGameService.guess(id, user.id, letter))
    }

    /**
     * GET /api/solo/{id}
     * Devuelve el estado actual (para restaurar tras refresco de página).
     */
    @GetMapping("/{id}")
    fun getState(
        @PathVariable id: Long,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<SoloStateResponse> =
        ResponseEntity.ok(soloGameService.getState(id, user.id))
}
