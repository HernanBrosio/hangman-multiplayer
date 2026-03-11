package com.hangman.room

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository
import java.util.Optional

@Repository
interface RoomRepository : JpaRepository<Room, Long> {
    fun findByCode(code: String): Optional<Room>
    fun existsByCode(code: String): Boolean
}
