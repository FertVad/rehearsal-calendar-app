// Prints the raw source of a page around each match of a pattern, tags and
// links included: what fetch-apple.mjs's text leaves out (where a link leads).
//
//   node raw-around.mjs <url> <pattern> [<chars before and after, 600>]
const [url, pattern, span = '600'] = process.argv.slice(2);
if (!url || !pattern) {
  console.error('usage: node raw-around.mjs <url> <pattern> [<chars>]');
  process.exit(2);
}
const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', Accept: '*/*' }, redirect: 'follow' });
const body = await response.text();
console.log(`${response.status} ${response.url} ${body.length} bytes`);
const re = new RegExp(pattern, 'gi');
let match;
let shown = 0;
while ((match = re.exec(body)) && shown < 8) {
  const from = Math.max(0, match.index - Number(span));
  console.log(`--- at ${match.index}`);
  console.log(body.slice(from, match.index + match[0].length + Number(span)));
  re.lastIndex = match.index + match[0].length + Number(span);
  shown += 1;
}
if (shown === 0) console.log('no match');
