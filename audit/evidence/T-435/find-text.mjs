// Prints the passages of fetched pages that match a pattern, for SOURCES.md.
//   node find-text.mjs <regex> <file> [<file> ...]
// Apple's documentation JSON: every paragraph's text joined; HTML: tags taken
// out; anything else as it is. A passage is a paragraph or a line.
import fs from 'node:fs';

const [pattern, ...files] = process.argv.slice(2);
const wanted = new RegExp(pattern, 'i');

const paragraphs = (node, out = []) => {
  if (Array.isArray(node)) { for (const item of node) paragraphs(item, out); return out; }
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node.inlineContent)) {
    const text = node.inlineContent.map((part) => part.text ?? part.code ?? part.title ?? (part.identifier ? `[${String(part.identifier).split('/').pop()}]` : '')).join('');
    if (text.trim()) out.push(text.trim());
  }
  if (typeof node.text === 'string' && node.type === 'text' && !('inlineContent' in node)) { /* inline, joined above */ }
  for (const [key, value] of Object.entries(node)) if (key !== 'inlineContent') paragraphs(value, out);
  return out;
};

for (const file of files) {
  const raw = fs.readFileSync(file, 'utf8');
  let passages;
  try {
    passages = paragraphs(JSON.parse(raw));
  } catch {
    passages = raw.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, '\n').split('\n').map((line) => line.trim()).filter(Boolean);
  }
  console.log(`== ${file.split('/').pop()} (${passages.length} passages)`);
  for (const passage of new Set(passages)) if (wanted.test(passage)) console.log(`- ${passage.slice(0, 900)}`);
}
