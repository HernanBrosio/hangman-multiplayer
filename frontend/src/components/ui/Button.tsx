import { motion } from 'framer-motion'
import type { HTMLMotionProps } from 'framer-motion'

// Extendemos los props del botón a partir de HTMLMotionProps para evitar
// el conflicto de tipos entre los eventos de drag de React y Framer Motion.
interface Props extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'danger' | 'ghost'
  loading?: boolean
}

const variants = {
  primary: 'bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-indigo-800',
  danger:  'bg-red-600  hover:bg-red-500  text-white disabled:bg-red-900',
  ghost:   'bg-transparent border border-slate-600 hover:bg-slate-700 text-slate-300',
}

export default function Button({ variant = 'primary', loading, children, className = '', disabled, ...props }: Props) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      {...props}
      disabled={disabled || loading}
      className={`
        px-5 py-2.5 rounded-xl font-semibold text-sm transition-colors
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${className}
      `}
    >
      {loading ? (
        <span className="flex items-center gap-2">
          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
          Cargando...
        </span>
      ) : children}
    </motion.button>
  )
}
