# LLM INDEX 项目彻底重构方案（评审稿）

> **文档状态**：待专家评审  
> **目标站点**：大模型导航（`https://llmindex.link`）  
> **部署平台**：Vercel  
> **编制日期**：2026-12-05  
> **评审状态**：✅ 有条件通过（Approved with conditions）—— 评审日期 2026-12-05

---

## 〇、评审总结论（评审人批注，实施前必读）

> 批注约定：正文保持原样，评审意见以 **【评审批注 Rxx】** 引用块插入在对应章节之后。严重度分级：
> - 🔴 **阻断**：实施前必须修正或由业主拍板，否则会导致返工、线上事故或违规；
> - 🟠 **重要**：实施过程中必须落实，作为验收项；
> - 🟢 **建议**：可选优化，实施方酌情采纳。

**总体评价**：方案方向正确、取舍克制，与“极简静态导航 + AI 友好本地维护 + AdSense”的需求高度吻合。Astro SSG、Git JSON 单一数据源、同源 WebP + 懒加载、独立本地 Admin 这四个核心决策**全部认可**，无需推翻。评审过程中对仓库进行了实地核查，发现若干**方案未覆盖的落地风险**，主要集中在“托管合规、缓存策略、迁移割接、gitignore 遗留”四处。

**实施前必须关闭的 4 个阻断项**：

| 编号 | 问题 | 处理要求 | 详见 |
| :--- | :--- | :--- | :--- |
| 🔴 B1 | **Vercel Hobby（免费）计划禁止商业用途，Fair Use Guidelines 明确将投放广告（含 AdSense）列为商业使用** | 业主在开启 AdSense 前二选一：升级 Vercel Pro（约 \$20/月），或迁移到允许免费商用的 Cloudflare Pages（本项目 README 显示曾部署于此，纯静态产物迁移成本≈0）。方案需保持托管平台无关 | R01 |
| 🔴 B2 | `/icons/*` 配置 `immutable` 一年强缓存，但图标文件名**不含内容哈希**，替换同名图标后老访客一年内看不到更新 | 改为构建产物带哈希（推荐），或放弃 immutable | R07 |
| 🔴 B3 | 现有 `.gitignore` 含 Python 模板规则 `lib/`、`links.json`、`resources/`、`source/` 等，会**静默忽略新的 `src/lib/schema.ts`、`src/lib/catalog.ts`** | 阶段 1 第一步重写 `.gitignore` | R11 |
| 🔴 B4 | 迁移源头不可靠：`public/data/links.json` 被 gitignore、是 2025-11-28 的本地快照且只含 active 数据；`og-image.png` 只存在于 R2；`resources/source/` 原始素材也未入库 | 增加“割接清单”：飞书全量导出 + 冻结、R2 资产回收、原始素材归档、Vercel 项目配置与密钥清理 | R03、R12 |

**评审对第六章 5 个问题的答复**汇总于文末 **R13**。

---

## 一、用户原始需求

本项目是一个面向中文用户的 AI / 大模型工具导航站，当前收录 9 大分类、128 个 AI 工具。用户希望对其进行一次**彻底重构**，以下是经过多轮讨论确认后的**原始核心需求**：

1. **站点定位与形态**
   - 保持**极简、轻量的静态导航页**定位，不做过度复杂的社区、账号或重型门户功能。
   - 希望站点能够带来**一定的广告收入**。
2. **数据源与后台管理**
   - **不再使用飞书多维表格（Feishu Bitable）** 作为数据存储。
   - 需要一个**可以直接编辑的后台数据管理站点**，直接在**本地启动服务**即可使用。
   - **核心诉求**：本地后台数据管理**不仅要支持手工编辑，更要方便 AI 来操作**（例如批量录入、补全简介、维护分类与图标等）。
   - 同时希望评估：**是否有必要引入免费在线数据库**，还是直接采用本地存储方案更合适。
3. **图标加载性能优化**
   - 解决当前版本的痛点：**打开网页时一次性并发拉取全部 128 个外部图标，加载耗时较长**。需要更优的图标托管与加载机制。
4. **广告变现方式**
   - 用户对广告体系不熟悉，希望先选择**最简单、上手与维护成本最低**的方案。
   - 优先接入 **Google AdSense**，其他复杂变现形态（直客赞助、联盟返佣等）暂不引入，留待后续了解后再扩展。
5. **技术栈与部署偏好**
   - 当前项目部署在 **Vercel** 上。
   - 偏好**简单、轻量、易维护**的前后端方案，认可采用 **Astro** 这类现代静态站点生成方案，避免过度工程化。
6. **视觉风格与功能裁剪**
   - 整体视觉偏向**简洁、朴素、耐看**（暂无强绑定的特定 UI 参考）。
   - **移除外部中文字体**（原 Google Fonts 霞鹜文楷体积较大、国内加载偏慢），改用轻量方案，后续按需再评估。
   - **彻底移除 Ranking 功能**（原 `scripts/ranking-fetch-script.py` Tranco 排名抓取脚本完全废弃，不再保留）。

> **【评审批注 R01 · 🔴阻断 B1】托管平台的商业使用合规**
> - 需求 4（AdSense 变现）与需求 5（Vercel 部署）存在直接冲突：Vercel Hobby 计划仅限个人非商业用途，其 Fair Use Guidelines 将“页面包含广告（如 Google AdSense）”列为商业使用。若当前为 Hobby 计划，上线广告即违反服务条款，存在项目被暂停的风险。（实施前请业主到 Vercel 官网核实最新条款与自身账户计划。）
> - **处理要求**：本次重构可以照常在 Vercel 上推进，但**开启 `adsense.enabled` 之前**必须完成二选一：① 升级 Vercel Pro；② 迁移到 Cloudflare Pages（免费计划允许商用，且本项目历史上就部署在 CF Pages）。
> - **对实施方的约束**：保持产物纯静态、托管平台无关。缓存/安全响应头除了 `vercel.json` 外，同时提供等价的 `public/_headers`（Cloudflare Pages 格式），不使用任何 Vercel 专有运行时能力（Edge Middleware、Vercel 图片优化等）。
> - 另外提醒业主做好**收益预期管理**：本站以中文用户为主，Google 广告与 GA 在中国大陆基本无法加载，大陆流量对 AdSense 收入的贡献接近 0。收入主要来自港澳台及海外华人流量。

---

## 二、现有系统现状与问题诊断

在制定重构方案前，对当前代码库进行了全面审计，实测发现以下关键问题：

