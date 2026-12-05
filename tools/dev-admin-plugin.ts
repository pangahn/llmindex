import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import {
  DATA_DIR,
  ICONS_DIR,
  computeCatalogHash,
  convertBufferToIconWebp,
  listIconFiles,
  loadCatalog,
  saveCategories,
  saveItems,
  saveSite,
  saveTags,
} from './catalog-core';
import { fetchIconFromUrl } from './cli/fetch-icon';
import { renderSitePage, renderTagsPage } from './dev-admin-pages';

interface ModuleGraphLike {
  getModulesByFile?: (file: string) => Set<unknown> | undefined;
  invalidateModule?: (mod: unknown) => void;
}

interface ViteDevServerLike {
  moduleGraph?: ModuleGraphLike;
  environments?: Record<string, { moduleGraph?: ModuleGraphLike }>;
  transformIndexHtml: (url: string, html: string) => Promise<string>;
  middlewares: {
    use: (
      handler: (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => void | Promise<void>,
    ) => void;
  };
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody<T = Record<string, unknown>>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

function checkOptimisticLock(
  req: IncomingMessage,
  res: ServerResponse,
  bodyHash?: string,
): boolean {
  const headerHash = req.headers['x-catalog-hash'];
  const expected = (Array.isArray(headerHash) ? headerHash[0] : headerHash) || bodyHash;
  const current = computeCatalogHash();
  if (!expected || expected !== current) {
    sendJson(res, 409, {
      ok: false,
      code: 'CONFLICT',
      currentHash: current,
      message: '数据文件已被外部修改（如 AI CLI 或手动编辑），请刷新后重试。',
    });
    return false;
  }
  return true;
}

function formatZodOrError(err: unknown): string {
  if (err && typeof err === 'object' && 'issues' in err && Array.isArray((err as { issues: unknown[] }).issues)) {
    const issues = (err as { issues: Array<{ path?: unknown[]; message?: string }> }).issues;
    return issues
      .slice(0, 3)
      .map((i) => `${i.path?.length ? `${i.path.join('.')}: ` : ''}${i.message ?? '格式不合法'}`)
      .join('；');
  }
  return err instanceof Error ? err.message : String(err);
}

function invalidateFileAcrossEnvironments(server: ViteDevServerLike, file: string): void {
  const visited = new Set<object>();
  const invalidateGraph = (graph?: ModuleGraphLike) => {
    const mods = graph?.getModulesByFile?.(file);
    if (!mods) return;
    for (const mod of mods) {
      if (mod && typeof mod === 'object' && !visited.has(mod)) {
        visited.add(mod);
        graph?.invalidateModule?.(mod);
      }
    }
  };

  invalidateGraph(server.moduleGraph);
  if (server.environments) {
    for (const env of Object.values(server.environments)) {
      invalidateGraph(env?.moduleGraph);
    }
  }
}

export function devAdminPlugin() {
  let lastSelfWriteAt = 0;

  const markSelfWrite = () => {
    lastSelfWriteAt = Date.now();
  };

  return {
    name: 'llmindex-dev-admin',
    apply: 'serve' as const,

    handleHotUpdate({ file, server }: { file: string; server: ViteDevServerLike }) {
      const normalized = path.resolve(file);
      const isCatalogData = normalized.startsWith(DATA_DIR + path.sep);
      const isIconAsset = normalized.startsWith(ICONS_DIR + path.sep);

      if ((isCatalogData || isIconAsset) && Date.now() - lastSelfWriteAt < 1800) {
        invalidateFileAcrossEnvironments(server, normalized);
        // Also invalidate src/lib/catalog.ts so the next full page load renders fresh data
        const catalogLibPath = path.resolve(DATA_DIR, '..', 'lib', 'catalog.ts');
        invalidateFileAcrossEnvironments(server, catalogLibPath);
        return [];
      }
    },

    configureServer(server: ViteDevServerLike) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '/';
        if (!rawUrl.startsWith('/__admin')) {
          return next();
        }

        const parsed = new URL(rawUrl, 'http://localhost');
        const pathname = parsed.pathname.replace(/\/+$/, '') || '/';
        const method = (req.method || 'GET').toUpperCase();

        try {
          // Standalone dev-only management pages
          if (method === 'GET' && pathname === '/__admin/tags') {
            const html = await server.transformIndexHtml(rawUrl, renderTagsPage());
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(html);
            return;
          }

          if (method === 'GET' && pathname === '/__admin/site') {
            const html = await server.transformIndexHtml(rawUrl, renderSitePage());
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(html);
            return;
          }

          // Catalog read API
          if (method === 'GET' && pathname === '/__admin/api/catalog') {
            const data = loadCatalog();
            sendJson(res, 200, {
              ok: true,
              hash: computeCatalogHash(),
              ...data,
              icons: listIconFiles(),
            });
            return;
          }

          // Icon streaming API
          if (method === 'GET' && pathname.startsWith('/__admin/api/icons/')) {
            const rawName = decodeURIComponent(pathname.slice('/__admin/api/icons/'.length));
            const safe = path.basename(rawName);
            if (safe !== rawName || !safe.endsWith('.webp')) {
              res.statusCode = 400;
              res.end('Invalid icon filename');
              return;
            }
            const filePath = path.join(ICONS_DIR, safe);
            if (!fs.existsSync(filePath)) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            const buf = fs.readFileSync(filePath);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'image/webp');
            res.setHeader('Cache-Control', 'no-store');
            res.end(buf);
            return;
          }

          // Save items
          if (method === 'PUT' && pathname === '/__admin/api/items') {
            const body = await readJsonBody<{ expectedHash?: string; items?: unknown }>(req);
            if (!checkOptimisticLock(req, res, body.expectedHash)) return;
            markSelfWrite();
            const saved = saveItems(body.items as Parameters<typeof saveItems>[0]);
            sendJson(res, 200, {
              ok: true,
              hash: computeCatalogHash(),
              items: saved,
            });
            return;
          }

          // Save categories
          if (method === 'PUT' && pathname === '/__admin/api/categories') {
            const body = await readJsonBody<{ expectedHash?: string; categories?: unknown }>(req);
            if (!checkOptimisticLock(req, res, body.expectedHash)) return;
            markSelfWrite();
            const saved = saveCategories(body.categories as Parameters<typeof saveCategories>[0]);
            sendJson(res, 200, {
              ok: true,
              hash: computeCatalogHash(),
              categories: saved,
            });
            return;
          }

          // Save tags (optionally cascading rename/remove to items.json)
          if (method === 'PUT' && pathname === '/__admin/api/tags') {
            const body = await readJsonBody<{
              expectedHash?: string;
              tags?: unknown;
              rename?: { from?: string; to?: string };
              remove?: string;
            }>(req);
            if (!checkOptimisticLock(req, res, body.expectedHash)) return;
            markSelfWrite();
            const savedTags = saveTags(body.tags as string[]);

            let updatedItems: ReturnType<typeof saveItems> | undefined;
            if (body.rename?.from && body.rename?.to && body.rename.from !== body.rename.to) {
              const { items } = loadCatalog();
              let dirty = false;
              const nextItems = items.map((item) => {
                if (!item.features.includes(body.rename!.from!)) return item;
                dirty = true;
                return {
                  ...item,
                  features: item.features.map((f) => (f === body.rename!.from ? body.rename!.to! : f)),
                };
              });
              if (dirty) {
                markSelfWrite();
                updatedItems = saveItems(nextItems);
              }
            } else if (body.remove) {
              const { items } = loadCatalog();
              let dirty = false;
              const nextItems = items.map((item) => {
                if (!item.features.includes(body.remove!)) return item;
                dirty = true;
                return {
                  ...item,
                  features: item.features.filter((f) => f !== body.remove),
                };
              });
              if (dirty) {
                markSelfWrite();
                updatedItems = saveItems(nextItems);
              }
            }

            sendJson(res, 200, {
              ok: true,
              hash: computeCatalogHash(),
              tags: savedTags,
              ...(updatedItems ? { items: updatedItems } : {}),
            });
            return;
          }

          // Save site config
          if (method === 'PUT' && pathname === '/__admin/api/site') {
            const body = await readJsonBody<{ expectedHash?: string; site?: unknown }>(req);
            if (!checkOptimisticLock(req, res, body.expectedHash)) return;
            markSelfWrite();
            const saved = saveSite(body.site as Parameters<typeof saveSite>[0]);
            sendJson(res, 200, {
              ok: true,
              hash: computeCatalogHash(),
              site: saved,
            });
            return;
          }

          // Fetch icon from URL
          if (method === 'POST' && pathname === '/__admin/api/icons/fetch') {
            const body = await readJsonBody<{ url?: string; name?: string }>(req);
            if (!body.url || !body.name) {
              sendJson(res, 400, { ok: false, message: '请提供 url 和 name' });
              return;
            }
            markSelfWrite();
            const saved = await fetchIconFromUrl(body.url, body.name);
            sendJson(res, 200, {
              ok: true,
              ...saved,
              icons: listIconFiles(),
            });
            return;
          }

          // Upload icon via base64 JSON payload
          if (method === 'POST' && pathname === '/__admin/api/icons/upload') {
            const body = await readJsonBody<{ name?: string; dataBase64?: string }>(req);
            if (!body.dataBase64 || !body.name) {
              sendJson(res, 400, { ok: false, message: '请提供图标名称和图片内容' });
              return;
            }
            const cleanBase64 = body.dataBase64.replace(/^data:[^;]+;base64,/, '');
            const buf = Buffer.from(cleanBase64, 'base64');
            if (buf.length === 0) {
              sendJson(res, 400, { ok: false, message: '图片内容为空' });
              return;
            }
            markSelfWrite();
            const saved = await convertBufferToIconWebp(buf, body.name);
            sendJson(res, 200, {
              ok: true,
              ...saved,
              icons: listIconFiles(),
            });
            return;
          }

          sendJson(res, 404, { ok: false, message: `Not found: ${method} ${pathname}` });
        } catch (err) {
          sendJson(res, 400, { ok: false, message: formatZodOrError(err) });
        }
      });
    },
  };
}
