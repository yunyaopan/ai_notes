import { PAINTING_CONFIG } from "./config";
import type { BrightnessCategory } from "./schemas";

export function meanLuminance(luminance: number[]): number {
  if (!luminance.length) return 0;
  return luminance.reduce((sum, value) => sum + value, 0) / luminance.length;
}

export function classifyBrightness(luminance: number[]): BrightnessCategory {
  const mean = meanLuminance(luminance);
  if (mean < PAINTING_CONFIG.brightness.mediumMin) return "low";
  if (mean < PAINTING_CONFIG.brightness.highMin) return "medium";
  return "high";
}
