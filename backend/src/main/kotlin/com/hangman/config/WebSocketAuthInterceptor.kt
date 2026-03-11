package com.hangman.config

import com.hangman.auth.JwtService
import com.hangman.user.UserRepository
import org.springframework.messaging.Message
import org.springframework.messaging.MessageChannel
import org.springframework.messaging.simp.stomp.StompCommand
import org.springframework.messaging.simp.stomp.StompHeaderAccessor
import org.springframework.messaging.support.ChannelInterceptor
import org.springframework.messaging.support.MessageHeaderAccessor
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken
import org.springframework.security.core.authority.SimpleGrantedAuthority
import org.springframework.stereotype.Component

@Component
class WebSocketAuthInterceptor(
    private val jwtService: JwtService,
    private val userRepository: UserRepository
) : ChannelInterceptor {

    // Se ejecuta ANTES de que cada mensaje STOMP sea procesado
    override fun preSend(message: Message<*>, channel: MessageChannel): Message<*>? {
        val accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor::class.java)

        // Solo nos importa el frame inicial de CONNECT (el handshake de STOMP)
        if (accessor?.command == StompCommand.CONNECT) {
            val token = accessor.getFirstNativeHeader("Authorization")
                ?.removePrefix("Bearer ")
                ?.trim()

            if (token != null && jwtService.isTokenValid(token)) {
                val userId   = jwtService.extractUserId(token)
                val user     = userRepository.findById(userId).orElse(null)

                if (user != null) {
                    // Guardamos el usuario autenticado en el contexto del WebSocket
                    // Spring lo expone como Principal en los @MessageMapping
                    val auth = UsernamePasswordAuthenticationToken(
                        user,
                        null,
                        listOf(SimpleGrantedAuthority("ROLE_USER"))
                    )
                    accessor.user = auth
                }
            }
        }

        return message
    }
}
