/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      colors: {
        cf: {
          bg: 'var(--cf-bg)',
          surface: 'var(--cf-surface)',
          elevated: 'var(--cf-elevated)',
          text: 'var(--cf-text)',
          muted: 'var(--cf-muted)',
          border: 'var(--cf-border)',
          'border-strong': 'var(--cf-border-strong)',
          accent: 'var(--cf-accent)',
          'accent-hover': 'var(--cf-accent-hover)',
          'accent-soft': 'var(--cf-accent-soft)',
        },
      },
      boxShadow: {
        'cf-sm': '0 1px 2px 0 rgb(0 0 0 / 0.04)',
        'cf-md': '0 4px 16px -2px rgb(0 0 0 / 0.06), 0 2px 6px -2px rgb(0 0 0 / 0.04)',
      },
    },
  },
  plugins: [],
};
