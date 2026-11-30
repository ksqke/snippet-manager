import type { Config } from 'tailwindcss'

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F7F7F8',
        surface: '#FFFFFF',
        ink: {
          DEFAULT: '#18181B',
          muted: '#52525B',
          subtle: '#71717A',
          faint: '#A1A1AA',
          ghost: '#D4D4D8',
        },
        line: {
          DEFAULT: '#E7E7EA',
          input: '#D6D9E2',
          soft: '#F1F1F3',
        },
        brand: {
          DEFAULT: '#6366F1',
          hover: '#4F52E8',
          soft: 'rgba(99, 102, 241, 0.10)',
        },
        code: {
          bg: '#0B0B10',
          panel: '#141419',
          sub: '#101015',
          line: 'rgba(255, 255, 255, 0.08)',
          ink: '#D4D4D8',
          muted: '#8A8A93',
          ghost: '#55555F',
        },
        danger: {
          DEFAULT: '#B91C1C',
          soft: '#FEF2F2',
        },
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'sans-serif',
        ],
        mono: [
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'Monaco',
          'Consolas',
          'Liberation Mono',
          'monospace',
        ],
      },
      boxShadow: {
        card: '0 1px 2px rgba(24, 24, 27, 0.04), 0 8px 24px rgba(24, 24, 27, 0.04)',
        'card-hover':
          '0 2px 4px rgba(24, 24, 27, 0.06), 0 16px 32px rgba(24, 24, 27, 0.08)',
        popover: '0 12px 32px rgba(24, 24, 27, 0.14)',
        editor: '0 16px 40px rgba(9, 9, 11, 0.18)',
      },
      keyframes: {
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px) scale(0.98)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'toast-in': 'toast-in 180ms ease-out',
        'fade-in': 'fade-in 150ms ease-out',
      },
    },
  },
  plugins: [],
} satisfies Config
