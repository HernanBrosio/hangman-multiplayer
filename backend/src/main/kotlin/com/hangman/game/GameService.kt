package com.hangman.game

import com.hangman.room.RoomRepository
import com.hangman.room.RoomMode
import com.hangman.room.RoomStatus
import com.hangman.user.UserRepository
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional
import java.time.LocalDateTime
import java.util.concurrent.ConcurrentHashMap

@Service
class GameService(
    private val roomRepository: RoomRepository,
    private val sessionRepository: GameSessionRepository,
    private val stateRepository: PlayerGameStateRepository,
    private val userRepository: UserRepository,
    private val wordService: WordService,
    private val gameEngine: GameEngine,
    private val messaging: SimpMessagingTemplate
) {
    // Almacén temporal en memoria para palabras del modo CUSTOM
    // roomCode → { submitterId → wordForOpponent }
    private val pendingWords = ConcurrentHashMap<String, MutableMap<Long, String>>()

    // ── Modo CUSTOM: un jugador envía su palabra elegida para el rival ──────

    @Transactional
    fun submitCustomWord(roomCode: String, submitterId: Long, word: String) {
        val room = roomRepository.findByCode(roomCode)
            .orElseThrow { IllegalArgumentException("Sala no encontrada") }

        require(room.status == RoomStatus.SELECTING_WORDS) { "No es el momento de enviar palabras" }
        require(room.host.id == submitterId || room.guest?.id == submitterId) {
            "No pertenecés a esta sala"
        }

        val validated = wordService.validateCustomWord(word)

        // Guardamos la palabra que el submitter eligió PARA SU RIVAL
        val roomWords = pendingWords.getOrPut(roomCode) { mutableMapOf() }
        roomWords[submitterId] = validated

        val bothReady = room.guest != null && roomWords.size == 2

        // Notificamos a la sala que alguien envió su palabra
        messaging.convertAndSend(
            "/topic/room/$roomCode",
            RoomEvent(
                type    = "WORD_SUBMITTED",
                payload = WordSubmittedPayload(submitterId, bothReady)
            )
        )

        // Si ambos enviaron, arrancamos el juego automáticamente
        if (bothReady) {
            val hostWord  = roomWords[room.guest!!.id]!!  // guest eligió para host
            val guestWord = roomWords[room.host.id]!!     // host eligió para guest
            pendingWords.remove(roomCode)
            startGame(roomCode, hostWord, guestWord, category = null)
        }
    }

    // ── Modo BANK: ambos jugadores están listos → arranca con palabras random ─

    @Transactional
    fun startGameWithBank(roomCode: String, requestingUserId: Long, category: String? = null) {
        val room = roomRepository.findByCode(roomCode)
            .orElseThrow { IllegalArgumentException("Sala no encontrada: $roomCode") }

        require(room.host.id == requestingUserId) { "Solo el host puede iniciar la partida" }
        require(room.guest != null) { "Falta el segundo jugador" }
        require(room.mode == RoomMode.BANK) { "En modo CUSTOM las palabras se envían primero" }

        val (hostWord,  resolvedCat) = wordService.getRandomWord(category)
        val (guestWord, _)           = wordService.getRandomWord(category)
        startGame(roomCode, hostWord, guestWord, resolvedCat)
    }

    // ── Lógica central de inicio de partida ──────────────────────────────────

    @Transactional
    fun startGame(roomCode: String, hostWord: String, guestWord: String, category: String? = null) {
        val room = roomRepository.findByCode(roomCode)
            .orElseThrow { IllegalArgumentException("Sala no encontrada") }

        val guest = room.guest ?: throw IllegalStateException("Falta el segundo jugador")

        room.status = RoomStatus.IN_PROGRESS
        roomRepository.save(room)

        // El host siempre empieza
        val session = sessionRepository.save(
            GameSession(room = room, currentTurnUser = room.host)
        )

        // Cada jugador tiene su propio estado con su propia palabra
        val hostState = stateRepository.save(
            PlayerGameState(session = session, user = room.host, word = hostWord,
                assignedBy = if (room.mode == RoomMode.CUSTOM) guest else null)
        )
        val guestState = stateRepository.save(
            PlayerGameState(session = session, user = guest, word = guestWord,
                assignedBy = if (room.mode == RoomMode.CUSTOM) room.host else null)
        )

        // Notificamos a cada jugador por separado para que NO vean la palabra del otro.
        listOf(
            room.host.username to Pair(hostState.getMaskedWord(), guestState.getMaskedWord()),
            guest.username     to Pair(guestState.getMaskedWord(), hostState.getMaskedWord())
        ).forEach { (username, words) ->
            val (yourWord, opponentWord) = words
            messaging.convertAndSendToUser(
                username,
                "/queue/game",
                GameEvent(
                    type    = "GAME_STARTED",
                    payload = GameStartedPayload(
                        sessionId          = session.id,
                        firstTurnUserId    = room.host.id,
                        yourMaskedWord     = yourWord,
                        opponentMaskedWord = opponentWord,
                        category           = category
                    )
                )
            )
        }
    }

    // ── Procesar una letra adivinada ─────────────────────────────────────────

    @Transactional
    fun processGuess(sessionId: Long, userId: Long, letter: Char) {
        val session = sessionRepository.findById(sessionId)
            .orElseThrow { IllegalArgumentException("Sesión no encontrada") }

        check(session.status == SessionStatus.IN_PROGRESS) { "La partida ya terminó" }
        check(session.currentTurnUser.id == userId) { "No es tu turno" }

        val state = stateRepository.findBySessionIdAndUserId(sessionId, userId)
            .orElseThrow { IllegalStateException("Estado del jugador no encontrado") }

        check(state.status == PlayerStatus.PLAYING) { "Ya no podés jugar en esta partida" }

        val result = gameEngine.processGuess(state, letter)
        stateRepository.save(state)

        val allStates = stateRepository.findBySessionId(sessionId)
        val gameOver  = gameEngine.isGameOver(allStates)

        val nextTurnUserId = if (gameOver) null
                             else gameEngine.nextTurn(userId, allStates)

        if (nextTurnUserId != null) {
            session.currentTurnUser = userRepository.findById(nextTurnUserId).get()
        }

        messaging.convertAndSend(
            "/topic/session/$sessionId",
            GameEvent(
                type    = "LETTER_RESULT",
                payload = LetterResultPayload(
                    userId        = userId,
                    letter        = letter.toString(),
                    correct       = result == GuessResult.CORRECT || result == GuessResult.CORRECT_WIN,
                    maskedWord    = state.getMaskedWord(),
                    wrongGuesses  = state.wrongGuesses,
                    playerStatus  = state.status.name,
                    nextTurnUserId = nextTurnUserId,
                    result        = result.name
                )
            )
        )

        if (gameOver) finishGame(session, sessionId, allStates)
        else sessionRepository.save(session)
    }

    // ── Finalizar la partida ─────────────────────────────────────────────────

    private fun finishGame(session: GameSession, sessionId: Long, allStates: List<PlayerGameState>) {
        val winner = allStates.firstOrNull { it.status == PlayerStatus.WON }?.user

        session.status     = SessionStatus.FINISHED
        session.winner     = winner
        session.finishedAt = LocalDateTime.now()
        session.room.status = RoomStatus.FINISHED

        sessionRepository.save(session)
        roomRepository.save(session.room)

        messaging.convertAndSend(
            "/topic/session/$sessionId",
            GameEvent(
                type    = "GAME_OVER",
                payload = GameOverPayload(
                    winnerId = winner?.id,
                    players  = allStates.map {
                        PlayerEndState(
                            userId      = it.user.id,
                            username    = it.user.username,
                            word        = it.word,
                            maskedWord  = it.getMaskedWord(),
                            wrongGuesses = it.wrongGuesses,
                            status      = it.status.name
                        )
                    }
                )
            )
        )
    }
}
