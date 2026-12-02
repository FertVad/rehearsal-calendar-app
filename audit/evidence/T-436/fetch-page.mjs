// Fetches public pages (Meta's terms, Meta's developer blog) into a NEW
// temporary directory, never next to this script, and prints the passages of
// each that match a pattern. The pages are not kept in the repository: only the
// quotes, with their addresses, in SOURCES.md.
//
//   node fetch-page.mjs <regex> <url> [<url> ...]
//
// Meta's pages carry their text in the JSON embedded in the page, not in its
// markup, so the strings of that JSON are read too.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [pattern, ...urls] = process.argv.slice(2);
if (!pattern || urls.length === 0) {
  console.error('usage: node fetch-page.mjs <regex> <url> [<url> ...]');
  process.exit(2);
}
const wanted = new RegExp(pattern, 'i');
const out = fs.mkdtempSync(path.join(os.tmpdir(), 't436-pages-'));
console.log(out);

const entities = (text) => text
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');

for (const url of urls) {
  const name = url.replace(/^https?:\/\//, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-180);
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'docs-fetch',
        Accept: '*/*',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
    });
    const raw = Buffer.from(await response.arrayBuffer()).toString('utf8');
    fs.writeFileSync(path.join(out, name), raw);
    // The text of the markup, and the strings of the page's embedded JSON
    // (Meta's pages carry their text there).
    const fromMarkup = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n').split('\n');
    const fromJson = [...raw.matchAll(/"((?:[^"\\]|\\.){20,})"/g)].map(([, value]) => {
      try { return JSON.parse(`"${value}"`); } catch { return value; }
    }).flatMap((value) => value.replace(/<[^>]+>/g, '\n').split('\n'));
    const passages = [...new Set([...fromMarkup, ...fromJson].map((line) => entities(line).trim()).filter(Boolean))];
    console.log(`== ${response.status} ${response.url} (${raw.length} bytes, ${passages.length} passages)`);
    for (const passage of passages) if (wanted.test(passage)) console.log(`  ${passage.slice(0, 1200)}`);
  } catch (error) {
    console.log(`ERR ${name} ${error.message}`);
  }
}
