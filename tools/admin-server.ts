import fs from 'node:fs';
import path from 'node:path';
import { serve } from '@hono/node-server';
import { Hono, type Context } from 'hono';
import {
  ICONS_DIR,
  PROJECT_ROOT,
  computeCatalogHash,
  convertBufferToIconWebp,
  listIconFiles,
  loadCatalog,
  saveCategories,
  saveItems,
  saveSite,
  saveTags,
  validateCatalog,
} from './catalog-core';
import { checkActiveLinks } from './cli/check-links';
import { fetchIconFromUrl } from './cli/fetch-icon';

const app = new Hono();
const ADMIN_UI_PATH = path.join(PROJECT_ROOT, 'tools', 'admin-ui', 'index.html');

function verifyOptimisticLock(c: Context, bodyHash?: string): Response | null {
  const expected = c.req.header('x-catalog-hash') || bodyHash;
  const current = computeCatalogHash();
  if (!expected || expected !== current) {
    return c.json(
      {
        ok: false,
        code: 'CONFLICT',
        currentHash: current,
        message: '数据文件已被外部修改（如 AI CLI 或手动编辑），请先点击「刷新数据」后再保存。',
      },
      409,
    );
  }
  return null;
}

app.get('/', (c) => {
  const html = fs.readFileSync(ADMIN_UI_PATH, 'utf8');
  return c.html(html);
});

app.get('/api/catalog', (c) => {
  const data = loadCatalog();
  return c.json({
    ok: true,
    hash: computeCatalogHash(),
    ...data,
    icons: listIconFiles(),
    validation: validateCatalog(),
  });
});

app.get('/api/validate', (c) => {
  return c.json({
    ok: true,
    hash: computeCatalogHash(),
    validation: validateCatalog(),
  });
});

app.get('/api/icons/:filename', (c) => {
  const raw = c.req.param('filename');
  const safe = path.basename(raw);
  if (safe !== raw || !safe.endsWith('.webp')) {
    return c.text('Invalid icon filename', 400);
  }
  const filePath = path.join(ICONS_DIR, safe);
  if (!fs.existsSync(filePath)) {
    return c.text('Not found', 404);
  }
  const buf = fs.readFileSync(filePath);
  return new Response(buf, {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'no-store',
    },
  });
});

app.put('/api/items', async (c) => {
  try {
    const body = (await c.req.json()) as { expectedHash?: string; items?: unknown };
    const conflict = verifyOptimisticLock(c, body.expectedHash);
    if (conflict) return conflict;

    const saved = saveItems(body.items as Parameters<typeof saveItems>[0]);
    return c.json({
      ok: true,
      hash: computeCatalogHash(),
      items: saved,
      validation: validateCatalog(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.put('/api/categories', async (c) => {
  try {
    const body = (await c.req.json()) as { expectedHash?: string; categories?: unknown };
    const conflict = verifyOptimisticLock(c, body.expectedHash);
    if (conflict) return conflict;

    const saved = saveCategories(body.categories as Parameters<typeof saveCategories>[0]);
    return c.json({
      ok: true,
      hash: computeCatalogHash(),
      categories: saved,
      validation: validateCatalog(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.put('/api/tags', async (c) => {
  try {
    const body = (await c.req.json()) as { expectedHash?: string; tags?: unknown };
    const conflict = verifyOptimisticLock(c, body.expectedHash);
    if (conflict) return conflict;

    const saved = saveTags(body.tags as string[]);
    return c.json({
      ok: true,
      hash: computeCatalogHash(),
      tags: saved,
      validation: validateCatalog(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.put('/api/site', async (c) => {
  try {
    const body = (await c.req.json()) as { expectedHash?: string; site?: unknown };
    const conflict = verifyOptimisticLock(c, body.expectedHash);
    if (conflict) return conflict;

    const saved = saveSite(body.site as Parameters<typeof saveSite>[0]);
    return c.json({
      ok: true,
      hash: computeCatalogHash(),
      site: saved,
      validation: validateCatalog(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.post('/api/icons/upload', async (c) => {
  try {
    const form = await c.req.formData();
    const file = form.get('file');
    const name = String(form.get('name') ?? '').trim();
    if (!(file instanceof File)) {
      return c.json({ ok: false, message: '请选择图片文件' }, 400);
    }
    const baseName = name || path.parse(file.name).name;
    const buf = Buffer.from(await file.arrayBuffer());
    const saved = await convertBufferToIconWebp(buf, baseName);
    return c.json({
      ok: true,
      ...saved,
      icons: listIconFiles(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.post('/api/icons/fetch', async (c) => {
  try {
    const body = (await c.req.json()) as { url?: string; name?: string };
    if (!body.url || !body.name) {
      return c.json({ ok: false, message: '请提供 url 和 name' }, 400);
    }
    const saved = await fetchIconFromUrl(body.url, body.name);
    return c.json({
      ok: true,
      ...saved,
      icons: listIconFiles(),
    });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      400,
    );
  }
});

app.post('/api/check-links', async (c) => {
  try {
    const report = await checkActiveLinks({ concurrency: 10, timeoutMs: 8000 });
    return c.json({ ok: true, report });
  } catch (err) {
    return c.json(
      { ok: false, message: err instanceof Error ? err.message : String(err) },
      500,
    );
  }
});

const port = Number(process.env.ADMIN_PORT || 4322);
const hostname = '127.0.0.1'; // R05: strictly localhost only

serve(
  {
    fetch: app.fetch,
    port,
    hostname,
  },
  (info) => {
    console.log(`LLM Index Local Admin running at http://${info.address}:${info.port}`);
    console.log('Note: Local-only server (127.0.0.1). Commit & push changes via git after review.');
  },
);