### 1. 架构与前端性能 / SEO 问题
- **纯客户端渲染（CSR）导致 SEO 失效**：`public/index.html` 虽配置了完整的 SEO / OG Meta 标签，但页面内容完全依赖前端 `fetch('data/links.json')` 后由 Alpine.js 渲染，搜索引擎抓取到的是空页面；且 `<meta rel="canonical">` 标签语法有误（应为 `<link rel="canonical">`）。
- **首屏资源加载过重且存在冗余**：
  - 128 个 `<img>` 均未设置 `loading="lazy"`、`decoding="async"` 与固定宽高，打开瞬间同时并发拉取 128 张外部子域名（`img.llmindex.link`）PNG 图片。
  - 引入了完整的 Font Awesome CDN（全站仅使用 1 个 GitHub 图标）、外部中文字体（`LXGW WenKai TC`），以及未在 DOM 中实际使用的不蒜子统计脚本。
- **代码耦合与细节缺陷**：交互逻辑全部内联在 HTML 的 `x-data` 字符串中；暗黑模式脚本独立于组件外，存在刷新闪烁（FOUC）、未适配系统偏好主题、`localStorage.setItem('darkmode', null)` 写入字符串 `"null"` 等问题；外链缺少 `rel="noopener noreferrer"`。

### 2. 产品体验问题
- **信息密度不足**：卡片仅显示图标和名称，数据源中已有的 `company` 和 `features` 未呈现，也缺少工具简介，既不利于用户决策，也不利于搜索引擎与 AdSense 内容质量评估。
- **搜索与筛选受限**：点击标签会直接覆写搜索框，无法多标签组合筛选；搜索后空分类标题仍残留显示；移动端（`< 420px`）样式直接将搜索框 `display: none` 隐藏。

### 3. 数据管线与运维痛点
- **飞书 API 分页隐患**：`scripts/import-links-script.py` 硬编码 `page_size(200)` 且未实现翻页逻辑，当前已有 128 条数据，逼近静默截断阈值。
- **ID 与图标文件名强耦合**：通过 `item_id.split('-')[0].png` 隐式映射图标，导致不同分类为复用图标出现重复 `id`（目前 `claude` 和 `openai` 各自重复 2 次）。
- **本地运维链条割裂且依赖过重**：更新图标需手动串联 3 个 Python 脚本（`svg2png` → `tinify` → `cloudflare-upload`），同时构建依赖 `pandas`、`lark-oapi` 等重型 Python 库。

> **【评审批注 R02 · 🟠重要】现状诊断的事实校正（评审人已在仓库中逐项核查）**
> 1. **图标数量**：`resources/images/` 实际为 **128 个 PNG + 1 个 `.DS_Store`**（文档写 129 张，应该是把 `.DS_Store` 也算进去了）。其中只有 **116 个被引用，12 个是孤儿图标**（`meta`、`baixiaoying`、`wanzhi`、`yuewen`、`globe`、`xinghuo`、`codeium`、`internlm`、`sensetime`、`youdao`、`marscode`、`huggingface`）。迁移时只转换被引用的图标，孤儿图标随原始素材一起归档。
> 2. **ID 与图标耦合的位置**：耦合发生在 `import-links-script.py` 生成 `icon` URL 的环节（第 97 行）。前端实际直接使用 `item.icon` 字段。所以重复 ID 在前端的真实危害是：Alpine `x-for` 的 `:key="item.id"` 出现重复 key，有渲染错乱的风险。这条结论不影响方案，但诊断应写准确。
> 3. **重复 ID 明细已确认**：`claude` → Claude（对话）/ Claude Code（编程）；`openai` → Codex CLI（编程）/ OpenAI Platform（API）。正文给出的拆分命名可行。
> 4. **分页隐患的真实影响**：`page_size(200)` 拉取的是**包含 inactive 在内的全部记录**，`status == active` 是拉取之后才过滤的。所以“128 条”并不代表离 200 的阈值还远。飞书表的总记录数需要实际核对。这一点直接影响 B4 的迁移导出。
> 5. **README 已过时**：仓库 README 仍写着“Cloudflare Pages + 飞书多维表格 + Webhook 触发构建”，阶段 4 需要同步重写 README 并删除 `images/workflow.*`。

---

## 三、重构架构与关键技术决策

围绕用户原始需求，整体方案遵循 **“极致做减法、SEO/性能拉满、人机协同友好、平滑接入 AdSense”** 四个原则。

### 决策 1：前端技术栈与部署架构 —— Astro 5（纯静态 SSG）+ Tailwind CSS v4 + Vercel

- **技术选型**：
  - **框架**：Astro 5（`output: 'static'`，构建期生成 100% 完整静态 HTML，零多余客户端框架 JS）。
  - **样式**：Tailwind CSS v4 + CSS 变量主题体系（自动跟随系统 `prefers-color-scheme` + 内联防闪烁脚本）。
  - **交互**：原生轻量 TypeScript（处理即时搜索、`⌘K` 快捷键、多标签组合筛选、分类滚动高亮与暗黑模式切换）。
  - **工具链统一**：彻底移除 Python 环境与所有 `.py` 脚本，全项目统一为单一 Node / TypeScript 工程（推荐 `pnpm`），直接由 Vercel 零配置构建部署。
- **为什么选择 Astro 而非 Next.js / SPA**：
  - 导航站本质是**内容展示型静态站**，Astro 构建输出极小、首屏零水合开销、原生内置 `@astrojs/sitemap`，在 SEO、Lighthouse 性能和运维复杂度上均最优。

> **【评审批注 R03 · 🟢建议 / 🟠重要】技术栈落地细节**
> - ✅ **认可** Astro SSG 选型，不建议改用 Next.js 或 SPA。
> - 🟠 **版本策略**：不要在文档里写死“Astro 5”。实施时采用**当时最新的稳定主版本**，并在 `package.json` 中锁定版本，同时提交 `pnpm-lock.yaml`。`package.json#engines` 加 `.nvmrc` 固定 Node LTS 版本，并与托管平台的 Node 版本保持一致。
> - 🟠 **Tailwind v4 的集成方式**：使用官方的 `@tailwindcss/vite` 插件，**不要**使用旧的 `@astrojs/tailwind` 集成（它只适配 v3）。
> - 🟠 **Zod 依赖**：`src/lib/schema.ts` 直接依赖独立安装的 `zod` 包，**不要**从 `astro:content` / `astro/zod` 导入。这样 CLI、Admin 等 Node 端脚本才能复用同一份 Schema，也能避免 Astro 升级时 Zod 大版本被动跟着变。本项目**不需要**引入 Content Collections，在 `catalog.ts` 里 `import` JSON 后用 `schema.parse()` 校验即可，越简单越好。
> - 🟢 TS 脚本统一用 `tsx` 运行，不需要额外的编译步骤。

