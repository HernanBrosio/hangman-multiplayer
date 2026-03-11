package com.hangman.game

import com.hangman.room.Room
import com.hangman.room.RoomMode
import com.hangman.room.RoomStatus
import com.hangman.user.User
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import java.time.LocalDateTime

class GameEngineTest {

    private lateinit var engine: GameEngine
    private lateinit var hostUser: User
    private lateinit var guestUser: User
    private lateinit var session: GameSession

    @BeforeEach
    fun setup() {
        engine    = GameEngine()
        hostUser  = User(id = 1L, username = "host",  email = "host@test.com",  password = "x")
        guestUser = User(id = 2L, username = "guest", email = "guest@test.com", password = "x")

        val room = Room(id = 1L, code = "TEST01", host = hostUser, guest = guestUser,
            mode = RoomMode.BANK, status = RoomStatus.IN_PROGRESS)
        session = GameSession(id = 1L, room = room, currentTurnUser = hostUser)
    }

    /** Crea un PlayerGameState mínimo (sin guardar en DB) para los tests */
    private fun stateFor(user: User, word: String) = PlayerGameState(
        id = user.id, session = session, user = user, word = word
    )

    // ── processGuess ──────────────────────────────────────────────────────────

    @Test
    fun `letra correcta devuelve CORRECT`() {
        val state  = stateFor(hostUser, "KOTLIN")
        val result = engine.processGuess(state, 'K')

        assertEquals(GuessResult.CORRECT, result)
        assertEquals(0, state.wrongGuesses)
        assertTrue('K' in state.guessedLetters)
        assertEquals(PlayerStatus.PLAYING, state.status)
    }

    @Test
    fun `letra incorrecta devuelve WRONG e incrementa wrongGuesses`() {
        val state  = stateFor(hostUser, "KOTLIN")
        val result = engine.processGuess(state, 'X')

        assertEquals(GuessResult.WRONG, result)
        assertEquals(1, state.wrongGuesses)
        assertTrue('X' in state.guessedLetters)
        assertEquals(PlayerStatus.PLAYING, state.status)
    }

    @Test
    fun `letra ya intentada devuelve ALREADY_GUESSED sin penalizar`() {
        val state = stateFor(hostUser, "KOTLIN")
        engine.processGuess(state, 'K')          // primer intento
        val result = engine.processGuess(state, 'K')   // repetido

        assertEquals(GuessResult.ALREADY_GUESSED, result)
        assertEquals(0, state.wrongGuesses)       // no suma error
    }

    @Test
    fun `completar la palabra devuelve CORRECT_WIN y status WON`() {
        val state = stateFor(hostUser, "KOTLIN")

        // KOTLIN = K O T L I N (6 letras)
        listOf('K', 'O', 'T', 'L', 'I').forEach { engine.processGuess(state, it) }
        val result = engine.processGuess(state, 'N')

        assertEquals(GuessResult.CORRECT_WIN, result)
        assertEquals(PlayerStatus.WON, state.status)
        assertNotNull(state.finishedAt)
    }

    @Test
    fun `6 errores devuelve WRONG_LOSE y status LOST`() {
        val state = stateFor(hostUser, "KOTLIN")

        // Letras que NO están en KOTLIN
        val wrongLetters = listOf('X', 'Y', 'Z', 'A', 'B', 'C')
        var lastResult: GuessResult? = null
        wrongLetters.forEach { lastResult = engine.processGuess(state, it) }

        assertEquals(GuessResult.WRONG_LOSE, lastResult)
        assertEquals(MAX_WRONG_GUESSES, state.wrongGuesses)
        assertEquals(PlayerStatus.LOST, state.status)
        assertNotNull(state.finishedAt)
    }

    @Test
    fun `5 errores aun no pierde`() {
        val state = stateFor(hostUser, "KOTLIN")
        listOf('X', 'Y', 'Z', 'A', 'B').forEach { engine.processGuess(state, it) }

        assertEquals(5, state.wrongGuesses)
        assertEquals(PlayerStatus.PLAYING, state.status)
    }

    @Test
    fun `letra en mayuscula y minuscula se tratan igual`() {
        val state   = stateFor(hostUser, "KOTLIN")
        val result  = engine.processGuess(state, 'k')  // minúscula

        assertEquals(GuessResult.CORRECT, result)
        assertTrue('K' in state.guessedLetters)  // guardada en mayúscula
    }

    // ── getMaskedWord ─────────────────────────────────────────────────────────

    @Test
    fun `palabra inicial esta completamente oculta`() {
        val state = stateFor(hostUser, "KOTLIN")
        assertEquals("_ _ _ _ _ _", state.getMaskedWord())
    }

    @Test
    fun `getMaskedWord muestra solo las letras adivinadas`() {
        val state = stateFor(hostUser, "KOTLIN")

        engine.processGuess(state, 'K')
        assertEquals("K _ _ _ _ _", state.getMaskedWord())

        engine.processGuess(state, 'L')
        assertEquals("K _ _ L _ _", state.getMaskedWord())

        engine.processGuess(state, 'N')
        assertEquals("K _ _ L _ N", state.getMaskedWord())
    }

    @Test
    fun `getMaskedWord con letra repetida en la palabra muestra todas las ocurrencias`() {
        val state = stateFor(hostUser, "BANANA")  // A aparece 3 veces

        engine.processGuess(state, 'A')
        assertEquals("_ A _ A _ A", state.getMaskedWord())
    }

    // ── nextTurn ──────────────────────────────────────────────────────────────

    @Test
    fun `nextTurn alterna entre host y guest`() {
        assertEquals(2L, engine.nextTurn(currentUserId = 1L, hostId = 1L, guestId = 2L))
        assertEquals(1L, engine.nextTurn(currentUserId = 2L, hostId = 1L, guestId = 2L))
    }

    // ── isGameOver ────────────────────────────────────────────────────────────

    @Test
    fun `isGameOver false mientras ambos siguen jugando`() {
        val hostState  = stateFor(hostUser, "KOTLIN")
        val guestState = stateFor(guestUser, "SPRING")

        assertFalse(engine.isGameOver(listOf(hostState, guestState)))
    }

    @Test
    fun `isGameOver true cuando un jugador gana`() {
        val hostState  = stateFor(hostUser, "KOTLIN").also { it.status = PlayerStatus.WON }
        val guestState = stateFor(guestUser, "SPRING")  // sigue jugando

        assertTrue(engine.isGameOver(listOf(hostState, guestState)))
    }

    @Test
    fun `isGameOver true cuando ambos pierden - empate`() {
        val hostState  = stateFor(hostUser, "KOTLIN").also { it.status = PlayerStatus.LOST }
        val guestState = stateFor(guestUser, "SPRING").also { it.status = PlayerStatus.LOST }

        assertTrue(engine.isGameOver(listOf(hostState, guestState)))
    }

    @Test
    fun `isGameOver false cuando uno gano y otro sigue - ya termino`() {
        // Este caso no debería darse en el juego real, pero lo verificamos igual
        val hostState  = stateFor(hostUser, "KOTLIN").also { it.status = PlayerStatus.WON }
        val guestState = stateFor(guestUser, "SPRING").also { it.status = PlayerStatus.PLAYING }

        // Gana el host → partida terminó
        assertTrue(engine.isGameOver(listOf(hostState, guestState)))
    }
}
