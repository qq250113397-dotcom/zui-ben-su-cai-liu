import type { FlowOptions, MediaAsset, Scene } from "./types";

const keywordRules: Array<{
  match: RegExp;
  cn: string[];
  query: string;
  shot: string;
}> = [
  {
    match: /清晨|早晨|晨跑|跑步|河面|薄雾|街道/,
    cn: ["清晨", "晨跑", "城市街道", "薄雾"],
    query: "morning city jogging street",
    shot: "开场环境镜头"
  },
  {
    match: /咖啡|便利店|饭团|早餐|店员|灯光/,
    cn: ["咖啡店", "便利店", "早餐", "暖光"],
    query: "coffee shop breakfast convenience store",
    shot: "生活细节镜头"
  },
  {
    match: /地铁|站台|列车|车厢|通勤|上班族/,
    cn: ["地铁", "通勤", "人群", "城市交通"],
    query: "subway commuters train platform",
    shot: "节奏转场镜头"
  },
  {
    match: /电脑|屏幕|AI|网站|工具|代码|自动化|部署/,
    cn: ["电脑屏幕", "AI 工具", "工作台", "自动化"],
    query: "computer workspace ai tool dashboard",
    shot: "结果展示镜头"
  },
  {
    match: /手机|拍摄|短视频|剪辑|素材|镜头/,
    cn: ["手机拍摄", "短视频", "素材", "剪辑"],
    query: "creator filming smartphone video editing",
    shot: "创作过程镜头"
  },
  {
    match: /办公室|会议|白领|团队|创业|客户/,
    cn: ["办公室", "团队", "客户", "沟通"],
    query: "office team meeting client work",
    shot: "人物关系镜头"
  }
];

const neutralQueries = [
  "city life street detail",
  "creative workspace desk",
  "people using phone video",
  "modern office daylight"
];

export const sampleScript = `我以前剪一条视频，最卡的不是写稿，而是找素材。

一段口播脚本写完，我要自己拆分镜、想画面、去不同素材站搜索，最后还要一个个下载、改名字、对照脚本。

后来我让 AI 先把脚本拆成画面清单，再按每个分镜自动找素材候选。不是一步成片，但至少把最费时间的找素材环节压缩成一个素材包。

这对不会技术、不会剪复杂片子的普通人更现实：先把脚本变成可执行清单，再一点点替换成自己的真实画面。`;

export const defaultOptions: FlowOptions = {
  granularity: "medium",
  orientation: "portrait",
  mediaType: "auto",
  sourceMode: "demo",
  quality: "auto"
};

const demoAssets: MediaAsset[] = [
  {
    id: "demo-morning-1",
    source: "demo",
    type: "image",
    title: "清晨街道与行人",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  },
  {
    id: "demo-coffee-1",
    source: "demo",
    type: "image",
    title: "咖啡店工作台",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  },
  {
    id: "demo-metro-1",
    source: "demo",
    type: "image",
    title: "地铁通勤人群",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  },
  {
    id: "demo-ai-1",
    source: "demo",
    type: "image",
    title: "桌面工具工作流",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  },
  {
    id: "demo-creator-1",
    source: "demo",
    type: "image",
    title: "手机拍摄创作",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  },
  {
    id: "demo-office-1",
    source: "demo",
    type: "image",
    title: "办公室沟通场景",
    author: "Demo Library",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=80",
    downloadUrl:
      "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=1600&q=85",
    sourceUrl: "https://unsplash.com/",
    width: 1600,
    height: 1067,
    license: "演示素材，仅用于验证流程"
  }
];

export function splitScript(script: string, granularity: FlowOptions["granularity"]) {
  const normalized = script.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  if (granularity === "low") {
    return normalized
      .split(/\n{2,}/)
      .map((part) => part.trim())
      .filter(Boolean);
  }

  const sentenceParts = normalized
    .split(/(?<=[。！？!?])\s*|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);

  if (granularity === "high") {
    return sentenceParts.flatMap((part) =>
      part
        .split(/[，,；;：:]/)
        .map((piece) => piece.trim())
        .filter((piece) => piece.length >= 6)
    );
  }

  const merged: string[] = [];
  for (let index = 0; index < sentenceParts.length; index += 2) {
    merged.push(sentenceParts.slice(index, index + 2).join(""));
  }
  return merged;
}

export function analyzeScriptLocally(script: string, options: FlowOptions): Scene[] {
  const parts = splitScript(script, options.granularity).slice(0, 12);
  return parts.map((text, index) => {
    const rule = keywordRules.find((item) => item.match.test(text));
    const query = rule?.query ?? neutralQueries[index % neutralQueries.length];
    const keywords = rule?.cn ?? makeFallbackKeywords(text);
    const assets = sampleAssetsForQuery(query, index);
    return {
      id: index + 1,
      text,
      summary: summarize(text),
      keywords,
      query,
      shot: rule?.shot ?? inferShot(index),
      suggestedDuration: index === 0 ? "3-5 秒" : "4-7 秒",
      assets,
      selectedAssetId: assets[0]?.id
    };
  });
}

export function sampleAssetsForQuery(query: string, sceneIndex = 0) {
  const lowered = query.toLowerCase();
  const scored = demoAssets
    .map((asset) => {
      const title = asset.title.toLowerCase();
      const score =
        (lowered.includes("coffee") && title.includes("咖啡") ? 5 : 0) +
        (lowered.includes("subway") && title.includes("地铁") ? 5 : 0) +
        (lowered.includes("ai") && title.includes("工具") ? 5 : 0) +
        (lowered.includes("creator") && title.includes("拍摄") ? 5 : 0) +
        (lowered.includes("office") && title.includes("办公室") ? 5 : 0) +
        (lowered.includes("morning") && title.includes("清晨") ? 5 : 0);
      return { asset, score };
    })
    .sort((a, b) => b.score - a.score);

  const rotated = scored.slice(sceneIndex % 3).concat(scored.slice(0, sceneIndex % 3));
  return rotated.slice(0, 3).map(({ asset }, index) => ({
    ...asset,
    id: `${asset.id}-s${sceneIndex + 1}-${index + 1}`
  }));
}

export function csvEscape(value: string | number | undefined) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function summarize(text: string) {
  const clean = text.replace(/\s+/g, "");
  if (clean.length <= 36) return clean;
  return `${clean.slice(0, 34)}...`;
}

function makeFallbackKeywords(text: string) {
  const matches = text.match(/[\u4e00-\u9fa5A-Za-z0-9]{2,}/g) ?? [];
  return matches.slice(0, 4).length
    ? matches.slice(0, 4)
    : ["人物", "场景", "动作", "情绪"];
}

function inferShot(index: number) {
  const shots = ["建立场景", "人物动作", "细节补充", "节奏转场", "结果展示"];
  return shots[index % shots.length];
}

