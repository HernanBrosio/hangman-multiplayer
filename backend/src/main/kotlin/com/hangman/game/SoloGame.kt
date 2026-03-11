package com.hangman.game

import com.hangman.user.User
import jakarta.persistence.*
import java.time.LocalDateTime

enum class SoloGameStatus { IN_PROGRESS, WON, LOST }

@Entity
@Table(name = "solo_games")
class SoloGame(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    val user: User,

    // La palabra que el jugador debe adivinar (siempre en MAYÚSCULAS)
    @Column(nullable = false, length = 50)
    val word: String,

    // Categoría de la palabra (TECNOLOGIA, ANIMALES, etc.)
    @Column(nullable = false, length = 50)
    val category: String,

    // Letras ya intentadas: "AEI" = intentó A, E e I
    @Column(name = "guessed_letters", nullable = false, length = 52)
    var guessedLetters: String = "",

    // Cantidad de errores cometidos (máximo 6)
    @Column(name = "wrong_guesses", nullable = false)
    var wrongGuesses: Int = 0,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: SoloGameStatus = SoloGameStatus.IN_PROGRESS,

    @Column(name = "created_at", nullable = false)
    val createdAt: LocalDateTime = LocalDateTime.now(),

    @Column(name = "finished_at")
    var finishedAt: LocalDateTime? = null
) {
    // "KOTLIN" con letras "KO" → "K O _ _ _ _"
    fun getMaskedWord(): String =
        word.map { char -> if (char in guessedLetters) char else '_' }
            .joinToString(" ")

    fun isWordComplete(): Boolean = word.all { it in guessedLetters }
}
