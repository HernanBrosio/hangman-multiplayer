import { motion, useAnimation } from 'framer-motion'
import { useEffect, useRef } from 'react'

interface Props {
  wrongGuesses: number  // 0–6
  small?: boolean       // versión reducida para mostrar al rival
}

// Colores progresivos: calma → peligro → muerto
function bodyColor(n: number): string {
  if (n <= 2) return '#94a3b8'   // slate-400
  if (n <= 4) return '#f97316'   // orange-500
  return '#ef4444'               // red-500
}

// Dibuja una línea con easeOutExpo; delay opcional en segundos
function drawLine(delay = 0) {
  return {
    hidden:  { pathLength: 0, opacity: 0 },
    visible: {
      pathLength: 1,
      opacity:    1,
      transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const, delay },
    },
  }
}

// La cuerda cae velozmente desde el travesaño antes de que aparezca la cabeza
const ropeDrop = {
  hidden:  { scaleY: 0, opacity: 0 },
  visible: {
    scaleY: 1,
    opacity: 1,
    transition: { duration: 0.18, ease: 'easeIn' as const },
  },
}

// La cabeza cae con rebote de resorte tenso
const headDrop = {
  hidden:  { y: -20, scale: 0.55, opacity: 0 },
  visible: {
    y: 0,
    scale:  1,
    opacity: 1,
    transition: { type: 'spring' as const, stiffness: 420, damping: 11 },
  },
}

// ── Coordenadas del dibujo (viewBox: 0 0 200 225) ─────────────────────────
// Travesaño termina en (140, 45) → punto de anclaje de la cuerda
// Cuerda: (140, 45) → (140, 62)   — 17 px de cuerda visible
// Cabeza: cx=140, cy=78, r=16     — top=62, bottom=94
// Cuerpo: y=94 → y=148
// Brazos: desde y=112 (hombros)
// Piernas: desde y=148 (caderas)
const ANCHOR_X = 140
const ANCHOR_Y = 45

