// Prints the lines of a public text file (the SDK's sources at a tag) that match
// a pattern, with their numbers and some lines around them. Nothing is written
// to disk: only the quotes, with their addresses, go to SOURCES.md.
//
//   node fetch-lines.mjs <regex> <context lines> <url> [<url> ...]
const [pattern, around, ...urls] = process.argv.slice(2);
if (!pattern || !/^\d+$/.test(around ?? '') || urls.length === 0) {
  console.error('usage: node fetch-lines.mjs <regex> <context lines> <url> [<url> ...]');
  process.exit(2);
}
const wanted = new RegExp(pattern);
const context = Number(around);

for (const url of urls) {
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', Accept: '*/*' }, redirect: 'follow' });
    const lines = (await response.text()).split('\n');
    console.log(`== ${response.status} ${url} (${lines.length} lines)`);
    const shown = new Set();
    lines.forEach((line, index) => {
      if (!wanted.test(line)) return;
      for (let at = Math.max(0, index - context); at <= Math.min(lines.length - 1, index + context); at += 1) shown.add(at);
    });
    let last = -1;
    for (const at of [...shown].sort((a, b) => a - b)) {
      if (last !== -1 && at !== last + 1) console.log('   …');
      console.log(`${String(at + 1).padStart(4)}: ${lines[at].slice(0, 220)}`);
      last = at;
    }
  } catch (error) {
    console.log(`ERR ${url} ${error.message}`);
  }
}
