// T-424: an install from an ad gets Apple's install postback only when the
// advertised app sets a SKAdNetwork conversion value. The project `expo
// prebuild` makes from app.json must compile that call into the app, with the
// value "installed", once per install and never after Meta's SDK registered
// the install itself (T-435) — and ask for nothing else.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const FILE = 'RehearslyAttribution.m';
let project;
let ios;

// As e2e/native.mjs makes the e2e project: a folder of its own, app.json and
// package.json copied, the rest linked; prebuild only, no pods.
before(() => {
  project = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsly-prebuild-'));
  for (const name of ['app.json', 'package.json']) fs.copyFileSync(path.join(ROOT, name), path.join(project, name));
  for (const name of ['assets', 'locales', 'node_modules', 'plugins']) fs.symlinkSync(path.join(ROOT, name), path.join(project, name));
  execFileSync(process.execPath, [path.join(ROOT, 'node_modules', 'expo', 'bin', 'cli'), 'prebuild', '--platform', 'ios', '--no-install', '--clean'], {
    cwd: project,
    env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', EXPO_NO_GIT_STATUS: '1', EXPO_NO_DOTENV: '1', LANG: 'en_US.UTF-8' },
    stdio: 'pipe',
    timeout: 5 * 60 * 1000,
  });
  ios = path.join(project, 'ios');
});

after(() => {
  if (project) fs.rmSync(project, { recursive: true, force: true });
});

const count = (text, pattern) => (text.match(pattern) ?? []).length;

test('the generated app target compiles the attribution module once', () => {
  const source = path.join(ios, 'Rehearsly', FILE);
  assert.ok(fs.existsSync(source), `${FILE} is not in the generated project`);
  const pbxproj = fs.readFileSync(path.join(ios, 'Rehearsly.xcodeproj', 'project.pbxproj'), 'utf8');
  assert.equal(count(pbxproj, new RegExp(`/\\* ${FILE} in Sources \\*/ = \\{isa = PBXBuildFile`, 'g')), 1, 'one build file');
  const sources = pbxproj.slice(pbxproj.indexOf('/* Begin PBXSourcesBuildPhase section */'), pbxproj.indexOf('/* End PBXSourcesBuildPhase section */'));
  assert.equal(count(sources, new RegExp(`/\\* ${FILE} in Sources \\*/`, 'g')), 1, 'in the Sources phase once');
});

