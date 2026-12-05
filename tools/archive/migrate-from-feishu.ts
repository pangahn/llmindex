import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT_ROOT,
  convertBufferToIconWebp,
  saveCategories,
  saveItems,
  saveSite,
  saveTags,
  todayIsoDate,
} from '../catalog-core';
import type { Category, Item, SiteConfig } from '../../src/lib/schema';

// Main repo root (when running inside .worktrees/refactor-astro, go two levels up)
const MAIN_REPO_ROOT = PROJECT_ROOT.includes(`${path.sep}.worktrees${path.sep}`)
  ? path.resolve(PROJECT_ROOT, '..', '..')
  : PROJECT_ROOT;

const CATEGORY_DUPLICATE_TAGS = new Set([
  '编程工具',
  '学术',
  '评测',
  '流程图',
  '插件',
  'API',
]);

function parseEnvFile(filePath: string): Record<string, string> {
  if (!fs.existsSync(filePath)) return {};
  const result: Record<string, string> = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

function extractFieldValue(fieldData: unknown): unknown {
  if (typeof fieldData === 'string' || typeof fieldData === 'number' || typeof fieldData === 'boolean') {
    return fieldData;
  }
  if (Array.isArray(fieldData)) {
    if (fieldData.length === 0) return [];
    if (typeof fieldData[0] === 'object' && fieldData[0] !== null && 'text' in fieldData[0]) {
      return (fieldData as Array<{ text?: string }>).map((x) => x.text ?? '').join('');
    }
    if (typeof fieldData[0] === 'string') {
      return fieldData;
    }
  }
  if (typeof fieldData === 'object' && fieldData !== null && 'link' in fieldData) {
    return (fieldData as { link: string }).link;
  }
  return '';
}

async function fetchFeishuAllRecords(
  token: string,
  appToken: string,
  tableId: string,
  viewId?: string,
): Promise<Array<Record<string, unknown>>> {
  const allItems: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;
  let hasMore = true;

  while (hasMore) {
    const url = new URL(
      `https://open.feishu.cn/open-apis/bitable/v1/apps/${appToken}/tables/${tableId}/records/search`,
    );
    url.searchParams.set('page_size', '200');
    if (pageToken) url.searchParams.set('page_token', pageToken);

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=utf-8',
      },
      body: JSON.stringify(viewId ? { view_id: viewId } : {}),
    });
    const json = (await res.json()) as {
      code: number;
      msg?: string;
      data?: {
        has_more?: boolean;
        page_token?: string;
        items?: Array<{ fields?: Record<string, unknown> }>;
      };
    };

    if (json.code !== 0 || !json.data) {
      throw new Error(`Feishu bitable search error (code=${json.code}): ${json.msg ?? 'unknown'}`);
    }

    for (const record of json.data.items ?? []) {
      const row: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(record.fields ?? {})) {
        row[k] = extractFieldValue(v);
      }
      allItems.push(row);
    }

    hasMore = Boolean(json.data.has_more);
    pageToken = json.data.page_token;
  }

  return allItems;
}

async function tryFetchFromFeishu(env: Record<string, string>): Promise<{
  categories: Array<Record<string, unknown>>;
  items: Array<Record<string, unknown>>;
} | null> {
  const appId = env.FEISHU_APP_ID;
  const appSecret = env.FEISHU_APP_SECRET;
  const bitableId = env.BITABLE_ID;
  const catTableId = env.CATEGORY_TABLE_ID;
  const catViewId = env.CATEGORY_VIEW_ID;
  const itemTableId = env.ITEM_TABLE_ID;
  const itemViewId = env.ITEM_VIEW_ID;

  if (!appId || !appSecret || !bitableId || !catTableId || !itemTableId) {
    console.error('[migrate] .env 缺少飞书配置项，跳过飞书拉取');
    return null;
  }

  try {
    const tokenRes = await fetch('https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ app_id: appId, app_secret: appSecret }),
    });
    const tokenJson = (await tokenRes.json()) as {
      code: number;
      msg?: string;
      tenant_access_token?: string;
    };
    if (tokenJson.code !== 0 || !tokenJson.tenant_access_token) {
      throw new Error(`获取 tenant_access_token 失败: ${tokenJson.msg ?? tokenJson.code}`);
    }

    const categories = await fetchFeishuAllRecords(
      tokenJson.tenant_access_token,
      bitableId,
      catTableId,
      catViewId,
    );
    const items = await fetchFeishuAllRecords(
      tokenJson.tenant_access_token,
      bitableId,
      itemTableId,
      itemViewId,
    );
    console.error(
      `[migrate] 飞书分页全量导出成功: categories=${categories.length}, items=${items.length}`,
    );
    return { categories, items };
  } catch (err) {
    console.error(
      `[migrate] 飞书拉取失败，将回退到本地 links.json: ${err instanceof Error ? err.message : String(err)}`,
    );
    return null;
  }
}

