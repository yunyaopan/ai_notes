import { PAINTING_CONFIG } from "./config";
import type { ArtworkMetadata } from "./schemas";

export class PaintingRetrievalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PaintingRetrievalError";
  }
}

export function validateCommonsFileUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new PaintingRetrievalError("Enter a valid Wikimedia Commons file-page URL.");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname.toLowerCase() !== "commons.wikimedia.org" ||
    !url.pathname.startsWith("/wiki/File:")
  ) {
    throw new PaintingRetrievalError(
      "Use a Wikimedia Commons file-page URL beginning with https://commons.wikimedia.org/wiki/File:",
    );
  }
  return url;
}

function validateGoogleArtsUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new PaintingRetrievalError("Enter a valid supported artwork URL.");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname.toLowerCase() !== "artsandculture.google.com" ||
    !/^\/asset\/[^/]+\/[^/]+\/?$/.test(url.pathname)
  ) {
    throw new PaintingRetrievalError(
      "Use a Google Arts & Culture artwork link in the format https://artsandculture.google.com/asset/...",
    );
  }
  return url;
}

async function readLimitedBody(response: Response, maxBytes: number, errorMessage: string): Promise<Buffer> {
  if (!response.body) {
    throw new PaintingRetrievalError(errorMessage);
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      await reader.cancel();
      throw new PaintingRetrievalError(errorMessage);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)), totalBytes);
}

async function downloadImage(imageUrl: string, userAgent: string): Promise<{ buffer: Buffer; contentType: string | null }> {
  const imageResponse = await fetch(imageUrl, {
    headers: { "User-Agent": userAgent },
    signal: AbortSignal.timeout(PAINTING_CONFIG.requestTimeoutMs),
    redirect: "error",
  });
  if (!imageResponse.ok) {
    throw new PaintingRetrievalError("The artwork image could not be downloaded.");
  }

  const contentLength = Number(imageResponse.headers.get("content-length") || 0);
  if (contentLength > PAINTING_CONFIG.maxDownloadBytes) {
    throw new PaintingRetrievalError("The artwork image is too large to process.");
  }
  const contentType = imageResponse.headers.get("content-type")?.split(";")[0] || null;
  if (contentType && !contentType.startsWith("image/")) {
    throw new PaintingRetrievalError("The resolved artwork file is not an image.");
  }

  const buffer = await readLimitedBody(
    imageResponse,
    PAINTING_CONFIG.maxDownloadBytes,
    "The artwork image is empty or exceeds the processing limit.",
  );
  if (buffer.byteLength === 0) {
    throw new PaintingRetrievalError("The artwork image is empty or exceeds the processing limit.");
  }
  return { buffer, contentType };
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function tagAttribute(tag: string, name: string): string | null {
  const match = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  const value = match?.[1] ?? match?.[2] ?? match?.[3];
  return value ? decodeHtmlEntities(value) : null;
}

function extractGoogleMetadata(html: string): {
  title: string | null;
  artist: string | null;
  imageUrl: string | null;
  width: number | null;
  height: number | null;
} {
  let title: string | null = null;
  let artist: string | null = null;
  let imageUrl: string | null = null;
  let width: number | null = null;
  let height: number | null = null;

  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    if (tagAttribute(tag, "property") === "og:title") {
      title = tagAttribute(tag, "content");
    } else if (tagAttribute(tag, "property") === "og:image") {
      imageUrl = tagAttribute(tag, "content");
    }
  }

  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(match[1]) as unknown;
      const entries = Array.isArray(parsed) ? parsed : [parsed];
      const creativeWork = entries.find(
        (entry): entry is Record<string, unknown> =>
          typeof entry === "object" &&
          entry !== null &&
          String((entry as Record<string, unknown>)["@type"]).includes("CreativeWork"),
      );
      if (!creativeWork) continue;

      const name = typeof creativeWork.name === "string" ? creativeWork.name : null;
      const author = typeof creativeWork.author === "string"
        ? creativeWork.author
        : typeof creativeWork.author === "object" && creativeWork.author !== null &&
          typeof (creativeWork.author as Record<string, unknown>).name === "string"
          ? (creativeWork.author as Record<string, string>).name
          : null;
      if (name) {
        title = author && name.endsWith(` - ${author}`)
          ? name.slice(0, -(` - ${author}`).length)
          : name;
      }
      if (author) artist = author;
      const image = creativeWork.image;
      if (typeof image === "object" && image !== null) {
        const imageObject = image as Record<string, unknown>;
        if (typeof imageObject.contentUrl === "string") imageUrl ||= imageObject.contentUrl;
        if (typeof imageObject.width === "number") width = imageObject.width;
        if (typeof imageObject.height === "number") height = imageObject.height;
      }
      break;
    } catch {
      // Fall back to the page's Open Graph metadata when structured metadata is invalid.
    }
  }

  return { title, artist, imageUrl, width, height };
}

function textValue(metadata: Record<string, { value?: string } | undefined>, key: string): string | null {
  const value = metadata[key]?.value?.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();
  return value || null;
}

export interface RetrievedPainting {
  buffer: Buffer;
  metadata: ArtworkMetadata;
}

