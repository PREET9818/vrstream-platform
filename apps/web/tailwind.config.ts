import type { Config } from 'tailwindcss';
const config: Config = {
  darkMode: ['class'],
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { vr: { primary: '#6B21A8', secondary: '#7C3AED', accent: '#A78BFA', neon: '#00F5FF' }, surface: { 0: '#09090B', 1: '#18181B', 2: '#27272A', 3: '#3F3F46' } },
      fontFamily: { display: ['Orbitron', 'sans-serif'], body: ['DM Sans', 'sans-serif'], mono: ['JetBrains Mono', 'monospace'] },
      boxShadow: { 'vr-glow': '0 0 20px rgba(124,58,237,0.5)', 'vr-glow-sm': '0 0 10px rgba(124,58,237,0.3)', 'neon-glow': '0 0 20px rgba(0,245,255,0.4)' },
      animation: { 'pulse-glow': 'pulse-glow 2s ease-in-out infinite', float: 'float 6s ease-in-out infinite', shimmer: 'shimmer 2s linear infinite' },
      keyframes: { 'pulse-glow': { '0%,100%': { boxShadow: '0 0 10px rgba(124,58,237,0.3)' }, '50%': { boxShadow: '0 0 30px rgba(124,58,237,0.8)' } }, float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } }, shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } } },
      backgroundImage: { 'shimmer-gradient': 'linear-gradient(90deg, transparent, rgba(167,139,250,0.1), transparent)' },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
export default config;
