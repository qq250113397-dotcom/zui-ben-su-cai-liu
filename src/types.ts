export type Granularity = "low" | "medium" | "high";
export type Orientation = "landscape" | "portrait";
export type MediaType = "auto" | "video" | "image";
export type SourceMode = "auto" | "pexels" | "pixabay" | "demo";
export type Quality = "auto" | "4k" | "1080p" | "720p" | "light";

export interface FlowOptions {
  granularity: Granularity;
  orientation: Orientation;
  mediaType: MediaType;
  sourceMode: SourceMode;
  quality: Quality;
}

export interface MediaAsset {
  id: string;
  source: "demo" | "pexels" | "pixabay";
  type: "video" | "image";
  title: string;
  author: string;
  thumbnailUrl: string;
  downloadUrl: string;
  sourceUrl: string;
  width?: number;
  height?: number;
  duration?: number;
  license: string;
}

export interface Scene {
  id: number;
  text: string;
  summary: string;
  keywords: string[];
  query: string;
  shot: string;
  suggestedDuration: string;
  assets: MediaAsset[];
  selectedAssetId?: string;
}

export interface AnalyzeResponse {
  mode: "demo" | "live" | "mixed";
  aiMode: "workers-ai" | "rules";
  providerStatus: string[];
  scenes: Scene[];
  stats: {
    sceneCount: number;
    characterCount: number;
    assetCount: number;
  };
  notes: string[];
}
