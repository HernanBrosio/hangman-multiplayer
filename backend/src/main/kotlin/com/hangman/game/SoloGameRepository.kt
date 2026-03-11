package com.hangman.game

import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.stereotype.Repository

@Repository
interface SoloGameRepository : JpaRepository<SoloGame, Long>
