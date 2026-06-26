# 回退说明

这个项目默认先保留稳定回退点，再做较大的 API、AI、部署或授权改动。

## 当前稳定回退点

- Git tag：`stable/ai-storyboard-2026-06-25`
- Cloudflare Worker 版本：`ec54ce5b-20af-4044-8caf-f982a0cea5e7`
- 作用：Cloudflare Workers AI 分镜已接入，Pexels/Pixabay 未配置时自动回退演示素材

## 上一个稳定回退点

- Git tag：`stable/pre-ai-materials-2026-06-25`
- Cloudflare Worker 版本：`ccaf6d4f-f13e-4f05-b78f-93fded8f98b0`
- 作用：AI 和真实素材 API 接入前的稳定演示版

## 代码回退

```bash
git fetch --tags
git checkout stable/pre-ai-materials-2026-06-25
npm install
npm run deploy
```

## Cloudflare 线上版本回退

```bash
npx wrangler versions list --name zui-ben-su-cai-liu
npx wrangler rollback ec54ce5b-20af-4044-8caf-f982a0cea5e7
```

如果要退回 AI 接入前版本，把版本号换成 `ccaf6d4f-f13e-4f05-b78f-93fded8f98b0`。

## 授权或密钥被误删

密钥删了不会删代码，重新设置即可：

```bash
npx wrangler secret put PEXELS_API_KEY
npx wrangler secret put PIXABAY_API_KEY
```

如果没有素材站密钥，网站会自动回退到演示素材库，不会白屏。
