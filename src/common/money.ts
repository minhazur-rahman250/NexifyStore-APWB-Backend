import type { ValueTransformer } from 'typeorm';

/** PostgreSQL returns exact decimals as text. */
export const decimal: ValueTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v == null ? v : Number(v)),
};

/** Adds prices in whole paisa, so 0.1 + 0.2 is never 0.30000000000000004. */
export const total = (lines: { price: number; quantity: number }[]) =>
  lines.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100;
