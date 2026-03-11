package com.hangman.room

import jakarta.validation.constraints.NotBlank
import jakarta.validation.constraints.Pattern
import jakarta.validation.constraints.Size

// ── Requests (cliente → servidor) ──────────────────────────────────────────

data class CreateRoomRequest(
    val mode: RoomMode = RoomMode.BANK
)

data class JoinRoomRequest(
    @field:NotBlank(message = "El código es requerido")
    @field:Size(min = 6, max = 6, message = "El código debe tener exactamente 6 caracteres")
    val code: String
)

// ── Responses (servidor → cliente) ─────────────────────────────────────────

data class PlayerInfo(
    val id: Long,
    val username: String
)

data class RoomResponse(
    val id: Long,
    val code: String,
    val mode: RoomMode,
    val status: RoomStatus,
    val host: PlayerInfo,
    val guest: PlayerInfo?
)

// Extensión para convertir la entidad al DTO de respuesta
fun Room.toResponse() = RoomResponse(
    id     = id,
    code   = code,
    mode   = mode,
    status = status,
    host   = PlayerInfo(host.id, host.username),
    guest  = guest?.let { PlayerInfo(it.id, it.username) }
)
