import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import JSZip from "jszip";
import {
  ArrowDownToLine,
  Check,
  ChevronRight,
  CircleDot,
  ClipboardList,
  Download,
  FileText,
  Film,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wand2
} from "lucide-react";
import {
  csvEscape,
  defaultOptions,
  sampleScript
} from "./shared";
import type { AnalyzeResponse, FlowOptions, MediaAsset, Scene } from "./types";
import "./styles.css";

const workflowChecks = [
  "改了什么：脚本已拆成分镜和素材词",
  "有没有漏需求：每个分镜都有候选素材",
  "核心验证：ZIP 可导出清单和素材"
];

function App() {
  const [script, setScript] = useState(sampleScript);
  const [options, setOptions] = useState<FlowOptions>(defaultOptions);
  const [response, setResponse] = useState<AnalyzeResponse | null>(null);
  const [logs, setLogs] = useState<string[]>([
    "等待输入脚本。",
    "演示模式已就绪。"
  ]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [selectedSceneId, setSelectedSceneId] = useState<number | null>(null);

  const scenes = response?.scenes ?? [];
  const selectedScene = scenes.find((scene) => scene.id === selectedSceneId) ?? scenes[0];

  const selectedAssets = useMemo(
    () =>
      scenes
        .map((scene) => scene.assets.find((asset) => asset.id === scene.selectedAssetId))
        .filter(Boolean) as MediaAsset[],
    [scenes]
  );

  async function analyze() {
    if (!script.trim()) {
      appendLog("脚本为空，先粘贴一段内容。");
      return;
    }

    setIsAnalyzing(true);
    appendLog("开始拆分脚本和提取画面词。");
    try {
      const result = await fetch("/api/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ script, options })
      });
      const data = (await result.json()) as AnalyzeResponse | { error?: string };
      if (!result.ok) {
        throw new Error("error" in data ? data.error ?? "解析失败" : "解析失败");
      }
      const analysis = data as AnalyzeResponse;
      setResponse(analysis);
      setSelectedSceneId(analysis.scenes[0]?.id ?? null);
      appendLog(`完成：${analysis.stats.sceneCount} 个分镜，${analysis.stats.assetCount} 个素材候选。`);
      appendLog(analysis.providerStatus.join("；"));
    } catch (error) {
      appendLog(error instanceof Error ? error.message : "解析失败。");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function downloadZip() {
    if (!response?.scenes.length) {
      appendLog("还没有分镜结果，先解析脚本。");
      return;
    }

    setIsDownloading(true);
    appendLog("开始生成 ZIP 素材包。");
    try {
      const zip = new JSZip();
      const picked = response.scenes.map((scene) => ({
        ...scene,
        pickedAsset: scene.assets.find((asset) => asset.id === scene.selectedAssetId)
      }));

      zip.file("storyboard.json", JSON.stringify(picked, null, 2));
      zip.file("storyboard.csv", makeCsv(picked));
      zip.file(
        "README.txt",
        [
          "嘴笨素材流素材包",
          "",
          "这个包包含分镜清单、素材来源和可下载的演示素材。",
          "如果接入 Pexels/Pixabay API 密钥，素材结果会替换为真实检索结果。",
          "公开视频发布前请再次确认素材授权和平台规则。"
        ].join("\n")
      );

      const mediaFolder = zip.folder("selected-assets");
      for (const scene of picked) {
        if (!scene.pickedAsset?.downloadUrl) continue;
        const proxied = `/api/proxy?url=${encodeURIComponent(scene.pickedAsset.downloadUrl)}`;
        const file = await fetch(proxied);
        if (!file.ok) {
          appendLog(`第 ${scene.id} 个素材下载失败，已保留链接清单。`);
          continue;
        }
        const blob = await file.blob();
        const ext = extensionFromType(blob.type, scene.pickedAsset.type);
        mediaFolder?.file(
          `scene-${String(scene.id).padStart(2, "0")}-${safeName(scene.pickedAsset.title)}.${ext}`,
          blob
        );
      }

      const blob = await zip.generateAsync({ type: "blob" });
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.download = `zuiben-sucailiu-${Date.now()}.zip`;
      anchor.click();
      URL.revokeObjectURL(href);
      appendLog(`ZIP 已生成：${selectedAssets.length} 个已选素材。`);
    } catch (error) {
      appendLog(error instanceof Error ? error.message : "ZIP 生成失败。");
    } finally {
      setIsDownloading(false);
    }
  }

  function selectAsset(sceneId: number, assetId: string) {
    if (!response) return;
    setResponse({
      ...response,
      scenes: response.scenes.map((scene) =>
        scene.id === sceneId ? { ...scene, selectedAssetId: assetId } : scene
      )
    });
    appendLog(`已切换第 ${sceneId} 个分镜的素材。`);
  }

  function appendLog(message: string) {
    const time = new Intl.DateTimeFormat("zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(new Date());
    setLogs((current) => [`${time} ${message}`, ...current].slice(0, 8));
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#workspace" aria-label="嘴笨素材流首页">
          <span className="brand-mark">素</span>
          <span>
            <strong>嘴笨素材流</strong>
            <small>脚本素材包工作台</small>
          </span>
        </a>
        <nav className="nav-links" aria-label="主导航">
          <a href="#workspace">工作台</a>
          <a href="#asset-pack">素材包</a>
          <a href="#service">使用说明</a>
        </nav>
        <button className="primary small" onClick={analyze}>
          <Wand2 size={16} />
          生成素材包
        </button>
      </header>

      <main>
        <section id="workspace" className="workspace-grid">
          <div className="panel input-panel">
            <div className="panel-heading">
              <div>
                <p className="section-label">SCRIPT INPUT</p>
                <h1>把脚本拆成能找素材的分镜清单</h1>
              </div>
              <button className="ghost icon-text" onClick={() => setScript("")}>
                <RefreshCw size={15} />
                清空
              </button>
            </div>
            <textarea
              value={script}
              onChange={(event) => setScript(event.target.value)}
              spellCheck={false}
              aria-label="脚本输入"
            />
            <div className="input-footer">
              <span>{script.length.toLocaleString()} 字符</span>
              <span>建议先控制在 3-8 个镜头</span>
            </div>
          </div>

          <aside className="panel option-panel">
            <div className="panel-heading compact">
              <div>
                <p className="section-label">SETTINGS</p>
                <h2>生成设置</h2>
              </div>
              <Settings2 size={18} />
            </div>
            <OptionGroup
              label="分镜细度"
              value={options.granularity}
              items={[
                ["low", "合并"],
                ["medium", "适中"],
                ["high", "细分"]
              ]}
              onChange={(value) =>
                setOptions({ ...options, granularity: value as FlowOptions["granularity"] })
              }
            />
            <OptionGroup
              label="画面比例"
              value={options.orientation}
              items={[
                ["portrait", "竖屏"],
                ["landscape", "横屏"]
              ]}
              onChange={(value) =>
                setOptions({ ...options, orientation: value as FlowOptions["orientation"] })
              }
            />
            <label className="select-label">
              <span>素材类型</span>
              <select
                value={options.mediaType}
                onChange={(event) =>
                  setOptions({ ...options, mediaType: event.target.value as FlowOptions["mediaType"] })
                }
              >
                <option value="auto">视频优先</option>
                <option value="video">只找视频</option>
                <option value="image">只找图片</option>
              </select>
            </label>
            <label className="select-label">
              <span>来源模式</span>
              <select
                value={options.sourceMode}
                onChange={(event) =>
                  setOptions({
                    ...options,
                    sourceMode: event.target.value as FlowOptions["sourceMode"]
                  })
                }
              >
                <option value="demo">演示素材</option>
                <option value="auto">自动来源</option>
                <option value="pexels">Pexels</option>
                <option value="pixabay">Pixabay</option>
              </select>
            </label>
            <button className="primary wide" onClick={analyze} disabled={isAnalyzing}>
              {isAnalyzing ? <Loader2 className="spin" size={17} /> : <Search size={17} />}
              解析并找素材
            </button>
            <button className="secondary wide" onClick={downloadZip} disabled={isDownloading}>
              {isDownloading ? <Loader2 className="spin" size={17} /> : <Download size={17} />}
              下载 ZIP
            </button>
          </aside>

          <section className="panel results-panel" id="asset-pack">
            <div className="panel-heading">
              <div>
                <p className="section-label">STORYBOARD</p>
                <h2>分镜与素材候选</h2>
              </div>
              <StatusPill response={response} />
            </div>
            {scenes.length ? (
              <div className="scene-list">
                {scenes.map((scene) => (
                  <button
                    key={scene.id}
                    className={`scene-row ${selectedScene?.id === scene.id ? "active" : ""}`}
                    onClick={() => setSelectedSceneId(scene.id)}
                  >
                    <span className="scene-number">{String(scene.id).padStart(2, "0")}</span>
                    <span>
                      <strong>{scene.summary}</strong>
                      <small>{scene.keywords.join(" / ")}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
              </div>
            ) : (
              <EmptyState onAnalyze={analyze} />
            )}
          </section>

          <section className="panel detail-panel">
            <div className="panel-heading compact">
              <div>
                <p className="section-label">CANDIDATES</p>
                <h2>{selectedScene ? `镜头 ${selectedScene.id}` : "素材候选"}</h2>
              </div>
              <Film size={18} />
            </div>
            {selectedScene ? (
              <div className="detail-stack">
                <p className="scene-text">{selectedScene.text}</p>
                <div className="keyword-strip">
                  {selectedScene.keywords.map((keyword) => (
                    <span key={keyword}>{keyword}</span>
                  ))}
                </div>
                <div className="asset-grid">
                  {selectedScene.assets.map((asset) => (
                    <AssetCard
                      key={asset.id}
                      asset={asset}
                      active={asset.id === selectedScene.selectedAssetId}
                      onSelect={() => selectAsset(selectedScene.id, asset.id)}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="muted-box">解析后这里会出现每个镜头的素材候选。</div>
            )}
          </section>

          <section className="panel log-panel">
            <div className="panel-heading compact">
              <div>
                <p className="section-label">CHECK</p>
                <h2>三步收口</h2>
              </div>
              <Terminal size={18} />
            </div>
            <div className="check-list">
              {workflowChecks.map((item) => (
                <div key={item}>
                  <Check size={15} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
            <div className="terminal-box">
              {logs.map((log) => (
                <p key={log}>{log}</p>
              ))}
            </div>
          </section>
        </section>

        <section className="conversion-band" id="service">
          <div>
            <p className="section-label">NEXT STEP</p>
            <h2>从素材包继续走到安装和远程部署服务</h2>
            <p>
              这个站负责把内容创作流程前移：先让普通人看到脚本能变成素材包，再把真正不会安装、不会部署的人导向教程和付费服务。
            </p>
          </div>
          <div className="conversion-actions">
            <button className="secondary">
              <ClipboardList size={17} />
              复制服务需求单
            </button>
            <button className="primary" onClick={downloadZip}>
              <ArrowDownToLine size={17} />
              导出样例包
            </button>
          </div>
        </section>

        <section className="bottom-grid">
          <InfoCard
            icon={<ShieldCheck size={18} />}
            title="版权边界"
            body="页面、品牌、价格和文案都重新设计；功能流程可借鉴，商业识别不照搬。"
          />
          <InfoCard
            icon={<Sparkles size={18} />}
            title="素材模式"
            body="默认演示素材可直接验证流程；配置素材站密钥后切换真实检索。"
          />
          <InfoCard
            icon={<FileText size={18} />}
            title="内容用途"
            body="后续可以拍成一条结果展示视频：不会技术，也能把脚本整理成素材包。"
          />
        </section>
      </main>
    </div>
  );
}

function OptionGroup({
  label,
  value,
  items,
  onChange
}: {
  label: string;
  value: string;
  items: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="option-group">
      <span>{label}</span>
      <div>
        {items.map(([id, text]) => (
          <button
            key={id}
            className={value === id ? "selected" : ""}
            onClick={() => onChange(id)}
            type="button"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function StatusPill({ response }: { response: AnalyzeResponse | null }) {
  if (!response) return <span className="status idle">待解析</span>;
  return (
    <span className={`status ${response.mode}`}>
      <CircleDot size={13} />
      {response.aiMode === "workers-ai" ? "AI 分镜" : "规则分镜"} ·{" "}
      {response.mode === "demo" ? "演示素材" : response.mode === "mixed" ? "混合素材" : "真实检索"}
    </span>
  );
}

function EmptyState({ onAnalyze }: { onAnalyze: () => void }) {
  return (
    <div className="empty-state">
      <Play size={24} />
      <strong>先跑一次解析</strong>
      <span>会生成分镜、关键词和素材候选。</span>
      <button className="secondary" onClick={onAnalyze}>
        <Search size={16} />
        立即解析
      </button>
    </div>
  );
}

function AssetCard({
  asset,
  active,
  onSelect
}: {
  asset: MediaAsset;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button className={`asset-card ${active ? "active" : ""}`} onClick={onSelect}>
      <img src={asset.thumbnailUrl} alt={asset.title} loading="lazy" />
      <span className="asset-meta">
        <strong>{asset.title}</strong>
        <small>
          {asset.source.toUpperCase()} · {asset.type === "video" ? "视频" : "图片"}
        </small>
      </span>
    </button>
  );
}

function InfoCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <article className="info-card">
      <span>{icon}</span>
      <h3>{title}</h3>
      <p>{body}</p>
    </article>
  );
}

function makeCsv(scenes: Array<Scene & { pickedAsset?: MediaAsset }>) {
  const header = [
    "scene_id",
    "summary",
    "text",
    "keywords",
    "query",
    "asset_title",
    "asset_source",
    "asset_url"
  ].join(",");
  const rows = scenes.map((scene) =>
    [
      scene.id,
      scene.summary,
      scene.text,
      scene.keywords.join(" / "),
      scene.query,
      scene.pickedAsset?.title,
      scene.pickedAsset?.source,
      scene.pickedAsset?.sourceUrl
    ]
      .map(csvEscape)
      .join(",")
  );
  return [header, ...rows].join("\n");
}

function safeName(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/gi, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 42);
}

function extensionFromType(contentType: string, fallback: MediaAsset["type"]) {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("mp4")) return "mp4";
  if (contentType.includes("jpeg") || contentType.includes("jpg")) return "jpg";
  return fallback === "video" ? "mp4" : "jpg";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
