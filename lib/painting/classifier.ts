import type { BrightnessCategory, TonalRangeCategory } from "./schemas";

export interface Classification {
  brightness: BrightnessCategory;
  tonal_range: TonalRangeCategory;
  label: string;
}

export function combineClassification(
  brightness: BrightnessCategory,
  tonalRange: TonalRangeCategory,
): Classification {
  const brightnessLabel = brightness[0].toUpperCase() + brightness.slice(1);
  const tonalLabel = tonalRange[0].toUpperCase() + tonalRange.slice(1);
  return {
    brightness,
    tonal_range: tonalRange,
    label: `${brightnessLabel} Key / ${tonalLabel} Tone`,
  };
}
