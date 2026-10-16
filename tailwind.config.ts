import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Sezónní dýňová paleta pro web a dashboard.
        brand: {
          DEFAULT: '#f27a24',
          50: '#fff5eb',
          100: '#ffe8d1',
          200: '#ffd0a1',
          300: '#ffb66c',
          400: '#ff9b43',
          500: '#f27a24',
          600: '#d85b16',
          700: '#b44514',
          800: '#903818',
          900: '#762f18',
          950: '#40170c',
        },
        // Teplá lucerna-žlutá pro zvýraznění a upozornění.
        accent: {
          DEFAULT: '#ffd166',
          200: '#fff0b8',
          300: '#ffe08a',
          400: '#ffd166',
          500: '#edb348',
          600: '#c98d30',
        },
        // Červená — rukojeť katany
        blade: {
          DEFAULT: '#f43f5e',
          300: '#fda4af',
          400: '#fb7185',
          500: '#f43f5e',
        },
        // Uhlové pozadí s teplým, neutrálním podtónem.
        ink: {
          950: '#0c0d0f',
          900: '#111214',
          800: '#191a1c',
          700: '#242426',
          600: '#302f2d',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 60px -15px rgba(242, 122, 36, 0.38)',
        'glow-sm': '0 0 30px -10px rgba(242, 122, 36, 0.32)',
        'glow-amber': '0 0 40px -12px rgba(255, 209, 102, 0.34)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-14px)' },
        },
        'pulse-slow': {
          '0%, 100%': { opacity: '0.35' },
          '50%': { opacity: '0.7' },
        },
        // Mrkání kočičích očí (dlouhá pauza, rychlé mrknutí)
        'cat-blink': {
          '0%, 92%, 100%': { transform: 'scaleY(1)' },
          '95%, 97%': { transform: 'scaleY(0.08)' },
        },
        // Švihání ocasem
        'tail-swish': {
          '0%, 100%': { transform: 'rotate(-8deg)' },
          '50%': { transform: 'rotate(14deg)' },
        },
        // Cuknutí ouškem
        'ear-twitch': {
          '0%, 90%, 100%': { transform: 'rotate(0deg)' },
          '93%, 97%': { transform: 'rotate(-9deg)' },
        },
        // Vykouknutí kočky zpoza hrany
        'cat-peek': {
          '0%': { transform: 'translateY(105%)' },
          '100%': { transform: 'translateY(12%)' },
        },
        wiggle: {
          '0%, 100%': { transform: 'rotate(-2deg)' },
          '50%': { transform: 'rotate(2deg)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse-slow 8s ease-in-out infinite',
        'cat-blink': 'cat-blink 5.5s ease-in-out infinite',
        'tail-swish': 'tail-swish 3.2s ease-in-out infinite',
        'ear-twitch': 'ear-twitch 7s ease-in-out infinite',
        wiggle: 'wiggle 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
