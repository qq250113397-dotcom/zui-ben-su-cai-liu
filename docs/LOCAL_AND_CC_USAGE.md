# 本地和 Claude Code 调用说明

`嘴笨素材流` 现在有两个可调用入口：

## 1. 本地网页

适合手动试效果。

```bash
npm run dev
```

打开本地地址后，粘贴脚本，点“生成素材包”。

## 2. CLI 调用

适合 Codex、Claude Code 或其他自动化脚本直接调用。

```bash
npm run materials -- --script-file ./script.txt --out ./out/storyboard.json --markdown-out ./out/storyboard.md
```

默认会请求线上部署：

`https://zui-ben-su-cai-liu.qq250113397.workers.dev`

如果要连本地服务，先启动本地开发服务器，再切换 base URL：

```bash
npm run api:dev
npm run materials -- --base-url http://127.0.0.1:8787 --script-file ./script.txt
```

## 给自动化工具的约定

- 输入：一段脚本
- 输出：分镜 JSON、Markdown 素材清单
- 状态接口：`/api/health`
- 解析接口：`/api/analyze`
- 资产代理：`/api/proxy`

## 最后说明

密钥仍然只放 Cloudflare Secret，不放到本地脚本、GitHub 或 Obsidian 明文里。
