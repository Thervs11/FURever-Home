/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#FFA85D',
          coral: '#EB7347',
          peach: '#FEC89A',
          sand: '#FADFBB',
          cream: '#F5F5DC',
          deep: '#9A3412',
        },
        ink: '#1F2937',
        muted: '#4B5563',
        line: '#E5E7EB',
        surface: '#FAFAF7',
        success: '#15803D',
        danger: '#B91C1C',
        dark: {
          background: '#242321',
          card: '#302D2A',
          input: '#3B3530',
          border: '#51463F',
          primary: '#FFA85D',
          accent: '#EB7347',
          text: '#F5F0E8',
          muted: '#C6B8AA',
        },
      },
      fontFamily: {
        poppins: ['Poppins_400Regular'],
        'poppins-semibold': ['Poppins_600SemiBold'],
        'poppins-bold': ['Poppins_700Bold'],
      },
    },
  },
  plugins: [],
}

