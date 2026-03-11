package com.hangman.room

import com.hangman.user.User
import jakarta.persistence.*
import java.time.LocalDateTime

enum class RoomStatus { WAITING, SELECTING_WORDS, IN_PROGRESS, FINISHED }
enum class RoomMode   { BANK, CUSTOM }

@Entity
@Table(name = "rooms")
class Room(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @Column(unique = true, nullable = false, length = 6)
    val code: String,

    // FetchType.LAZY: no carga el User de la DB hasta que lo necesitemos (eficiencia)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "host_user_id", nullable = false)
    val host: User,

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "guest_user_id")
    var guest: User? = null,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var mode: RoomMode = RoomMode.BANK,

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    var status: RoomStatus = RoomStatus.WAITING,

    @Column(name = "created_at", nullable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
)