test('the module sets the value "installed", the window left open', () => {
  const code = fs.readFileSync(path.join(ios, 'Rehearsly', FILE), 'utf8').replace(/\/\/.*$/gm, '');
  const install = code.slice(code.indexOf('RCT_EXPORT_METHOD(install'));
  // One call on each iOS: 16.1+, 15.4–16.0, 15.1–15.3 — branches of one if.
  assert.match(install, /if \(@available\(iOS 16\.1, \*\)\) \{\s*\[SKAdNetwork updatePostbackConversionValue:0\s+coarseValue:SKAdNetworkCoarseConversionValueLow\s+lockWindow:NO\s+completionHandler:done\];\s*\} else if \(@available\(iOS 15\.4, \*\)\) \{\s*\[SKAdNetwork updatePostbackConversionValue:0 completionHandler:done\];\s*\} else \{/);
  assert.equal(count(install, /\[SKAdNetwork /g), 3);
  assert.equal(count(install, /\[SKAdNetwork registerAppForAdNetworkAttribution\]/g), 1);
  assert.doesNotMatch(install, /lockWindow:YES/);
});

// T-435: Meta's SDK sets conversion values of its own, and a 0 from here after
// one of them could lower it. So the call is made once per install — until iOS
// has taken it — and never once the SDK has registered the install itself.
test('once per install: no call after iOS took the value, or after Meta\'s SDK registered the install', () => {
  const code = fs.readFileSync(path.join(ios, 'Rehearsly', FILE), 'utf8').replace(/\/\/.*$/gm, '');
  assert.match(code, /static NSString \*const kRegistered = @"RehearslyAttributionInstallRegistered";/);
  // The SDK's own mark, as FBSDKAppEvents.m of the pinned version writes it.
  assert.match(code, /static NSString \*const kMetaRegistered = @"com\.facebook\.sdk:FBSDKIsSkAdNetworkInstallReported";/);
  const install = code.slice(code.indexOf('RCT_EXPORT_METHOD(install'));
  // One guard, before any SKAdNetwork call: a second ask in the same launch,
  // our mark, the SDK's mark — each answers "kept" and calls nothing.
  assert.ok(/dispatch_once\(&once/.test(install), 'once per launch as well');
  const guard = install.search(/if \(!first \|\| \[defaults boolForKey:kRegistered\] \|\| \[defaults boolForKey:kMetaRegistered\]\) \{\s*(?:NSLog\([^;]*\);\s*)?resolve\(@"kept"\);\s*return;\s*\}/);
  assert.ok(guard > 0, 'the guard reads both marks');
  assert.ok(guard < install.indexOf('[SKAdNetwork'), 'the guard comes before the calls');
  assert.match(install, /NSUserDefaults \*defaults = NSUserDefaults\.standardUserDefaults;/);
  // Our mark is written in one place: when iOS answered without an error. A
  // refused call leaves it unwritten, and the next launch asks again.
  assert.equal(count(code, /setBool:YES forKey:kRegistered/g), 1);
  assert.match(install, /if \(error\) \{\s*(?:NSLog\([^;]*\);\s*)?reject\(@"attribution", error\.localizedDescription, error\);\s*\} else \{\s*\[defaults setBool:YES forKey:kRegistered\];\s*(?:NSLog\([^;]*\);\s*)?resolve\(@"taken"\);\s*\}/);
  // iOS 15.1 to 15.3 reports no error: the same path.
  assert.match(install, /\[SKAdNetwork registerAppForAdNetworkAttribution\];\s*#pragma clang diagnostic pop\s*done\(nil\);/);
  // The module never writes or clears the SDK's mark.
  assert.equal(count(code, /kMetaRegistered/g), 2);
});

// T-440: on a phone a Release build's logger.debug is dropped and its
// logger.warn is in neither the collected device log nor the launch console,
// so the module says the outcome itself: taken, kept, or iOS's error.
test('the module writes the outcome into the device log itself: taken, kept, or the error', () => {
  const code = fs.readFileSync(path.join(ios, 'Rehearsly', FILE), 'utf8').replace(/\/\/.*$/gm, '');
  const install = code.slice(code.indexOf('RCT_EXPORT_METHOD(install'));
  assert.match(install, /\{\s*NSLog\(@"\[Attribution\] the install conversion value is kept: %@",\s*!first \? @"asked before in this launch" : \[defaults boolForKey:kRegistered\] \? @"registered before" : @"Meta's SDK registered the install"\);\s*resolve\(@"kept"\);/);
  assert.match(install, /if \(error\) \{\s*NSLog\(@"\[Attribution\] the install conversion value was not taken: %@ \(%@ %ld\)", error\.localizedDescription, error\.domain, \(long\)error\.code\);\s*reject\(/);
  assert.match(install, /\[defaults setBool:YES forKey:kRegistered\];\s*NSLog\(@"\[Attribution\] the install conversion value was taken"\);\s*resolve\(@"taken"\);/);
  assert.equal(count(code, /NSLog\(/g), 3);
});

test('nothing else is asked of iOS: no ad network list, no tracking prompt', () => {
  const plist = fs.readFileSync(path.join(ios, 'Rehearsly', 'Info.plist'), 'utf8');
  assert.doesNotMatch(plist, /SKAdNetworkItems|NSUserTrackingUsageDescription/);
  const code = fs.readFileSync(path.join(ios, 'Rehearsly', FILE), 'utf8').replace(/\/\/.*$/gm, '');
  assert.doesNotMatch(code, /AppTrackingTransparency|ATTrackingManager|advertisingIdentifier|identifierForVendor|NSURLSession/);
});

test('the app asks once, as it loads, and starts Meta\'s SDK only after the answer', () => {
  const app = fs.readFileSync(path.join(ROOT, 'App.tsx'), 'utf8');
  assert.equal(count(app, /registerInstallThenStartMeta\(\)/g), 1);
  assert.match(app, /^void registerInstallThenStartMeta\(\);$/m, 'at the top level of App.tsx, not in a component that renders again');
  assert.doesNotMatch(app, /startMetaSdk|registerInstall\(/, 'App.tsx has no other way to either');
  // The order lives in one function: our value awaited, then the SDK.
  const service = fs.readFileSync(path.join(ROOT, 'src', 'shared', 'services', 'attribution.ts'), 'utf8');
  assert.match(service, /export async function registerInstallThenStartMeta\(\): Promise<void> \{\s*await registerInstall\(\);\s*await startMetaSdk\(\);\s*\}/);
  // And nothing else in the app starts the SDK or asks for the value.
  const callers = fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).map(String)
    .filter((name) => /\.(ts|tsx)$/.test(name) && !/__tests__|\.test\./.test(name))
    .filter((name) => /startMetaSdk\(|registerInstall\(|RehearslyMeta\b|RehearslyAttribution\b/.test(fs.readFileSync(path.join(ROOT, 'src', name), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')));
  assert.deepEqual(callers.sort(), ['shared/services/attribution.ts', 'shared/services/metaSdk.ts']);
});
