#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";
import { stdin, exit, argv } from "node:process";

const DEFAULT_BASE_URL = "https://zui-ben-su-cai-liu.qq250113397.workers.dev";

const args = parseArgs(argv.slice(2));

const baseUrl = normalizeBaseUrl(args.baseUrl ?? process.env.SUCALIU_BASE_URL ?? DEFAULT_BASE_URL);
const script = await loadScript(args);
const options = {
  granularity: args.granularity ?? "medium",
  orientation: args.orientation ?? "portrait",
  mediaType: args.mediaType ?? "auto"
};

if (!script.trim()) {
  console.error("没有脚本内容。请传 --script-file、--script，或者把脚本通过 stdin 传进来。");
  exit(1);
}

const response = await fetch(new URL("/api/analyze", baseUrl), {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ script, options })
});

const payload = await response.json().catch(() => null);
if (!response.ok) {
  const message = payload?.error ?? `请求失败：${response.status}`;
  console.error(message);
  exit(1);
}

if (args.out) {
  await writeFileEnsuringDir(args.out, JSON.stringify(payload, null, 2));
}

if (args.markdownOut) {
  await writeFileEnsuringDir(args.markdownOut, renderMarkdown(payload, baseUrl, script.length));
}

const summary = {
  baseUrl,
  mode: payload?.mode ?? "unknown",
  aiMode: payload?.aiMode ?? "unknown",
  sceneCount: payload?.stats?.sceneCount ?? 0,
  assetCount: payload?.stats?.assetCount ?? 0,
  providerStatus: payload?.providerStatus ?? []
};

console.log(JSON.stringify(summary, null, 2));

async function loadScript(parsedArgs) {
  if (parsedArgs.script) return parsedArgs.script;
  if (parsedArgs.scriptFile) {
    return fs.readFile(parsedArgs.scriptFile, "utf8");
  }
  if (!stdin.isTTY) {
    return readStdin();
  }
  return "";
}

function parseArgs(rawArgs) {
  const result = {};
  for (let index = 0; index < rawArgs.length; index += 1) {
    const value = rawArgs[index];
    const next = rawArgs[index + 1];
    if (value === "--script" && next) {
      result.script = next;
      index += 1;
      continue;
    }
    if (value === "--script-file" && next) {
      result.scriptFile = next;
      index += 1;
      continue;
    }
    if (value === "--out" && next) {
      result.out = next;
      index += 1;
      continue;
    }
    if (value === "--markdown-out" && next) {
      result.markdownOut = next;
      index += 1;
      continue;
    }
    if (value === "--base-url" && next) {
      result.baseUrl = next;
      index += 1;
      continue;
    }
    if (value === "--granularity" && next) {
      result.granularity = next;
      index += 1;
      continue;
    }
    if (value === "--orientation" && next) {
      result.orientation = next;
      index += 1;
      continue;
    }
    if (value === "--media-type" && next) {
      result.mediaType = next;
      index += 1;
      continue;
    }
  }
  return result;
}

function normalizeBaseUrl(value) {
  const trimmed = value.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_BASE_URL;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function readStdin() {
  return new Promise((resolve, reject) => {
    let input = "";
    stdin.setEncoding("utf8");
    stdin.on("data", (chunk) => {
      input += chunk;
    });
    stdin.on("end", () => resolve(input));
    stdin.on("error", reject);
  });
}

async function writeFileEnsuringDir(filePath, contents) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, contents, "utf8");
}

function renderMarkdown(payload, baseUrl, characterCount) {
  const lines = [];
  lines.push("# 嘴笨素材流素材包");
  lines.push("");
  lines.push(`- 来源：${baseUrl}`);
  lines.push(`- 模式：${payload?.mode ?? "unknown"}`);
  lines.push(`- AI：${payload?.aiMode ?? "unknown"}`);
  lines.push(`- 分镜数：${payload?.stats?.sceneCount ?? 0}`);
  lines.push(`- 素材数：${payload?.stats?.assetCount ?? 0}`);
  lines.push(`- 字符数：${characterCount}`);
  lines.push("");
  lines.push("## 状态");
  for (const item of payload?.providerStatus ?? []) {
    lines.push(`- ${item}`);
  }
  lines.push("");
  lines.push("## 分镜");
  for (const scene of payload?.scenes ?? []) {
    lines.push(`### ${scene.id}. ${scene.summary ?? "未命名分镜"}`);
    if (scene.text) lines.push(scene.text);
    if (scene.query) lines.push(`- 搜索词：${scene.query}`);
    if (scene.keywords?.length) lines.push(`- 关键词：${scene.keywords.join("、")}`);
    if (scene.assets?.length) {
      lines.push("- 素材候选：");
      for (const asset of scene.assets.slice(0, 3)) {
        lines.push(`  - ${asset.title} | ${asset.source ?? "unknown"} | ${asset.downloadUrl ?? asset.sourceUrl ?? ""}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}
