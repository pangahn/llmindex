import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  CategoriesSchema,
  ItemsSchema,
  SiteConfigSchema,
  TagsSchema,
  type Category,
  type Item,
  type SiteConfig,
} from '../src/lib/schema';
import { stripUtmParams } from '../src/lib/url';

export const PROJECT_ROOT = path.resolve(import.meta.dirname, '..');
export const DATA_DIR = path.join(PROJECT_ROOT, 'src', 'data');
export const ICONS_DIR = path.join(PROJECT_ROOT, 'src', 'assets', 'icons');

export const SITE_PATH = path.join(DATA_DIR, 'site.json');
export const TAGS_PATH = path.join(DATA_DIR, 'tags.json');
export const CATEGORIES_PATH = path.join(DATA_DIR, 'categories.json');
export const ITEMS_PATH = path.join(DATA_DIR, 'items.json');

export interface CatalogDataset {
  site: SiteConfig;
  tags: string[];
  categories: Category[];
  items: Item[];
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  code: string;
  file: string;
  target?: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  stats: {
    categoriesTotal: number;
    categoriesActive: number;
    itemsTotal: number;
    itemsActive: number;
    itemsHidden: number;
    iconsCount: number;
    tagsCount: number;
  };
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canonicalizeSite(site: SiteConfig): SiteConfig {
  const parsed = SiteConfigSchema.parse(site);
  return {
    title: parsed.title,
    subtitle: parsed.subtitle,
    description: parsed.description,
    keywords: parsed.keywords,
    siteUrl: parsed.siteUrl,
    author: parsed.author,
    githubUrl: parsed.githubUrl,
    contactEmail: parsed.contactEmail,
    utm: {
      enabled: parsed.utm.enabled,
      source: parsed.utm.source,
    },
    adsense: {
      enabled: parsed.adsense.enabled,
      clientId: parsed.adsense.clientId,
      slots: {
        topBanner: parsed.adsense.slots.topBanner,
        midList: parsed.adsense.slots.midList,
      },
    },
    analytics: {
      ga4Id: parsed.analytics.ga4Id,
      baiduId: parsed.analytics.baiduId,
    },
  };
}

export function canonicalizeCategory(cat: Category): Category {
  return {
    id: cat.id,
    name: cat.name.trim(),
    description: cat.description.trim(),
    status: cat.status,
  };
}

export function canonicalizeItem(item: Item): Item {
  const result: Item = {
    id: item.id,
    categoryId: item.categoryId,
    name: item.name.trim(),
    company: (item.company ?? '').trim(),
    description: (item.description ?? '').trim(),
    url: stripUtmParams(item.url),
    icon: item.icon.trim().toLowerCase(),
    features: Array.from(new Set((item.features ?? []).map((f) => f.trim()).filter(Boolean))),
    status: item.status,
  };
  if (item.addedAt) result.addedAt = item.addedAt;
  if (item.updatedAt) result.updatedAt = item.updatedAt;
  return result;
}

/**
 * Atomic JSON writer (R04-7): 2-space indent, UTF-8 without escaping Chinese,
 * trailing newline, write temp file in same directory then rename.
 */
export function writeJsonAtomic(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const content = `${JSON.stringify(data, null, 2)}\n`;
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, content, 'utf8');
  fs.renameSync(tmpPath, filePath);
}

