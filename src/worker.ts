import {
  analyzeScriptLocally,
  defaultOptions,
  sampleAssetsForQuery,
  splitScript
} from "./shared";
import type { AnalyzeResponse, FlowOptions, MediaAsset, Scene } from "./types";

interface Env {
  ASSETS: Fetcher;
  AI: Ai;
  AI_MODEL?: string;
  PEXELS_API_KEY?: string;
  PIXABAY_API_KEY?: string;
}

const jsonHeaders = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type"
};

const allowedProxyHosts = new Set([
  "images.unsplash.com",
  "images.pexels.com",
  "videos.pexels.com",
  "cdn.pixabay.com",
  "pixabay.com"
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: jsonHeaders });
    }

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        ai: true,
        aiModel: env.AI_MODEL ?? DEFAULT_AI_MODEL,
        pexels: Boolean(env.PEXELS_API_KEY),
        pixabay: Boolean(env.PIXABAY_API_KEY)
      });
    }

    if (url.pathname === "/api/analyze" && request.method === "POST") {
      return handleAnalyze(request, env);
    }

    if (url.pathname === "/api/proxy" && request.method === "GET") {
      return proxyAsset(url);
    }

    return env.ASSETS.fetch(request);
  }
} satisfies ExportedHandler<Env>;

async function handleAnalyze(request: Request, env: Env) {
  const payload = (await request.json().catch(() => null)) as
    | { script?: string; options?: Partial<FlowOptions> }
    | null;
  const script = payload?.script?.trim() ?? "";
  const options: FlowOptions = {
    ...defaultOptions,
    ...payload?.options
  };

  if (!script) {
    return json({ error: "请先输入脚本。" }, 400);
  }

  const aiScenes = await analyzeScriptWithAI(script, options, env);
  const aiMode: AnalyzeResponse["aiMode"] = aiScenes.length ? "workers-ai" : "rules";
  const baseScenes = aiScenes.length ? aiScenes : analyzeScriptLocally(script, options);
  const providerStatus: string[] = [
    aiMode === "workers-ai" ? "Cloudflare Workers AI 已接入" : "AI 分镜失败，已回退规则模式"
  ];
  let liveSceneCount = 0;

  const scenes = await Promise.all(
    baseScenes.map(async (scene, index) => {
      const liveAssets = await searchLiveAssets(scene.query, options, env);
      if (liveAssets.length > 0) {
        liveSceneCount += 1;
        return {
          ...scene,
          assets: liveAssets.slice(0, 3),
          selectedAssetId: liveAssets[0]?.id
        };
      }
      return {
        ...scene,
        assets: sampleAssetsForQuery(scene.query, index)
      };
    })
  );

  if (env.PEXELS_API_KEY) providerStatus.push("Pexels 已接入");
  if (env.PIXABAY_API_KEY) providerStatus.push("Pixabay 已接入");
  if (!env.PEXELS_API_KEY && !env.PIXABAY_API_KEY) {
    providerStatus.push("未配置 Pexels/Pixabay 密钥，素材使用演示库");
  }
  const mode: AnalyzeResponse["mode"] =
    liveSceneCount === 0
      ? "demo"
      : liveSceneCount === scenes.length
        ? "live"
        : "mixed";

  const response: AnalyzeResponse = {
    mode,
    aiMode,
    providerStatus,
    scenes,
    stats: {
      sceneCount: scenes.length,
      characterCount: script.length,
      assetCount: scenes.reduce((sum, scene) => sum + scene.assets.length, 0)
    },
    notes: [
      aiMode === "workers-ai"
        ? "分镜结果由 Cloudflare Workers AI 生成，并保留规则模式回退。"
        : "分镜结果使用规则模式生成，适合先验证脚本结构。",
      "真实素材检索需要在 Cloudflare Worker 中配置素材站 API 密钥。",
      "ZIP 会包含分镜、素材清单和可下载的素材文件。"
    ]
  };

  return json(response);
}

const DEFAULT_AI_MODEL = "@cf/meta/llama-3.2-3b-instruct";

interface AiSceneDraft {
  text?: string;
  summary?: string;
  keywords?: string[];
  query?: string;
  shot?: string;
  suggestedDuration?: string;
}

