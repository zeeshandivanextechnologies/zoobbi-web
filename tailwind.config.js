/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Hanken Grotesk"', 'sans-serif'],
      },
      colors: {
        primary: '#0e373b',
        'primary-light': '#185d64',
        surface: '#f8fafb',
        'surface-container': '#edeef0',
        'surface-bright': '#ffffff',
        outline: '#e5e7eb',
        accentRed: '#e74c3c',
      },
      borderRadius: {
        'xl': '16px',
        '2xl': '24px',
        '6xl': '1.5rem',
        '8xl': '2rem',
      },
      boxShadow: {
        'soft': '0 4px 20px rgba(0, 0, 0, 0.05)',
        'softer': '0 2px 10px rgba(0, 0, 0, 0.03)',
      }
    },
  },
  plugins: [],
}
