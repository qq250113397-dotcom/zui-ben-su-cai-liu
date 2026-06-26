# AI Agent 方案评估

目标：每月给牛哥自己产出约 30 条视频素材包，不需要大型智能体平台。

## GitHub 候选

| 项目 | 定位 | 适合度 |
| --- | --- | --- |
| `langchain-ai/langchainjs` | MIT，JS/TS LLM 应用和 agent 框架 | 功能强，但对当前素材工具偏重 |
| `mastra-ai/mastra` | TypeScript AI app/agent 框架 | 生态完整，后续复杂工作流可考虑 |
| `VoltAgent/voltagent` | MIT，TypeScript agent 工程平台 | 更像完整平台，当前阶段偏重 |
| `ollama/ollama` | MIT，本地开源模型 API | 真免费，但需要自己电脑或服务器常开 |

## 当前选择

先不引入重框架，采用轻量 agent 流程：

1. AI 分镜员：Cloudflare Workers AI 把脚本段落变成镜头标题和英文搜索词。
2. 素材搜索员：按搜索词调用 Pexels / Pixabay；没密钥时回退演示素材。
3. 素材打包员：把分镜清单、素材来源和已选素材打成 ZIP。

## 为什么这样做

- 牛哥自己每月 30 条视频，免费额度足够。
- 不新增复杂依赖，部署和回退都简单。
- Cloudflare Worker 里直接跑，和现有架构最贴合。
- 未来如果要做多人协作、记忆、复杂工具调用，再引入 Mastra 或 LangChain.js。

