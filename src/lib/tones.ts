import type { Tone } from './types';

/** Warna kotak ikon per nada (latar lembut + warna ikon + gradien untuk detail). */
export const toneStyle: Record<Tone, { bg: string; fg: string; gradient: string }> = {
  purple: { bg: 'rgba(168, 85, 247, 0.18)', fg: '#c084fc', gradient: 'linear-gradient(140deg, #6d28d9, #a855f7)' },
  green: { bg: 'rgba(34, 197, 94, 0.18)', fg: '#4ade80', gradient: 'linear-gradient(140deg, #15803d, #4ade80)' },
  blue: { bg: 'rgba(59, 130, 246, 0.18)', fg: '#60a5fa', gradient: 'linear-gradient(140deg, #1d4ed8, #60a5fa)' },
  amber: { bg: 'rgba(245, 158, 11, 0.18)', fg: '#fbbf24', gradient: 'linear-gradient(140deg, #b45309, #fbbf24)' },
  pink: { bg: 'rgba(239, 68, 68, 0.18)', fg: '#f87171', gradient: 'linear-gradient(140deg, #be123c, #f472b6)' },
  teal: { bg: 'rgba(20, 184, 166, 0.18)', fg: '#2dd4bf', gradient: 'linear-gradient(140deg, #0f766e, #2dd4bf)' }
};