---

### 决策 2：数据源选型 —— Git 仓库本地结构化 JSON（暂不引入在线数据库）

#### 方案对比：Git 本地 JSON vs 免费在线数据库

| 维度 | Git 仓库本地 JSON + Zod 校验（**推荐方案**） | 免费在线数据库（Supabase / Turso / D1） |
| :--- | :--- | :--- |
| **数据规模匹配度** | 128~1000 条数据仅几十 KB，文件直读毫秒级，完全够用 | 大材小用，引入不必要的连接层与表迁移 |
| **AI 操作友好度** | **极高**：AI 可直接读写规范 JSON、批量补简介、查重、通过 `git diff` 人工复核并一键回滚 | 较低：需给 AI 配置 DB 凭证或 MCP，误操作缺乏原生 diff 审计 |
| **可用性与运维成本** | **零成本、永不休眠**，Vercel 构建零外部依赖 | 部分免费库有自动暂停策略（如 Supabase 7 天休眠），需维护密钥与连接稳定性 |
| **未来扩展性** | 通过 `src/lib/catalog.ts` 抽象数据读取层，未来如需动态功能可低成本迁至 Turso / D1 | 原生支持用户投稿、点赞、实时统计等动态写入 |

#### 结论
现阶段**采用 Git 仓库内的结构化 JSON 作为单一数据源（Single Source of Truth）**，并通过 **Zod** 在构建期、本地后台和 AI CLI 三端共享同一套 Schema 校验。未来若产品形态演进出在线投稿/点击统计等强动态需求，再基于已解耦的数据访问层平滑迁移至 Turso 或 Cloudflare D1。

#### 数据模型设计（拆分为 3 个语义清晰的 JSON 文件）

1. **`src/data/site.json`**（站点元信息与全局配置）：
   - 站点标题、副标题、SEO 描述、域名；
   - Google AdSense 配置（`enabled`、`clientId`、各广告位 `slotId`）；
   - 分析统计配置（GA4 / 百度统计开关与 ID）。
2. **`src/data/categories.json`**（分类表）：
   ```json
   [
     {
       "id": "chat_assistant",
       "name": "AI对话平台",
       "description": "支持与大模型进行自然语言交互、多模态理解与深度研究的综合平台",
       "order": 1,
       "status": "active"
     }
   ]
   ```
3. **`src/data/items.json`**（工具表 —— 解决旧版 ID 重复、图标强耦合、缺少简介问题）：
   ```json
   [
     {
       "id": "openai-chatgpt",
       "categoryId": "chat_assistant",
       "name": "ChatGPT",
       "company": "OpenAI",
       "description": "OpenAI 推出的旗舰级通用 AI 对话助手，支持多模态交互、联网搜索、深度研究与图像生成。",
       "url": "https://chatgpt.com/",
       "icon": "openai.webp",
       "features": ["多模态", "联网搜索", "深度思考", "深度研究", "图像生成"],
       "order": 1,
       "status": "active",
       "addedAt": "2024-10-01"
     }
   ]
   ```
   - `id` 全局唯一（修复旧版 `claude`、`openai` 重复问题，拆分为 `claude-chat` / `claude-code`、`openai-codex-cli` / `openai-platform`）；
   - `icon` 显式声明文件名，解耦 `id` 与图标文件的隐式绑定，允许多产品安全复用同一图标。

> **【评审批注 R04 · 🟠重要】数据模型需要补充的约束**
> 1. **`order` 字段与数组顺序重复**：JSON 数组本身就有顺序，再加一个 `order` 字段，两者早晚会不一致（AI 新增条目时尤其容易漏改）。**建议删除 `order`，以数组顺序为准**：分类按 `categories.json` 的顺序，工具按 `items.json` 中同一 `categoryId` 条目的相对顺序。Admin 里的“上移/下移”就是移动数组元素，git diff 也更直观。如果坚持保留 `order`，validate 必须检查同一分类内的 `order` 唯一且连续。
> 2. **ID 规范写进 Schema**：item `id` 用正则约束为 kebab-case（`^[a-z0-9]+(-[a-z0-9]+)*$`），并明确“**ID 一经发布不可修改**”（后续的锚点、统计、可能的详情页 URL 都会依赖它）。分类 ID 沿用现有的 snake_case（如 `chat_assistant`），这样不会让已有锚点失效，但需要在 `AGENTS.md` 里写明这两套规则。
> 3. **`status` 枚举**：明确为 `"active" | "hidden"`（或 `archived`），不允许自由文本。迁移时**连同 inactive 记录一起导入**，标记为 `hidden`，不要丢掉历史数据。
> 4. **`addedAt`**：存量 128 条没有真实的收录日期。改为可选字段，存量数据可以留空或统一填迁移日期，新增条目必填。建议同时增加可选的 `updatedAt`。
> 5. **标签（`features`）词表治理**：现有 17 个标签中，有多个与分类 1:1 重合（如 `编程工具` 24 条 = 编程分类 24 条、`API` 28 条 = 模型服务分类 28 条、`学术` 7、`评测` 7、`流程图` 7、`插件` 5）。这类标签对“多标签筛选”没有信息增量。建议：① 迁移时去掉与分类重复的标签；② 在 `site.json`（或独立的 `tags.json`）中维护**受控标签词表**，Schema 只允许词表内的值。否则 AI 批量录入时会出现“深度思考 / 深度推理 / 推理”这类同义标签越来越多的情况。
> 6. **`url` 保持干净**：数据里只存原始 URL，`utm_source` 统一在渲染层追加（已有 URL 带参数时要正确拼接，已带 `utm_` 参数时不重复追加）。validate 要检查 URL 不重复。
> 7. **序列化规范（直接决定 git diff 是否可读）**：所有写 JSON 的入口（迁移脚本、CLI、Admin）都必须走 `catalog-core` 里同一个 `writeJson()`：固定字段顺序（按 Schema 的定义顺序）、2 空格缩进、UTF-8 不转义中文、文件末尾换行；写入方式为先写临时文件再 `rename`，保证原子性。
> 8. **构建闸门**：`build` 脚本定义为 `pnpm catalog:validate && astro build`。数据非法时构建直接失败，坏数据不会被部署上线。

---

### 决策 3：人机双友好的本地管理方案 —— 独立本地 Admin 服务 + AI 专用 CLI

