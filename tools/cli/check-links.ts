import { loadCatalog } from '../catalog-core';

export interface LinkCheckItemResult {
  id: string;
  name: string;
  url: string;
  ok: boolean;
  status: number | null;
  durationMs: number;
  error?: string;
}

export interface LinkCheckReport {
  checkedAt: string;
  total: number;
  okCount: number;
  failedCount: number;
  failed: LinkCheckItemResult[];
  results: LinkCheckItemResult[];
}

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

async function probeUrl(url: string, timeoutMs: number): Promise<{ ok: boolean; status: number | null; error?: string }> {
  for (const method of ['HEAD', 'GET'] as const) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': USER_AGENT },
      });
      clearTimeout(timer);
      // Treat 2xx/3xx and 401/403/405/429 (anti-bot or login walls on valid sites) carefully:
      // 405 on HEAD triggers GET fallback; 403/429 still indicates reachable host but flagged separately if needed
      if (method === 'HEAD' && (res.status === 405 || res.status === 403 || res.status >= 500)) {
        continue;
      }
      const ok = res.status >= 200 && res.status < 400;
      return { ok, status: res.status, error: ok ? undefined : `HTTP ${res.status}` };
    } catch (err) {
      clearTimeout(timer);
      if (method === 'HEAD') continue;
      return {
        ok: false,
        status: null,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
  return { ok: false, status: null, error: 'Request failed' };
}

export async function checkActiveLinks(options?: {
  concurrency?: number;
  timeoutMs?: number;
}): Promise<LinkCheckReport> {
  const concurrency = options?.concurrency ?? 10;
  const timeoutMs = options?.timeoutMs ?? 8000;
  const { items } = loadCatalog();
  const activeItems = items.filter((i) => i.status === 'active');

  const results: LinkCheckItemResult[] = new Array(activeItems.length);
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= activeItems.length) break;
      const item = activeItems[idx];
      const start = Date.now();
      const res = await probeUrl(item.url, timeoutMs);
      results[idx] = {
        id: item.id,
        name: item.name,
        url: item.url,
        ok: res.ok,
        status: res.status,
        durationMs: Date.now() - start,
        error: res.error,
      };
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, activeItems.length) }, () => worker()));
  const failed = results.filter((r) => !r.ok);

  return {
    checkedAt: new Date().toISOString(),
    total: results.length,
    okCount: results.length - failed.length,
    failedCount: failed.length,
    failed,
    results,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const getNumFlag = (flag: string, fallback: number): number => {
    const idx = args.indexOf(flag);
    const val = idx !== -1 ? Number(args[idx + 1]) : NaN;
    return Number.isFinite(val) && val > 0 ? val : fallback;
  };
  const isJson = args.includes('--json');
  const concurrency = getNumFlag('--concurrency', 10);
  const timeoutMs = getNumFlag('--timeout', 8000);

  checkActiveLinks({ concurrency, timeoutMs })
    .then((report) => {
      if (isJson) {
        console.log(JSON.stringify(report, null, 2));
      } else {
        console.error(
          `Checked ${report.total} active links: ${report.okCount} reachable, ${report.failedCount} non-2xx/unreachable.`,
        );
        for (const item of report.failed) {
          console.error(`  [FAIL] ${item.id} (${item.name}) -> ${item.url} (${item.error})`);
        }
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
