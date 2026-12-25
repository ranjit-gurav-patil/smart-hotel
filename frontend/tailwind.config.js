/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: {
          50: '#FFFDF9',
          100: '#F8F4EC',
          200: '#EFE8DB',
          300: '#E2D6C1',
        },
        charcoal: {
          700: '#44403C',
          800: '#272320',
          900: '#181512',
          950: '#0E0C0A',
        },
        saffron: {
          50: '#FFF6ED',
          100: '#FFEAD5',
          200: '#FED2AA',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
        },
        sage: {
          50: '#F0FDF5',
          100: '#DCFCE8',
          600: '#16A34A',
          700: '#15803D',
          800: '#166534',
        },
      },
      fontFamily: {
        display: ['"Sora"', 'system-ui', 'sans-serif'],
        poster: ['"Oswald"', '"Sora"', 'system-ui', 'sans-serif'],
        foodposter: ['"Anton"', '"Oswald"', 'system-ui', 'sans-serif'],
        script: ['"Yellowtail"', '"Satisfy"', 'cursive'],
        serif: ['"Sora"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 4px 20px -4px rgba(24, 21, 18, 0.08), 0 1px 0 0 rgba(255, 255, 255, 0.9) inset',
        elevated: '0 24px 55px -16px rgba(24, 21, 18, 0.2), 0 8px 20px -10px rgba(24, 21, 18, 0.1)',
        '3d': '0 14px 0 -8px rgba(24, 21, 18, 0.06), 0 22px 44px -14px rgba(24, 21, 18, 0.18), inset 0 1.5px 0 rgba(255,255,255,0.95)',
        '3d-dark': '0 18px 0 -10px rgba(0, 0, 0, 0.45), 0 30px 60px -18px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255,255,255,0.14)',
        '3d-orange': '0 6px 0 0 #B53D06, 0 16px 32px -8px rgba(234, 88, 12, 0.52), inset 0 1px 0 rgba(255,255,255,0.35)',
        '3d-btn-dark': '0 6px 0 0 #070605, 0 16px 32px -10px rgba(14, 12, 10, 0.45), inset 0 1px 0 rgba(255,255,255,0.18)',
        glow: '0 12px 32px -8px rgba(234, 88, 12, 0.48)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translate3d(0, 0px, 0)' },
          '50%': { transform: 'translate3d(0, -11px, 0)' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translate3d(0, 0px, 0) rotate(0deg)' },
          '50%': { transform: 'translate3d(0, -14px, 0) rotate(1.5deg)' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        orbPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.55' },
          '50%': { transform: 'scale(1.12)', opacity: '0.8' },
        },
      },
      animation: {
        float: 'float 4.8s ease-in-out infinite',
        'float-slow': 'floatSlow 6.5s ease-in-out infinite',
        'spin-slow': 'spinSlow 28s linear infinite',
        'orb-pulse': 'orbPulse 7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
