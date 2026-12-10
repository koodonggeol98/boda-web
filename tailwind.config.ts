import type { Config } from 'tailwindcss';

/**
 * BODA 디자인 토큰 — 에르메스 오렌지 럭셔리 에디션
 * 색상은 globals.css 의 RGB 변수를 참조해 라이트/다크 모드를 함께 지원합니다.
 */
const config: Config = {
  darkMode: 'media',
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cream: 'rgb(var(--cream) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--surface) / <alpha-value>)',
          2: 'rgb(var(--surface-2) / <alpha-value>)'
        },
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          2: 'rgb(var(--ink-2) / <alpha-value>)',
          3: 'rgb(var(--ink-3) / <alpha-value>)'
        },
        espresso: 'rgb(var(--ink) / <alpha-value>)',
        orange: {
          DEFAULT: 'rgb(var(--orange) / <alpha-value>)',
          deep: 'rgb(var(--orange-deep) / <alpha-value>)'
        },
        gold: 'rgb(var(--gold) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        ok: 'rgb(var(--ok) / <alpha-value>)',
        warn: 'rgb(var(--warn) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)'
      },
      // 색상 불투명도 수정자(gold/35, ink/12 등)를 임의 값으로도 쓸 수 있게 0~100 전체를 등록
      opacity: Object.fromEntries(
        Array.from({ length: 101 }, (_, i) => [String(i), String(i / 100)])
      ) as Record<string, string>,
      fontFamily: {
        display: ['var(--font-bodoni)', 'Bodoni Moda', 'Georgia', 'serif'],
        sans: ['Pretendard Variable', 'Pretendard', 'var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace']
      },
      backgroundImage: {
        lux: 'linear-gradient(145deg, #E35D12 0%, #B84407 100%)',
        'lux-soft': 'linear-gradient(160deg, rgba(227,93,18,0.14) 0%, rgba(182,139,64,0.10) 100%)',
        noir: 'linear-gradient(150deg, #2A1D17 0%, #17100C 100%)'
      },
      boxShadow: {
        lux: '0 6px 22px rgba(35, 25, 20, 0.06)',
        lift: '0 18px 44px rgba(35, 25, 20, 0.14)',
        glow: '0 12px 30px rgba(227, 93, 18, 0.24)'
      },
      keyframes: {
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' }
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' }
        }
      },
      animation: {
        'fade-up': 'fadeUp 0.45s ease-out both',
        'pulse-soft': 'pulseSoft 1.8s ease-in-out infinite'
      }
    }
  },
  plugins: []
};

export default config;
