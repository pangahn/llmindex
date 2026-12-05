# AGENTS.md — 大模型导航（llmindex）AI 助手操作规约

本仓库采用 **Astro 纯静态 SSG + Git JSON 单一数据源 + Zod Schema 校验** 架构。任何 AI 助手在维护目录数据、分类或图标时，请严格遵循以下规约。

## 1. 核心数据与资产路径

- `src/data/site.json`：站点元信息、SEO 描述、UTM 开关、Google AdSense 与统计配置。
- `src/data/tags.json`：受控标签词表（`features` 字段只应使用此词表中的标签）。
- `src/data/categories.json`：分类列表，**数组顺序即展示顺序**（无 `order` 字段）。
- `src/data/items.json`：AI 工具列表，**同一分类内的数组相对顺序即展示顺序**（无 `order` 字段）。
- `src/assets/icons/*.webp`：同源 `96×96 WebP` 图标资源（构建期自动带内容哈希输出）。
- `src/lib/schema.ts`：构建、CLI、本地 Admin 三端共享的 Zod Schema。

## 2. 强制命名与数据约束

1. **分类 ID**：`snake_case`（正则 `^[a-z0-9]+(_[a-z0-9]+)*$`），例如 `chat_assistant`。
2. **工具 ID**：`kebab-case`（正则 `^[a-z0-9]+(-[a-z0-9]+)*$`），全局唯一，例如 `openai-chatgpt`、`claude-code`。**ID 一经发布不可修改**。
3. **状态字段**：仅允许 `"active"` 或 `"hidden"`。停用工具请将 `status` 改为 `"hidden"` 而非直接删除历史记录。
4. **URL 规范**：只存储干净的原始 URL，**禁止**写入 `utm_source` 等追踪参数（前台渲染层会自动按 `site.json` 追加）。
5. **中文简介规范**：每个 `active` 工具建议填写 **25~45 字** 的客观中文简介，突出核心功能与适用场景；**禁止**使用“全球领先”“最强”“第一”等夸大营销表述。
6. **受控标签**：`features` 必须从 `src/data/tags.json` 中选取；不要添加与分类名 1:1 重复的冗余标签（如给编程分类加“编程工具”）。
7. **图标规范**：`icon` 字段只写文件名（如 `openai.webp`），对应 `src/assets/icons/openai.webp`；多个同厂商产品可安全复用同一图标文件。

## 3. 标准 CLI 命令（优先使用 CLI 而非直接手改 JSON）

所有 CLI 均支持 JSON 输出与非零退出码报错（若需将 stdout 直接管道给 JSON 解析器，建议使用 `pnpm -s` 隐藏 pnpm 横幅）：

```bash
# 查看目录数据（支持按分类、状态、缺失简介筛选）
pnpm catalog:list --missing-desc
pnpm catalog:list --category coding_assistant --status active

# 抓取目标网站图标并自动转为 96x96 WebP（存入 src/assets/icons/）
pnpm icon:fetch --url https://example.com --name example --json

# 批量或单个优化本地图片为 96x96 WebP
pnpm icon:optimize --input /path/to/logo.png --name example --json

# 新增工具（推荐使用 --file 或 stdin 传入 JSON，避免 shell 转义中文/引号出错）
pnpm catalog:add --file /tmp/new-item.json
cat <<'EOF' | pnpm catalog:add --stdin
{
  "id": "example-ai",
  "categoryId": "efficiency_suite",
  "name": "Example AI",
  "company": "Example",
  "description": "面向文档整理与知识检索的 AI 效率助手，支持多格式解析与摘要生成。",
  "url": "https://example.com/",
  "icon": "example.webp",
  "features": ["联网搜索", "智能体"],
  "status": "active"
}
EOF

# 更新已有工具（支持单条对象或对象数组批量更新）
pnpm catalog:update --file /tmp/patches.json

# 规范化序列化格式（固定字段顺序、2 空格缩进、不转义中文、末尾换行）
pnpm catalog:format --json

# 校验全量数据与图标完整性（构建闸门：error 阻断，warning 提示）
pnpm catalog:validate --json

# 并发检测 active 链接可达性
pnpm catalog:check-links --json
```

## 4. 新增一个工具的标准闭环

1. 先用 `pnpm icon:fetch --url <url> --name <iconName> --json` 尝试抓图；若抓图不理想，请提示用户人工替换。
2. 通过 `pnpm catalog:add --stdin` 或 `--file` 写入工具信息（含 25~45 字客观中文简介与受控标签）。
3. 运行 `pnpm catalog:validate --json`，确认 `ok: true` 且无新增预期外 warning。
4. **不要自动执行 `git commit` 或 `git push`**，将 `git diff` 留给用户审阅后提交。
