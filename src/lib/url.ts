import type { SiteConfig } from './schema';

/**
 * Append utm_source to an outbound URL when UTM is enabled.
 * Preserves existing query parameters and skips if any utm_* parameter already exists.
 */
export function buildOutboundUrl(rawUrl: string, utm: SiteConfig['utm']): string {
  if (!utm.enabled || !utm.source) return rawUrl;
  try {
    const parsed = new URL(rawUrl);
    const hasUtm = Array.from(parsed.searchParams.keys()).some((k) =>
      k.toLowerCase().startsWith('utm_'),
    );
    if (!hasUtm) {
      parsed.searchParams.set('utm_source', utm.source);
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Strip utm_* params from a URL so stored data remains clean (R04-6).
 */
export function stripUtmParams(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    for (const key of Array.from(parsed.searchParams.keys())) {
      if (key.toLowerCase().startsWith('utm_')) {
        parsed.searchParams.delete(key);
      }
    }
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}
