import { NextRequest, NextResponse } from "next/server";
import { retrievePainting, PaintingRetrievalError } from "@/lib/painting/image-retrieval";
import { loadPaintingImage, PaintingImageError } from "@/lib/painting/image-loader";
import { calculateLuminance } from "@/lib/painting/luminance";
import {
  createBucketColorPreview,
  createGrayscalePreview,
} from "@/lib/painting/grayscale-preview";
import { calculateHistogram } from "@/lib/painting/histogram";
import { classifyBrightness } from "@/lib/painting/brightness";
import { classifyTonalRange } from "@/lib/painting/tonal-range";
import { combineClassification } from "@/lib/painting/classifier";
import type { PaintingAnalysisResponse } from "@/lib/painting/schemas";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body || typeof body.url !== "string" || !body.url.trim()) {
      return NextResponse.json(
        { error: "Enter a Wikimedia Commons artwork URL." },
        { status: 400 },
      );
    }

    const retrieved = await retrievePainting(body.url.trim());
    const loaded = await loadPaintingImage(retrieved.buffer);
    const luminance = calculateLuminance(loaded.pixelsRgb);
    const grayscaleBuffer = await createGrayscalePreview(loaded.width, loaded.height, luminance);
    const bucketColorBuffer = await createBucketColorPreview(loaded.width, loaded.height, luminance);
    const histogram = calculateHistogram(luminance);
    const classification = combineClassification(
      classifyBrightness(luminance),
      classifyTonalRange(luminance),
    );

    const response: PaintingAnalysisResponse = {
      artwork: retrieved.metadata,
      original_image: {
        content_type: retrieved.metadata.content_type,
        source_url: retrieved.metadata.source_image_url,
      },
      grayscale_preview: {
        content_type: "image/png",
        data: grayscaleBuffer.toString("base64"),
      },
      bucket_color_preview: {
        content_type: "image/png",
        data: bucketColorBuffer.toString("base64"),
      },
      histogram,
      classification,
    };
    return NextResponse.json(response);
  } catch (error) {
    if (error instanceof PaintingRetrievalError || error instanceof PaintingImageError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof SyntaxError) {
      return NextResponse.json({ error: "The analysis request is invalid." }, { status: 400 });
    }
    console.error("Painting analysis error:", error);
    return NextResponse.json(
      { error: "The artwork could not be analyzed. Please try another image." },
      { status: 500 },
    );
  }
}
