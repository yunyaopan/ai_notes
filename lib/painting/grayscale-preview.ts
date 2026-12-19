import sharp from "sharp";
import { BUCKET_COLORS } from "./bucket-colors";

export function brightnessBucket(brightness: number): number {
  const value = Math.max(0, Math.min(100, brightness));
  if (value < 20) return 0;
  if (value < 40) return 1;
  if (value < 60) return 2;
  if (value < 80) return 3;
  return 4;
}

export async function createGrayscalePreview(
  width: number,
  height: number,
  luminance: number[],
): Promise<Buffer> {
  const rgb = Buffer.alloc(width * height * 3);
  for (let i = 0; i < luminance.length; i += 1) {
    const bucket = brightnessBucket(luminance[i]);
    const gray = [0, 64, 128, 192, 255][bucket];
    rgb[i * 3] = gray;
    rgb[i * 3 + 1] = gray;
    rgb[i * 3 + 2] = gray;
  }
  return sharp(rgb, { raw: { width, height, channels: 3 } }).png().toBuffer();
}

export async function createBucketColorPreview(
  width: number,
  height: number,
  luminance: number[],
): Promise<Buffer> {
  const rgb = Buffer.alloc(width * height * 3);
  const palette = BUCKET_COLORS.map(({ hex }) => [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ]);
  for (let i = 0; i < luminance.length; i += 1) {
    const [red, green, blue] = palette[brightnessBucket(luminance[i])];
    rgb[i * 3] = red;
    rgb[i * 3 + 1] = green;
    rgb[i * 3 + 2] = blue;
  }
  return sharp(rgb, { raw: { width, height, channels: 3 } }).png().toBuffer();
}
