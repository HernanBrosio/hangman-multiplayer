package com.hangman.game

import com.hangman.user.UserRepository
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime

@Service
class SoloGameService(
    private val soloGameRepository: SoloGameRepository,
    private val wordService: WordService,
    private val userRepository: UserRepository
) {

    @Transactional
    fun startGame(userId: Long, category: String?): SoloStateResponse {
        val user = userRepository.findById(userId)
            .orElseThrow { IllegalArgumentException("Usuario no encontrado") }

        val (word, cat) = wordService.getRandomWord(category)

        val game = soloGameRepository.save(
            SoloGame(user = user, word = word, category = cat)
        )

        return game.toResponse()
    }

    @Transactional
    fun guess(gameId: Long, userId: Long, letter: Char): SoloStateResponse {
        val game = soloGameRepository.findById(gameId)
            .orElseThrow { IllegalArgumentException("Partida no encontrada") }

        check(game.user.id == userId) { "Esta partida no te pertenece" }
        check(game.status == SoloGameStatus.IN_PROGRESS) { "La partida ya terminó" }

        val upper = letter.uppercaseChar()

        // Solo procesamos si la letra no fue intentada antes
        if (upper !in game.guessedLetters) {
            game.guessedLetters += upper

            if (upper in game.word) {
                if (game.isWordComplete()) {
                    game.status     = SoloGameStatus.WON
                    game.finishedAt = LocalDateTime.now()
                }
            } else {
                game.wrongGuesses++
                if (game.wrongGuesses >= MAX_WRONG_GUESSES) {
                    game.status     = SoloGameStatus.LOST
                    game.finishedAt = LocalDateTime.now()
                }
            }

            soloGameRepository.save(game)
        }

        return game.toResponse()
    }

    @Transactional(readOnly = true)
    fun getState(gameId: Long, userId: Long): SoloStateResponse {
        val game = soloGameRepository.findById(gameId)
            .orElseThrow { IllegalArgumentException("Partida no encontrada") }

        check(game.user.id == userId) { "Esta partida no te pertenece" }
        return game.toResponse()
    }

    // Convierte la entidad a DTO; revela la palabra solo cuando terminó la partida
    private fun SoloGame.toResponse() = SoloStateResponse(
        id             = id,
        status         = status.name,
        category       = category,
        maskedWord     = getMaskedWord(),
        wrongGuesses   = wrongGuesses,
        guessedLetters = guessedLetters,
        word           = if (status != SoloGameStatus.IN_PROGRESS) word else null
    )
}
