import categoriesRaw from '../data/categories.json';
import itemsRaw from '../data/items.json';
import siteRaw from '../data/site.json';
import tagsRaw from '../data/tags.json';
import { isItemVisibleInLocale, type Locale } from './i18n';
import {
  CategoriesSchema,
  ItemsSchema,
  SiteConfigSchema,
  TagsSchema,
  type Category,
  type Item,
  type SiteConfig,
} from './schema';
import { buildOutboundUrl } from './url';

// R07 Solution A: build-time hashed icon URLs via Vite glob import
const iconModules = import.meta.glob<string>('/src/assets/icons/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

const iconUrlMap = new Map<string, string>();
for (const [assetPath, resolvedUrl] of Object.entries(iconModules)) {
  const filename = assetPath.split('/').pop();
  if (filename) {
    iconUrlMap.set(filename, resolvedUrl);
  }
}

export interface LocalizedSite extends SiteConfig {
  displayTitle: string;
  displaySubtitle: string;
  displayDescription: string;
  displayKeywords: string[];
  displayAuthor: string;
}

export interface ResolvedItem extends Item {
  displayName: string;
  displayCompany: string;
  displayDescription: string;
  displayUrl: string;
  iconUrl: string;
  watermarkIconUrl: string;
  outboundUrl: string;
  initial: string;
}

export interface ResolvedCategory extends Category {
  displayName: string;
  displayDescription: string;
  items: ResolvedItem[];
}

export interface ActiveCatalog {
  site: LocalizedSite;
  tags: string[];
  categories: ResolvedCategory[];
  totalActiveItems: number;
}

export function getSiteConfig(locale: Locale = 'zh'): LocalizedSite {
  const raw = SiteConfigSchema.parse(siteRaw);
  const isEn = locale === 'en';
  return {
    ...raw,
    displayTitle: isEn && raw.titleEn ? raw.titleEn : raw.title,
    displaySubtitle: isEn && raw.subtitleEn ? raw.subtitleEn : raw.subtitle,
    displayDescription: isEn && raw.descriptionEn ? raw.descriptionEn : raw.description,
    displayKeywords: isEn && raw.keywordsEn && raw.keywordsEn.length > 0 ? raw.keywordsEn : raw.keywords,
    displayAuthor: isEn && raw.authorEn ? raw.authorEn : raw.author,
  };
}

export function getTagVocabulary(): string[] {
  return TagsSchema.parse(tagsRaw);
}

const COMPANY_LOGO_MAP: Record<string, string> = {
  anthropic: 'anthropic.webp',
  openai: 'openai.webp',
  google: 'google.webp',
  meta: 'meta.webp',
  阿里巴巴: 'aliyun.webp',
  alibaba: 'aliyun.webp',
  阿里云: 'aliyun.webp',
  'alibaba cloud': 'aliyun.webp',
  百度: 'baidu.webp',
  baidu: 'baidu.webp',
  百度智能云: 'baidu.webp',
  'baidu cloud': 'baidu.webp',
  腾讯: 'tencent.webp',
  tencent: 'tencent.webp',
  腾讯云: 'tencent.webp',
  'tencent cloud': 'tencent.webp',
  腾讯元宝: 'tencent.webp',
  'tencent yuanbao': 'tencent.webp',
  manus: 'manus.webp',
  字节跳动: 'volcengine.webp',
  bytedance: 'volcengine.webp',
  智谱: 'zhipu.webp',
  智谱华章: 'zhipu.webp',
  '智谱 ai': 'zhipu.webp',
  'zhipu ai': 'zhipu.webp',
  深度求索: 'deepseek.webp',
  deepseek: 'deepseek.webp',
  月之暗面: 'moonshot.webp',
  'moonshot ai': 'moonshot.webp',
  稀宇科技: 'minimaxi.webp',
  minimax: 'minimaxi.webp',
  x: 'xai.webp',
  xai: 'xai.webp',
  'github, inc.': 'github.webp',
  github: 'github.webp',
  microsoft: 'azure.webp',
  amazon: 'aws.webp',
  aws: 'aws.webp',
  nvidia: 'nvidia.webp',
  科大讯飞: 'iflytek.webp',
  iflytek: 'iflytek.webp',
  阶跃星辰: 'stepfun.webp',
  stepfun: 'stepfun.webp',
  百川智能: 'baichuan.webp',
  'baichuan ai': 'baichuan.webp',
  零一万物: '01ai.webp',
  '01.ai': '01ai.webp',
  'mistral ai': 'mistral.webp',
};

export function resolveCompanyWatermarkFilename(item: Pick<Item, 'company' | 'companyEn' | 'icon'>): string {
  const candidates = [item.company, item.companyEn]
    .filter((c): c is string => Boolean(c && c.trim()))
    .map((c) => c.trim().toLowerCase());
  for (const key of candidates) {
    const mapped = COMPANY_LOGO_MAP[key];
    if (mapped && iconUrlMap.has(mapped)) {
      return mapped;
    }
  }
  return item.icon;
}

export function resolveIconUrl(filename: string): string {
  const url = iconUrlMap.get(filename);
  if (!url) {
    if (import.meta.env.DEV) {
      return `/__admin/api/icons/${encodeURIComponent(filename)}`;
    }
    throw new Error(`Missing icon asset in src/assets/icons/: ${filename}`);
  }
  return url;
}

export function getActiveCatalog(locale: Locale = 'zh'): ActiveCatalog {
  const isEn = locale === 'en';
  const site = getSiteConfig(locale);
  const vocabTags = getTagVocabulary();
  const categories = CategoriesSchema.parse(categoriesRaw).filter((c) => c.status === 'active');
  const activeItems = ItemsSchema.parse(itemsRaw).filter(
    (i) => i.status === 'active' && isItemVisibleInLocale(i.locales, locale),
  );

  const itemsByCategory = new Map<string, ResolvedItem[]>();

  for (const item of activeItems) {
    const displayName = isEn && item.nameEn ? item.nameEn : item.name;
    const displayCompany = isEn && item.companyEn ? item.companyEn : item.company;
    const displayDescription = isEn && item.descriptionEn ? item.descriptionEn : item.description;
    const displayUrl = isEn && item.urlEn ? item.urlEn : item.url;
    const resolved: ResolvedItem = {
      ...item,
      displayName,
      displayCompany,
      displayDescription,
      displayUrl,
      iconUrl: resolveIconUrl(item.icon),
      watermarkIconUrl: resolveIconUrl(resolveCompanyWatermarkFilename(item)),
      outboundUrl: buildOutboundUrl(displayUrl, site.utm),
      initial: Array.from(displayName.trim())[0]?.toUpperCase() || 'A',
    };
    const bucket = itemsByCategory.get(item.categoryId);
    if (bucket) {
      bucket.push(resolved);
    } else {
      itemsByCategory.set(item.categoryId, [resolved]);
    }
  }

  const resolvedCategories: ResolvedCategory[] = categories
    .map((cat) => ({
      ...cat,
      displayName: isEn && cat.nameEn ? cat.nameEn : cat.name,
      displayDescription: isEn && cat.descriptionEn ? cat.descriptionEn : cat.description,
      items: itemsByCategory.get(cat.id) ?? [],
    }))
    .filter((cat) => cat.items.length > 0);

  const totalActiveItems = resolvedCategories.reduce((sum, c) => sum + c.items.length, 0);

  return {
    site,
    tags: vocabTags,
    categories: resolvedCategories,
    totalActiveItems,
  };
}
