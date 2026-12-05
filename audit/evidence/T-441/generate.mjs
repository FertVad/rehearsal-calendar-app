// One real generation of e2e's iOS project (expo prebuild --clean, pod install),
// forced, as e2e/run.mjs makes it when app.json changed. Run under the e2e lock:
//
//   cd rehearsal-calendar-native
//   node e2e/hold-lock.mjs node ../audit/evidence/T-441/generate.mjs <n>
//
// Prints the runner's own lines (with the time of pod install), how many times
// curl's progress header is in the step's log, and what is in e2e/.artifacts.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'rehearsal-calendar-native');
const { inputsHash, prepareProject, requireInstalledAsLocked } = await import(path.join(APP, 'e2e', 'native.mjs'));

const n = process.argv[2] ?? '1';
const log = path.join(APP, 'e2e', 'out', `prepare-T-441-${n}.log`);
const cache = path.join(APP, 'e2e', '.artifacts');
const list = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { recursive: true }).map(String) : [])
  .filter((name) => fs.statSync(path.join(dir, name)).isFile()).sort()
  .map((name) => { const stat = fs.statSync(path.join(dir, name)); return `  ${name}  ${stat.size} bytes, ${stat.nlink} name(s)`; });

console.log(`generation ${n}, ${new Date().toISOString()}`);
console.log(`e2e/.artifacts before:\n${list(cache).join('\n') || '  (nothing)'}`);
requireInstalledAsLocked();
const started = Date.now();
let failed = null;
try {
  prepareProject({ hash: inputsHash(), log, step: (line) => console.log(`[e2e] ${line}`), force: true });
} catch (error) {
  failed = error;
  console.log(`FAILED after ${Math.round((Date.now() - started) / 1000)} s: ${error.message}`);
}
console.log(`the whole generation: ${Math.round((Date.now() - started) / 1000)} s`);
const text = fs.readFileSync(log, 'utf8');
console.log(`${path.relative(APP, log)}: ${text.length} bytes; curl's progress header ("% Total") ${text.split('% Total').length - 1} time(s); `
  + `"Using tarball from URL"/"Using release tarball from URL" ${text.split('tarball from URL').length - 1} time(s)`);
console.log(`e2e/.artifacts after:\n${list(cache).join('\n') || '  (nothing)'}`);
process.exit(failed ? 1 : 0);
