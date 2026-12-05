import type { APIRoute, GetStaticPaths } from 'astro';
import { getSiteConfig } from '../lib/catalog';

// R09-1: Emit /ads.txt at build time ONLY when adsense.clientId is configured.
// Returning [] from getStaticPaths guarantees no empty or malformed ads.txt is generated.
export const getStaticPaths: GetStaticPaths = () => {
  const site = getSiteConfig();
  const clientId = site.adsense.clientId.trim();
  if (!clientId) return [];
  return [{ params: { ads: 'ads.txt' } }];
};

export const GET: APIRoute = () => {
  const site = getSiteConfig();
  const pubId = site.adsense.clientId.trim().replace(/^ca-/, '');
  const body = `google.com, ${pubId}, DIRECT, f08c47fec0942fa0\n`;
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
