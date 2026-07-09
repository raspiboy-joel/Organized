/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#5B5BD6',
          strong: '#4B4ACF',
          dark: '#8F8FF3',
          soft: '#EDEDFB',
          softDark: '#1D1D33',
        },
        paper: '#F6F6F8',
        surface: '#FFFFFF',
        night: {
          bg: '#0C0C10',
          surface: '#131318',
          raised: '#1A1A21',
          border: '#26262E',
        },
        ink: {
          900: '#141419',
          700: '#3E3E46',
          500: '#70707B',
          400: '#9A9AA3',
          300: '#C9C9D1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(16,16,20,.05), 0 1px 1px rgba(16,16,20,.03)',
        lift: '0 10px 30px -10px rgba(16,16,20,.18), 0 4px 10px -6px rgba(16,16,20,.10)',
        pop: '0 24px 60px -16px rgba(16,16,20,.30)',
        'glow-accent': '0 0 0 1px rgba(91,91,214,.35), 0 8px 24px -8px rgba(91,91,214,.45)',
      },
      borderRadius: {
        xl2: '1.125rem',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'fade-up': { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'translateY(0)' } },
        'scale-in': { from: { opacity: 0, transform: 'scale(.96)' }, to: { opacity: 1, transform: 'scale(1)' } },
        'slide-in': { from: { opacity: 0, transform: 'translateX(-12px)' }, to: { opacity: 1, transform: 'translateX(0)' } },
        'toast-in': { from: { opacity: 0, transform: 'translateY(12px) scale(.97)' }, to: { opacity: 1, transform: 'translateY(0) scale(1)' } },
        'grow-bar': { from: { transform: 'scaleX(0)' }, to: { transform: 'scaleX(1)' } },
        'draw-ring': { from: { 'stroke-dashoffset': 'var(--ring-c, 300)' }, to: { 'stroke-dashoffset': 'var(--ring-o, 0)' } },
        shimmer: { from: { 'background-position': '200% 0' }, to: { 'background-position': '-200% 0' } },
      },
      animation: {
        'fade-in': 'fade-in .35s ease both',
        'fade-up': 'fade-up .40s cubic-bezier(.16,1,.3,1) both',
        'scale-in': 'scale-in .22s cubic-bezier(.16,1,.3,1) both',
        'slide-in': 'slide-in .30s cubic-bezier(.16,1,.3,1) both',
        'toast-in': 'toast-in .28s cubic-bezier(.16,1,.3,1) both',
        'grow-bar': 'grow-bar .8s cubic-bezier(.16,1,.3,1) both',
        'draw-ring': 'draw-ring 1s cubic-bezier(.16,1,.3,1) both',
      },
    },
  },
  plugins: [],
}
