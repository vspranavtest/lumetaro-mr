/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#183D50',
        teal: 'rgb(var(--accent-rgb) / <alpha-value>)',
        softblue: 'rgb(var(--softbg-rgb) / <alpha-value>)',
        mutedgrey: '#5A6B75',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Tamil', 'system-ui', 'sans-serif'],
        tamil: ['Noto Sans Tamil', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
