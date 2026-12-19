import { PAINTING_CONFIG } from "./config";
import type { TonalRangeCategory } from "./schemas";

export function percentile(values: number[], percentileValue: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * percentileValue;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

export function classifyTonalRange(luminance: number[]): TonalRangeCategory {
  const range = percentile(luminance, 0.9) - percentile(luminance, 0.1);
  if (range < PAINTING_CONFIG.tonalRange.mediumMin) return "short";
  if (range < PAINTING_CONFIG.tonalRange.longMin) return "medium";
  return "long";
}
