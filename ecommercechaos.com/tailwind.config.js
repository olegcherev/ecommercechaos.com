/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#000000',
        cream: '#F5F0E6',
        chaos: '#E31C23',
        kraft: '#A67C52',
        kraftEdge: '#6B4A2E',
        browser: {
          red: '#FF5F57',
          yellow: '#FEBC2E',
          green: '#28C840',
        },
      },
      fontFamily: {
        display: ['var(--font-display)', 'Impact', 'sans-serif'],
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        cardboard: '6px 6px 0 0 #000000',
        'cardboard-sm': '3px 3px 0 0 #000000',
        'cardboard-hover': '8px 8px 0 0 #000000',
      },
      keyframes: {
        settle: {
          '0%': { transform: 'translateY(-12px) rotate(-1deg)', opacity: '0' },
          '100%': { transform: 'translateY(0) rotate(0deg)', opacity: '1' },
        },
        cursorNudge: {
          '0%, 100%': { transform: 'translate(0, 0)' },
          '50%': { transform: 'translate(4px, 6px)' },
        },
        shred: {
          '0%': { transform: 'scale(0.96)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
      animation: {
        settle: 'settle 0.7s ease-out both',
        'cursor-nudge': 'cursorNudge 2.4s ease-in-out infinite',
        shred: 'shred 0.55s ease-out both',
      },
    },
  },
  plugins: [],
};
