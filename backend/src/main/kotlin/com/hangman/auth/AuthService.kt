package com.hangman.auth

import com.hangman.user.User
import com.hangman.user.UserRepository
import org.springframework.security.crypto.password.PasswordEncoder
import org.springframework.stereotype.Service

@Service
class AuthService(
    private val userRepository: UserRepository,
    private val passwordEncoder: PasswordEncoder,
    private val jwtService: JwtService
) {

    fun register(request: RegisterRequest): AuthResponse {
        if (userRepository.existsByUsername(request.username)) {
            throw IllegalArgumentException("El username ya está en uso")
        }
        if (userRepository.existsByEmail(request.email)) {
            throw IllegalArgumentException("El email ya está registrado")
        }

        val user = User(
            username = request.username,
            email    = request.email,
            password = passwordEncoder.encode(request.password)  // nunca guardamos texto plano
        )

        val saved = userRepository.save(user)
        val token = jwtService.generateToken(saved.username, saved.id)

        return AuthResponse(token = token, username = saved.username, userId = saved.id)
    }

    fun login(request: LoginRequest): AuthResponse {
        val user = userRepository.findByUsername(request.username)
            .orElseThrow { IllegalArgumentException("Usuario o contraseña incorrectos") }

        // BCrypt compara el password ingresado con el hash guardado
        if (!passwordEncoder.matches(request.password, user.password)) {
            throw IllegalArgumentException("Usuario o contraseña incorrectos")
        }

        val token = jwtService.generateToken(user.username, user.id)
        return AuthResponse(token = token, username = user.username, userId = user.id)
    }
}
