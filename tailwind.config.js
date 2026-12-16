/** @type {import('tailwindcss').Config} */
// The attlarp.gr ground (black with a red cast) and its two lights. Amber: the floodlit Acropolis, the real world
// (where, when, how much). Neon red: the glow in the dioramas, the fiction (the Keeper's letter).
export default {
  content: ['./index.html', './src/**/*.{vue,js}'],
  theme: {
    extend: {
      colors: {
        night: '#0e0809',
        panel: '#1a1012',
        line: '#35201f',
        lamp: '#e2a54a',
        'lamp-dark': '#a97722',
        velvet: '#d1243a',
        ink: '#ece5d8',
        dim: '#a08f8c',
      },
      fontFamily: {
        sans: ['Be Vietnam Pro', 'system-ui', 'sans-serif'],
        letter: ['Noto Serif', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
