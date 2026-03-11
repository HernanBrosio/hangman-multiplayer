package com.hangman.game

// ── Requests (Cliente → Servidor) ────────────────────────────────────────────

data class StartSoloRequest(
    val category: String? = null   // null = categoría aleatoria
)

data class SoloGuessRequest(
    val letter: String
)

// ── Response (Servidor → Cliente) ────────────────────────────────────────────

data class SoloStateResponse(
    val id: Long,
    val status: String,            // IN_PROGRESS / WON / LOST
    val category: String,
    val maskedWord: String,        // "K O _ _ I N"
    val wrongGuesses: Int,
    val guessedLetters: String,    // "AEI" – para restaurar el teclado
    val word: String?              // solo incluido cuando status != IN_PROGRESS
)
