package com.hangman.room

import com.hangman.user.User
import jakarta.validation.Valid
import org.springframework.http.ResponseEntity
import org.springframework.security.core.annotation.AuthenticationPrincipal
import org.springframework.web.bind.annotation.*

@RestController
@RequestMapping("/api/rooms")
class RoomController(private val roomService: RoomService) {

    // POST /api/rooms → crea una nueva sala
    // @AuthenticationPrincipal inyecta el User del JWT automáticamente
    @PostMapping
    fun createRoom(
        @RequestBody request: CreateRoomRequest,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<RoomResponse> =
        ResponseEntity.ok(roomService.createRoom(user.id, request.mode))

    // POST /api/rooms/join → unirse a una sala por código
    @PostMapping("/join")
    fun joinRoom(
        @Valid @RequestBody request: JoinRoomRequest,
        @AuthenticationPrincipal user: User
    ): ResponseEntity<RoomResponse> =
        ResponseEntity.ok(roomService.joinRoom(user.id, request.code))

    // GET /api/rooms/{code} → estado actual de la sala (polling o inicial)
    @GetMapping("/{code}")
    fun getRoom(@PathVariable code: String): ResponseEntity<RoomResponse> =
        ResponseEntity.ok(roomService.getRoom(code))
}
