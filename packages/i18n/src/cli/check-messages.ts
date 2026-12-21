/**
 * `node packages/i18n/src/cli/check-messages.ts <messages dir>...`: exits 1 and lists every
 * problem when a catalogue is incomplete or inconsistent (see ../check.ts). Each app runs it
 * before `next build` and in its tests, so a missing translation fails the build.
 */
import { checkCatalogues, countKeys, readCatalogues } from "../check.ts";

const dirs = process.argv.slice(2);
if (dirs.length === 0) {
  console.error("usage: check-messages.ts <messages dir>...");
  process.exit(2);
}
let failed = false;
for (const dir of dirs) {
  const catalogues = readCatalogues(dir);
  const problems = checkCatalogues(catalogues);
  const counts = countKeys(catalogues);
  if (problems.length === 0) {
    console.log(`${dir}: ok (uz ${counts.uz}, ru ${counts.ru}, en ${counts.en} keys)`);
    continue;
  }
  failed = true;
  console.error(`${dir}: ${problems.length} problem(s)`);
  for (const problem of problems.slice(0, 200)) console.error(`  ${problem}`);
  if (problems.length > 200) console.error(`  … and ${problems.length - 200} more`);
}
process.exit(failed ? 1 : 0);
