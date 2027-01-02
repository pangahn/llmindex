import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SUPPORTED_LOCALES, type Locale } from '../src/lib/i18n';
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

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function canonicalizeSite(site: SiteConfig): SiteConfig {
  const parsed = SiteConfigSchema.parse(site);
  const result: SiteConfig = {
    title: parsed.title.trim(),
    ...(parsed.titleEn?.trim() ? { titleEn: parsed.titleEn.trim() } : {}),
    subtitle: parsed.subtitle.trim(),
    ...(parsed.subtitleEn?.trim() ? { subtitleEn: parsed.subtitleEn.trim() } : {}),
    description: parsed.description.trim(),
    ...(parsed.descriptionEn?.trim() ? { descriptionEn: parsed.descriptionEn.trim() } : {}),
    keywords: parsed.keywords,
    ...(parsed.keywordsEn && parsed.keywordsEn.length > 0 ? { keywordsEn: parsed.keywordsEn } : {}),
    siteUrl: parsed.siteUrl,
    author: parsed.author.trim(),
    ...(parsed.authorEn?.trim() ? { authorEn: parsed.authorEn.trim() } : {}),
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
    },
    ...(parsed.kofi
      ? {
          kofi: {
            enabled: parsed.kofi.enabled,
            username: parsed.kofi.username,
            buttonText: parsed.kofi.buttonText,
            buttonTextEn: parsed.kofi.buttonTextEn,
            backgroundColor: parsed.kofi.backgroundColor,
            textColor: parsed.kofi.textColor,
          },
        }
      : {}),
  };
  return result;
}

export function canonicalizeCategory(cat: Category): Category {
  return {
    id: cat.id,
    name: cat.name.trim(),
    ...(cat.nameEn?.trim() ? { nameEn: cat.nameEn.trim() } : {}),
    description: cat.description.trim(),
    ...(cat.descriptionEn?.trim() ? { descriptionEn: cat.descriptionEn.trim() } : {}),
    status: cat.status,
  };
}

function normalizeLocales(locales?: readonly Locale[]): Locale[] | undefined {
  if (!locales || locales.length === 0) return undefined;
  const normalized = SUPPORTED_LOCALES.filter((l) => locales.includes(l));
  if (normalized.length === 0 || normalized.length === SUPPORTED_LOCALES.length) {
    return undefined;
  }
  return normalized;
}

export function canonicalizeItem(item: Item): Item {
  const locales = normalizeLocales(item.locales);
  const result: Item = {
    id: item.id,
    categoryId: item.categoryId,
    name: item.name.trim(),
    ...(item.nameEn?.trim() ? { nameEn: item.nameEn.trim() } : {}),
    company: (item.company ?? '').trim(),
    ...(item.companyEn?.trim() ? { companyEn: item.companyEn.trim() } : {}),
    description: (item.description ?? '').trim(),
    ...(item.descriptionEn?.trim() ? { descriptionEn: item.descriptionEn.trim() } : {}),
    url: stripUtmParams(item.url),
    ...(item.urlEn?.trim() ? { urlEn: stripUtmParams(item.urlEn.trim()) } : {}),
    icon: item.icon.trim().toLowerCase(),
    features: Array.from(new Set((item.features ?? []).map((f) => f.trim()).filter(Boolean))),
    ...(locales ? { locales } : {}),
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
