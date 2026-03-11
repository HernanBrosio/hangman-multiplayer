import { motion } from 'framer-motion'

interface Props {
  guessedLetters: string[]  // letras ya intentadas
  correctLetters: string[]  // letras que están en la palabra
  disabled: boolean         // true cuando no es el turno del jugador
  onGuess: (letter: string) => void
}

const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']

export default function Keyboard({ guessedLetters, correctLetters, disabled, onGuess }: Props) {
  return (
    <div className="flex flex-col items-center gap-2">
      {ROWS.map((row) => (
        <div key={row} className="flex gap-1.5">
          {row.split('').map((letter) => {
            const guessed = guessedLetters.includes(letter)
            const correct = correctLetters.includes(letter)
            const wrong   = guessed && !correct

            return (
              <motion.button
                key={letter}
                whileTap={guessed || disabled ? {} : { scale: 0.9 }}
                onClick={() => !guessed && !disabled && onGuess(letter)}
                disabled={guessed || disabled}
                className={`
                  w-9 h-10 rounded-lg text-sm font-bold transition-colors
                  ${correct ? 'bg-green-600  text-white cursor-default' : ''}
                  ${wrong   ? 'bg-slate-700  text-slate-600 cursor-default' : ''}
                  ${!guessed && !disabled ? 'bg-slate-700 hover:bg-indigo-600 text-white cursor-pointer' : ''}
                  ${!guessed && disabled  ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : ''}
                `}
              >
                {letter}
              </motion.button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