export default function HangmanDrawing({ wrongGuesses, small = false }: Props) {
  const bodyControls  = useAnimation()
  const flashControls = useAnimation()
  const prevWrong     = useRef(wrongGuesses)
  const mounted       = useRef(false)

  const size      = small ? 80 : 200
  const stroke    = small ? 3 : 4
  const color     = bodyColor(wrongGuesses)
  const faceState = wrongGuesses >= 6 ? 'dead' : wrongGuesses >= 4 ? 'scared' : 'neutral'

  useEffect(() => {
    // El primer render (montaje) no dispara efectos de error
    if (!mounted.current) {
      mounted.current   = true
      prevWrong.current = wrongGuesses
      return
    }

    const newError = wrongGuesses > prevWrong.current
    prevWrong.current = wrongGuesses

    if (newError) {
      // Flash rojizo radial al cometer un error
      flashControls.start({
        opacity:    [0, 0.38, 0],
        transition: { duration: 0.5 },
      })
    }

    if (wrongGuesses >= 6) {
      // Péndulo amortiguado: amplio al inicio, se apaga en un ángulo residual
      bodyControls.start({
        rotate:     [0, -20, 14, -9, 6, -3.5, 2, -1, 1.5],
        transition: {
          duration: 1.5,
          ease:     'easeInOut',
          times:    [0, 0.12, 0.28, 0.42, 0.56, 0.68, 0.78, 0.88, 1],
        },
      })
    }
  }, [wrongGuesses])

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>

      {/* Flash rojizo al cometer un error — solo versión completa */}
      {!small && (
        <motion.div
          animate={flashControls}
          initial={{ opacity: 0 }}
          style={{
            position:      'absolute',
            inset:         0,
            background:    'radial-gradient(circle at 70% 38%, rgba(239,68,68,0.45) 0%, transparent 65%)',
            pointerEvents: 'none',
            borderRadius:  8,
          }}
        />
      )}

      <svg
        viewBox="0 0 200 225"
        width={size}
        height={size * 1.125}
        style={{ display: 'block' }}
      >
        {/* ── Patíbulo (se dibuja al montar, staggered) ─────────────────── */}
        {/* Base */}
        <motion.line
          x1="20" y1="215" x2="180" y2="215"
          stroke="#475569" strokeWidth={stroke} strokeLinecap="round"
          variants={drawLine(0.05)} initial="hidden" animate="visible"
        />
        {/* Poste vertical */}
        <motion.line
          x1="60" y1="215" x2="60" y2="20"
          stroke="#475569" strokeWidth={stroke} strokeLinecap="round"
          variants={drawLine(0.18)} initial="hidden" animate="visible"
        />
        {/* Travesaño horizontal */}
        <motion.line
          x1="60" y1="20" x2="140" y2="20"
          stroke="#475569" strokeWidth={stroke} strokeLinecap="round"
          variants={drawLine(0.32)} initial="hidden" animate="visible"
        />
        {/* Soporte de la cuerda */}
        <motion.line
          x1="140" y1="20" x2={ANCHOR_X} y2={ANCHOR_Y}
          stroke="#475569" strokeWidth={stroke} strokeLinecap="round"
          variants={drawLine(0.44)} initial="hidden" animate="visible"
        />
        {/* Refuerzo diagonal — solo versión completa */}
        {!small && (
          <motion.line
            x1="60" y1="52" x2="88" y2="20"
            stroke="#334155" strokeWidth={stroke - 1} strokeLinecap="round"
            variants={drawLine(0.56)} initial="hidden" animate="visible"
          />
        )}

        {/* ── Cuerpo colgado (pivota desde el punto de anclaje) ─────────── */}
        <motion.g
          animate={bodyControls}
          style={{ transformOrigin: `${ANCHOR_X}px ${ANCHOR_Y}px` }}
        >

          {/* Cuerda — aparece antes que la cabeza */}
          {wrongGuesses >= 1 && (
            <motion.line
              x1={ANCHOR_X} y1={ANCHOR_Y} x2={ANCHOR_X} y2="62"
              stroke={color} strokeWidth={stroke - 1} strokeLinecap="round"
              style={{ transformOrigin: `${ANCHOR_X}px ${ANCHOR_Y}px` }}
              initial="hidden" animate="visible" variants={ropeDrop}
            />
          )}

          {/* 1 — Cabeza (rebota sobre la cuerda) */}
          {wrongGuesses >= 1 && (
            <motion.circle
              cx={ANCHOR_X} cy="78" r="16"
              stroke={color} strokeWidth={stroke} fill="none"
              initial="hidden" animate="visible" variants={headDrop}
            />
          )}

          {/* Cara — solo versión completa */}
          {wrongGuesses >= 1 && !small && (
            <motion.g
              key={faceState}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.2 }}
            >
              {faceState !== 'dead' ? (
                <>
                  {/* Ojos */}
                  <circle cx="134" cy="74" r={faceState === 'scared' ? 2.8 : 1.8} fill={color}/>
                  <circle cx="146" cy="74" r={faceState === 'scared' ? 2.8 : 1.8} fill={color}/>
                  {/* Cejas angustiadas cuando está asustado */}
                  {faceState === 'scared' && (
                    <>
                      <line x1="131" y1="69" x2="137" y2="71"
                        stroke={color} strokeWidth={1.5} strokeLinecap="round"/>
                      <line x1="149" y1="69" x2="143" y2="71"
                        stroke={color} strokeWidth={1.5} strokeLinecap="round"/>
                    </>
                  )}
                </>
              ) : (
                /* Ojos en X al morir */
                <>
                  <line x1="131" y1="71" x2="137" y2="77" stroke={color} strokeWidth={2.2} strokeLinecap="round"/>
                  <line x1="137" y1="71" x2="131" y2="77" stroke={color} strokeWidth={2.2} strokeLinecap="round"/>
                  <line x1="143" y1="71" x2="149" y2="77" stroke={color} strokeWidth={2.2} strokeLinecap="round"/>
                  <line x1="149" y1="71" x2="143" y2="77" stroke={color} strokeWidth={2.2} strokeLinecap="round"/>
                </>
              )}

              {/* Boca: recta → frown leve → frown grande (animada) */}
              {wrongGuesses >= 2 && (
                <motion.path
                  key={`mouth-${faceState}`}
                  d={
                    faceState === 'dead'   ? 'M 132 86 Q 140 92 148 86' :
                    faceState === 'scared' ? 'M 133 83 Q 140 88 147 83' :
                                             'M 135 82 L 145 82'
                  }
                  stroke={color} strokeWidth={1.5} fill="none" strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.35 }}
                />
              )}
            </motion.g>
          )}

          {/* 2 — Cuerpo */}
          {wrongGuesses >= 2 && (
            <motion.line
              x1={ANCHOR_X} y1="94" x2={ANCHOR_X} y2="148"
              stroke={color} strokeWidth={stroke} strokeLinecap="round"
              initial="hidden" animate="visible" variants={drawLine(0)}
            />
          )}

          {/* 3 — Brazo izquierdo */}
          {wrongGuesses >= 3 && (
            <motion.line
              x1={ANCHOR_X} y1="112" x2="115" y2="137"
              stroke={color} strokeWidth={stroke} strokeLinecap="round"
              initial="hidden" animate="visible" variants={drawLine(0)}
            />
          )}

          {/* 4 — Brazo derecho */}
          {wrongGuesses >= 4 && (
            <motion.line
              x1={ANCHOR_X} y1="112" x2="165" y2="137"
              stroke={color} strokeWidth={stroke} strokeLinecap="round"
              initial="hidden" animate="visible" variants={drawLine(0)}
            />
          )}

          {/* 5 — Pierna izquierda */}
          {wrongGuesses >= 5 && (
            <motion.line
              x1={ANCHOR_X} y1="148" x2="115" y2="178"
              stroke={color} strokeWidth={stroke} strokeLinecap="round"
              initial="hidden" animate="visible" variants={drawLine(0)}
            />
          )}

          {/* 6 — Pierna derecha */}
          {wrongGuesses >= 6 && (
            <motion.line
              x1={ANCHOR_X} y1="148" x2="165" y2="178"
              stroke={color} strokeWidth={stroke} strokeLinecap="round"
              initial="hidden" animate="visible" variants={drawLine(0)}
            />
          )}

        </motion.g>
      </svg>
    </div>
  )
}
