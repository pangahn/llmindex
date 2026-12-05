import { convertBufferToIconWebp } from '../catalog-core';

interface IconCandidate {
  url: string;
  priority: number;
  size: number;
}

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function parseSizes(sizesAttr: string | undefined): number {
  if (!sizesAttr) return 0;
  if (sizesAttr.toLowerCase() === 'any') return 512;
  let max = 0;
  for (const part of sizesAttr.split(/\s+/)) {
    const m = part.match(/^(\d+)x(\d+)$/i);
    if (m) max = Math.max(max, Number(m[1]), Number(m[2]));
  }
  return max;
}

function getAttr(tag: string, name: string): string | undefined {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const m = tag.match(re);
  return m?.[1] ?? m?.[2] ?? m?.[3];
}

async function fetchWithTimeout(url: string, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': USER_AGENT, Accept: '*/*' },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Probe site icons in R05 priority order:
 * 1) apple-touch-icon -> 2) web manifest icons -> 3) <link rel="icon"> -> 4) /favicon.ico
 * Within each tier, prefer largest declared size.
 */
export async function fetchIconFromUrl(
  siteUrl: string,
  iconName: string,
): Promise<{ filename: string; path: string; bytes: number; sourceUrl: string }> {
  const parsedSite = new URL(siteUrl);
  const candidates: IconCandidate[] = [];

  try {
    const htmlRes = await fetchWithTimeout(parsedSite.toString(), 10000);
    if (htmlRes.ok) {
      const finalUrl = htmlRes.url || parsedSite.toString();
      const html = await htmlRes.text();
      const linkTags = html.match(/<link\b[^>]*>/gi) ?? [];

      const manifestUrls: string[] = [];
      for (const tag of linkTags) {
        const rel = (getAttr(tag, 'rel') ?? '').toLowerCase();
        const href = getAttr(tag, 'href');
        if (!href) continue;

        let resolved: string;
        try {
          resolved = new URL(href, finalUrl).toString();
        } catch {
          continue;
        }

        const size = parseSizes(getAttr(tag, 'sizes'));
        if (rel.includes('apple-touch-icon')) {
          candidates.push({ url: resolved, priority: 1, size });
        } else if (rel === 'manifest') {
          manifestUrls.push(resolved);
        } else if (rel.includes('icon')) {
          candidates.push({ url: resolved, priority: 3, size });
        }
      }

      for (const mUrl of manifestUrls.slice(0, 2)) {
        try {
          const mRes = await fetchWithTimeout(mUrl, 6000);
          if (!mRes.ok) continue;
          const manifest = (await mRes.json()) as {
            icons?: Array<{ src?: string; sizes?: string }>;
          };
          for (const ic of manifest.icons ?? []) {
            if (!ic.src) continue;
            try {
              candidates.push({
                url: new URL(ic.src, mUrl).toString(),
                priority: 2,
                size: parseSizes(ic.sizes),
              });
            } catch {
              // ignore invalid manifest icon URL
            }
          }
        } catch {
          // ignore unreachable manifest
        }
      }
    }
  } catch {
    // Fall through to /favicon.ico
  }

  candidates.push({
    url: new URL('/favicon.ico', parsedSite.origin).toString(),
    priority: 4,
    size: 0,
  });

  // Sort by priority asc, then declared size desc; dedupe by URL
  candidates.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : b.size - a.size));
  const seen = new Set<string>();
  const ordered = candidates.filter((c) => {
    if (seen.has(c.url)) return false;
    seen.add(c.url);
    return true;
  });

  const attemptErrors: string[] = [];
  for (const candidate of ordered) {
    try {
      const res = await fetchWithTimeout(candidate.url, 8000);
      if (!res.ok) {
        attemptErrors.push(`${candidate.url} -> HTTP ${res.status}`);
        continue;
      }
      const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/html')) {
        attemptErrors.push(`${candidate.url} -> returned HTML`);
        continue;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 64) {
        attemptErrors.push(`${candidate.url} -> too small (${buf.length}B)`);
        continue;
      }
      const saved = await convertBufferToIconWebp(buf, iconName);
      return { ...saved, sourceUrl: candidate.url };
    } catch (err) {
      attemptErrors.push(`${candidate.url} -> ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  throw new Error(`未能抓取并转换可用图标 (${siteUrl})。尝试记录: ${attemptErrors.slice(0, 5).join('; ')}`);
}

// Direct CLI execution
if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const getFlag = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };
  const isJson = args.includes('--json');
  const url = getFlag('--url');
  const name = getFlag('--name');

  if (!url || !name) {
    const msg = 'Usage: pnpm icon:fetch --url <siteUrl> --name <iconName> [--json]';
    if (isJson) console.log(JSON.stringify({ ok: false, error: msg }, null, 2));
    else console.error(msg);
    process.exit(1);
  }

  fetchIconFromUrl(url, name)
    .then((res) => {
      if (isJson) {
        console.log(JSON.stringify({ ok: true, ...res }, null, 2));
      } else {
        console.error(`Saved ${res.filename} (${res.bytes} bytes) from ${res.sourceUrl}`);
      }
      process.exit(0);
    })
    .catch((err) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (isJson) console.log(JSON.stringify({ ok: false, error: msg }, null, 2));
      else console.error(msg);
      process.exit(1);
    });
}
