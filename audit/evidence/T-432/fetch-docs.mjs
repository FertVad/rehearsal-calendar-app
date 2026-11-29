// T-432: fetch the Vercel documentation pages the cache decision rests on and
// store them as given (markdown rendition of each page), next to this script.
// Usage: node audit/evidence/T-432/fetch-docs.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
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
    console.log(`${response.status} ${body.length} ${response.url} -> ${name}`);
    if (response.ok) fs.writeFileSync(path.join(here, name), body);
  } catch (error) {
    console.log(`FAILED ${page}: ${error.message} ${error.cause?.code ?? ''}`);
  }
}