async function analyzeScriptWithAI(
  script: string,
  options: FlowOptions,
  env: Env
): Promise<Scene[]> {
  if (!env.AI) return [];

  const sceneLimit = options.granularity === "high" ? 12 : options.granularity === "low" ? 6 : 9;
  const parts = splitScript(script, options.granularity)
    .filter((part) => part.trim().length >= 6)
    .slice(0, sceneLimit);
  if (!parts.length) return [];
  const numberedParts = parts.map((part, index) => `${index + 1}. ${part}`).join("\n");
  const messages = [
    {
      role: "system",
      content:
        "你是短视频素材搜索助理。只输出 JSON，不要解释。JSON 顶层必须是 {\"scenes\": [...]}。每个 scene 包含 text, summary, keywords, query, shot, suggestedDuration。query 必须是英文素材搜索词，适合 Pexels/Pixabay 搜索。keywords 用中文数组。"
    },
    {
      role: "user",
      content: [
        "下面已经按脚本段落切好了分镜，请严格一段对应一个 scene，不要再拆成单字或短词。",
        `请输出 ${parts.length} 个 scenes，顺序和编号一致。`,
        `画面比例：${options.orientation}`,
        "要求：text 保留原段落原文；summary 写成短视频镜头标题；query 写 3-7 个英文词，具体到画面主体、场景和动作；shot 写镜头用途。",
        "分镜段落：",
        numberedParts
      ].join("\n")
    }
  ] as Array<{ role: "system" | "user"; content: string }>;

  try {
    const result = (await env.AI.run(env.AI_MODEL ?? DEFAULT_AI_MODEL, {
      messages,
      temperature: 0.2,
      max_tokens: 1800
    })) as unknown;
    const aiText = extractAiText(result);
    const parsed = parseAiJson(aiText);
    if (!parsed) {
      console.warn("Workers AI JSON parse fallback:", aiText.slice(0, 300));
    }
    const drafts = Array.isArray(parsed?.scenes) ? parsed.scenes.slice(0, sceneLimit) : [];
    if (!drafts.length) {
      console.warn("Workers AI empty scenes fallback:", aiText.slice(0, 500));
    }
    return drafts
      .map((draft: AiSceneDraft, index: number) => normalizeAiScene(draft, index, parts[index]))
      .filter((scene: Scene | null): scene is Scene => Boolean(scene));
  } catch (error) {
    console.warn("Workers AI storyboard fallback:", error);
    return [];
  }
}

function extractAiText(result: unknown): string {
  if (typeof result === "string") return result;
  if (!result || typeof result !== "object") return "";
  const record = result as Record<string, unknown>;
  if (typeof record.response === "string") return record.response;
  if (Array.isArray(record.response)) {
    return record.response
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object") {
          const item = part as Record<string, unknown>;
          return String(item.text ?? item.content ?? item.response ?? "");
        }
        return "";
      })
      .join("");
  }
  if (Array.isArray(record.choices)) {
    return record.choices
      .map((choice) => {
        if (!choice || typeof choice !== "object") return "";
        const choiceRecord = choice as Record<string, unknown>;
        const message = choiceRecord.message;
        if (message && typeof message === "object") {
          const messageRecord = message as Record<string, unknown>;
          return String(messageRecord.content ?? "");
        }
        return String(choiceRecord.text ?? "");
      })
      .join("");
  }
  if (typeof record.output_text === "string") return record.output_text;
  if (typeof record.text === "string") return record.text;
  return JSON.stringify(record);
}

function parseAiJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced ?? text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as { scenes?: AiSceneDraft[] };
  } catch {
    return null;
  }
}

function normalizeAiScene(draft: AiSceneDraft, index: number, fallbackText?: string): Scene | null {
  const rawText = String(draft.text ?? "").trim();
  const text = rawText.length >= 6 ? rawText : String(fallbackText ?? "").trim();
  const summary = String(draft.summary ?? text).trim();
  const query = String(draft.query ?? "").trim();
  if (!text || !summary || !query) return null;
  const keywords = Array.isArray(draft.keywords)
    ? draft.keywords.map((item) => String(item).trim()).filter(Boolean).slice(0, 5)
    : [];
  return {
    id: index + 1,
    text,
    summary: summary.length > 42 ? `${summary.slice(0, 40)}...` : summary,
    keywords: keywords.length ? keywords : ["画面", "人物", "动作"],
    query,
    shot: String(draft.shot ?? "AI 分镜").trim() || "AI 分镜",
    suggestedDuration: String(draft.suggestedDuration ?? "4-7 秒").trim() || "4-7 秒",
    assets: [],
    selectedAssetId: undefined
  };
}