export async function retrievePainting(input: string): Promise<RetrievedPainting> {
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(input);
  } catch {
    throw new PaintingRetrievalError("Enter a valid Wikimedia Commons or Google Arts & Culture artwork URL.");
  }

  if (parsedUrl.hostname.toLowerCase() === "artsandculture.google.com") {
    return retrieveGoogleArtsPainting(input);
  }
  return retrieveCommonsPainting(input);
}

async function retrieveGoogleArtsPainting(input: string): Promise<RetrievedPainting> {
  const sourceUrl = validateGoogleArtsUrl(input);
  const pageResponse = await fetch(sourceUrl, {
    headers: { "User-Agent": "MindSort Painting Tonal Analyzer/1.0" },
    signal: AbortSignal.timeout(PAINTING_CONFIG.requestTimeoutMs),
  });
  if (!pageResponse.ok || new URL(pageResponse.url).hostname !== "artsandculture.google.com") {
    throw new PaintingRetrievalError("The Google Arts & Culture artwork page could not be reached.");
  }

  const html = (await readLimitedBody(
    pageResponse,
    2 * 1024 * 1024,
    "The Google Arts & Culture artwork page is too large to process.",
  )).toString("utf8");
  const extracted = extractGoogleMetadata(html);
  if (!extracted.imageUrl) {
    throw new PaintingRetrievalError("No accessible artwork image was found on this Google Arts & Culture page.");
  }

  let imageUrl: URL;
  try {
    imageUrl = new URL(extracted.imageUrl, sourceUrl);
  } catch {
    throw new PaintingRetrievalError("The artwork image URL on this page is invalid.");
  }
  if (imageUrl.protocol !== "https:" || !/^lh\d+\.googleusercontent\.com$/.test(imageUrl.hostname)) {
    throw new PaintingRetrievalError("The artwork image is hosted on an unsupported image domain.");
  }

  const image = await downloadImage(imageUrl.toString(), "MindSort Painting Tonal Analyzer/1.0");
  return {
    buffer: image.buffer,
    metadata: {
      title: extracted.title,
      artist: extracted.artist,
      source_url: sourceUrl.toString(),
      source_image_url: imageUrl.toString(),
      attribution: null,
      license: null,
      content_type: image.contentType,
      width: extracted.width,
      height: extracted.height,
    },
  };
}

export async function retrievePaintingImage(
  input: string,
): Promise<{ buffer: Buffer; contentType: string | null }> {
  let imageUrl: URL;
  try {
    imageUrl = new URL(input);
  } catch {
    throw new PaintingRetrievalError("The artwork image URL is invalid.");
  }
  const supportedHost =
    imageUrl.hostname === "upload.wikimedia.org" ||
    /^lh\d+\.googleusercontent\.com$/.test(imageUrl.hostname);
  if (imageUrl.protocol !== "https:" || !supportedHost) {
    throw new PaintingRetrievalError("The artwork image source is not supported.");
  }
  return downloadImage(imageUrl.toString(), "MindSort Painting Tonal Analyzer/1.0");
}

async function retrieveCommonsPainting(input: string): Promise<RetrievedPainting> {
  const sourceUrl = validateCommonsFileUrl(input);
  const title = decodeURIComponent(sourceUrl.pathname.slice("/wiki/".length));
  const apiUrl = new URL("https://commons.wikimedia.org/w/api.php");
  apiUrl.search = new URLSearchParams({
    action: "query",
    titles: title,
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    format: "json",
    formatversion: "2",
  }).toString();

  const apiResponse = await fetch(apiUrl, {
    headers: { "User-Agent": "MindSort Painting Tonal Analyzer/1.0" },
    signal: AbortSignal.timeout(PAINTING_CONFIG.requestTimeoutMs),
  });
  if (!apiResponse.ok) {
    throw new PaintingRetrievalError("Wikimedia Commons could not be reached. Please try again.");
  }

  const data = await apiResponse.json() as {
    query?: { pages?: Array<{ title?: string; imageinfo?: Array<Record<string, unknown>> }> };
  };
  const page = data.query?.pages?.[0];
  const info = page?.imageinfo?.[0];
  const sourceImageUrl = typeof info?.url === "string" ? info.url : null;
  if (!sourceImageUrl) {
    throw new PaintingRetrievalError("This Commons page could not be resolved to an accessible artwork image.");
  }

  const extmetadata = (info?.extmetadata ?? {}) as Record<string, { value?: string } | undefined>;
  const titleName = textValue(extmetadata, "ObjectName");
  const artist = textValue(extmetadata, "Artist");
  const attribution = textValue(extmetadata, "Credit");
  const license = textValue(extmetadata, "LicenseShortName");
  const fileName = title.replace(/^File:/, "").replace(/_/g, " ");

  const image = await downloadImage(sourceImageUrl, "MindSort Painting Tonal Analyzer/1.0");

  return {
    buffer: image.buffer,
    metadata: {
      title: titleName || fileName || null,
      artist,
      source_url: sourceUrl.toString(),
      source_image_url: sourceImageUrl,
      attribution,
      license,
      content_type: image.contentType,
      width: typeof info?.width === "number" ? info.width : null,
      height: typeof info?.height === "number" ? info.height : null,
    },
  };
}
