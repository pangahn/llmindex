import fs from 'node:fs';
import {
  loadCatalog,
  saveItems,
  todayIsoDate,
} from '../catalog-core';
import { isItemVisibleInLocale, SUPPORTED_LOCALES, type Locale } from '../../src/lib/i18n';
import { ItemSchema, type Item } from '../../src/lib/schema';

interface ParsedArgs {
  command: string;
  flags: Record<string, string | boolean>;
  positionals: string[];
}

function parseArgs(argv: string[]): ParsedArgs {
  const [command = 'help', ...rest] = argv;
  const flags: Record<string, string | boolean> = {};
  const positionals: string[] = [];

  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = rest[i + 1];
        if (next && !next.startsWith('--')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positionals.push(token);
    }
  }

  return { command, flags, positionals };
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks).toString('utf8').trim();
}

async function readJsonInput(flags: Record<string, string | boolean>): Promise<unknown> {
  if (typeof flags.file === 'string') {
    return JSON.parse(fs.readFileSync(flags.file, 'utf8'));
  }
  if (typeof flags.data === 'string') {
    return JSON.parse(flags.data);
  }
  if (typeof flags.json === 'string') {
    return JSON.parse(flags.json);
  }
  if (flags.stdin === true || !process.stdin.isTTY) {
    const raw = await readStdin();
    if (raw) return JSON.parse(raw);
  }
  throw new Error('缺少输入数据：请使用 --file <path>、--data \'...\'、--json \'...\' 或通过 stdin 传入 JSON');
}

function output(payload: unknown, jsonMode: boolean): void {
  if (jsonMode) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.error(typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2));
  }
}

async function main() {
  const { command, flags, positionals } = parseArgs(process.argv.slice(2));
  const jsonOutput = flags.json === true || flags.format === 'json' || flags['json-out'] === true;

  try {
    if (command === 'list') {
      const { categories, items } = loadCatalog();
      const categoryFilter = typeof flags.category === 'string' ? flags.category : undefined;
      const statusFilter = typeof flags.status === 'string' ? flags.status : undefined;
      const localeFilter =
        typeof flags.locale === 'string' && SUPPORTED_LOCALES.includes(flags.locale as Locale)
          ? (flags.locale as Locale)
          : undefined;
      if (typeof flags.locale === 'string' && !localeFilter) {
        throw new Error(`无效的 locale 参数: ${flags.locale}（仅支持 zh 或 en）`);
      }
      const missingDesc = flags['missing-desc'] === true;

      const filtered = items.filter((item) => {
        if (categoryFilter && item.categoryId !== categoryFilter) return false;
        if (statusFilter && item.status !== statusFilter) return false;
        if (localeFilter && !isItemVisibleInLocale(item.locales, localeFilter)) return false;
        if (missingDesc && item.description.trim().length > 0) return false;
        return true;
      });

      output(
        {
          ok: true,
          count: filtered.length,
          categories: categories.map((c) => ({ id: c.id, name: c.name, status: c.status })),
          items: filtered,
        },
        true,
      );
      process.exit(0);
    }

    if (command === 'add') {
      const raw = await readJsonInput(flags);
      const inputs = Array.isArray(raw) ? raw : [raw];
      const catalog = loadCatalog();
      const categoryIds = new Set(catalog.categories.map((c) => c.id));
      const existingIds = new Set(catalog.items.map((i) => i.id));
      const today = todayIsoDate();

      const added: Item[] = [];
      for (const entry of inputs) {
        const candidate = ItemSchema.parse({
          status: 'active',
          features: [],
          company: '',
          description: '',
          addedAt: today,
          ...(entry as Record<string, unknown>),
        });
        if (existingIds.has(candidate.id)) {
          throw new Error(`工具 ID 已存在: ${candidate.id}`);
        }
        if (!categoryIds.has(candidate.categoryId)) {
          throw new Error(`分类不存在: ${candidate.categoryId}`);
        }
        existingIds.add(candidate.id);
        added.push(candidate);
      }

      const nextItems = [...catalog.items, ...added];
      saveItems(nextItems);

      output(
        {
          ok: true,
          added: added.map((a) => a.id),
        },
        jsonOutput || true,
      );
      process.exit(0);
    }

    if (command === 'update') {
      const raw = await readJsonInput(flags);
      const patches = (Array.isArray(raw) ? raw : [raw]) as Array<Record<string, unknown>>;
      const catalog = loadCatalog();
      const categoryIds = new Set(catalog.categories.map((c) => c.id));
      const itemMap = new Map(catalog.items.map((item, idx) => [item.id, idx]));
      const today = todayIsoDate();

      const updatedIds: string[] = [];
      const nextItems = [...catalog.items];

      for (const patch of patches) {
        const targetId =
          (typeof patch.id === 'string' && patch.id) ||
          (typeof flags.id === 'string' && flags.id) ||
          positionals[0];
        if (!targetId) {
          throw new Error('update 需要指定工具 id（在 JSON 中提供 id，或传 --id <id>）');
        }
        const idx = itemMap.get(targetId);
        if (idx === undefined) {
          throw new Error(`未找到工具 ID: ${targetId}`);
        }
        const current = nextItems[idx];
        const merged = ItemSchema.parse({
          ...current,
          ...patch,
          id: current.id, // R04-2: ID is immutable once published
          updatedAt: typeof patch.updatedAt === 'string' ? patch.updatedAt : today,
        });
        if (!categoryIds.has(merged.categoryId)) {
          throw new Error(`分类不存在: ${merged.categoryId}`);
        }
        nextItems[idx] = merged;
        updatedIds.push(merged.id);
      }

      saveItems(nextItems);
      output(
        {
          ok: true,
          updatedCount: updatedIds.length,
          updated: updatedIds,
        },
        jsonOutput || true,
      );
      process.exit(0);
    }

    if (command === 'delete') {
      const targetId = (typeof flags.id === 'string' ? flags.id : positionals[0])?.trim();
      if (!targetId) {
        throw new Error('delete 需要指定工具 id（--id <id>）');
      }
      const catalog = loadCatalog();
      const exists = catalog.items.some((i) => i.id === targetId);
      if (!exists) {
        throw new Error(`未找到工具 ID: ${targetId}`);
      }
      const nextItems = catalog.items.filter((i) => i.id !== targetId);
      saveItems(nextItems);
      output({ ok: true, deleted: targetId }, jsonOutput || true);
      process.exit(0);
    }

    console.error(
      [
        'Usage:',
        '  pnpm catalog:list [--category <id>] [--status active|hidden] [--locale zh|en] [--missing-desc]',
        '  pnpm catalog:add --file <path> | --data \'<json>\' | --stdin',
        '  pnpm catalog:update --file <path> | --id <id> --data \'<patch>\' | --stdin',
        '  pnpm catalog:delete --id <id>',
      ].join('\n'),
    );
    process.exit(1);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    output({ ok: false, error: msg }, true);
    process.exit(1);
  }
}

main();