为满足“**人工本地可视化编辑 + AI 高效安全操作 + 生产包零残留**”，设计双入口共用同一套底层 Data Service（`tools/catalog-core.ts`）：

#### 1. 人工入口：独立本地管理服务（`pnpm admin`）
- **为什么采用独立本地服务（如运行在 `localhost:4322`）而非混入 `src/pages/`**：
  - 彻底与 Astro 静态站点物理隔离，主站保持纯粹的 `output: 'static'`，**绝不存在管理后台或写文件接口被误打包发布到 Vercel 线上的安全风险**。
  - 同时支持开发预览（`pnpm dev` 查看前台实时效果，`pnpm admin` 管理后台），互不干扰。
- **核心功能（极简实用）**：
  - 分类管理：新增、编辑、启用/停用、上下调整排序；
  - 工具管理：按分类筛选、搜索、新增/编辑/删除、调整排序、标签维护；
  - 图标上传与一键抓取：支持拖拽上传 PNG/SVG/WebP，或根据工具 URL 自动尝试抓取网站图标，后端调用 `sharp` 自动统一缩放压缩为 `96×96 WebP` 存入 `public/icons/`；
  - 站点与广告配置：可视化修改 `site.json`（如填入 AdSense Publisher ID 与广告位开关）；
  - 一键校验与死链巡检按钮：实时展示数据校验结果与不可达链接列表。

#### 2. AI 操作入口：标准化 CLI 工具集 + `AGENTS.md` 操作规约
- 仓库根目录提供 `AGENTS.md`，明确说明数据文件位置、Zod 字段规范、图标命名规则及标准命令。
- 提供供 AI（或开发者）直接调用的原子 CLI 命令（全部支持 JSON 格式输出，便于 AI 解析结果）：
  - `pnpm catalog:validate`：校验 `site.json` / `categories.json` / `items.json` 是否符合 Schema、检查 ID 唯一性、检查引用的图标文件是否存在；
  - `pnpm catalog:add --json '...'` / `pnpm catalog:update ...`：按 Schema 校验后安全写入数据；
  - `pnpm icon:fetch --url <siteUrl> --name <iconName>`：自动获取目标站点高清图标并转为标准 `96×96 WebP`；
  - `pnpm icon:optimize`：批量将本地新图片转为标准 WebP；
  - `pnpm catalog:check-links`：并发检测所有 `active` 工具的 URL 可达性并输出报告。
- **典型 AI 工作流**：用户只需对 AI 下达自然语言指令（如*“把某某 AI 工具加入编程助手分类，自动拉取图标并补一段中文简介”*），AI 即可自动抓取图标 → 写入标准化 JSON → 运行 `pnpm catalog:validate` 自检 → 用户通过 `git diff` 审核后 `git push` 自动上线。

> **【评审批注 R05 · 🟠重要】本地 Admin 与 CLI 的实现约束**
> - ✅ **认可**“独立本地服务 + CLI + `AGENTS.md`”的双入口架构，也认可底层共用 `catalog-core`。**不建议**现阶段封装 MCP Server（理由见 R13-Q2）。
> - 🟠 **Admin 技术选型需要明确**（原文未指定）。建议：`Hono` + `@hono/node-server`，用 `tsx` 启动；`admin-ui/` 做成**单个静态 HTML 加原生 JS（或 Alpine.js）**，不引入前端构建链，否则 Admin 本身就会变成一个需要维护的项目。
> - 🟠 **安全边界**：Admin 只监听 `127.0.0.1`，不能监听 `0.0.0.0`。Admin 和 CLI 都不包含任何 git commit/push 操作，git 提交始终由人工审核后完成。
> - 🟠 **并发写保护**：人工在 Admin 里编辑的同时，AI 可能正在通过 CLI 或直接改文件，后保存的一方会覆盖另一方的修改。Admin 读取数据时附带文件内容哈希，保存时校验：哈希不一致就返回 409，并提示用户刷新。
> - 🟠 **CLI 对 AI 友好的细节**：
>   - `catalog:add` / `catalog:update` 除了支持 `--json '...'`，还必须支持 `--file <path>` 和 stdin 输入。在 shell 里用单引号包裹含中文和引号的 JSON，AI 很容易出错。
>   - 所有命令成功时退出码为 0、失败时非 0；`--json` 模式下 stdout 只输出机器可读的 JSON，日志全部写到 stderr。
>   - `catalog:validate` 区分 **error**（阻断构建：Schema 不合法、ID 重复、图标文件缺失、引用了不存在的分类）和 **warning**（不阻断：孤儿图标、简介长度超出 25~45 字、URL 重复、标签不在词表内）。
>   - 补充一个 `catalog:format` 命令，按 R04-7 的规范重写 JSON，用来兜底处理 AI 直接手改文件的情况。
> - 🟢 **范围控制**：在三类工作量里，Admin 的投入产出比最低。建议排期顺序为 CLI + `AGENTS.md` → 前台 → Admin MVP（只做工具/分类的增删改、排序、图标上传）。“URL 自动抓取图标”和“死链巡检按钮”在 Admin 里直接调用 CLI 已有的能力即可，不要单独再实现一套。
> - 🟢 **图标自动抓取预期**：各网站 favicon 的质量参差不齐，`icon:fetch` 只作为“尽力而为”的功能，必须人工预览确认。按以下顺序探测：`apple-touch-icon` → manifest 中的 icon → `<link rel=icon>` → `/favicon.ico`，并且优先取尺寸最大的一张。

---

### 决策 4：图标加载性能彻底优化方案

经对本地 `resources/images/` 目录实测：当前全部 **129 张 PNG 图标总大小仅为 716KB**，且与 `links.json` 中的 128 个条目 100% 匹配无缺失。

当前加载慢并非带宽不足，而是由于：**无懒加载导致瞬间 128 个并发请求 + 跨子域名 `img.llmindex.link` 额外握手 + PNG 体积未极致压缩 + CSR 延迟触发图片加载**。

#### 优化组合拳：
1. **统一转换为 `96×96 WebP` 并同源托管**：
   - 使用 `sharp` 将现有 129 张 PNG 一次性迁移转换为 `96×96`（适配 2× Retina 屏幕的 `48×48` 展示尺寸）的 **WebP** 存入 `public/icons/`，全部图标总体积预计可压缩至 **250KB ~ 350KB**。
   - 随 Vercel 全球边缘 CDN 同源分发，复用主文档的 HTTP/2 / HTTP/3 连接，消除外部域名 DNS 解析与 TLS 握手，同时彻底移除 TinyPNG 与 Cloudflare R2 上传流程。
