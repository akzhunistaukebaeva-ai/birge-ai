/** @type {import('tailwindcss').Config} */
// Бірге AI дизайн токендері — барлық бетте осы мәндер ғана қолданылады.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0F2557', 950: '#081638', 900: '#0B1D47', 800: '#0F2557', 700: '#183374', 600: '#23449A' },
        brand: { DEFAULT: '#2F5BEA', 25: '#F7F9FF', 50: '#EEF3FF', 100: '#DCE6FF', 200: '#BCCEFF', 300: '#8EAAFB', 400: '#5C82F3', 500: '#3D69EE', 600: '#2F5BEA', 700: '#2347C7', 800: '#1E3BA0' },
        lavender: { DEFAULT: '#8B7CF6', 50: '#F4F2FF', 100: '#E9E5FF', 200: '#D5CEFE', 400: '#A497F9', 500: '#8B7CF6', 600: '#7262E8', 700: '#5B4BC9' },
        gold: { DEFAULT: '#E8B23A', 50: '#FFF8E6', 100: '#FDEDC2', 400: '#F0C460', 500: '#E8B23A', 600: '#C99218' },
        ink: { DEFAULT: '#0F1B33', 2: '#3B4763', 3: '#6B7690', 4: '#98A1B5' },
        line: { DEFAULT: '#E6EBF5', soft: '#EFF2F9' },
        page: '#F5F7FC',
        success: { DEFAULT: '#12A57C', 50: '#E8F8F2' },
        danger: { DEFAULT: '#E5484D', 50: '#FDEEEE' },
        accent: '#E8B23A',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['11px', '16px'],
        xs: ['12px', '17px'],
        sm: ['13.5px', '20px'],
        base: ['15px', '24px'],
        lg: ['17px', '26px'],
        xl: ['20px', '28px'],
        '2xl': ['24px', '31px'],
        '3xl': ['30px', '36px'],
      },
      borderRadius: { lg: '10px', xl: '12px', '2xl': '16px', '3xl': '22px' },
      boxShadow: {
        xs: '0 1px 2px rgba(15,37,87,.05)',
        card: '0 1px 2px rgba(15,37,87,.04), 0 4px 16px -6px rgba(15,37,87,.08)',
        lift: '0 2px 6px rgba(15,37,87,.06), 0 16px 36px -14px rgba(47,91,234,.28)',
        glow: '0 8px 24px -8px rgba(47,91,234,.55)',
        inset: 'inset 0 0 0 1px rgba(255,255,255,.08)',
      },
      backgroundImage: {
        'royal': 'linear-gradient(135deg,#2F5BEA 0%,#4E6CF2 55%,#8B7CF6 100%)',
        'night': 'linear-gradient(160deg,#081638 0%,#0F2557 55%,#1B3282 100%)',
        'gold': 'linear-gradient(135deg,#F6D07A,#E8B23A)',
      },
      keyframes: {
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
      },
      animation: { shimmer: 'shimmer 1.4s linear infinite' },
    },
  },
  plugins: [],
};
