import categoriesRaw from '../data/categories.json';
import itemsRaw from '../data/items.json';
import siteRaw from '../data/site.json';
import tagsRaw from '../data/tags.json';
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

export interface ResolvedItem extends Item {
  iconUrl: string;
  outboundUrl: string;
  initial: string;
}

export interface ResolvedCategory extends Category {
  items: ResolvedItem[];
}

export interface ActiveCatalog {
  site: SiteConfig;
  tags: string[];
  categories: ResolvedCategory[];
  totalActiveItems: number;
}

export function getSiteConfig(): SiteConfig {
  return SiteConfigSchema.parse(siteRaw);
}

export function getTagVocabulary(): string[] {
  return TagsSchema.parse(tagsRaw);
}

export function resolveIconUrl(filename: string): string {
  const url = iconUrlMap.get(filename);
  if (!url) {
    throw new Error(`Missing icon asset in src/assets/icons/: ${filename}`);
  }
  return url;
}

export function getActiveCatalog(): ActiveCatalog {
  const site = getSiteConfig();
  const vocabTags = getTagVocabulary();
  const categories = CategoriesSchema.parse(categoriesRaw).filter((c) => c.status === 'active');
  const activeItems = ItemsSchema.parse(itemsRaw).filter((i) => i.status === 'active');

  const itemsByCategory = new Map<string, ResolvedItem[]>();
  const usedTags = new Set<string>();

  for (const item of activeItems) {
    const resolved: ResolvedItem = {
      ...item,
      iconUrl: resolveIconUrl(item.icon),
      outboundUrl: buildOutboundUrl(item.url, site.utm),
      initial: Array.from(item.name.trim())[0]?.toUpperCase() || 'A',
    };
    const bucket = itemsByCategory.get(item.categoryId);
    if (bucket) {
      bucket.push(resolved);
    } else {
      itemsByCategory.set(item.categoryId, [resolved]);
    }
    for (const tag of item.features) {
      usedTags.add(tag);
    }
  }

  const resolvedCategories: ResolvedCategory[] = categories
    .map((cat) => ({
      ...cat,
      items: itemsByCategory.get(cat.id) ?? [],
    }))
    .filter((cat) => cat.items.length > 0);

  // Only show tags in the filter bar that are actually used by at least one active item, ordered by tags.json
  const activeTags = [
    ...vocabTags.filter((t) => usedTags.has(t)),
    ...Array.from(usedTags).filter((t) => !vocabTags.includes(t)),
  ];

  const totalActiveItems = resolvedCategories.reduce((sum, c) => sum + c.items.length, 0);

  return {
    site,
    tags: activeTags,
    categories: resolvedCategories,
    totalActiveItems,
  };
}
