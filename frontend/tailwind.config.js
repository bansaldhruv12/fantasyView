/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'ipl-navy': '#0a0e1a',
        'ipl-card': '#111827',
        'ipl-elevated': '#1a2235',
        'ipl-gold': '#f0a500',
        'ipl-gold-light': '#ffc840',
        'ipl-blue': '#1a9fe0',
        'ipl-border': '#1e2d47',
      },
      fontFamily: {
        sans: ['Roboto', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
