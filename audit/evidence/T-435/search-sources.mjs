// Searches the SDK's unpacked sources (unpack-sources.mjs) for a pattern.
//
//   node search-sources.mjs <dir> <regex> [<path regex>] [<lines of context>]
//
// Prints path:line: text for every matching line of every file whose path
// (from <dir>, its first folder left out) matches <path regex>; tests and
// test helpers are left out unless the path regex names them.
import fs from 'node:fs';
import path from 'node:path';

const [dir, pattern, where = '.', context = '0'] = process.argv.slice(2);
if (!dir || !pattern) {
  console.error('usage: node search-sources.mjs <dir> <regex> [<path regex>] [<lines of context>]');
  process.exit(2);
}
const wanted = new RegExp(pattern);
const paths = new RegExp(where);
const around = Number(context);
const tests = /Tests?\/|TestTools|TestUtility/;
let hits = 0;
for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const full = path.join(entry.parentPath, entry.name);
  const shown = path.relative(dir, full).split(path.sep).slice(1).join('/');
  if (!paths.test(shown) || (tests.test(shown) && !tests.test(where))) continue;
  const buffer = fs.readFileSync(full);
  if (buffer.includes(0)) continue;
  const lines = buffer.toString('utf8').split('\n');
  lines.forEach((line, index) => {
    if (!wanted.test(line)) return;
    hits += 1;
    for (let at = Math.max(0, index - around); at <= Math.min(lines.length - 1, index + around); at++) {
      console.log(`${shown}:${at + 1}: ${lines[at].slice(0, 400)}`);
    }
    if (around) console.log('--');
  });
}
console.log(`${hits} lines`);
