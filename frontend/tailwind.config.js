/** @type {import('tailwindcss').Config} */
// Typography follows Material Design 3 exactly:
// https://m3.material.io/styles/typography/type-scale-tokens
// Roboto is the default M3 typeface for both the brand and plain roles.
// The 15 baseline styles are defined below with M3's exact size, line height,
// tracking and weight. Emphasized styles use the same sizes with font-bold.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#087F8C', deep: '#075B63' },
        care: { green: '#15966A' },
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
        sans: ['Roboto', 'Arial', 'sans-serif'],
        display: ['Roboto', 'Arial', 'sans-serif'],
        plain: ['Roboto', 'Arial', 'sans-serif'],
        editorial: ['Roboto', 'Arial', 'sans-serif'],
      },
      fontSize: {
        'display-lg': ['57px', { lineHeight: '64px', letterSpacing: '-0.25px', fontWeight: '400' }],
        'display-md': ['45px', { lineHeight: '52px', letterSpacing: '0', fontWeight: '400' }],
        'display-sm': ['36px', { lineHeight: '44px', letterSpacing: '0', fontWeight: '400' }],
        'headline-lg': ['32px', { lineHeight: '40px', letterSpacing: '0', fontWeight: '400' }],
        'headline-md': ['28px', { lineHeight: '36px', letterSpacing: '0', fontWeight: '400' }],
        'headline-sm': ['24px', { lineHeight: '32px', letterSpacing: '0', fontWeight: '400' }],
        'title-lg': ['22px', { lineHeight: '28px', letterSpacing: '0', fontWeight: '400' }],
        'title-md': ['16px', { lineHeight: '24px', letterSpacing: '0.15px', fontWeight: '500' }],
        'title-sm': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'body-lg': ['16px', { lineHeight: '24px', letterSpacing: '0.5px', fontWeight: '400' }],
        'body-md': ['14px', { lineHeight: '20px', letterSpacing: '0.25px', fontWeight: '400' }],
        'body-sm': ['12px', { lineHeight: '16px', letterSpacing: '0.4px', fontWeight: '400' }],
        'label-lg': ['14px', { lineHeight: '20px', letterSpacing: '0.1px', fontWeight: '500' }],
        'label-md': ['12px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '500' }],
        'label-sm': ['11px', { lineHeight: '16px', letterSpacing: '0.5px', fontWeight: '500' }],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23,43,54,0.04), 0 4px 16px rgba(23,43,54,0.06)',
      },
      borderRadius: { xl: '14px' },
    },
  },
  plugins: [],
};
