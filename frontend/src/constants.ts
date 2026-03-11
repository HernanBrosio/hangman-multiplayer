// ── Constantes compartidas ────────────────────────────────────────────────

export const MAX_WRONG_GUESSES = 6

export const CATEGORY_EMOJI: Record<string, string> = {
  TECNOLOGIA: '💻',
  ANIMALES:   '🐾',
  PAISES:     '🌍',
  DEPORTES:   '⚽',
  CIENCIA:    '🔬',
}

export const CATEGORIES = [
  { value: 'TECNOLOGIA', label: 'Tecnología',  emoji: '💻' },
  { value: 'ANIMALES',   label: 'Animales',    emoji: '🐾' },
  { value: 'PAISES',     label: 'Países',      emoji: '🌍' },
  { value: 'DEPORTES',   label: 'Deportes',    emoji: '⚽' },
  { value: 'CIENCIA',    label: 'Ciencia',     emoji: '🔬' },
] as const
