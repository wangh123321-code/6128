/** @type {import('tailwindcss').Config} */

export default {
  content: ['index.html', 'src/**/*.{vue,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'natatorium': {
          50:'#EFF6FF', 100:'#DBEAFE', 200:'#BFDBFE', 300:'#93C5FD',
          400:'#60A5FA', 500:'#3B82F6', 600:'#2563EB', 700:'#1D4ED8',
          800:'#1E40AF', 900:'#1E3A8A', 950:'#0A1628'
        },
        'system': {
          water: '#3B82F6', temp: '#EF4444', disinfect: '#A855F7', light: '#EAB308', alert: '#DC2626'
        }
      },
      fontFamily: {
        sans: ['"Noto Sans SC"','system-ui','sans-serif'],
        display: ['Rajdhani','sans-serif'],
        mono: ['"JetBrains Mono"','monospace']
      },
      boxShadow: {
        'glow-blue': '0 0 20px rgba(59,130,246,0.5)',
        'glow-red': '0 0 20px rgba(239,68,68,0.5)',
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4,0,0.6,1) infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        }
      }
    },
  },
  plugins: [],
};
