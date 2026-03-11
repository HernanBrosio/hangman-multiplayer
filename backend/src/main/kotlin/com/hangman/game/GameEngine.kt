package com.hangman.game

import org.springframework.stereotype.Component
import java.time.LocalDateTime

// Resultado de procesar una letra adivinada
enum class GuessResult {
    CORRECT,       // la letra está en la palabra, sigue jugando
    CORRECT_WIN,   // la letra completó la palabra → ganó
    WRONG,         // la letra no está, sigue jugando
    WRONG_LOSE,    // llegó a 6 errores → perdió
    ALREADY_GUESSED // ya había intentado esa letra (no penaliza)
}

const val MAX_WRONG_GUESSES = 6

@Component
class GameEngine {

    /**
     * Procesa el intento de una letra sobre el estado del jugador.
     * Muta el estado directamente (guessedLetters, wrongGuesses, status).
     * Retorna el resultado para que el servicio sepa qué notificar.
     */
    fun processGuess(state: PlayerGameState, letter: Char): GuessResult {
        val upper = letter.uppercaseChar()

        // Letra ya intentada → no pasa nada, sin penalización
        if (upper in state.guessedLetters) return GuessResult.ALREADY_GUESSED

        // Registramos la letra como intentada
        state.guessedLetters += upper

        return if (upper in state.word) {
            // Letra correcta: revisamos si completó la palabra
            if (state.isWordComplete()) {
                state.status      = PlayerStatus.WON
                state.finishedAt  = LocalDateTime.now()
                GuessResult.CORRECT_WIN
            } else {
                GuessResult.CORRECT
            }
        } else {
            // Letra incorrecta: sumamos un error
            state.wrongGuesses++
            if (state.wrongGuesses >= MAX_WRONG_GUESSES) {
                state.status     = PlayerStatus.LOST
                state.finishedAt = LocalDateTime.now()
                GuessResult.WRONG_LOSE
            } else {
                GuessResult.WRONG
            }
        }
    }

    /**
     * Determina a quién le toca el siguiente turno.
     * Si el otro jugador ya perdió/ganó, el turno se queda con el jugador actual
     * (seguirá jugando hasta terminar su propia palabra).
     */
    fun nextTurn(currentUserId: Long, states: List<PlayerGameState>): Long {
        val other = states.first { it.user.id != currentUserId }
        return if (other.status == PlayerStatus.PLAYING) other.user.id else currentUserId
    }

    /**
     * Decide si la partida terminó.
     * Termina cuando algún jugador ganó o cuando AMBOS perdieron (empate).
     */
    fun isGameOver(states: List<PlayerGameState>): Boolean =
        states.any { it.status == PlayerStatus.WON } ||
        states.all { it.status != PlayerStatus.PLAYING }
}
