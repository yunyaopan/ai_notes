import sharp from "sharp";
import { PAINTING_CONFIG } from "./config";

export interface LoadedImage {
  width: number;
  height: number;
  channels: 3;
  pixels: Buffer;
  pixelsRgb: Uint8Array;
}

export class PaintingImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaintingImageError";
  }
}

export async function loadPaintingImage(buffer: Buffer): Promise<LoadedImage> {
  try {
    let image = sharp(buffer, { animated: false }).flatten({ background: "#ffffff" }).toColourspace("srgb");
    const metadata = await image.metadata();
    if (!metadata.width || !metadata.height) {
      throw new PaintingImageError("The image has invalid dimensions.");
    }
    if (metadata.width * metadata.height > PAINTING_CONFIG.maxDecodedPixels) {
      image = image.resize({
        width: PAINTING_CONFIG.maxWorkingWidth,
        height: PAINTING_CONFIG.maxWorkingHeight,
        fit: "inside",
        withoutEnlargement: false,
      });
    }

    const { data, info } = await image
      .resize({
        width: PAINTING_CONFIG.maxWorkingWidth,
        height: PAINTING_CONFIG.maxWorkingHeight,
        fit: "inside",
        withoutEnlargement: true,
      })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    if (!info.width || !info.height || info.channels !== 3) {
      throw new PaintingImageError("The image could not be converted to RGB pixels.");
    }
    if (info.width * info.height > PAINTING_CONFIG.maxDecodedPixels) {
      throw new PaintingImageError("The image exceeds the supported pixel limit.");
    }

    return {
      width: info.width,
      height: info.height,
      channels: 3,
      pixels: data,
      pixelsRgb: new Uint8Array(data),
    };
  } catch (error) {
    if (error instanceof PaintingImageError) throw error;
    throw new PaintingImageError("The downloaded file is not a readable image.");
  }
}
