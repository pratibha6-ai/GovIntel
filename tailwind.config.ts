import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        bg2: 'rgb(var(--bg2) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        surface2: 'rgb(var(--surface2) / <alpha-value>)',
        surface3: 'rgb(var(--surface3) / <alpha-value>)',
        line: 'rgb(var(--line) / <alpha-value>)',
        line2: 'rgb(var(--line2) / <alpha-value>)',
        fg: 'rgb(var(--fg) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        accent2: 'rgb(var(--accent2) / <alpha-value>)',
        violet: 'rgb(var(--violet) / <alpha-value>)',
        pink: 'rgb(var(--pink) / <alpha-value>)',
        good: 'rgb(var(--good) / <alpha-value>)',
        warn: 'rgb(var(--warn) / <alpha-value>)',
        bad: 'rgb(var(--bad) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      borderRadius: { xl: '0.85rem', '2xl': '1.15rem' },
      boxShadow: {
        // Layered elevation: a tight contact shadow plus a soft ambient one.
        e1: 'var(--e1)',
        e2: 'var(--e2)',
        e3: 'var(--e3)',
        panel: 'var(--e1)',
        inset: 'var(--inset-hi)',
      },
      backgroundImage: {
        'grad-accent': 'linear-gradient(135deg, rgb(var(--accent)) 0%, rgb(var(--accent2)) 100%)',
        'grad-violet': 'linear-gradient(135deg, rgb(var(--violet)) 0%, rgb(var(--pink)) 100%)',
        'grad-surface': 'linear-gradient(170deg, rgb(var(--surface2)) 0%, rgb(var(--surface)) 55%)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: { 'fade-up': 'fade-up .32s cubic-bezier(.22,.9,.28,1) both' },
      transitionTimingFunction: { spring: 'cubic-bezier(.22,.9,.28,1)' },
    },
  },
  plugins: [],
};
export default config;
