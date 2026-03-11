package com.hangman.auth

import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.springframework.test.util.ReflectionTestUtils

class JwtServiceTest {

    private lateinit var jwtService: JwtService

    @BeforeEach
    fun setup() {
        jwtService = JwtService()
        // Inyectamos las propiedades que normalmente vienen del application.yml
        ReflectionTestUtils.setField(jwtService, "secret",
            "hangman-super-secret-key-256-bits-long-enough-for-hs256-algorithm")
        ReflectionTestUtils.setField(jwtService, "expiration", 86400000L)
    }

    @Test
    fun `genera un token no vacio`() {
        val token = jwtService.generateToken("testuser", 1L)
        assertTrue(token.isNotBlank())
    }

    @Test
    fun `extrae el username del token correctamente`() {
        val token    = jwtService.generateToken("testuser", 1L)
        val username = jwtService.extractUsername(token)
        assertEquals("testuser", username)
    }

    @Test
    fun `extrae el userId del token correctamente`() {
        val token  = jwtService.generateToken("testuser", 42L)
        val userId = jwtService.extractUserId(token)
        assertEquals(42L, userId)
    }

    @Test
    fun `token valido recien generado es valido`() {
        val token = jwtService.generateToken("testuser", 1L)
        assertTrue(jwtService.isTokenValid(token))
    }

    @Test
    fun `token malformado no es valido`() {
        assertFalse(jwtService.isTokenValid("esto.no.es.un.jwt"))
    }

    @Test
    fun `token expirado no es valido`() {
        // Generamos un token con expiración en el pasado
        ReflectionTestUtils.setField(jwtService, "expiration", -1000L)
        val token = jwtService.generateToken("testuser", 1L)
        assertFalse(jwtService.isTokenValid(token))
    }

    @Test
    fun `tokens distintos para usuarios distintos`() {
        val token1 = jwtService.generateToken("user1", 1L)
        val token2 = jwtService.generateToken("user2", 2L)
        assertNotEquals(token1, token2)
    }
}