async function searchLiveAssets(
  query: string,
  options: FlowOptions,
  env: Env
): Promise<MediaAsset[]> {
  const tasks: Array<Promise<MediaAsset[]>> = [];
  const wantsPexels = options.sourceMode === "auto" || options.sourceMode === "pexels";
  const wantsPixabay = options.sourceMode === "auto" || options.sourceMode === "pixabay";

  if (wantsPexels && env.PEXELS_API_KEY) {
    tasks.push(searchPexels(query, options, env.PEXELS_API_KEY));
  }
  if (wantsPixabay && env.PIXABAY_API_KEY) {
    tasks.push(searchPixabay(query, options, env.PIXABAY_API_KEY));
  }

  const results = (await Promise.allSettled(tasks)).flatMap((result) =>
    result.status === "fulfilled" ? result.value : []
  );

  return results.slice(0, 6);
}

async function searchPexels(
  query: string,
  options: FlowOptions,
  apiKey: string
): Promise<MediaAsset[]> {
  if (options.mediaType !== "image") {
    const endpoint = new URL("https://api.pexels.com/videos/search");
    endpoint.searchParams.set("query", query);
    endpoint.searchParams.set("per_page", "4");
    endpoint.searchParams.set("orientation", options.orientation);
    const response = await fetch(endpoint, {
      headers: { Authorization: apiKey }
    });
    if (response.ok) {
      const data = (await response.json()) as {
        videos?: Array<{
          id: number;
          image: string;
          url: string;
          duration: number;
          width: number;
          height: number;
          user?: { name?: string };
          video_files?: Array<{ link: string; quality?: string; width?: number }>;
        }>;
      };
      const assets = data.videos?.map((video) => {
        const file = choosePexelsFile(video.video_files ?? [], options.quality);
        return {
          id: `pexels-video-${video.id}`,
          source: "pexels" as const,
          type: "video" as const,
          title: `Pexels 视频 ${video.id}`,
          author: video.user?.name ?? "Pexels",
          thumbnailUrl: video.image,
          downloadUrl: file?.link ?? video.image,
          sourceUrl: video.url,
          width: video.width,
          height: video.height,
          duration: video.duration,
          license: "Pexels License"
        };
      });
      if (assets?.length) return assets;
    }
  }

  if (options.mediaType !== "video") {
    const endpoint = new URL("https://api.pexels.com/v1/search");
    endpoint.searchParams.set("query", query);
    endpoint.searchParams.set("per_page", "4");
    endpoint.searchParams.set("orientation", options.orientation);
    const response = await fetch(endpoint, {
      headers: { Authorization: apiKey }
    });
    if (response.ok) {
      const data = (await response.json()) as {
        photos?: Array<{
          id: number;
          alt?: string;
          photographer?: string;
          url: string;
          width: number;
          height: number;
          src?: { medium?: string; large2x?: string; original?: string };
        }>;
      };
      return (
        data.photos?.map((photo) => ({
          id: `pexels-photo-${photo.id}`,
          source: "pexels" as const,
          type: "image" as const,
          title: photo.alt || `Pexels 图片 ${photo.id}`,
          author: photo.photographer ?? "Pexels",
          thumbnailUrl: photo.src?.medium ?? photo.src?.large2x ?? "",
          downloadUrl: photo.src?.large2x ?? photo.src?.original ?? "",
          sourceUrl: photo.url,
          width: photo.width,
          height: photo.height,
          license: "Pexels License"
        })) ?? []
      );
    }
  }

  return [];
}

