package com.hangman.game

import com.fasterxml.jackson.databind.ObjectMapper
import org.junit.jupiter.api.Assertions.*
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.assertThrows

class WordServiceTest {

    private lateinit var wordService: WordService

    @BeforeEach
    fun setup() {
        wordService = WordService(ObjectMapper())
    }

    // ── getCategories ────────────────────────────────────────────────────────

    @Test
    fun `devuelve las 5 categorias del banco`() {
        val categories = wordService.getCategories()

        assertEquals(5, categories.size)
        assertTrue(categories.containsAll(listOf("TECNOLOGIA", "ANIMALES", "PAISES", "DEPORTES", "CIENCIA")))
    }

    // ── getRandomWord ────────────────────────────────────────────────────────

    @Test
    fun `getRandomWord sin categoria devuelve una palabra no vacia`() {
        val (word, category) = wordService.getRandomWord()

        assertTrue(word.isNotBlank())
        assertTrue(category.isNotBlank())
        assertTrue(word.all { it.isLetter() })
        assertTrue(word == word.uppercase())  // siempre en mayúsculas
    }

    @Test
    fun `getRandomWord con categoria valida devuelve palabra de esa categoria`() {
        val (word, category) = wordService.getRandomWord("TECNOLOGIA")

        assertEquals("TECNOLOGIA", category)
        assertTrue(word.isNotBlank())
    }

    @Test
    fun `getRandomWord con categoria invalida lanza excepcion`() {
        assertThrows<IllegalArgumentException> {
            wordService.getRandomWord("INEXISTENTE")
        }
    }

    @Test
    fun `getRandomWord llama multiples veces sin repetir siempre la misma`() {
        // Con 20 palabras en cada categoría, llamar 10 veces debería dar variedad
        val words = (1..10).map { wordService.getRandomWord("TECNOLOGIA").first }.toSet()
        assertTrue(words.size > 1, "Se esperaba variedad en las palabras aleatorias")
    }

    // ── validateCustomWord ───────────────────────────────────────────────────

    @Test
    fun `palabra valida es aceptada y convertida a mayusculas`() {
        val result = wordService.validateCustomWord("kotlin")
        assertEquals("KOTLIN", result)
    }

    @Test
    fun `palabra con espacios al inicio y fin se normaliza correctamente`() {
        val result = wordService.validateCustomWord("  kotlin  ")
        assertEquals("KOTLIN", result)
    }

    @Test
    fun `palabra demasiado corta lanza excepcion`() {
        assertThrows<IllegalArgumentException> {
            wordService.validateCustomWord("AB")  // menos de 3 letras
        }
    }

    @Test
    fun `palabra demasiado larga lanza excepcion`() {
        assertThrows<IllegalArgumentException> {
            wordService.validateCustomWord("UNAPALABRAMUYLARGA")  // más de 15 letras
        }
    }

    @Test
    fun `palabra con numeros lanza excepcion`() {
        assertThrows<IllegalArgumentException> {
            wordService.validateCustomWord("KOTLIN3")
        }
    }

    @Test
    fun `palabra con espacio interno lanza excepcion`() {
        assertThrows<IllegalArgumentException> {
            wordService.validateCustomWord("HOLA MUNDO")
        }
    }

    @Test
    fun `palabra de exactamente 3 letras es aceptada`() {
        val result = wordService.validateCustomWord("SOL")
        assertEquals("SOL", result)
    }

    @Test
    fun `palabra de exactamente 15 letras es aceptada`() {
        val result = wordService.validateCustomWord("ABCDEFGHIJKLMNO")
        assertEquals("ABCDEFGHIJKLMNO", result)
    }
}
