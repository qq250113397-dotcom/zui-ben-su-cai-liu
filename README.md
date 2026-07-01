# 嘴笨素材流

给普通短视频创作者用的脚本素材包工作台。

这个项目不是复刻任何现有网站的品牌、页面、价格或文案，而是做一个原创的功能等价版本：输入脚本，自动拆成分镜，匹配素材候选，并导出 ZIP 素材包。

## 功能

- 脚本自动拆分分镜。
- 按分镜提取关键词和素材搜索词。
- 支持横屏、竖屏、视频优先、图片优先等选项。
- 没有 API 密钥时使用演示素材模式。
- 配置 `PEXELS_API_KEY` 或 `PIXABAY_API_KEY` 后可切换真实素材检索。
- Cloudflare Workers AI 生成分镜和英文素材搜索词，失败时自动回退规则模式。
- 一键导出 ZIP，包含分镜 JSON、CSV、素材清单和可代理下载的缩略素材。

## 本地运行

```bash
npm install
npm run dev
```

如果要给 Codex 或 Claude Code 直接调用，使用这个命令：

```bash
npm run materials -- --script-file ./script.txt --out ./out/storyboard.json --markdown-out ./out/storyboard.md
```

默认会调用线上服务；如果你想连本地 API 服务，先开 `npm run api:dev`，再加：

```bash
npm run materials -- --base-url http://127.0.0.1:8787 --script-file ./script.txt
```

如果要让本地 API 真正可调用，先起 worker 代理服务：

```bash
npm run api:dev
```

## 部署

```bash
npm run deploy
```

如果要启用真实素材检索：

```bash
wrangler secret put PEXELS_API_KEY
wrangler secret put PIXABAY_API_KEY
```

## 说明

当前版本优先解决“牛哥这样的非技术创作者能不能把一段脚本变成素材包”的主流程。账号、付费、邀请码和激活码系统没有照搬竞品，后续可以按牛哥自己的私域转化链路重新设计。

## 回退

较大改动前会先留稳定回退点。当前回退说明见 [ROLLBACK.md](./ROLLBACK.md)。

## AI agent 方案

当前不引入重型 agent 框架，采用轻量 agent 流程。评估记录见 [docs/AI_AGENT_OPTIONS.md](./docs/AI_AGENT_OPTIONS.md)。
