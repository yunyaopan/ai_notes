export function calculateHistogram(luminance: number[]): { bin_edges: number[]; counts: number[] } {
  const counts = new Array<number>(100).fill(0);
  for (const value of luminance) {
    const brightness = Math.max(0, Math.min(100, value));
    const bin = brightness >= 100 ? 99 : Math.floor(brightness);
    counts[bin] += 1;
  }
  const binEdges = Array.from({ length: 101 }, (_, index) => index);
  return { bin_edges: binEdges, counts };
}
