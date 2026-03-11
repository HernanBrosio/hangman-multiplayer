package com.hangman.room

import com.hangman.game.RoomEvent
import com.hangman.user.UserRepository
import org.springframework.messaging.simp.SimpMessagingTemplate
import org.springframework.stereotype.Service
import org.springframework.transaction.annotation.Transactional

@Service
class RoomService(
    private val roomRepository: RoomRepository,
    private val userRepository: UserRepository,
    private val messagingTemplate: SimpMessagingTemplate
) {

    @Transactional
    fun createRoom(hostId: Long, mode: RoomMode): RoomResponse {
        val host = userRepository.findById(hostId)
            .orElseThrow { IllegalArgumentException("Usuario no encontrado") }

        val code = generateUniqueCode()
        val room = Room(code = code, host = host, mode = mode)
        return roomRepository.save(room).toResponse()
    }

    @Transactional
    fun joinRoom(guestId: Long, code: String): RoomResponse {
        val guest = userRepository.findById(guestId)
            .orElseThrow { IllegalArgumentException("Usuario no encontrado") }

        val room = roomRepository.findByCode(code.uppercase())
            .orElseThrow { IllegalArgumentException("Sala no encontrada") }

        when {
            room.status != RoomStatus.WAITING ->
                throw IllegalArgumentException("La sala no está disponible")
            room.host.id == guestId ->
                throw IllegalArgumentException("No podés unirte a tu propia sala")
        }

        room.guest = guest
        // Si es CUSTOM, pasamos a fase de selección de palabras; si es BANK, ya arranca
        room.status = if (room.mode == RoomMode.CUSTOM) RoomStatus.SELECTING_WORDS
                      else RoomStatus.IN_PROGRESS

        val saved = roomRepository.save(room)

        // Notificamos al host (que está esperando en el lobby de la sala) vía WebSocket
        messagingTemplate.convertAndSend(
            "/topic/room/${code.uppercase()}",
            RoomEvent(type = "PLAYER_JOINED", payload = saved.toResponse())
        )

        return saved.toResponse()
    }

    fun getRoom(code: String): RoomResponse =
        roomRepository.findByCode(code.uppercase())
            .orElseThrow { IllegalArgumentException("Sala no encontrada") }
            .toResponse()

    // Genera un código alfanumérico de 6 chars garantizando que sea único en la DB
    private fun generateUniqueCode(): String {
        val chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
        var code: String
        do {
            code = (1..6).map { chars.random() }.joinToString("")
        } while (roomRepository.existsByCode(code))
        return code
    }
}
