// Runs CocoaPods itself over the lines the plugin writes into the Podfile,
// without React Native's pods (whose tarballs do not fit a ten-minute command
// here): does `pod install` find Meta's three pods, download the release's
// archive, hold it to its checksum, and does the post_install step leave the
// device frameworks without arm64e?
//
//   node check-pods.mjs <work-dir> <app-root> [<archive>] [--trunk]
//
// <work-dir> is a scratch folder outside git (e2e/out/...). The project is
// made as the plugin's test makes it (expo prebuild into a temporary folder,
// no pods); from its Podfile the plugin's `pod` lines and its post_install
// step are taken as they are, and its ios/meta-sdk/ podspecs are copied.
// <archive> is the release's zip already downloaded (fetch-archive.mjs): the
// copied podspecs then name it as a file:// address, sha1 unchanged, so
// CocoaPods takes it from the disk and still holds it to the checksum — the
// network here gives 45 KB/s at times, and three pods are three downloads.
// With --trunk the pod is asked the way 5165a430 asked it — by its version,
// of CocoaPods' trunk — to show what stopped the supervisor's run.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const trunk = args.includes('--trunk');
const [work, root, archive] = args.filter((arg) => arg !== '--trunk').map((arg) => path.resolve(arg));
if (!work || !root) { console.error('usage: node check-pods.mjs <work-dir> <app-root> [--trunk]'); process.exit(2); }
const say = (line = '') => console.log(line);
const env = { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_GIT_STATUS: '1', EXPO_NO_DOTENV: '1', LANG: 'en_US.UTF-8', COCOAPODS_DISABLE_STATS: '1' };

const project = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsly-prebuild-'));
let generated;
try {
  for (const name of ['app.json', 'package.json']) fs.copyFileSync(path.join(root, name), path.join(project, name));
  for (const name of ['assets', 'locales', 'node_modules', 'plugins']) fs.symlinkSync(path.join(root, name), path.join(project, name));
  execFileSync(process.execPath, [path.join(root, 'node_modules', 'expo', 'bin', 'cli'), 'prebuild', '--platform', 'ios', '--no-install', '--clean'],
    { cwd: project, env, stdio: 'pipe', timeout: 5 * 60 * 1000 });
  generated = fs.readFileSync(path.join(project, 'ios', 'Podfile'), 'utf8').split('\n');
  fs.rmSync(work, { recursive: true, force: true });
  fs.mkdirSync(work, { recursive: true });
  const specs = path.join(project, 'ios', 'meta-sdk');
  if (fs.existsSync(specs)) fs.cpSync(specs, path.join(work, 'meta-sdk'), { recursive: true });
  for (const name of fs.existsSync(specs) ? fs.readdirSync(specs) : []) {
    const spec = JSON.parse(fs.readFileSync(path.join(specs, name), 'utf8'));
    say(`${name}: ${spec.version}, ${spec.source.http}, sha1 ${spec.source.sha1}`);
    if (archive) fs.writeFileSync(path.join(work, 'meta-sdk', name), JSON.stringify({ ...spec, source: { ...spec.source, http: `file://${archive}` } }, null, 2));
  }
  if (archive) say(`for this check the address is file://${archive}`);
} finally {
  fs.rmSync(project, { recursive: true, force: true });
}

const pods = generated.filter((line) => /^\s*pod\s+'(FB|Facebook)/.test(line));
const from = generated.findIndex((line) => line.includes('# rehearsly: meta-sdk, no arm64e'));
const thin = generated.slice(from, generated.indexOf('    end', from) + 1);
if (pods.length === 0 || from < 0) throw new Error('the generated Podfile has no pod of Meta\'s or no arm64e step');
const asked = trunk ? ["  pod 'FBSDKCoreKit', '19.0.1'"] : pods;
const podfile = [
  "platform :ios, '15.1'",
  "install! 'cocoapods', :integrate_targets => false",
  "target 'Check' do",
  ...asked,
  '  post_install do |installer|',
  ...thin,
  '  end',
  'end',
  '',
].join('\n');
fs.writeFileSync(path.join(work, 'Podfile'), podfile);
say(`CocoaPods ${execFileSync('pod', ['--version'], { encoding: 'utf8', env }).trim()}; the generated Podfile's lines for Meta's pods:`);
for (const line of pods) say(line);
say('\nThe Podfile of this check:');
say(podfile);

const started = Date.now();
const result = spawnSync('pod', ['install', '--no-ansi'], { cwd: work, env, encoding: 'utf8', timeout: 9 * 60 * 1000 });
say(`$ pod install   (exit ${result.status}, ${Math.round((Date.now() - started) / 1000)} s)`);
say(`${result.stdout}${result.stderr}`.trim());
if (result.status !== 0) process.exit(1);

say('\nPodfile.lock:');
say(fs.readFileSync(path.join(work, 'Podfile.lock'), 'utf8').trim());
say('\nPods/, the frameworks and their architectures after post_install:');
let left = 0;
let found = 0;
for (const kit of fs.readdirSync(path.join(work, 'Pods')).filter((name) => /^FB/.test(name)).sort()) {
  const xcframework = path.join(work, 'Pods', kit, 'XCFrameworks', `${kit}.xcframework`);
  say(`  Pods/${kit}: ${fs.readdirSync(path.join(work, 'Pods', kit)).join(', ')}; XCFrameworks: ${fs.readdirSync(path.dirname(xcframework)).join(', ')}`);
  for (const slice of fs.readdirSync(xcframework).filter((name) => name.startsWith('ios-'))) {
    const framework = path.join(xcframework, slice, `${kit}.framework`);
    const archs = execFileSync('lipo', ['-archs', path.join(framework, kit)], { encoding: 'utf8' }).trim();
    found += 1;
    // The Mac Catalyst slice is laid out as a macOS bundle and is not the app's: its architectures only.
    if (/maccatalyst/.test(slice)) { say(`    ${slice}: ${archs}`); continue; }
    const info = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', path.join(framework, 'Info.plist')], { encoding: 'utf8' }));
    say(`    ${slice}: ${archs}; MinimumOSVersion ${info.MinimumOSVersion}; PrivacyInfo.xcprivacy ${fs.existsSync(path.join(framework, 'PrivacyInfo.xcprivacy')) ? 'there' : 'MISSING'}`);
    if (!/simulator/.test(slice) && /arm64e/.test(archs)) left += 1;
  }
}
say(`  device slices that still have arm64e: ${left}`);
if (left || found === 0) { say('\nFAILED'); process.exit(1); }
say('\nOK');
