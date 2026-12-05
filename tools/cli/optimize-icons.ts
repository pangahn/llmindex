import fs from 'node:fs';
import path from 'node:path';
import { ICONS_DIR, convertBufferToIconWebp } from '../catalog-core';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.avif']);

async function main() {
  const args = process.argv.slice(2);
  const getFlag = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };
  const isJson = args.includes('--json');
  const inputTarget = getFlag('--input') ?? ICONS_DIR;
  const customName = getFlag('--name');

  const stat = fs.statSync(inputTarget);
  const results: Array<{ source: string; filename: string; bytes: number }> = [];

  if (stat.isFile()) {
    const baseName = customName || path.parse(inputTarget).name;
    const saved = await convertBufferToIconWebp(fs.readFileSync(inputTarget), baseName);
    results.push({ source: inputTarget, filename: saved.filename, bytes: saved.bytes });
  } else if (stat.isDirectory()) {
    const entries = fs.readdirSync(inputTarget).sort();
    for (const entry of entries) {
      const ext = path.extname(entry).toLowerCase();
      if (!IMAGE_EXTS.has(ext)) continue;
      const fullPath = path.join(inputTarget, entry);
      if (!fs.statSync(fullPath).isFile()) continue;
      const saved = await convertBufferToIconWebp(
        fs.readFileSync(fullPath),
        path.parse(entry).name,
      );
      results.push({ source: entry, filename: saved.filename, bytes: saved.bytes });
    }
  }

  const totalBytes = results.reduce((sum, r) => sum + r.bytes, 0);
  if (isJson) {
    console.log(
      JSON.stringify(
        {
          ok: true,
          count: results.length,
          totalKB: Number((totalBytes / 1024).toFixed(1)),
          files: results,
        },
        null,
        2,
      ),
    );
  } else {
    console.error(`Optimized ${results.length} icons (${(totalBytes / 1024).toFixed(1)} KB total).`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
