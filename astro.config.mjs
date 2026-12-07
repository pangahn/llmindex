import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { devAdminPlugin } from './tools/dev-admin-plugin';

export default defineConfig({
  site: 'https://llmindex.link',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: {
    enabled: false,
  },
  integrations: [
    sitemap({
      filter: (page) =>
        !page.endsWith('/ads.txt') && !page.endsWith('/404/') && !page.endsWith('/404'),
    }),
  ],
  vite: {
    plugins: [tailwindcss(), devAdminPlugin()],
    build: {
      // R07: prevent Vite from inlining <4KB WebP icons as base64 in HTML (preserves lazy loading)
      assetsInlineLimit: 0,
    },
  },
});