export function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function computeCatalogHash(): string {
  const hash = crypto.createHash('sha256');
  for (const file of [SITE_PATH, TAGS_PATH, CATEGORIES_PATH, ITEMS_PATH]) {
    hash.update(path.basename(file));
    hash.update('\0');
    if (fs.existsSync(file)) {
      hash.update(fs.readFileSync(file));
    }
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}

export function loadCatalog(): CatalogDataset {
  const site = SiteConfigSchema.parse(readJsonFile(SITE_PATH));
  const tags = TagsSchema.parse(readJsonFile(TAGS_PATH));
  const categories = CategoriesSchema.parse(readJsonFile(CATEGORIES_PATH));
  const items = ItemsSchema.parse(readJsonFile(ITEMS_PATH));
  return { site, tags, categories, items };
}

export function saveSite(site: SiteConfig): SiteConfig {
  const clean = canonicalizeSite(site);
  writeJsonAtomic(SITE_PATH, clean);
  return clean;
}

export function saveTags(tags: string[]): string[] {
  const clean = TagsSchema.parse(Array.from(new Set(tags.map((t) => t.trim()).filter(Boolean))));
  writeJsonAtomic(TAGS_PATH, clean);
  return clean;
}

export function saveCategories(categories: Category[]): Category[] {
  const parsed = CategoriesSchema.parse(categories).map(canonicalizeCategory);
  writeJsonAtomic(CATEGORIES_PATH, parsed);
  return parsed;
}

export function saveItems(items: Item[]): Item[] {
  const parsed = ItemsSchema.parse(items).map(canonicalizeItem);
  writeJsonAtomic(ITEMS_PATH, parsed);
  return parsed;
}

export function listIconFiles(): string[] {
  if (!fs.existsSync(ICONS_DIR)) return [];
  return fs
    .readdirSync(ICONS_DIR)
    .filter((f) => f.endsWith('.webp'))
    .sort();
}

export async function convertBufferToIconWebp(
  input: Buffer,
  iconName: string,
): Promise<{ filename: string; path: string; bytes: number }> {
  const baseName = iconName
    .trim()
    .toLowerCase()
    .replace(/\.webp$/i, '')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!baseName) {
    throw new Error('无效的图标文件名');
  }
  const filename = `${baseName}.webp`;
  const targetPath = path.join(ICONS_DIR, filename);
  fs.mkdirSync(ICONS_DIR, { recursive: true });

  const outputBuffer = await sharp(input)
    .resize(96, 96, {
      fit: 'contain',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .webp({ quality: 82, effort: 6 })
    .toBuffer();

  const tmpPath = `${targetPath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tmpPath, outputBuffer);
  fs.renameSync(tmpPath, targetPath);

  return { filename, path: targetPath, bytes: outputBuffer.length };
}

export function validateCatalog(): ValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  let site: SiteConfig | null = null;
  let tags: string[] = [];
  let categories: Category[] = [];
  let items: Item[] = [];

  // 1. Parse site.json
  try {
    site = SiteConfigSchema.parse(readJsonFile(SITE_PATH));
  } catch (err) {
    errors.push({
      level: 'error',
      code: 'SCHEMA_SITE',
      file: 'src/data/site.json',
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // 2. Parse tags.json
  try {
    tags = TagsSchema.parse(readJsonFile(TAGS_PATH));
    const seenTags = new Set<string>();
    for (const tag of tags) {
      if (seenTags.has(tag)) {
        warnings.push({
          level: 'warning',
          code: 'DUPLICATE_TAG',
          file: 'src/data/tags.json',
          target: tag,
          message: `标签词表中存在重复标签: ${tag}`,
        });
      }
      seenTags.add(tag);
    }
  } catch (err) {
    errors.push({
      level: 'error',
      code: 'SCHEMA_TAGS',
      file: 'src/data/tags.json',
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // 3. Parse categories.json
  try {
    categories = CategoriesSchema.parse(readJsonFile(CATEGORIES_PATH));
  } catch (err) {
    errors.push({
      level: 'error',
      code: 'SCHEMA_CATEGORIES',
      file: 'src/data/categories.json',
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // 4. Parse items.json
  try {
    items = ItemsSchema.parse(readJsonFile(ITEMS_PATH));
  } catch (err) {
    errors.push({
      level: 'error',
      code: 'SCHEMA_ITEMS',
      file: 'src/data/items.json',
      message: err instanceof Error ? err.message : String(err),
    });
  }

  // Cross-file checks
  const categoryIds = new Set<string>();
  for (const cat of categories) {
    if (categoryIds.has(cat.id)) {
      errors.push({
        level: 'error',
        code: 'DUPLICATE_CATEGORY_ID',
        file: 'src/data/categories.json',
        target: cat.id,
        message: `重复的分类 ID: ${cat.id}`,
      });
    }
    categoryIds.add(cat.id);
  }

  const tagVocab = new Set(tags);
  const existingIcons = new Set(listIconFiles());
  const usedIcons = new Set<string>();
  const itemIds = new Set<string>();
  const seenUrls = new Map<string, string>();

  for (const item of items) {
    if (itemIds.has(item.id)) {
      errors.push({
        level: 'error',
        code: 'DUPLICATE_ITEM_ID',
        file: 'src/data/items.json',
        target: item.id,
        message: `重复的工具 ID: ${item.id}`,
      });
    }
    itemIds.add(item.id);

    if (!categoryIds.has(item.categoryId)) {
      errors.push({
        level: 'error',
        code: 'UNKNOWN_CATEGORY',
        file: 'src/data/items.json',
        target: item.id,
        message: `工具 ${item.id} 引用了不存在的分类: ${item.categoryId}`,
      });
    }

    usedIcons.add(item.icon);
    if (!existingIcons.has(item.icon)) {
      errors.push({
        level: 'error',
        code: 'MISSING_ICON',
        file: 'src/data/items.json',
        target: item.id,
        message: `工具 ${item.id} 引用的图标文件不存在: src/assets/icons/${item.icon}`,
      });
    }

    // URL check: clean of utm_ & duplicate warning
    if (/[?&]utm_/i.test(item.url)) {
      warnings.push({
        level: 'warning',
        code: 'URL_CONTAINS_UTM',
        file: 'src/data/items.json',
        target: item.id,
        message: `工具 ${item.id} 的 URL 包含 utm 参数，建议运行 pnpm catalog:format 清理`,
      });
    }
    const normalizedUrl = item.url.replace(/\/+$/, '').toLowerCase();
    const prevId = seenUrls.get(normalizedUrl);
    if (prevId) {
      warnings.push({
        level: 'warning',
        code: 'DUPLICATE_URL',
        file: 'src/data/items.json',
        target: item.id,
        message: `工具 ${item.id} 与 ${prevId} 的 URL 重复: ${item.url}`,
      });
    } else {
      seenUrls.set(normalizedUrl, item.id);
    }

    // Controlled tag vocab warning (R04-5 / R05)
    for (const feature of item.features) {
      if (!tagVocab.has(feature)) {
        warnings.push({
          level: 'warning',
          code: 'UNCONTROLLED_TAG',
          file: 'src/data/items.json',
          target: item.id,
          message: `工具 ${item.id} 使用了不在 tags.json 词表内的标签: "${feature}"`,
        });
      }
    }

    // Description length check for active items (R05: 25~45 chars recommended)
    if (item.status === 'active') {
      const descLen = item.description.trim().length;
      if (descLen === 0) {
        warnings.push({
          level: 'warning',
          code: 'EMPTY_DESCRIPTION',
          file: 'src/data/items.json',
          target: item.id,
          message: `工具 ${item.id} (${item.name}) 缺少中文简介`,
        });
      } else if (descLen < 20 || descLen > 50) {
        warnings.push({
          level: 'warning',
          code: 'DESCRIPTION_LENGTH',
          file: 'src/data/items.json',
          target: item.id,
          message: `工具 ${item.id} (${item.name}) 简介长度为 ${descLen} 字（建议 25~45 字）`,
        });
      }
    }
  }

  // Orphan icons warning (R05)
  for (const iconFile of existingIcons) {
    if (!usedIcons.has(iconFile)) {
      warnings.push({
        level: 'warning',
        code: 'ORPHAN_ICON',
        file: `src/assets/icons/${iconFile}`,
        target: iconFile,
        message: `未被任何工具引用的孤儿图标: ${iconFile}`,
      });
    }
  }

  // Check AdSense config sanity
  if (site && site.adsense.enabled && !site.adsense.clientId.startsWith('ca-pub-')) {
    errors.push({
      level: 'error',
      code: 'INVALID_ADSENSE_CLIENT',
      file: 'src/data/site.json',
      message: 'adsense.enabled 为 true 时，adsense.clientId 必须以 ca-pub- 开头',
    });
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      categoriesTotal: categories.length,
      categoriesActive: categories.filter((c) => c.status === 'active').length,
      itemsTotal: items.length,
      itemsActive: items.filter((i) => i.status === 'active').length,
      itemsHidden: items.filter((i) => i.status === 'hidden').length,
      iconsCount: existingIcons.size,
      tagsCount: tags.length,
    },
  };
}
