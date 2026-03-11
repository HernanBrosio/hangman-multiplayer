/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Paleta del juego
        navy:   { DEFAULT: '#0f172a', light: '#1e293b', card: '#1e293b', border: '#334155' },
        accent: { DEFAULT: '#6366f1', hover: '#4f46e5', light: '#818cf8' },
        danger: { DEFAULT: '#ef4444', light: '#fca5a5' },
        success:{ DEFAULT: '#22c55e', light: '#86efac' },
      },
      fontFamily: {
        game: ['Georgia', 'serif'],
      },
      animation: {
        'bounce-in': 'bounceIn 0.3s ease-out',
        'shake':     'shake 0.4s ease-in-out',
        'fade-in':   'fadeIn 0.5s ease-out',
      },
      keyframes: {
        bounceIn: {
          '0%':   { transform: 'scale(0.8)', opacity: '0' },
          '70%':  { transform: 'scale(1.05)' },
          '100%': { transform: 'scale(1)',   opacity: '1' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%':      { transform: 'translateX(-6px)' },
          '75%':      { transform: 'translateX(6px)' },
        },
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        }
      }
    },
  },
  plugins: [],
}
