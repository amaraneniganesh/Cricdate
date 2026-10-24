/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bebas Neue"', '"Rajdhani"', 'sans-serif'],
        hud: ['"Rajdhani"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        hud: {
          bg: '#06060b',
          panel: '#0d0e17',
          panel2: '#12131f',
          red: '#ff2b4a',
          redDeep: '#a3001c',
          cyan: '#1fe0ff',
          gold: '#ffc23d',
          amber: '#ff8a1f',
          rose: '#ff5fa2',
          strong: '#f5f6ff',
          soft: '#c4c6d8',
          dim: '#7d8099',
        }
      }
    },
  },
  plugins: [],
}