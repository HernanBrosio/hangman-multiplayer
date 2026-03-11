import { motion } from 'framer-motion'

interface Props {
  maskedWord: string  // "K O _ _ I N" (espacios entre letras)
  revealed?: boolean  // al ganar/perder mostramos toda la palabra
  compact?: boolean   // una sola línea sin wrap (para paneles estrechos)
}

export default function WordDisplay({ maskedWord, revealed = false, compact = false }: Props) {
  const letters = maskedWord.split(' ')

  return (
    <div className={`flex justify-center ${compact ? 'flex-nowrap gap-1 overflow-hidden' : 'flex-wrap gap-2'}`}>
      {letters.map((char, i) => (
        <motion.div
          key={i}
          initial={char !== '_' ? { scale: 0.5, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: i * 0.04 }}
          className="flex flex-col items-center gap-0.5 shrink-0"
        >
          <span className={`
            font-bold font-mono text-center leading-none
            ${compact ? 'text-base min-w-[1rem]' : 'text-2xl min-w-[1.5rem]'}
            ${char === '_' ? 'text-slate-600' : revealed ? 'text-green-400' : 'text-white'}
          `}>
            {char === '_' ? '' : char}
          </span>
          <div className={`h-0.5 rounded ${char === '_' ? 'bg-slate-600' : 'bg-indigo-500'} ${compact ? 'w-4' : 'w-7'}`} />
        </motion.div>
      ))}
    </div>
  )
}