2. **首屏优先 + 折叠下方原生懒加载**：
   - 首页首个分类（约 10~15 张图标）设置 `loading="eager" fetchpriority="high"`，随静态 HTML 立即发起请求，首屏图标总下载量控制在 **~30–40KB**；
   - 其余 110+ 张折叠下方图标全部设置 `loading="lazy" decoding="async"`，并显式声明 `width="48" height="48"`（杜绝布局抖动，保证 CLS = 0）。**打开页面时不再一次性拉取全部图标，滚动到视口附近才按需加载**。
3. **永久强缓存**：
   - 在 `vercel.json` 中为 `/icons/*` 配置 `Cache-Control: public, max-age=31536000, immutable`，老访客再次访问 0 网络请求。
4. **优雅占位与裂图兜底**：
   - 图标容器提供柔和底色占位；加载异常时通过极简降级逻辑展示工具首字母徽章，绝不出现浏览器原生裂图图标。

*(注：暂不采用 CSS Sprite 雪碧图，原因是在 HTTP/2+ 环境下，小 WebP + 原生懒加载已足够快，且单图独立维护成本远低于雪碧图——新增或更换单个图标不会导致全站图片缓存失效。)*

> **【评审批注 R06 · ✅认可】** 对瓶颈原因的分析准确。“同源 96×96 WebP + 原生懒加载 + 不做雪碧图”的组合认可。体积预估 250~350KB 合理（96px WebP 单张约 2~3KB）。
>
> **【评审批注 R07 · 🔴阻断 B2】强缓存与文件名哈希**
> - **问题**：`public/` 目录下的文件按原文件名输出（如 `/icons/openai.webp`），如果再加上 `max-age=31536000, immutable`，某天更换 OpenAI 图标时，老访客会继续看到旧图标长达一年，而且无法主动让缓存失效。
> - **推荐方案 A（构建期哈希）**：图标放在 `src/assets/icons/*.webp`。`catalog.ts` 通过 `import.meta.glob('/src/assets/icons/*.webp', { eager: true, query: '?url', import: 'default' })` 建立“文件名 → 带哈希的 URL”映射，构建后输出为 `/_astro/openai.<hash>.webp`，再对 `/_astro/*` 设置 immutable 缓存。`items.json` 中的 `icon` 字段仍然只写 `openai.webp`，数据层不受影响。
>   - ⚠️ **必须设置 `vite.build.assetsInlineLimit: 0`**。Vite 默认会把小于 4KB 的资源内联成 base64，而本项目几乎所有图标都小于 4KB。不设置的话，全部图标会被塞进 HTML，懒加载也就失效了。
> - **备选方案 B**：保留 `public/icons/`，缓存头改为 `public, max-age=86400, stale-while-revalidate=604800`，代价是老访客每天会做一次协商请求。
> - Admin、CLI、validate 的图标路径统一改为 `src/assets/icons/`（第四章目录结构需要同步修改）。
>
> **【评审批注 R08 · 🟠重要】加载细节修正**
> 1. **去掉 `fetchpriority="high"`**：本页的 LCP 元素大概率是文字区块，不是 48px 的小图标。给 13 张图标都设置 high 优先级反而会和 CSS 抢带宽。首个分类只保留 `loading="eager"`。
> 2. **`alt` 处理**：图标旁边已经有工具名称文本，图标属于装饰性图片，应设置 `alt=""`，避免读屏软件把名称读两遍（这也是 Lighthouse 无障碍项会检查的内容）。
> 3. **裂图兜底**：不要在每个 `<img>` 上写内联 `onerror`，改为由全局脚本统一监听 `error` 事件（用捕获阶段），给出错的卡片加上 class，再用 CSS 显示首字母。
> 4. **OG 分享图（回应第六章 Q3）**：`og-image.png` **只存在于 R2（`img.llmindex.link`），本地仓库中没有这个文件**。阶段 1 必须先下载回来，放入 `public/og-image.png`（1200×630），然后把 `og:image` / `twitter:image` 改为同源的绝对 URL。R2 桶和 `img.llmindex.link` 子域名在新站上线后**保留至少 3 个月**（给外部引用和社交平台缓存留出过渡时间），之后再下线。

---

### 决策 5：Google AdSense 极简变现与过审配套设计

Google AdSense 上手成本最低、无需商务对接，但**纯链接聚合型导航站**在审核阶段最常遭遇 `Low Value Content（低价值内容）` 拒审。因此重构时将过审必备要素一次性设计到位：

1. **内容厚度建设（避免空壳导航站）**：
   - 借助 AI 为现有 128 个工具批量补全 **1 句精炼中文简介（25~45 字）**（写入 `items.json`，用户可在本地后台随时微调）；
   - 完善 9 个分类的引导说明文案，并在首页顶部提供简洁的站点定位导语。
2. **AdSense 审核必备合规页面与文件**：
   - 新增极简静态页面：`/about`（关于本站与收录标准）、`/privacy`（隐私政策，明确说明 Cookie、Google AdSense 及统计脚本使用情况）、`/contact`（联系方式与收录建议）；
   - 预留 `public/ads.txt` 文件位，方便后续直接填入发布商声明；
   - 完善 `sitemap.xml`、`robots.txt`、规范 `<link rel="canonical">` 与 JSON-LD（`WebSite` / `ItemList`）结构化数据。
3. **克制、配置驱动的 `<AdSlot />` 组件**：
   - 仅预留 2 处不破坏极简阅读体验的展示位：**搜索/筛选区下方**（响应式横幅）与 **分类列表中段穿插位**；
   - 受 `src/data/site.json` 中 `adsense.enabled` 与 `clientId` 控制：**未启用或未填写 ID 时完全不渲染 DOM、不留空白**；启用后为容器设置最小高度避免广告加载引发页面跳动（CLS）。