function normalizeItemId(rawId: string, categoryId: string, name: string): string {
  const cleaned = rawId
    .trim()
    .toLowerCase()
    .replace(/_/g, '-')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  // Fix known duplicate IDs per R02-3
  if (cleaned === 'claude') {
    return categoryId === 'coding_assistant' || /code/i.test(name) ? 'claude-code' : 'claude-chat';
  }
  if (cleaned === 'openai') {
    return categoryId === 'coding_assistant' || /codex/i.test(name)
      ? 'openai-codex-cli'
      : 'openai-platform';
  }
  return cleaned;
}

function normalizeCategoryId(rawId: string): string {
  return rawId
    .trim()
    .toLowerCase()
    .replace(/-/g, '_')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

function extractIconBase(rawIcon: string | undefined, rawItemId: string): string {
  if (rawIcon && rawIcon.includes('/')) {
    const file = rawIcon.split('/').pop() ?? '';
    const base = file.replace(/\.(png|jpg|jpeg|webp|svg)$/i, '').toLowerCase();
    if (base) return base;
  }
  return rawItemId.trim().toLowerCase().split('-')[0] || rawItemId.trim().toLowerCase();
}

async function main() {
  const envPath = path.join(MAIN_REPO_ROOT, '.env');
  const env = parseEnvFile(envPath);
  const localLinksPath = path.join(MAIN_REPO_ROOT, 'public', 'data', 'links.json');
  const localImagesDir = path.join(MAIN_REPO_ROOT, 'resources', 'images');

  const localLinks = fs.existsSync(localLinksPath)
    ? (JSON.parse(fs.readFileSync(localLinksPath, 'utf8')) as {
        lastUpdated?: string;
        categories: Record<
          string,
          {
            name: string;
            description: string;
            status: string;
            items: Array<{
              id: string;
              name: string;
              company?: string;
              url: string;
              icon?: string;
              features?: string[];
              status: string;
            }>;
          }
        >;
      })
    : null;

  const feishuData = await tryFetchFromFeishu(env);

  const categories: Category[] = [];
  const rawItems: Array<{
    rawId: string;
    categoryId: string;
    name: string;
    company: string;
    url: string;
    iconBase: string;
    features: string[];
    status: 'active' | 'hidden';
  }> = [];

  if (feishuData) {
    const localCount = localLinks
      ? Object.values(localLinks.categories).reduce((sum, c) => sum + c.items.length, 0)
      : 0;
    const feishuActiveCount = feishuData.items.filter((r) => String(r.status ?? '') === 'active').length;
    console.error(
      `[migrate] 差异对比: 飞书总计 ${feishuData.items.length} 条 (active=${feishuActiveCount}, hidden=${feishuData.items.length - feishuActiveCount}) vs 本地 links.json ${localCount} 条`,
    );

    for (const row of feishuData.categories) {
      const id = normalizeCategoryId(String(row.category_id ?? ''));
      const name = String(row.name ?? '').trim();
      if (!id || !name) continue;
      categories.push({
        id,
        name,
        description: String(row.description ?? '').trim() || `${name}相关 AI 工具与平台`,
        status: String(row.status ?? '').toLowerCase() === 'active' ? 'active' : 'hidden',
      });
    }

    const catOrder = new Map(categories.map((c, idx) => [c.id, idx]));
    const feishuItemsWithIdx = feishuData.items
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => String(row.item_id ?? '').trim() && String(row.name ?? '').trim() && String(row.url ?? '').trim());

    // Group items by category order while preserving relative order inside each category
    feishuItemsWithIdx.sort((a, b) => {
      const ca = catOrder.get(normalizeCategoryId(String(a.row.category_id ?? ''))) ?? 999;
      const cb = catOrder.get(normalizeCategoryId(String(b.row.category_id ?? ''))) ?? 999;
      if (ca !== cb) return ca - cb;
      return a.idx - b.idx;
    });

    for (const { row } of feishuItemsWithIdx) {
      const rawId = String(row.item_id ?? '').trim();
      const categoryId = normalizeCategoryId(String(row.category_id ?? ''));
      const features = Array.isArray(row.features) ? row.features.map(String) : [];
      rawItems.push({
        rawId,
        categoryId,
        name: String(row.name ?? '').trim(),
        company: String(row.company ?? '').trim(),
        url: String(row.url ?? '').trim(),
        iconBase: extractIconBase(undefined, rawId),
        features,
        status: String(row.status ?? '').toLowerCase() === 'active' ? 'active' : 'hidden',
      });
    }
  } else if (localLinks) {
    console.error('[migrate] 使用本地 public/data/links.json 进行迁移');
    for (const [cid, cat] of Object.entries(localLinks.categories)) {
      const categoryId = normalizeCategoryId(cid);
      categories.push({
        id: categoryId,
        name: cat.name.trim(),
        description: cat.description.trim(),
        status: cat.status === 'active' ? 'active' : 'hidden',
      });
      for (const it of cat.items) {
        rawItems.push({
          rawId: it.id,
          categoryId,
          name: it.name.trim(),
          company: (it.company ?? '').trim(),
          url: it.url.trim(),
          iconBase: extractIconBase(it.icon, it.id),
          features: it.features ?? [],
          status: it.status === 'active' ? 'active' : 'hidden',
        });
      }
    }
  } else {
    throw new Error('找不到飞书数据，也不存在本地 public/data/links.json');
  }

  // Deduplicate IDs safely and build final items + tags + icon list
  const usedIds = new Set<string>();
  const iconBasesNeeded = new Set<string>();
  const tagSet = new Set<string>();
  const migrationDate = localLinks?.lastUpdated || todayIsoDate();

  const items: Item[] = [];
  for (const raw of rawItems) {
    let id = normalizeItemId(raw.rawId, raw.categoryId, raw.name);
    if (usedIds.has(id)) {
      const candidate = `${id}-${raw.categoryId.replace(/_/g, '-')}`;
      id = usedIds.has(candidate) ? `${id}-${usedIds.size}` : candidate;
      console.error(`[migrate] 检测到重复 ID "${raw.rawId}" (${raw.name})，自动调整为 "${id}"`);
    }
    usedIds.add(id);

    const cleanedFeatures = raw.features
      .map((f) => f.trim())
      .filter((f) => f.length > 0 && !CATEGORY_DUPLICATE_TAGS.has(f));
    for (const f of cleanedFeatures) tagSet.add(f);

    iconBasesNeeded.add(raw.iconBase);

    items.push({
      id,
      categoryId: raw.categoryId,
      name: raw.name,
      company: raw.company,
      description: '',
      url: raw.url,
      icon: `${raw.iconBase}.webp`,
      features: cleanedFeatures,
      status: raw.status,
      addedAt: migrationDate,
    });
  }

  // Convert referenced PNG icons to 96x96 WebP (skipping orphans & .DS_Store per R02-1)
  let convertedCount = 0;
  let totalWebpBytes = 0;
  const missingSourceIcons: string[] = [];
  const urlPrefix = env.S2_URL_PREFIX || 'https://img.llmindex.link';

  for (const iconBase of Array.from(iconBasesNeeded).sort()) {
    const pngPath = path.join(localImagesDir, `${iconBase}.png`);
    let buf: Buffer | null = null;
    if (fs.existsSync(pngPath)) {
      buf = fs.readFileSync(pngPath);
    } else {
      // Fallback: try downloading from R2 (useful for hidden records whose local PNG was deleted)
      try {
        const res = await fetch(`${urlPrefix}/${iconBase}.png`);
        if (res.ok) {
          buf = Buffer.from(await res.arrayBuffer());
          console.error(`[migrate] 从 R2 补齐缺失图标: ${iconBase}.png`);
        }
      } catch {
        // ignore
      }
    }

    if (buf) {
      const converted = await convertBufferToIconWebp(buf, iconBase);
      convertedCount++;
      totalWebpBytes += converted.bytes;
    } else {
      missingSourceIcons.push(iconBase);
    }
  }

  if (missingSourceIcons.length > 0) {
    console.error(`[migrate] ⚠️ 未找到源图标 (${missingSourceIcons.length}): ${missingSourceIcons.join(', ')}`);
  }

  // Write site.json
  const site: SiteConfig = {
    title: '大模型导航',
    subtitle: '精选中文友好、持续更新的大模型与 AI 工具导航',
    description:
      '大模型导航（llmindex.link）收录常用大语言模型、AI 对话平台、编程助手、学术研究、创意生成与模型开放平台，帮助用户快速发现并对比合适的 AI 工具。',
    keywords: [
      'AI导航',
      '大模型导航',
      '人工智能工具',
      'ChatGPT',
      'Claude',
      'Gemini',
      'DeepSeek',
      'AI编程助手',
      'AI创作工具',
      'LLM',
    ],
    siteUrl: 'https://llmindex.link',
    author: '大模型导航',
    githubUrl: 'https://github.com/pangahn/llmindex',
    contactEmail: '',
    utm: {
      enabled: true,
      source: 'llmindex.link',
    },
    adsense: {
      enabled: false,
      clientId: '',
      slots: {
        topBanner: '',
        midList: '',
      },
    },
    analytics: {
      ga4Id: 'G-YS4P2ZHLNJ',
      baiduId: 'eb1d02c6244bbcfb2938f1fa64cef792',
    },
  };

  // Preserve a clean, predictable tag order
  const preferredTagOrder = [
    '多模态',
    '联网搜索',
    '深度思考',
    '深度研究',
    '智能体',
    '图像生成',
    '图片编辑',
    '视频生成',
    '音乐生成',
    'IDE',
    'CLI',
  ];
  const orderedTags = [
    ...preferredTagOrder.filter((t) => tagSet.has(t)),
    ...Array.from(tagSet).filter((t) => !preferredTagOrder.includes(t)),
  ];

  saveSite(site);
  saveTags(orderedTags);
  saveCategories(categories);
  saveItems(items);

  console.log(
    JSON.stringify(
      {
        source: feishuData ? 'feishu' : 'local_links_json',
        categories: categories.length,
        itemsTotal: items.length,
        itemsActive: items.filter((i) => i.status === 'active').length,
        itemsHidden: items.filter((i) => i.status === 'hidden').length,
        tags: orderedTags,
        iconsConverted: convertedCount,
        iconsTotalKB: Number((totalWebpBytes / 1024).toFixed(1)),
        missingSourceIcons,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
