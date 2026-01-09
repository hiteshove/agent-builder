import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Primary Brand Colors
        primary: {
          50: '#E8F4FF',
          100: '#BFDDF9',
          200: '#7BC6F3',
          300: '#4DB5EC',
          400: '#26A4E6',
          500: '#0079E9', // Main primary
          600: '#0066CC',
          700: '#0054AA',
          800: '#004499',
          900: '#003577',
          DEFAULT: '#0079E9',
        },

        // Neutral Colors
        gray: {
          50: '#F7FAFC',
          100: '#EDF2F7',
          200: '#E2E8F0',
          300: '#CBD5E0',
          400: '#A0AEC0',
          500: '#718096',
          600: '#4A5568',
          700: '#2D3748',
          800: '#1A202C',
          900: '#171923',
          DEFAULT: '#718096',
        },

        // Background Colors
        background: {
          primary: '#FFFFFF',
          secondary: '#F8FAFC',
          tertiary: '#F1F5F9',
          dark: '#0F172A',
          darker: '#020617',
          DEFAULT: '#FFFFFF',
        },

        // Surface Colors
        surface: {
          primary: '#FFFFFF',
          secondary: '#F8FAFC',
          elevated: '#FFFFFF',
          dark: '#1E293B',
          darker: '#0F172A',
          DEFAULT: '#FFFFFF',
        },

        // Accent Colors
        accent: {
          purple: '#8B5CF6',
          orange: '#F59E0B',
          green: '#10B981',
          red: '#EF4444',
          blue: '#3B82F6',
        },

        // Status Colors
        success: {
          50: '#ECFDF5',
          500: '#10B981',
          600: '#059669',
          DEFAULT: '#10B981',
        },
        warning: {
          50: '#FFFBEB',
          500: '#F59E0B',
          600: '#D97706',
          DEFAULT: '#F59E0B',
        },
        error: {
          50: '#FEF2F2',
          500: '#EF4444',
          600: '#DC2626',
          DEFAULT: '#EF4444',
        },
        info: {
          50: '#EFF6FF',
          500: '#3B82F6',
          600: '#2563EB',
          DEFAULT: '#3B82F6',
        },
      },
      spacing: {
        'xs': '0.25rem',
        'sm': '0.5rem',
        'md': '1rem',
        'lg': '1.5rem',
        'xl': '2rem',
        '2xl': '3rem',
        '3xl': '4rem',
      },
      borderRadius: {
        'sm': '0.25rem',
        'md': '0.5rem',
        'lg': '0.75rem',
        'xl': '1rem',
      },
      boxShadow: {
        'sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'md': '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
        'lg': '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
        'xl': '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
      },
      transitionDuration: {
        'fast': '150ms',
        'normal': '300ms',
        'slow': '500ms',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
  ],
}

export default config
