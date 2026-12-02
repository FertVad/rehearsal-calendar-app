// Runs CocoaPods itself over the lines the plugin writes into the Podfile,
// without React Native's pods (whose tarballs do not fit a ten-minute command
// here): does `pod install` find FBSDKCoreKit at the plugin's version in
// trunk, with the two pods it brings; are the device frameworks arm64 only;
// does the post_install check pass on them and change nothing — and does it
// stop `pod install` on a version whose device frameworks carry arm64e?
//
//   node check-pods.mjs <work-dir> <app-root> [--version=<other version>]
//
// <work-dir> is a scratch folder outside git (e2e/out/...). The project is
// made as the plugin's test makes it (expo prebuild into a temporary folder,
// no pods); from its Podfile the plugin's `pod` line and its post_install
// check are taken as they are. With --version the same lines ask for another
// version of the pod (18.1.1: arm64 + arm64e), to show the check stopping
// CocoaPods; the exit code is then 0 when `pod install` did stop on arm64e.
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const other = args.find((arg) => arg.startsWith('--version='))?.slice('--version='.length) ?? null;
const [work, root] = args.filter((arg) => !arg.startsWith('--')).map((arg) => path.resolve(arg));
if (!work || !root) { console.error('usage: node check-pods.mjs <work-dir> <app-root> [--version=<other version>]'); process.exit(2); }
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
  say(`the generated project's ios/: ${fs.readdirSync(path.join(project, 'ios')).sort().join(', ')}`);
} finally {
  fs.rmSync(project, { recursive: true, force: true });
}
fs.rmSync(work, { recursive: true, force: true });
fs.mkdirSync(work, { recursive: true });

const pods = generated.filter((line) => /^\s*pod\s+'(FB|Facebook)/.test(line));
const from = generated.findIndex((line) => line.includes('# rehearsly: meta-sdk, arm64 only (T-435)'));
const to = generated.findIndex((line) => line.includes('# rehearsly: meta-sdk, arm64 only: checked'));
if (pods.length === 0 || from < 0 || to < from) throw new Error('the generated Podfile has no pod of Meta\'s or no arm64e check');
const check = generated.slice(from, to + 1);
const asked = other ? pods.map((line) => line.replace(/'[\d.]+'\s*$/, `'${other}'`)) : pods;
const podfile = [
  "platform :ios, '15.1'",
  "install! 'cocoapods', :integrate_targets => false",
  "target 'Check' do",
  ...asked,
  '  post_install do |installer|',
  ...check,
  '  end',
  'end',
  '',
].join('\n');
fs.writeFileSync(path.join(work, 'Podfile'), podfile);
say(`CocoaPods ${execFileSync('pod', ['--version'], { encoding: 'utf8', env }).trim()}; the generated Podfile's lines for Meta's pods:`);
for (const line of pods) say(line);
say('\nThe Podfile of this check:');
say(podfile);

const sums = () => execFileSync('find', [path.join(work, 'Pods'), '-type', 'f', '-path', '*.xcframework/*', '-exec', 'shasum', '-a', '1', '{}', '+'],
  { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').sort().join('\n');
const started = Date.now();
const result = spawnSync('pod', ['install', '--no-ansi'], { cwd: work, env, encoding: 'utf8', timeout: 9 * 60 * 1000 });
say(`$ pod install   (exit ${result.status}, ${Math.round((Date.now() - started) / 1000)} s)`);
say(`${result.stdout}${result.stderr}`.trim());

const frameworks = () => {
  let fat = 0;
  let found = 0;
  for (const kit of fs.readdirSync(path.join(work, 'Pods')).filter((name) => /^FB/.test(name)).sort()) {
    const xcframework = path.join(work, 'Pods', kit, 'XCFrameworks', `${kit}.xcframework`);
    say(`  Pods/${kit}/XCFrameworks: ${fs.readdirSync(path.dirname(xcframework)).join(', ')}; ${fs.existsSync(path.join(xcframework, '_CodeSignature')) ? 'signed (_CodeSignature)' : 'NOT signed'}`);
    for (const slice of fs.readdirSync(xcframework).filter((name) => name.startsWith('ios-'))) {
      const framework = path.join(xcframework, slice, `${kit}.framework`);
      const archs = execFileSync('lipo', ['-archs', path.join(framework, kit)], { encoding: 'utf8' }).trim();
      found += 1;
      // The Mac Catalyst slice is laid out as a macOS bundle and is not the app's: its architectures only.
      if (/maccatalyst/.test(slice)) { say(`    ${slice}: ${archs}`); continue; }
      const info = JSON.parse(execFileSync('plutil', ['-convert', 'json', '-o', '-', path.join(framework, 'Info.plist')], { encoding: 'utf8' }));
      say(`    ${slice}: ${archs}; MinimumOSVersion ${info.MinimumOSVersion}; PrivacyInfo.xcprivacy ${fs.existsSync(path.join(framework, 'PrivacyInfo.xcprivacy')) ? 'there' : 'MISSING'}`);
      if (!/simulator/.test(slice) && /arm64e/.test(archs)) fat += 1;
    }
  }
  say(`  device slices with arm64e: ${fat}`);
  return { fat, found };
};

if (other) {
  // The check is to stop CocoaPods, with its own words, and the frameworks are to be as downloaded.
  say('\nPods/ as CocoaPods left them when it stopped:');
  const { fat } = frameworks();
  const stopped = result.status !== 0 && /has an arm64e slice/.test(`${result.stdout}${result.stderr}`);
  say(stopped && fat > 0 ? `\nOK: pod install stopped on ${other}, and the slice is still there — nothing was stripped` : '\nFAILED: pod install was to stop on arm64e');
  process.exit(stopped && fat > 0 ? 0 : 1);
}
if (result.status !== 0) process.exit(1);
say('\nPodfile.lock:');
say(fs.readFileSync(path.join(work, 'Podfile.lock'), 'utf8').trim());
say('\nPods/, the frameworks and their architectures after post_install:');
const { fat, found } = frameworks();
// The check once more, by Ruby, over what CocoaPods installed: it must change no file.
const before = sums();
const script = path.join(work, 'check.rb');
fs.writeFileSync(script, `require 'pathname'\nSandbox = Struct.new(:root)\nInstaller = Struct.new(:sandbox)\ninstaller = Installer.new(Sandbox.new(Pathname.new(ARGV[0])))\n${check.join('\n')}\n`);
execFileSync('ruby', [script, path.join(work, 'Pods')], { encoding: 'utf8' });
const same = sums() === before;
say(`  the check run again over Pods/: passed; the frameworks' files ${same ? 'every one as it was (sha1)' : 'CHANGED'}`);
if (fat || found === 0 || !same) { say('\nFAILED'); process.exit(1); }
say('\nOK');
