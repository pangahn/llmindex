import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://llmindex.link',
  output: 'static',
  integrations: [
    sitemap({
      filter: (page) => !page.endsWith('/ads.txt'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
    build: {
      // R07: prevent Vite from inlining <4KB WebP icons as base64 in HTML (preserves lazy loading)
      assetsInlineLimit: 0,
    },
  },
});
