import { NextRequest, NextResponse } from "next/server";
import {
  PaintingRetrievalError,
  retrievePaintingImage,
} from "@/lib/painting/image-retrieval";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const imageUrl = request.nextUrl.searchParams.get("url");
  if (!imageUrl) {
    return NextResponse.json({ error: "An artwork image URL is required." }, { status: 400 });
  }

  try {
    const image = await retrievePaintingImage(imageUrl);
    return new Response(new Uint8Array(image.buffer), {
      headers: {
        "Content-Type": image.contentType || "application/octet-stream",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof PaintingRetrievalError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    console.error("Painting image proxy error:", error);
    return NextResponse.json(
      { error: "The artwork image could not be loaded." },
      { status: 502 },
    );
  }
}
