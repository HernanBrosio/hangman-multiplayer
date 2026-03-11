package com.hangman.game

import com.hangman.room.Room
import com.hangman.user.User
import jakarta.persistence.*
import java.time.LocalDateTime

enum class SessionStatus { IN_PROGRESS, FINISHED }

@Entity
@Table(name = "game_sessions")
class GameSession(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "room_id", nullable = false)
    val room: Room,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: SessionStatus = SessionStatus.IN_PROGRESS,

    // El usuario que tiene que mover AHORA
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "current_turn_user_id", nullable = false)
    var currentTurnUser: User,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "winner_user_id")
    var winner: User? = null,

    @Column(name = "created_at", nullable = false)
    val createdAt: LocalDateTime = LocalDateTime.now(),

    @Column(name = "finished_at")
    var finishedAt: LocalDateTime? = null
)
