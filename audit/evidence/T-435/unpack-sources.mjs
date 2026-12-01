// Unpacks a .tar.gz of the SDK's sources at a tag (fetch-sources.mjs:
// https://codeload.github.com/meta/facebook-ios-sdk/tar.gz/refs/tags/<tag>)
// into a NEW temporary directory, never next to this script, and prints it.
//
//   node unpack-sources.mjs <saved tar.gz>
//
// Regular files only; a name that would leave the directory is refused.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';

const [archive] = process.argv.slice(2);
if (!archive) {
  console.error('usage: node unpack-sources.mjs <saved tar.gz>');
  process.exit(2);
}
const tar = zlib.gunzipSync(fs.readFileSync(archive));
const out = fs.mkdtempSync(path.join(os.tmpdir(), 't435-unpacked-'));
const text = (from, length) => tar.subarray(from, from + length).toString('utf8').replace(/\0.*$/s, '');
let files = 0;
let longName = null;
for (let at = 0; at + 512 <= tar.length;) {
  const name = text(at, 100);
  if (!name) break;
  const size = parseInt(text(at + 124, 12).trim() || '0', 8);
  const type = text(at + 156, 1) || '0';
  const prefix = text(at + 345, 155);
  const body = tar.subarray(at + 512, at + 512 + size);
  at += 512 + Math.ceil(size / 512) * 512;
  if (type === 'L') { longName = body.toString('utf8').replace(/\0.*$/s, ''); continue; }
  if (type === 'x') {
    // pax: "<length> path=<name>\n"
    const record = /\d+ path=([^\n]*)\n/.exec(body.toString('utf8'));
    if (record) longName = record[1];
    continue;
  }
  const full = longName ?? (prefix ? `${prefix}/${name}` : name);
  longName = null;
  if (type !== '0') continue;
  const target = path.resolve(out, full);
  if (!target.startsWith(out + path.sep)) throw new Error(`refused: ${full}`);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
  files += 1;
}
console.log(out);
console.log(`${files} files`);
