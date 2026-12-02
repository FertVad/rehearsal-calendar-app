// Fetches pages (the Meta SDK's sources at a tag, Meta's and Apple's docs) into
// a NEW temporary directory, never next to this script: the repository is
// public and keeps quotes with addresses (SOURCES.md), not the pages.
//
//   node fetch-sources.mjs <url> [<url> ...]
//
// Prints the directory and, per URL, the file it was saved as and its status.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const urls = process.argv.slice(2);
if (urls.length === 0) {
  console.error('usage: node fetch-sources.mjs <url> [<url> ...]');
  process.exit(2);
}
const out = fs.mkdtempSync(path.join(os.tmpdir(), 't435-sources-'));
console.log(out);
for (const url of urls) {
  const name = url.replace(/^https?:\/\//, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-180);
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', Accept: '*/*' }, redirect: 'follow' });
    const body = Buffer.from(await response.arrayBuffer());
    fs.writeFileSync(path.join(out, name), body);
    console.log(`${response.status} ${body.length} ${name}`);
  } catch (error) {
    console.log(`ERR ${name} ${error.message}`);
  }
}
