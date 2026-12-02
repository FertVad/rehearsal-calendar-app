// Which versions of a pod CocoaPods' trunk serves (cdn.cocoapods.org — the
// source `pod install` resolves against), and the podspec of one of them.
//
//   node pod-versions.mjs <pod> [<version>]
//
// Prints the versions as the CDN's index lists them; with a version, the
// podspec's platforms, source and dependencies, or the status if it is not there.
import crypto from 'node:crypto';

const [pod, version] = process.argv.slice(2);
if (!pod) {
  console.error('usage: node pod-versions.mjs <pod> [<version>]');
  process.exit(2);
}
const CDN = 'https://cdn.cocoapods.org';
const shard = crypto.createHash('md5').update(pod).digest('hex').slice(0, 3).split('');
const headers = { 'User-Agent': 'docs-fetch', Accept: '*/*' };

const indexUrl = `${CDN}/all_pods_versions_${shard.join('_')}.txt`;
const index = await fetch(indexUrl, { headers });
console.log(`${index.status} ${indexUrl}`);
const line = (await index.text()).split('\n').find((entry) => entry.startsWith(`${pod}/`));
const versions = line ? line.split('/').slice(1) : [];
console.log(`${pod}: ${versions.length} versions`);
console.log(versions.join(' '));

if (version) {
  const specUrl = `${CDN}/Specs/${shard.join('/')}/${pod}/${version}/${pod}.podspec.json`;
  const spec = await fetch(specUrl, { headers });
  console.log(`${spec.status} ${specUrl}`);
  if (spec.ok) {
    const json = await spec.json();
    console.log(JSON.stringify({
      version: json.version,
      platforms: json.platforms,
      source: json.source,
      dependencies: json.dependencies,
      ios: json.ios,
      vendored_frameworks: json.vendored_frameworks,
    }, null, 2));
  }
}
