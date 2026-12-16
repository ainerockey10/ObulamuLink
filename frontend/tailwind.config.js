/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#087F8C',
          deep: '#075B63',
        },
        care: {
          green: '#15966A',
        },
        mint: '#E8F5F1',
        amber: '#F2B544',
        emergency: '#C93636',
        canvas: '#F5F8FA',
        surface: '#FFFFFF',
        ink: '#172B36',
        muted: '#61727D',
        line: '#DCE5E9',
      },
      fontFamily: {
        sans: ['Inter', 'Roboto', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        editorial: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,43,54,0.04), 0 4px 16px rgba(23,43,54,0.06)',
      },
      borderRadius: {
        xl: '14px',
      },
    },
  },
  plugins: [],
};
