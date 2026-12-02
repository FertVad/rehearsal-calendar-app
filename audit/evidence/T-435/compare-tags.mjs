// What changed between two tags of the SDK, from a saved answer of GitHub's
// compare API (fetch-sources.mjs:
// https://api.github.com/repos/meta/facebook-ios-sdk/compare/<base>...<head>).
//
//   node compare-tags.mjs <saved json> [<path substring to print the patch of> ...]
//
// Prints the commits, the files with their counts, and the patches asked for.
import fs from 'node:fs';

const [file, ...wanted] = process.argv.slice(2);
if (!file) {
  console.error('usage: node compare-tags.mjs <saved json> [<path substring> ...]');
  process.exit(2);
}
const compare = JSON.parse(fs.readFileSync(file, 'utf8'));
console.log(`${compare.status}: ${compare.ahead_by} ahead, ${compare.behind_by} behind, ${compare.files?.length} files`);
for (const { sha, commit } of compare.commits ?? []) {
  console.log(`${sha.slice(0, 9)} ${commit.committer.date} ${commit.message.split('\n')[0]}`);
}
for (const entry of compare.files ?? []) {
  console.log(`${entry.status} +${entry.additions} -${entry.deletions} ${entry.filename}`);
}
for (const entry of compare.files ?? []) {
  if (wanted.some((part) => entry.filename.includes(part))) {
    console.log(`\n=== ${entry.filename}\n${entry.patch ?? '(no patch given)'}`);
  }
}
