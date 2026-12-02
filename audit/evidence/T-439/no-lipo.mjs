// T-439: plugins/meta-sdk/__tests__/meta-sdk.test.mjs as a machine without
// Xcode's lipo runs it. PATH is a folder with ruby (the check is the Podfile's
// Ruby) and uname (macOS's own ruby calls it as it starts) and nothing else,
// so `lipo` is not found - what GitHub's Ubuntu runner has.
//
//   node audit/evidence/T-439/no-lipo.mjs            this machine's platform
//   node audit/evidence/T-439/no-lipo.mjs --linux    process.platform is 'linux' in the test's process
//
// --linux is NOT a Linux run: it is this Mac with process.platform replaced
// before the test file is loaded (as-linux.mjs), to show which way the skip
// goes. `expo prebuild`, a child process, still sees the real platform.
import { spawnSync, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, '..', '..', '..', 'rehearsal-calendar-native');
const linux = process.argv.includes('--linux');

const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsly-no-lipo-'));
for (const tool of ['ruby', 'uname']) {
  fs.symlinkSync(execFileSync('/usr/bin/which', [tool], { encoding: 'utf8' }).trim(), path.join(bin, tool));
}
const env = { ...process.env, PATH: bin };

const probe = spawnSync('lipo', ['-archs', '/dev/null'], { env, encoding: 'utf8' });
console.log(`real platform: ${process.platform}; the test's process.platform: ${linux ? "'linux' (replaced, not a Linux run)" : process.platform}`);
console.log(`PATH: ruby and uname only; lipo in it: ${probe.error ? `no (${probe.error.code})` : 'yes'}`);
console.log(`ruby: ${spawnSync('ruby', ['-v'], { env, encoding: 'utf8' }).stdout.trim()}`);
console.log('');

const args = [...(linux ? ['--import', pathToFileURL(path.join(HERE, 'as-linux.mjs')).href] : []),
  path.join('plugins', 'meta-sdk', '__tests__', 'meta-sdk.test.mjs')];
const result = spawnSync(process.execPath, args, { cwd: APP, env, stdio: 'inherit' });
fs.rmSync(bin, { recursive: true, force: true });
console.log(`\nexit ${result.status}`);
process.exitCode = result.status ?? 1;
