// T-433: runs probe-without-the-lost-tap.yaml as a flow and takes it away.
// The probe's subflows are relative to e2e/flows, so it is copied there as
// 89-probe-no-tap.yaml, run alone, and the copy removed whatever the run says
// (a copy left there would run with the night's full set).
//
//   node audit/evidence/T-433/run-probe.mjs           copy, run, remove
//   node audit/evidence/T-433/run-probe.mjs --clean   only remove the copy
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = path.resolve(here, '../../../rehearsal-calendar-native');
const copy = path.join(app, 'e2e/flows/89-probe-no-tap.yaml');

let code = 0;
try {
  if (!process.argv.includes('--clean')) {
    fs.copyFileSync(path.join(here, 'probe-without-the-lost-tap.yaml'), copy);
    code = spawnSync('npm', ['run', 'e2e', '--', 'e2e/flows/89-probe-no-tap.yaml'], { cwd: app, stdio: 'inherit' }).status ?? 1;
  }
} finally {
  fs.rmSync(copy, { force: true });
  console.log(`[probe] ${path.relative(app, copy)} removed`);
}
process.exit(code);
