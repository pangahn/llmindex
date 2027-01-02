export const SUPPORTED_LOCALES = ['zh', 'en'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export function isItemVisibleInLocale(
  locales: readonly Locale[] | undefined,
  locale: Locale,
): boolean {
  if (!locales || locales.length === 0) return true;
  return locales.includes(locale);
}

export function localePath(path: string, locale: Locale): string {
  const withLeading = path.startsWith('/') ? path : `/${path}`;
  const normalized = withLeading.endsWith('/') ? withLeading : `${withLeading}/`;
  if (locale === 'zh') return normalized;
  return normalized === '/' ? '/en/' : `/en${normalized}`;
}

export function switchLocalePath(currentPath: string, targetLocale: Locale): string {
  const clean = currentPath.replace(/^\/en(\/|$)/, '/') || '/';
  return localePath(clean, targetLocale);
}

export const UI_STRINGS = {
  zh: {
    langTag: 'zh-CN',
    ogLocale: 'zh_CN',
    switchLabel: 'EN',
    switchTitle: 'Switch to English',
    homeAria: (title: string) => `${title} 首页`,
    navLabel: '主导航',
    navHome: '首页',
    navAbout: '关于',
    navContact: '提交收录',
    categoryNavLabel: '分类快速跳转',
    searchAria: '搜索 AI 工具、厂商或功能用途',
    searchPlaceholder: (count?: number) =>
      count ? `搜索 ${count} 款 AI 工具、厂商或用途…` : '搜索 AI 工具、厂商或用途…',
    heroStats: (tools: number, sections: number, updated: string) =>
      `精选 ${tools} 款工具 · ${sections} 大场景 · ${updated} 更新`,
    themeTitle: '切换浅色 / 深色模式',
    themeAria: '切换外观主题',
    themeLabels: {
      light: '当前：浅色模式（点击切换为深色）',
      dark: '当前：深色模式（点击切换为浅色）',
    },
    emptyTitle: '未找到匹配的 AI 工具',
    emptyDesc: '试试换个关键词或取消部分标签筛选',
    emptyReset: '重置筛选',
    tagFilterLabel: '按功能标签筛选',
    tagAll: '全部',
    pinnedTitle: '常用收藏',
    pinnedClear: '清空',
    pinAddAria: (name: string) => `收藏 ${name}`,
    pinRemoveAria: (name: string) => `取消收藏 ${name}`,
    adAriaLabel: '赞助广告',
    adBadge: '广告',
    footerNavLabel: '页脚导航',
    footerRights: (title: string) => `© 2024–2027 ${title} · 保留所有权利`,
    footerAbout: '关于本站',
    footerPrivacy: '隐私政策',
    footerContact: '联系与收录',
    githubAria: '查看 GitHub 开源仓库',
    itemListName: (title: string) => `${title}精选 AI 工具目录`,
  },
  en: {
    langTag: 'en',
    ogLocale: 'en_US',
    switchLabel: '中文',
    switchTitle: '切换为简体中文',
    homeAria: (title: string) => `${title} Home`,
    navLabel: 'Main navigation',
    navHome: 'Home',
    navAbout: 'About',
    navContact: 'Submit',
    categoryNavLabel: 'Jump to category',
    searchAria: 'Search AI tools, makers, or capabilities',
    searchPlaceholder: (count?: number) =>
      count ? `Search ${count} AI tools, makers, or use cases…` : 'Search AI tools, makers, or use cases…',
    heroStats: (tools: number, sections: number, updated: string) =>
      `${tools} Curated Tools · ${sections} Categories · Updated ${updated}`,
    themeTitle: 'Toggle light / dark theme',
    themeAria: 'Switch color theme',
    themeLabels: {
      light: 'Theme: Light (click for Dark)',
      dark: 'Theme: Dark (click for Light)',
    },
    emptyTitle: 'No matching AI tools found',
    emptyDesc: 'Try searching by product name, maker, or clearing tag filters',
    emptyReset: 'Reset filters',
    tagFilterLabel: 'Filter by capability tag',
    tagAll: 'All',
    pinnedTitle: 'Pinned',
    pinnedClear: 'Clear',
    pinAddAria: (name: string) => `Pin ${name}`,
    pinRemoveAria: (name: string) => `Unpin ${name}`,
    adAriaLabel: 'Sponsored advertisement',
    adBadge: 'Sponsored',
    footerNavLabel: 'Footer navigation',
    footerRights: (title: string) => `© 2024–2027 ${title} · All rights reserved`,
    footerAbout: 'About',
    footerPrivacy: 'Privacy',
    footerContact: 'Contact & Submit',
    githubAria: 'View GitHub repository',
    itemListName: (title: string) => `${title} Curated AI Tools Directory`,
  },
} as const;

export const TAG_LABELS_EN: Record<string, string> = {
  多模态: 'Multimodal',
  联网搜索: 'Web Search',
  深度思考: 'Reasoning',
  深度研究: 'Deep Research',
  智能体: 'Agents',
  图像生成: 'Image Gen',
  图片编辑: 'Image Edit',
  视频生成: 'Video Gen',
  音乐生成: 'Music Gen',
  Desktop: 'Desktop',
  CLI: 'CLI',
  IDE: 'IDE',
  Mobile: 'Mobile',
};

export function localizeTag(tag: string, locale: Locale): string {
  if (locale === 'en') {
    return TAG_LABELS_EN[tag] ?? tag;
  }
  return tag;
}
