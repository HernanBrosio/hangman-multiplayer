package com.hangman.game

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.Optional

@Repository
interface GameSessionRepository : JpaRepository<GameSession, Long> {
    fun findByRoomId(roomId: Long): Optional<GameSession>
}