> **【评审批注 R09 · 🟠重要】AdSense 落地补充**
> 1. **ads.txt 不要做成静态占位文件**：改为通过 `src/pages/ads.txt.ts` 端点在构建期根据 `site.json` 生成（内容为 `google.com, pub-XXXX, DIRECT, f08c47fec0942fa0`）。未配置 `clientId` 时不输出该文件，保证单一数据源，也避免线上出现空的或格式错误的 ads.txt。
> 2. **脚本加载**：`adsbygoogle.js` 只在 `enabled && clientId` 时才注入，使用 `async`，全站只加载一次。首期**只用手动广告位，不开启“自动广告”**（自动广告会在页面任意位置插入广告，破坏极简布局，也会造成 CLS）。
> 3. **广告位不能被筛选逻辑隐藏**：“分类列表中段穿插位”必须固定在一个不受搜索和筛选影响的容器里。用 `display:none` 隐藏已加载的广告单元，存在违反 AdSense 政策（隐藏广告）的风险。
> 4. **欧盟/英国用户同意管理（CMP）**：Google 要求向 EEA、英国、瑞士用户投放广告时使用经认证的 CMP。直接启用 AdSense 后台自带的“隐私权和消息”GDPR 消息即可（免费，零开发），隐私政策页面需要提及这一点。
> 5. **AI 生成简介的质量控制**：批量生成 128 条简介属于规模化内容，必须**逐条人工审阅**，确保事实准确，不使用“全球领先”“最强”之类的营销化用语，否则会成为 Low Value Content 拒审的诱因。顺带一提，现有 meta description 中的“全球领先的AI模型导航平台”也建议改为克制、真实的表述。
> 6. **申请时机**：上线后先在 Google Search Console 提交 sitemap，确认页面已被正常收录，再提交 AdSense 申请；不要一上线就申请。
> 7. **安全响应头**：首期**不要配置严格的 CSP**。AdSense 和 GA 需要放行大量动态域名，CSP 配错会直接导致广告不展示。只配置 `X-Content-Type-Options: nosniff`、`Referrer-Policy`、`X-Frame-Options: SAMEORIGIN`（或 `frame-ancestors`）、`Permissions-Policy` 即可。

---

### 决策 6：极简朴素的 UI 与交互升级

保持低干扰、高可读性的极简导航气质，同时修复旧版核心交互缺陷：

- **字体策略**：移除 Google Fonts 霞鹜文楷，采用系统高质量无衬线字体栈（`system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`），首屏零字体网络阻塞。
- **顶部导航栏**：站点名称 + 随时可用的搜索框（支持 `⌘K` / `Ctrl+K` 快速聚焦，**修复移动端 `<420px` 搜索框消失的问题**）+ 暗黑模式切换按钮。
- **分类快速定位 + 多标签筛选**：
  - 提供轻量横向可滚动的分类锚点条，一键直达目标分类；
  - 支持**多标签组合筛选**以及**标签 + 关键词联合搜索**；
  - 筛选后**自动隐藏无匹配结果的空分类**，全部无结果时展示友好的空状态提示与一键重置按钮。
- **卡片信息升级（紧凑克制）**：
  - 由原来的“居中图标 + 名称”升级为更适合阅读的横向/紧凑卡片布局：`48×48` 圆角图标 + 名称 + 公司/来源弱提示 + 1~2 行截断简介 + 精简特性标签（最多展示 2~3 个），信息一眼可读而不显臃肿；
  - 所有外链保留 `?utm_source=llmindex.link`（如有需要可配置开关），并补齐 `target="_blank" rel="noopener noreferrer"`。

> **【评审批注 R10 · 🟠重要】交互与外链细节**
> 1. **`noreferrer` 与商业目标冲突**：`noreferrer` 会让目标网站完全看不到流量来自 llmindex.link。对导航站来说，“出现在被收录站点的来源统计里”本身就是未来谈直客赞助的筹码（需求 4 中已提到后续扩展）。**建议**：只使用 `rel="noopener"`，同时把全站的 `<meta name="referrer" content="unsafe-url">`（当前写法会泄露完整 URL）改为 `strict-origin-when-cross-origin`，目标站点只能看到来源域名。
> 2. **筛选的实现方式**：SSG 已经把全部卡片渲染进 HTML，客户端脚本只需要根据卡片上的 `data-name / data-company / data-desc / data-tags` 属性切换 `hidden`，**不要**再 fetch 一份 JSON 重新渲染。搜索时统一转小写并去除首尾空格。多标签组合筛选的语义明确为 **AND（交集）**。
> 3. **暗黑模式**：采用三态（跟随系统 / 浅色 / 深色）。localStorage 换用新的 key（如 `theme`），首次加载时把旧 key `darkmode` 的值迁移过来后删除。
> 4. 🟢 可选：把筛选状态同步到 URL（`?q=&tags=`），方便分享和回退，成本很低。
> 5. 🟢 移动端快捷键提示（⌘K）只在桌面端显示；`Ctrl+K` 需要 `preventDefault`，否则会触发浏览器地址栏搜索。
> 6. **前台 JS 预算**：首页自有 JS 压缩并 gzip 后 ≤ 10KB，作为验收项（见 R12）。

---

## 四、重构后目标目录结构

```text
llmindex/
├── docs/
│   └── refactor-plan.md         # 本重构设计文档
├── src/
│   ├── data/
│   │   ├── site.json            # 站点配置、SEO、AdSense、统计开关
│   │   ├── categories.json      # 9 大分类数据
│   │   └── items.json           # 128+ AI 工具数据（含中文简介）
│   ├── lib/
│   │   ├── schema.ts            # Zod 数据校验 Schema（构建/Admin/CLI 共用）
│   │   └── catalog.ts           # 数据读取与组装层（为未来扩展数据源解耦）
│   ├── components/
│   │   ├── Header.astro         # 吸顶导航 + 搜索框 + 暗黑模式切换
│   │   ├── CategoryNav.astro    # 分类快速锚点导航
│   │   ├── FilterBar.astro      # 多标签筛选与结果计数
│   │   ├── ToolCard.astro       # 工具卡片（懒加载 WebP + 简介 + 标签 + 兜底）
│   │   ├── AdSlot.astro         # Google AdSense 可配置插槽组件
│   │   └── Footer.astro         # 版权 + 合规页入口（关于/隐私/联系）+ GitHub
│   ├── layouts/
│   │   └── BaseLayout.astro     # SEO/OG/Canonical/JSON-LD + 防闪烁主题脚本
│   ├── pages/
│   │   ├── index.astro          # 静态导航首页
│   │   ├── about.astro          # 关于本站
│   │   ├── privacy.astro        # 隐私政策（AdSense 必备）
│   │   └── contact.astro        # 联系与收录说明
│   └── styles/
│       └── global.css           # Tailwind CSS v4 + 极简主题变量
├── tools/
│   ├── catalog-core.ts          # 数据读写、校验、图标处理核心模块
│   ├── admin-server.ts          # 独立本地管理后台服务（pnpm admin，不进生产包）
│   ├── admin-ui/                # 极简本地后台前端页面
│   └── cli/
│       ├── validate.ts          # 数据与图标完整性校验
│       ├── manage.ts            # AI 友好的增删改查 CLI
│       ├── fetch-icon.ts        # 抓图并转为 96x96 WebP
│       └── check-links.ts       # 死链巡检脚本
├── public/
│   ├── icons/                   # 全部 96x96 WebP 图标（同源 CDN + 永久缓存）
│   ├── favicon.png
│   ├── robots.txt
│   └── ads.txt                  # Google AdSense ads.txt 占位
├── AGENTS.md                    # 面向 AI 助手的仓库操作规范与命令说明
├── astro.config.mjs             # Astro 静态构建与 Sitemap 配置
├── vercel.json                  # /icons/* 强缓存与基础安全响应头
└── package.json
```

