// T-434: runs the two probes as flows and takes them away. Their subflows are
// relative to e2e/flows, so each is copied there as 89-probe-<name>.yaml, both
// run in one e2e run, and the copies removed whatever the run says (a copy
// left there would run with the night's full set).
//
//   node audit/evidence/T-434/run-probes.mjs           copy, run, remove
//   node audit/evidence/T-434/run-probes.mjs --clean   only remove the copies
//
// Expected: "the scroll before the days are in" fails as the full run of
// 10d7821 did (No visible element found: id: day-<MORNING_DAY>), "the days
// first, then the scroll" passes; the run's exit code is 1.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../../rehearsal-calendar-native');
const probes = ['probe-scroll-before-the-days.yaml', 'probe-days-first.yaml'];
const copies = probes.map((name) => path.join(app, 'e2e/flows', `89-${name}`));

let code = 0;
try {
  if (!process.argv.includes('--clean')) {
    probes.forEach((name, index) => fs.copyFileSync(path.join(here, name), copies[index]));
    const flows = copies.map((copy) => path.relative(app, copy));
    code = spawnSync('npm', ['run', 'e2e', '--', ...flows], { cwd: app, stdio: 'inherit' }).status ?? 1;
  }
} finally {
  for (const copy of copies) {
    fs.rmSync(copy, { force: true });
    console.log(`[probe] ${path.relative(app, copy)} removed`);
  }
}
process.exit(code);
