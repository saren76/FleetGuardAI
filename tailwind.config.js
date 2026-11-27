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
        sans: ['"Barlow"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        display: ['"Barlow Condensed"', '"Arial Narrow"', 'Impact', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        fleet: {
          blue: '#FFB800',
          blueDark: '#E0A200',
          blueLight: '#FFC933',
          blueSoft: '#FFF6DB',
          bgLight: '#EDF2EE',
          bgDark: '#091113',
          cardLight: '#F7FAF7',
          cardDark: '#111D21',
          cardDarkElevated: '#172A2F',
          borderLight: '#BFCDC6',
          borderDark: '#25393F',
          neonGreen: '#5EE0A0',
          neonCyan: '#37D4C4',
          neonOrange: '#FF6A4D',
          neonRed: '#FF6A4D',
          neonYellow: '#FFB800',
        }
      },
      boxShadow: {
        'card-subtle': '0 2px 12px -2px rgba(42, 69, 64, 0.08), 0 1px 3px rgba(0, 0, 0, 0.04)',
        'card-dark': '0 4px 20px -2px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.06)',
        'glow-green': '0 0 20px -4px rgba(94, 224, 160, 0.4)',
        'glow-cyan': '0 0 20px -4px rgba(55, 212, 196, 0.4)',
        'glow-orange': '0 0 20px -4px rgba(255, 106, 77, 0.4)',
      }
    },
  },
  plugins: [],
};