> **【评审批注 R11 · 🔴阻断 B3】目录结构与 `.gitignore`**
> - **现有 `.gitignore` 是 Python 模板**，其中 `lib/`、`build/`、`source/`、`svg/`、`resources/`、`links.json` 等规则会命中新结构：**`src/lib/schema.ts` 和 `src/lib/catalog.ts` 会被静默忽略、不进入仓库**，Vercel 构建时直接失败。阶段 1 的第一步必须**整体重写 `.gitignore`**，换成 Node/Astro 版本（`node_modules/`、`dist/`、`.astro/`、`.env*`、`.DS_Store`、`.vercel/` 等）。另外，当前规则 `.Ds_Store` 的大小写写错了。
> - 目录结构需要做以下调整：
>   - `public/icons/` → `src/assets/icons/`（见 R07 方案 A）；
>   - `public/ads.txt` → `src/pages/ads.txt.ts`（见 R09-1）；
>   - 新增 `public/og-image.png`、`public/_headers`（见 R01、R08-4）；
>   - 新增 `tools/cli/migrate-from-feishu.ts`（一次性迁移脚本，执行完成后删除，或移入 `tools/archive/`）、`tools/cli/format.ts`；
>   - 新增 `.nvmrc`、`tsconfig.json`、`pnpm-lock.yaml`，以及重写后的 `README.md`；
>   - 如果采纳 R04-5，新增 `src/data/tags.json`（或并入 `site.json`）。
> - 🟢 `favicon.png` 目前只有 16×16 一种尺寸，建议补充 `favicon.svg`（或 32/180 尺寸）和 `apple-touch-icon.png`。

---

## 五、分阶段实施路线图

1. **阶段 1：基线准备与数据资产迁移**
   - 切出重构分支（如 `refactor/astro`，保留 `main` 完整历史可回退）；
   - 初始化 Astro 5 + Tailwind CSS v4 + TypeScript + Zod + Sharp 工程；
   - 编写一次性迁移脚本：读取现有 `public/data/links.json` 拆分生成 `site.json`、`categories.json`、`items.json`（修复 `claude`/`openai` 重复 ID）；
   - 批量将 `resources/images/` 中 129 张 PNG 转换为 `96×96 WebP` 放入 `public/icons/`；
   - 为全部 128 个工具生成高质量中文简介初稿并写入 `items.json`。
2. **阶段 2：前台极简静态站与 SEO / AdSense 配套**
   - 实现 `BaseLayout`、首页卡片网格、即时搜索（含 `⌘K` 和移动端适配）、多标签筛选、分类锚点与无闪烁暗黑模式；
   - 实现 `/about`、`/privacy`、`/contact` 页面、`ads.txt` 与可开关 `<AdSlot />` 组件；
   - 配置 `sitemap.xml`、`robots.txt`、`vercel.json` 缓存头与安全头。
3. **阶段 3：本地 Admin 后台与 AI 操作工具集**
   - 实现 `tools/catalog-core.ts` 与 AI CLI 命令（校验、增改、抓图转 WebP、死链检查）；
   - 实现独立本地 `pnpm admin` Web 管理台（分类/工具编辑、排序、图标上传/抓取、广告配置）；
   - 编写 `AGENTS.md`，使任何 AI 助手打开仓库即可规范操作数据。
4. **阶段 4：清理旧资产与全面验收**
   - 清理废弃的 Python 脚本（含 `ranking-fetch-script.py`）、`pyproject.toml`、`requirements.txt`、`resources/` 与 `uploaded_files.txt`；
   - 本地生产构建验收：检查静态 HTML 产出、验证 Lighthouse（Performance / SEO / Accessibility / Best Practices）、验证图标懒加载与体积、测试 `pnpm admin` 与 AI CLI 闭环；
   - 部署至 Vercel Preview 环境进行线上实测，验收无误后合并至 `main`。

> **【评审批注 R12 · 🔴阻断 B4 / 🟠重要】路线图调整、割接清单与量化验收标准**
>
> **(1) 路线图调整**
> - **新增阶段 0（业主决策，半天内完成）**：确定 B1 的托管方案、R13-Q5 的统计方案和 utm 开关，确认标签词表的清理原则。
> - **“生成 128 条中文简介”从阶段 1 移到阶段 3 末尾**：先把 CLI 和 `AGENTS.md` 做好，再用 AI 按规范流程批量补齐简介。这本身就是对“AI 操作数据”闭环的一次真实验收（dogfooding）。在此之前，前台卡片对空简介做优雅降级处理。
> - 阶段 1 的第一步改为：重写 `.gitignore`（B3）→ 初始化工程。
>
> **(2) 数据迁移与割接清单（B4，逐项打勾）**
> - [ ] 从飞书**分页全量导出**分类表和工具表（**包括 inactive 记录**），与本地 `links.json` 快照（2025-11-28）做差异比对，以飞书数据为准；
> - [ ] 迁移完成后**冻结飞书表格编辑**，从此以 `src/data/*.json` 为唯一数据源；
> - [ ] 从 R2 下载 `og-image.png` 及其他只存在于 R2 的资产（与 `uploaded_files.txt` 对照）；
> - [ ] `resources/source/`（79 张原始图）、`resources/svg/` 等原始素材属于**未入库的本地资产**，阶段 4 中**归档而不是删除**（移到仓库外的备份目录或网盘）。12 个孤儿图标也一并归档；
> - [ ] 托管平台项目设置：Framework Preset 改为 Astro，Build Command 改为 `pnpm build`，Output Directory 改为 `dist`，并设置 Node 版本；**删除飞书、Cloudflare、TinyPNG 相关的环境变量**；停用飞书 Webhook / Deploy Hook；
> - [ ] 本地 `.env` 中的飞书 App Secret、Cloudflare R2 密钥、TinyPNG Key 等在下线后**作废或轮换**；
> - [ ] 🟢 可选：继续生成 `/data/links.json`（由新数据导出，保持旧格式），兼容可能存在的外部调用方，观察一段时间后再移除；
> - [ ] 回滚预案：合并到 `main` 后如有问题，用托管平台的“回滚到上一次部署”功能，并保留旧版最后一个可用部署。
>
> **(3) 量化验收标准（阶段 4 逐项出具结果）**
>
> | 维度 | 验收标准 |
> | :--- | :--- |
> | SEO 可见性 | `curl` 首页 HTML，能直接看到全部 active 工具的名称和简介；canonical、OG、JSON-LD 通过 Google 富媒体结果测试 |
> | 性能（移动端 Lighthouse，关闭广告） | Performance ≥ 95，SEO = 100，Accessibility ≥ 95，Best Practices ≥ 95 |
> | 稳定性（开启广告） | CLS ≤ 0.05 |
> | 首屏请求 | 首屏图标请求数 ≤ 首个分类条目数；没有任何第三方字体或 CSS 请求；首页自有 JS（gzip）≤ 10KB |
> | 数据闸门 | 故意写入一条非法数据，`pnpm build` 必须失败并给出清晰的错误信息 |
> | AI 闭环 | 用 AI 按 `AGENTS.md` 从零新增 1 个工具（包括抓取图标），全程不手改文件，`git diff` 结果干净、格式规范 |
> | 功能对等 | 旧站所有功能（搜索、标签、暗黑模式、分类展示、外链 utm）在新站均有对应实现，`< 420px` 宽度下搜索框可用 |

