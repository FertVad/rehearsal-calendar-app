// Fetches a page of Apple's documentation and prints its text: for
// developer.apple.com/documentation/... the JSON the page itself is drawn from
// (tutorials/data/...json), for anything else the HTML with its tags taken out.
// Nothing is saved: the repository keeps quotes with addresses (SOURCES.md).
//
//   node fetch-apple.mjs <url> [<pattern>]
//
// With a pattern (a regular expression, case-insensitive) only the lines that
// match it are printed, each with the two around it.
const [url, pattern] = process.argv.slice(2);
if (!url) {
  console.error('usage: node fetch-apple.mjs <url> [<pattern>]');
  process.exit(2);
}

function docText(node, out) {
  if (!node) return;
  if (Array.isArray(node)) { node.forEach(child => docText(child, out)); return; }
  if (typeof node !== 'object') return;
  if (node.type === 'text') out.push(node.text);
  else if (node.type === 'codeVoice') out.push(`\`${node.code}\``);
  else if (node.type === 'codeListing') out.push(`\n${node.code.join('\n')}\n`);
  else if (node.type === 'reference') out.push(`[${node.identifier}]`);
  for (const [key, value] of Object.entries(node)) {
    if (key !== 'code' && typeof value === 'object') docText(value, out);
  }
  if (node.type === 'paragraph' || node.type === 'heading' || node.type === 'term') out.push('\n');
}

const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', Accept: '*/*' }, redirect: 'follow' });
const body = await response.text();
console.log(`${response.status} ${response.url} ${body.length} bytes`);
let text;
try {
  const json = JSON.parse(body);
  const out = [];
  docText(json.abstract, out);
  out.push('\n');
  docText(json.primaryContentSections, out);
  text = out.join('');
} catch {
  text = body
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '')
    .replace(/<\/(p|div|li|h\d|tr|pre|section)>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'")
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
if (!pattern) {
  console.log(lines.join('\n'));
} else {
  const re = new RegExp(pattern, 'i');
  const keep = new Set();
  lines.forEach((line, i) => { if (re.test(line)) [i - 2, i - 1, i, i + 1, i + 2].forEach(n => keep.add(n)); });
  let last = -1;
  for (const i of [...keep].filter(n => n >= 0 && n < lines.length).sort((a, b) => a - b)) {
    if (last >= 0 && i !== last + 1) console.log('  ...');
    console.log(lines[i]);
    last = i;
  }
}
