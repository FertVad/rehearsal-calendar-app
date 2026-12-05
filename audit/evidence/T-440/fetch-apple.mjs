// T-440: Apple's pages the fix rests on, as Apple's documentation service gives
// them (the pages themselves are drawn by a script, from this JSON). Prints
// every sentence of a page that has one of the words asked for.
//
//   node audit/evidence/T-440/fetch-apple.mjs
const PAGES = {
  'storekit/skpaymentqueue/storefront': /synchronous|launch|asynchronous/i,
  'storekit/skstorefront': /profile|track|advertising/i,
  'storekit/storefront': /profile|track|advertising|three-letter|country/i,
  'storekit/storefront/current': /./,
  'storekit/storefront/countrycode': /./,
  // Where React Native's warning of a Release build goes: os_log, info level.
  'os/oslogtype/info': /./,
  'os/oslogtype/default': /./,
  'foundation/nslog(_:_:)': /./,
  'foundation/nslogv(_:_:)': /./,
};

/** Every piece of text in the page's JSON, in order: inline text and code. */
function texts(node, out = []) {
  if (Array.isArray(node)) for (const item of node) texts(item, out);
  else if (node && typeof node === 'object') {
    if (node.type === 'text' && typeof node.text === 'string') out.push(node.text);
    else if (node.type === 'codeVoice' && typeof node.code === 'string') out.push(node.code);
    else if (node.type === 'reference' && typeof node.identifier === 'string') out.push(`<${node.identifier.split('/').pop()}>`);
    else for (const [key, value] of Object.entries(node)) if (key !== 'references') texts(value, out);
  }
  return out;
}

for (const [page, words] of Object.entries(PAGES)) {
  const url = `https://developer.apple.com/tutorials/data/documentation/${page}.json`;
  console.log(`\n## https://developer.apple.com/documentation/${page}`);
  try {
    const response = await fetch(url, { headers: { 'User-Agent': 'docs-reader' }, signal: AbortSignal.timeout(60000) });
    if (!response.ok) {
      console.log(`HTTP ${response.status}`);
      continue;
    }
    const json = await response.json();
    const platforms = (json.metadata?.platforms ?? []).map((platform) => `${platform.name} ${platform.introducedAt}${platform.deprecatedAt ? `–${platform.deprecatedAt} (deprecated)` : '+'}`);
    console.log(`title: ${json.metadata?.title}; ${platforms.join(', ')}`);
    for (const section of json.primaryContentSections ?? []) {
      if (section.kind !== 'declarations') continue;
      for (const item of section.declarations ?? []) console.log(`declaration: ${(item.tokens ?? []).map((token) => token.text).join('')}`);
    }
    const abstract = texts(json.abstract).join('');
    if (abstract) console.log(`abstract: ${abstract}`);
    for (const section of json.primaryContentSections ?? []) {
      if (section.kind !== 'content') continue;
      for (const block of section.content ?? []) {
        const text = texts(block).join('').replace(/\s+/g, ' ').trim();
        if (text && words.test(text)) console.log(`> ${text}`);
      }
    }
  } catch (error) {
    console.log(`not fetched: ${error.name}: ${error.message}`);
  }
}