async function searchPixabay(
  query: string,
  options: FlowOptions,
  apiKey: string
): Promise<MediaAsset[]> {
  if (options.mediaType !== "image") {
    const endpoint = new URL("https://pixabay.com/api/videos/");
    endpoint.searchParams.set("key", apiKey);
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("per_page", "4");
    endpoint.searchParams.set("orientation", options.orientation);
    const response = await fetch(endpoint);
    if (response.ok) {
      const data = (await response.json()) as {
        hits?: Array<{
          id: number;
          pageURL: string;
          user?: string;
          duration?: number;
          videos?: {
            large?: { url: string; width: number; height: number; thumbnail?: string };
            medium?: { url: string; width: number; height: number; thumbnail?: string };
          };
        }>;
      };
      const assets = data.hits?.map((hit) => {
        const video = hit.videos?.large ?? hit.videos?.medium;
        return {
          id: `pixabay-video-${hit.id}`,
          source: "pixabay" as const,
          type: "video" as const,
          title: `Pixabay 视频 ${hit.id}`,
          author: hit.user ?? "Pixabay",
          thumbnailUrl: video?.thumbnail ?? "",
          downloadUrl: video?.url ?? "",
          sourceUrl: hit.pageURL,
          width: video?.width,
          height: video?.height,
          duration: hit.duration,
          license: "Pixabay Content License"
        };
      });
      if (assets?.length) return assets.filter((asset) => asset.downloadUrl);
    }
  }

  if (options.mediaType !== "video") {
    const endpoint = new URL("https://pixabay.com/api/");
    endpoint.searchParams.set("key", apiKey);
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("per_page", "4");
    endpoint.searchParams.set("image_type", "photo");
    endpoint.searchParams.set("orientation", options.orientation);
    const response = await fetch(endpoint);
    if (response.ok) {
      const data = (await response.json()) as {
        hits?: Array<{
          id: number;
          pageURL: string;
          user?: string;
          tags?: string;
          webformatURL?: string;
          largeImageURL?: string;
          imageWidth?: number;
          imageHeight?: number;
        }>;
      };
      return (
        data.hits?.map((hit) => ({
          id: `pixabay-image-${hit.id}`,
          source: "pixabay" as const,
          type: "image" as const,
          title: hit.tags ?? `Pixabay 图片 ${hit.id}`,
          author: hit.user ?? "Pixabay",
          thumbnailUrl: hit.webformatURL ?? hit.largeImageURL ?? "",
          downloadUrl: hit.largeImageURL ?? hit.webformatURL ?? "",
          sourceUrl: hit.pageURL,
          width: hit.imageWidth,
          height: hit.imageHeight,
          license: "Pixabay Content License"
        })) ?? []
      );
    }
  }

  return [];
}

async function proxyAsset(url: URL) {
  const raw = url.searchParams.get("url");
  if (!raw) return json({ error: "缺少素材地址。" }, 400);

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return json({ error: "素材地址格式不正确。" }, 400);
  }

  if (!allowedProxyHosts.has(target.hostname)) {
    return json({ error: "该素材来源暂不允许代理下载。" }, 403);
  }

  const response = await fetch(target.toString(), {
    headers: {
      "user-agent": "zui-ben-su-cai-liu/0.1"
    }
  });

  if (!response.ok || !response.body) {
    return json({ error: "素材下载失败。" }, 502);
  }

  return new Response(response.body, {
    status: response.status,
    headers: {
      "content-type": response.headers.get("content-type") ?? "application/octet-stream",
      "cache-control": "public, max-age=86400",
      "access-control-allow-origin": "*"
    }
  });
}

function choosePexelsFile(
  files: Array<{ link: string; quality?: string; width?: number }>,
  quality: FlowOptions["quality"]
) {
  if (!files.length) return undefined;
  if (quality === "4k") {
    return files.sort((a, b) => (b.width ?? 0) - (a.width ?? 0))[0];
  }
  if (quality === "light") {
    return files.sort((a, b) => (a.width ?? 0) - (b.width ?? 0))[0];
  }
  if (quality === "1080p") {
    return files.find((file) => (file.width ?? 0) <= 1920) ?? files[0];
  }
  if (quality === "720p") {
    return files.find((file) => (file.width ?? 0) <= 1280) ?? files[0];
  }
  return files.find((file) => file.quality === "hd") ?? files[0];
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: jsonHeaders
  });
}
