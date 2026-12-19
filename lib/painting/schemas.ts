export type BrightnessCategory = "low" | "medium" | "high";
export type TonalRangeCategory = "short" | "medium" | "long";

export interface ArtworkMetadata {
  title: string | null;
  artist: string | null;
  source_url: string;
  source_image_url: string | null;
  attribution: string | null;
  license: string | null;
  content_type: string | null;
  width: number | null;
  height: number | null;
}

export interface PaintingAnalysisResponse {
  artwork: ArtworkMetadata;
  original_image: {
    content_type: string | null;
    source_url: string | null;
  };
  grayscale_preview: {
    content_type: "image/png";
    data: string;
  };
  bucket_color_preview: {
    content_type: "image/png";
    data: string;
  };
  histogram: {
    bin_edges: number[];
    counts: number[];
  };
  classification: {
    brightness: BrightnessCategory;
    tonal_range: TonalRangeCategory;
    label: string;
  };
}
