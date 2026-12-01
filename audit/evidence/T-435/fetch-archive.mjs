// Downloads the archive the plugin's podspecs name and holds it to their sha1.
//
//   node fetch-archive.mjs <work-dir> <app-root>
//
// The URL and the checksum are read from the plugin's own source. The file is
// kept in <work-dir> (scratch, outside git) and taken up where it stopped: a
// command here has ten minutes and the network is sometimes 60 KB/s.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const [work, root] = process.argv.slice(2).map((arg) => path.resolve(arg));
if (!work || !root) { console.error('usage: node fetch-archive.mjs <work-dir> <app-root>'); process.exit(2); }
const plugin = fs.readFileSync(path.join(root, 'plugins', 'meta-sdk', 'withMetaSdk.js'), 'utf8');
const version = /const VERSION = '([^']+)'/.exec(plugin)[1];
const url = /http: `([^`]+)`/.exec(plugin)[1].replace('${VERSION}', version);
const sha1 = /sha1: '([0-9a-f]{40})'/.exec(plugin)[1];
const zip = path.join(work, 'FacebookSDK_Dynamic.xcframework.zip');
const part = `${zip}.part`;
fs.mkdirSync(work, { recursive: true });
console.log(url);
if (!fs.existsSync(zip)) {
  const deadline = Date.now() + 9 * 60 * 1000;
  const have = fs.existsSync(part) ? fs.statSync(part).size : 0;
  const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', ...(have ? { Range: `bytes=${have}-` } : {}) }, redirect: 'follow' });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  if (have && response.status !== 206) fs.rmSync(part);
  console.log(`${response.status}, ${response.headers.get('content-length')} bytes to come after ${have}`);
  const out = fs.openSync(part, 'a');
  let done = true;
  try {
    for await (const chunk of response.body) {
      fs.writeSync(out, chunk);
      if (Date.now() > deadline) { done = false; break; }
    }
  } finally {
    fs.closeSync(out);
  }
  if (!done) { console.log(`stopped at ${fs.statSync(part).size} bytes; run again`); process.exit(3); }
  fs.renameSync(part, zip);
}
const actual = crypto.createHash('sha1').update(fs.readFileSync(zip)).digest('hex');
console.log(`${fs.statSync(zip).size} bytes`);
console.log(`sha1 ${actual}`);
console.log(`the podspecs' ${sha1}: ${actual === sha1 ? 'the same' : 'DIFFERENT'}`);
process.exit(actual === sha1 ? 0 : 1);
