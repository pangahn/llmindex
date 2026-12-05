export type Locale = 'zh' | 'en';

export function localePath(path: string, locale: Locale): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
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
    themeTitle: '切换外观主题（跟随系统 / 浅色 / 深色）',
    themeAria: '切换外观主题',
    themeLabels: {
      system: '外观：跟随系统（点击切换为浅色）',
      light: '外观：浅色模式（点击切换为深色）',
      dark: '外观：深色模式（点击切换为跟随系统）',
    },
    emptyTitle: '未找到匹配的 AI 工具',
    emptyDesc: '试试换个关键词，比如产品名、厂商或具体用途',
    emptyReset: '清空搜索',
    adAriaLabel: '赞助广告',
    adBadge: '广告',
    footerNavLabel: '页脚导航',
    footerRights: (title: string) => `© 2024–2026 ${title}（llmindex.link） · 保留所有权利`,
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
    themeTitle: 'Switch color theme (System / Light / Dark)',
    themeAria: 'Switch color theme',
    themeLabels: {
      system: 'Theme: System (click for Light)',
      light: 'Theme: Light (click for Dark)',
      dark: 'Theme: Dark (click for System)',
    },
    emptyTitle: 'No matching AI tools found',
    emptyDesc: 'Try searching by product name, maker, or capability',
    emptyReset: 'Clear search',
    adAriaLabel: 'Sponsored advertisement',
    adBadge: 'Sponsored',
    footerNavLabel: 'Footer navigation',
    footerRights: (title: string) => `© 2024–2026 ${title} (llmindex.link) · All rights reserved`,
    footerAbout: 'About',
    footerPrivacy: 'Privacy',
    footerContact: 'Contact & Submit',
    githubAria: 'View GitHub repository',
    itemListName: (title: string) => `${title} Curated AI Tools Directory`,
  },
} as const;
