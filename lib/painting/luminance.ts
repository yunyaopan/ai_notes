export function srgbChannelToLinear(channel: number): number {
  const srgb = Math.max(0, Math.min(255, channel)) / 255;
  return srgb <= 0.04045
    ? srgb / 12.92
    : ((srgb + 0.055) / 1.055) ** 2.4;
}

export function calculateLuminance(pixelsRgb: Uint8Array): number[] {
  const luminance = new Array<number>(pixelsRgb.length / 3);
  for (let i = 0, j = 0; i < pixelsRgb.length; i += 3, j += 1) {
    const r = srgbChannelToLinear(pixelsRgb[i]);
    const g = srgbChannelToLinear(pixelsRgb[i + 1]);
    const b = srgbChannelToLinear(pixelsRgb[i + 2]);
    luminance[j] = Math.max(0, Math.min(100, 100 * (0.2126 * r + 0.7152 * g + 0.0722 * b)));
  }
  return luminance;
}
