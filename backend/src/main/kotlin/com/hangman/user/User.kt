package com.hangman.user

import jakarta.persistence.*
import java.security.Principal
import java.time.LocalDateTime

@Entity
@Table(name = "users")
data class User(
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    val id: Long = 0,

    @Column(unique = true, nullable = false, length = 20)
    val username: String,

    @Column(unique = true, nullable = false)
    val email: String,

    @Column(nullable = false)
    val password: String,  // siempre hasheado con BCrypt

    @Column(name = "created_at", nullable = false)
    val createdAt: LocalDateTime = LocalDateTime.now()
) : Principal {
    // Spring usa getName() para rutear mensajes privados con convertAndSendToUser()
    // Debe retornar el mismo valor que pasamos como primer arg de convertAndSendToUser()
    override fun getName(): String = username
}