---

## 六、提请专家重点评审的问题清单

为提高评审效率，建议专家重点关注以下 5 个技术与产品决策点并给出意见：

1. **数据源选型是否稳妥**：对于当前 128 条（预期 1~2 年内 < 1000 条）的极简导航站，放弃在线免费数据库而采用 **Git 本地 JSON + Zod + 数据抽象层**，是否在长期演进上存在盲区？
2. **本地后台架构边界**：将本地管理后台做成**完全独立的本地服务（`pnpm admin`）**而非集成进 Astro 路由，确保零生产包污染，是否是最优解？对于让 AI 直接操作数据，**“JSON 文件 + 标准化 CLI + `AGENTS.md`”** 之外，是否有必要再额外封装本地 MCP Server？
3. **图标加载优化方案**：采用 **同源 `96×96 WebP` + 首屏 `eager` / 其余 `loading="lazy"` + Vercel 强缓存** 替代原 Cloudflare R2，是否在首屏速度、仓库体积（约 300KB）和维护成本之间达到了最佳平衡？是否需要考虑原 `img.llmindex.link` 外部引用的兼容（如 OG 分享图 `og-image.png`）？
4. **Google AdSense 过审可行性**：仅靠首页补充工具简介 + 分类说明 + 合规三页（关于/隐私/联系），对于导航站申请 Google AdSense 是否足够，还是建议增加极简的“工具详情页”或“专题精选/使用指南”以进一步提升过审率与长尾 SEO 流量？
5. **待确认的小项**：
   - 原站挂有 Google Analytics（`G-YS4P2ZHLNJ`）与百度统计，重构后是否保留二者或仅保留 GA4（或改用 Vercel Analytics / Cloudflare Web Analytics 等更轻量方案）？
   - 外链附加的 `?utm_source=llmindex.link` 参数是否继续保留？

---

## 七、评审答复（R13）

> **【评审批注 R13】对第六章问题清单的逐项答复**
>
> **Q1 数据源选型 → ✅ 同意 Git JSON + Zod + 数据抽象层，没有明显的长期盲区。**
> 1000 条以内的数据量，JSON 的读写、diff、回滚体验都优于任何在线数据库。唯一需要留意的盲区是**“用户投稿、点击统计”这类需要运行时写入的功能**，但这类功能也不一定要迁移数据库：投稿可以用表单服务或 GitHub Issue 模板，点击统计可以交给统计工具的出站事件。真正需要迁移的触发条件是“需要在运行时由访客写入数据”，在此之前不要提前抽象，`catalog.ts` 只做到“读取并组装”这一层即可。
>
> **Q2 本地后台边界 → ✅ 独立本地服务是正确选择；❌ 现阶段不需要 MCP Server。**
> 主流 AI 编程助手本身就能读写文件、执行命令，“规范 JSON + 带 `--json` 输出的 CLI + `AGENTS.md`”已经覆盖 MCP 能提供的全部能力，而且 MCP 还会带来额外的进程、配置和版本维护成本。以后如果需要在**不打开仓库的对话客户端**里管理数据，再基于 `catalog-core` 用一层薄封装接入 MCP 即可，届时成本很低。
>
> **Q3 图标方案 → ✅ 同源 WebP + 懒加载方案平衡得当；但必须修正 R07 的缓存哈希问题。** 仓库增加约 300KB 完全可以接受。OG 图需要从 R2 回收到同源，R2 保留 3 个月过渡期，详见 R08-4。
>
> **Q4 AdSense 过审 → 首期不做工具详情页，按“上线 → 收录 → 申请 → 被拒再加厚”的顺序推进。**
> 只有 25~45 字简介的工具详情页属于典型的薄内容（thin content）或门页，反而会拉低全站质量评分，**不建议**首期上线。首期按方案执行（首页简介 + 分类导语 + 合规三页 + 在 `/about` 中写清收录标准）。如果被拒，按以下顺序加厚内容：① 为分类做落地页（每页 300 字以上的原创选型建议 + 该分类工具列表）；② 3~5 篇高质量的专题或使用指南。只有当每个工具都能提供 300 字以上的原创内容（使用场景、价格、优缺点）时，才考虑做详情页。同时提醒：导航类站点过审本身就有一定难度，业主需要做好多轮申请的准备。
>
> **Q5 待确认小项（评审建议，由业主最终拍板）**：
> - **统计**：**保留百度统计 + GA4**，移除不蒜子。理由：GA 在中国大陆基本无法加载，只看 GA 会严重低估大陆流量；而 GA4 的海外流量数据和 AdSense 联动有价值。两者都通过 `site.json` 开关配置，异步加载。Vercel Analytics 与托管平台绑定（与 R01 冲突），暂不采用。
> - **utm_source**：**保留**，做成 `site.json` 中的开关，在渲染层统一追加（见 R04-6）。它与 R10-1 的 Referrer 策略一起，构成未来谈直客合作时的流量凭证。
>
> ---
> **评审结论**：✅ **有条件通过**。关闭 B1~B4 四个阻断项、落实各项 🟠 批注后，即可交付实施。🟢 项由实施方根据工期自行决定是否采纳。
