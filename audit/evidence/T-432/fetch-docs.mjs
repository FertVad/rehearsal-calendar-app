// T-432: fetch the Vercel documentation pages the cache decision rests on and
// store them as given (markdown rendition of each page) in a new temporary
// directory. Never next to this script: the pages are Vercel's text, the
// repository is public, and only quotes belong in it (SOURCES.md).
// Usage: node audit/evidence/T-432/fetch-docs.mjs
import fs from 'fs';
import os from 'os';
import path from 'path';

const target = fs.mkdtempSync(path.join(os.tmpdir(), 'T-432-vercel-docs-'));
const pages = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://vercel.com/docs/caching/cache-control-headers',
  'https://vercel.com/docs/caching/cdn-cache',
  'https://vercel.com/docs/caching/cdn-cache/purge',
  'https://vercel.com/docs/project-configuration/vercel-json',
];

for (const page of pages) {
  const name = `vercel-${page.replace('https://vercel.com/docs/', '').replace(/[^a-z0-9]+/gi, '-')}.md`;
  try {
    const response = await fetch(`${page}.md`, { headers: { 'User-Agent': 'docs-reader', Accept: 'text/markdown, text/plain' } });
    const body = await response.text();
    console.log(`${response.status} ${body.length} ${response.url} -> ${path.join(target, name)}`);
    if (response.ok) fs.writeFileSync(path.join(target, name), body);
  } catch (error) {
    console.log(`FAILED ${page}: ${error.message} ${error.cause?.code ?? ''}`);
  }
}
