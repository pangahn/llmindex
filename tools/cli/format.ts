import {
  computeCatalogHash,
  loadCatalog,
  saveCategories,
  saveItems,
  saveSite,
  saveTags,
} from '../catalog-core';

const isJson = process.argv.includes('--json');

try {
  const beforeHash = computeCatalogHash();
  const data = loadCatalog();
  saveSite(data.site);
  saveTags(data.tags);
  saveCategories(data.categories);
  saveItems(data.items);
  const afterHash = computeCatalogHash();
  const changed = beforeHash !== afterHash;

  if (isJson) {
    console.log(JSON.stringify({ ok: true, changed, hash: afterHash }, null, 2));
  } else {
    console.error(changed ? `Formatted catalog files (hash: ${afterHash}).` : 'Catalog files already formatted.');
  }
  process.exit(0);
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  if (isJson) {
    console.log(JSON.stringify({ ok: false, error: msg }, null, 2));
  } else {
    console.error(`Format failed: ${msg}`);
  }
  process.exit(1);
}
