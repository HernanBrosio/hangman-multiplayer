package com.hangman.game

import com.fasterxml.jackson.core.type.TypeReference
import com.fasterxml.jackson.databind.ObjectMapper
import org.springframework.core.io.ClassPathResource
import org.springframework.stereotype.Service

@Service
class WordService(private val objectMapper: ObjectMapper) {

    // Se carga una sola vez cuando el bean se inicializa por primera vez
    private val wordBank: Map<String, List<String>> by lazy {
        val resource = ClassPathResource("words.json")
        objectMapper.readValue(resource.inputStream, object : TypeReference<Map<String, List<String>>>() {})
    }

    fun getCategories(): List<String> = wordBank.keys.toList()

    // Devuelve una palabra random de una categoría específica o de cualquiera
    fun getRandomWord(category: String? = null): Pair<String, String> {
        val cat = category?.uppercase() ?: wordBank.keys.random()
        val words = wordBank[cat] ?: throw IllegalArgumentException("Categoría no encontrada: $cat")
        return Pair(words.random(), cat)
    }

    // Valida que una palabra ingresada por el usuario sea aceptable
    fun validateCustomWord(word: String): String {
        val cleaned = word.trim().uppercase()
        require(cleaned.length in 3..15) { "La palabra debe tener entre 3 y 15 letras" }
        require(cleaned.all { it.isLetter() }) { "La palabra solo puede contener letras" }
        return cleaned
    }
}
