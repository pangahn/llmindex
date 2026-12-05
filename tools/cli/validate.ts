import { validateCatalog } from '../catalog-core';

const isJson = process.argv.includes('--json');
const result = validateCatalog();

if (isJson) {
  console.log(JSON.stringify(result, null, 2));
} else {
  const { stats, errors, warnings } = result;
  console.error(
    `Catalog stats: ${stats.categoriesActive}/${stats.categoriesTotal} categories active, ` +
      `${stats.itemsActive}/${stats.itemsTotal} items active (${stats.itemsHidden} hidden), ` +
      `${stats.iconsCount} icons, ${stats.tagsCount} tags.`,
  );

  if (warnings.length > 0) {
    console.error(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) {
      console.error(`  [WARN] ${w.code} (${w.file}${w.target ? `#${w.target}` : ''}): ${w.message}`);
    }
  }

  if (errors.length > 0) {
    console.error(`\nErrors (${errors.length}):`);
    for (const e of errors) {
      console.error(`  [ERR ] ${e.code} (${e.file}${e.target ? `#${e.target}` : ''}): ${e.message}`);
    }
  } else {
    console.error('\nValidation passed (0 errors).');
  }
}

process.exit(result.ok ? 0 : 1);
