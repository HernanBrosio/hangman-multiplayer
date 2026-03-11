package com.hangman.game

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.Optional

@Repository
interface PlayerGameStateRepository : JpaRepository<PlayerGameState, Long> {
    fun findBySessionId(sessionId: Long): List<PlayerGameState>
    fun findBySessionIdAndUserId(sessionId: Long, userId: Long): Optional<PlayerGameState>
}
