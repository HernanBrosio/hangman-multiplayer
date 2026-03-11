package com.hangman.auth

import jakarta.validation.constraints.Email
import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Size

// DTO = Data Transfer Object: clases que representan lo que viaja en el JSON del request/response

data class RegisterRequest(
    @field:NotBlank(message = "El username es requerido")
    @field:Size(min = 3, max = 20, message = "El username debe tener entre 3 y 20 caracteres")
    val username: String,

    @field:NotBlank(message = "El email es requerido")
    @field:Email(message = "Formato de email inválido")
    val email: String,

    @field:NotBlank(message = "La contraseña es requerida")
    @field:Size(min = 6, message = "La contraseña debe tener al menos 6 caracteres")
    val password: String
)

data class LoginRequest(
    @field:NotBlank(message = "El username es requerido")
    val username: String,

    @field:NotBlank(message = "La contraseña es requerida")
    val password: String
)

// Lo que devolvemos al cliente tras autenticarse exitosamente
data class AuthResponse(
    val token: String,      // JWT para usar en headers futuros
    val username: String,
    val userId: Long
)
