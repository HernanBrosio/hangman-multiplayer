package com.hangman.game

import com.hangman.user.User
import jakarta.persistence.*
import java.time.LocalDateTime

enum class PlayerStatus { PLAYING, WON, LOST }

@Entity
@Table(
    name = "player_game_states",
    uniqueConstraints = [UniqueConstraint(columnNames = ["session_id", "user_id"])]
)
class PlayerGameState(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "session_id", nullable = false)
    val session: GameSession,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    val user: User,

    // La palabra que ESTE jugador debe adivinar (siempre en MAYÚSCULAS)
    @Column(nullable = false, length = 50)
    val word: String,

    // Quién eligió esta palabra (null = fue el banco automático)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_by_user_id")
    val assignedBy: User? = null,

    // String de letras ya intentadas: "AEI" significa que probó A, E e I
    @Column(name = "guessed_letters", nullable = false, length = 52)
    var guessedLetters: String = "",

    // Cuántos errores cometió (máximo 6)
    @Column(name = "wrong_guesses", nullable = false)
    var wrongGuesses: Int = 0,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: PlayerStatus = PlayerStatus.PLAYING,

    @Column(name = "finished_at")
    var finishedAt: LocalDateTime? = null
) {
    // Calcula la palabra enmascarada: "KOTLIN" con letras "KO" → "K O _ _ _ _"
    fun getMaskedWord(): String =
        word.map { char -> if (char in guessedLetters) char else '_' }
            .joinToString(" ")

    // ¿Ya adivinó todas las letras?
    fun isWordComplete(): Boolean = word.all { it in guessedLetters }
}
