"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PaintingAnalysisResponse } from "@/lib/painting/schemas";
import { BUCKET_COLORS } from "@/lib/painting/bucket-colors";

const EXAMPLE_URL =
  "https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Vue_de_V%C3%A9theuil.jpg";
const GOOGLE_ARTS_EXAMPLE_URL =
  "https://artsandculture.google.com/asset/cliff-walk-at-pourville/UQGnY73r2uCqBg";

export function TonalAnalyzer() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<PaintingAnalysisResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function analyze(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    setResult(null);
    try {
      const response = await fetch("/api/painting-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "The artwork could not be analyzed.");
      }
      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The artwork could not be analyzed.");
    } finally {
      setLoading(false);
    }
  }

  function analyzeAnother() {
    setResult(null);
    setError("");
    setUrl("");
  }

  if (result) {
    const counts = result.histogram.counts;
    const maxCount = Math.max(...counts, 1);
    const originalImageUrl = result.original_image.source_url
      ? `/api/painting-image?url=${encodeURIComponent(result.original_image.source_url)}`
      : null;
    const brightnessRows = ["High Key", "Medium Key", "Low Key"];
    const rangeColumns = ["Short Tone", "Medium Tone", "Long Tone"];

    return (
      <div className="w-full max-w-7xl space-y-6">
        <div className="flex justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Painting Tonal Analyzer</h1>
            <p className="text-sm text-muted-foreground mt-1">Deterministic tonal analysis</p>
          </div>
          <Button type="button" variant="outline" onClick={analyzeAnother}>
            Analyze Another Artwork
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Artwork Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {result.artwork.title && <p className="text-lg font-semibold">{result.artwork.title}</p>}
            {result.artwork.artist && (
              <p className="text-sm text-muted-foreground">Artist: {result.artwork.artist}</p>
            )}
            {(result.artwork.attribution || result.artwork.license) && (
              <p className="text-sm text-muted-foreground">
                {[result.artwork.attribution, result.artwork.license].filter(Boolean).join(" · ")}
              </p>
            )}
            {result.original_image.source_url && (
              <a href={result.artwork.source_url} target="_blank" rel="noreferrer" className="text-sm underline">
                View source page
              </a>
            )}
            {originalImageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={originalImageUrl}
                alt={result.artwork.title || "Artwork"}
                className="w-full max-h-[520px] object-contain rounded-md border bg-white"
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Five-Bucket Tonal Map</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-3">
              <figure className="space-y-2">
                <figcaption className="text-sm font-medium">Five-bucket grayscale</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${result.grayscale_preview.data}`}
                  alt="Five-level grayscale preview"
                  className="w-full max-h-[520px] object-contain rounded-md border bg-white"
                />
              </figure>
              <figure className="space-y-2">
                <figcaption className="text-sm font-medium">Original artwork</figcaption>
                {originalImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={originalImageUrl}
                    alt={result.artwork.title || "Original artwork"}
                    className="w-full max-h-[520px] object-contain rounded-md border bg-white"
                  />
                ) : (
                  <div className="flex min-h-48 items-center justify-center rounded-md border text-sm text-muted-foreground">
                    Original image unavailable
                  </div>
                )}
              </figure>
              <figure className="space-y-2">
                <figcaption className="text-sm font-medium">Bucket color map</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`data:image/png;base64,${result.bucket_color_preview.data}`}
                  alt="Color map showing the location of each tonal bucket"
                  className="w-full max-h-[520px] object-contain rounded-md border bg-white"
                />
              </figure>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm" aria-label="Tonal bucket color legend">
              {BUCKET_COLORS.map(({ name, hex }, index) => (
                <li key={name} className="flex items-center gap-2">
                  <span
                    className="h-4 w-4 rounded-sm border border-black/10"
                    style={{ backgroundColor: hex }}
                    aria-hidden="true"
                  />
                  <span>Bucket {index + 1}: {name}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Brightness Histogram</CardTitle>
          </CardHeader>
          <CardContent>
            <div
              className="relative flex items-end gap-[2px] h-48 border-b border-l pl-1 pt-2"
              aria-label="Brightness histogram"
            >
              {counts.map((count, index) => (
                <div
                  key={index}
                  title={`${index}: ${count} pixels`}
                  className="flex-1 min-w-[2px] bg-foreground/70"
                  style={{ height: `${Math.max(count ? 2 : 0, (count / maxCount) * 100)}%` }}
                />
              ))}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1 right-0 grid grid-cols-5"
              >
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="border-r border-dashed border-muted-foreground/50" />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-5 text-center text-xs text-muted-foreground mt-2">
              {["0-20", "20-40", "40-60", "60-80", "80-100"].map((range) => (
                <span key={range}>{range}</span>
              ))}
            </div>
            <p className="text-center text-xs text-muted-foreground mt-1">Brightness</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nine-Category Tonal Classification</CardTitle>
            <p className="text-sm text-muted-foreground">Rows: brightness · Columns: tonal range</p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-center">
                <thead>
                  <tr>
                    <th className="p-2" />
                    {rangeColumns.map((range) => (
                      <th key={range} className="p-2 text-xs sm:text-sm font-medium">{range}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {brightnessRows.map((brightness, rowIndex) => (
                    <tr key={brightness}>
                      <th className="p-2 text-xs sm:text-sm font-medium">{brightness}</th>
                      {["Short Tone", "Medium Tone", "Long Tone"].map((range, columnIndex) => {
                        const brightnessKey = ["high", "medium", "low"][rowIndex];
                        const rangeKey = ["short", "medium", "long"][columnIndex];
                        const highlighted =
                          result.classification.brightness === brightnessKey &&
                          result.classification.tonal_range === rangeKey;
                        return (
                          <td
                            key={range}
                            className={`border p-3 sm:p-5 ${highlighted ? "bg-primary text-primary-foreground font-bold" : "bg-muted/30"}`}
                          >
                            {highlighted ? "Selected" : " "}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-center font-semibold">{result.classification.label}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="w-full max-w-3xl space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-2xl sm:text-4xl font-bold">Painting Tonal Analyzer</h1>
        <p className="text-muted-foreground">
          Analyze the brightness and tonal range of an artwork from Wikimedia Commons or Google Arts &amp; Culture.
        </p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={analyze} className="space-y-4">
            <label htmlFor="artwork-url" className="block text-sm font-medium">
              Enter a Wikimedia Commons or Google Arts &amp; Culture artwork URL
            </label>
            <Input
              id="artwork-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="Paste an artwork page URL"
              disabled={loading}
              required
              className="font-mono text-xs sm:text-sm"
            />
            <p className="text-xs text-muted-foreground break-all">
              <span className="block">Wikimedia Commons: {EXAMPLE_URL}</span>
              <span className="block">Google Arts &amp; Culture: {GOOGLE_ARTS_EXAMPLE_URL}</span>
            </p>
            {error && (
              <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </div>
            )}
            <Button type="submit" className="w-full sm:w-auto" disabled={loading}>
              {loading ? "Analyzing…" : "Analyze Artwork"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
