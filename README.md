# 大模型导航（LLM Index / llmindex）

干净无套壳的 AI 工具导航与前沿大模型官网入口：[https://llmindex.link/](https://llmindex.link/)  
LLM Index (`llmindex.link`) — A clean, curated AI tools directory with direct official links to frontier LLMs, coding agents, AI search, academic research, and leaderboards: [https://llmindex.link/en/](https://llmindex.link/en/)

## 架构特点

- **纯静态 SSG**：基于 Astro + Tailwind CSS v4 构建，构建期产出完整静态 HTML、Sitemap 与 JSON-LD 结构化数据，无多余前端框架运行时，托管平台无关（支持 Cloudflare Pages / Workers Static Assets / Vercel）。
- **Git JSON 单一数据源**：分类、工具、受控标签与站点配置均以规范 JSON 存于 `src/data/`，通过共享 Zod Schema（`src/lib/schema.ts`）在构建期、CLI 与本地后台三端统一校验。
- **同源 WebP 图标与懒加载**：全部图标统一压缩为 `96×96 WebP`（`src/assets/icons/`），构建期自动附加内容哈希并配置 `immutable` 缓存；首屏首个分类立即加载，其余分类原生懒加载。
- **人机双友好本地管理**：
  - 人工入口：独立本地 Hono 管理后台（`pnpm admin`，仅监听 `127.0.0.1:4322`，带文件哈希并发冲突保护），不进入生产构建包。
  - AI 入口：标准化 CLI 工具集 + [`AGENTS.md`](./AGENTS.md) 操作规约，修改后通过 `git diff` 审核发布。
- **AdSense 合规配套**：内置 `/about`、`/privacy`、`/contact` 页面，配置驱动的 `<AdSlot />` 与条件式 `/ads.txt` 端点（未开启时零 DOM 渲染）。

## 快速开始

环境要求：Node.js ≥ 22（见 `.nvmrc`）、pnpm ≥ 9。

```bash
# 安装依赖
pnpm install

# 启动前台开发预览（默认 http://localhost:4321）
pnpm dev

# 启动独立本地管理后台（http://127.0.0.1:4322）
pnpm admin

# 数据校验 + 生产构建（输出至 dist/）
pnpm build

# 类型与模板检查
pnpm check
```

## 常用数据维护命令

```bash
pnpm catalog:validate --json      # 校验 Schema、ID 唯一性与图标完整性
pnpm catalog:format --json        # 按统一规范格式化 src/data/*.json
pnpm catalog:list --missing-desc  # 列出缺少简介的工具
pnpm catalog:add --file item.json # 新增工具（支持 --file / --data / --stdin）
pnpm catalog:update --file p.json # 更新工具（支持批量数组）
pnpm catalog:check-links --json   # 并发检测 active 链接可达性
pnpm icon:fetch --url <url> --name <name> --json
pnpm icon:optimize --input <file-or-dir> --json
```

更多面向 AI 助手的字段规范与操作流请见 [`AGENTS.md`](./AGENTS.md)。

## 部署说明

项目输出纯静态目录 `dist/`，同时内置 `public/_headers`（Cloudflare Pages / Workers Static Assets）与 `vercel.json`（Vercel）：

- **Build command**: `pnpm build`
- **Output directory**: `dist`
- **Node version**: `24`（或 ≥ 22）

> 提示：若计划开启 Google AdSense，请确认所用托管计划允许商业用途（Cloudflare Pages 免费计划允许商用；Vercel 需使用 Pro 及以上计划）。
