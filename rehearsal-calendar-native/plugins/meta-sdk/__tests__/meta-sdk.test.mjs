// T-435: Meta's SDK is in the app for one thing — Meta's ads of the app need it
// to count an install and a launch. The project `expo prebuild` makes from
// app.json must carry FBSDKCoreKit alone, at one exact version whose device
// frameworks are arm64 only (and stop `pod install` if they are not), with every
// switch the SDK has for sending more turned off; start it from one place,
// after the decision to start; and hand it nothing about the person.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const require = createRequire(import.meta.url);
const plist = require(path.join(ROOT, 'node_modules', '@expo', 'plist'));
const FILE = 'RehearslyMeta.m';
const PLUGIN = './plugins/meta-sdk/withMetaSdk';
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
const read = (...parts) => fs.readFileSync(path.join(...parts), 'utf8');
/** Objective-C or JS without its comments: what is compiled, not what is said about it. */
const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const infoPlist = () => plist.default.parse(read(ios, 'Rehearsly', 'Info.plist'));
/** The plugin's own settings in app.json: the one place the app's Meta keys are written. */
const settings = () => {
  const entry = JSON.parse(read(ROOT, 'app.json')).expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === PLUGIN);
  assert.ok(entry, `app.json has no ${PLUGIN} with its settings`);
  return entry[1];
};

test('the Podfile has FBSDKCoreKit alone, at 18.0.3 exactly, from CocoaPods\' trunk', () => {
  const podfile = read(ios, 'Podfile');
  // Every line of the Podfile that names a pod of Meta's, whatever follows the name.
  const pods = [...podfile.matchAll(/^\s*pod\s+'(FB[^']*|Facebook[^']*)'(.*)$/gm)].map((match) => [match[1], match[2].trim()]);
  // One pod, one exact version, and nothing after it: no :podspec, :git, :http
  // or :path. 18.0.3 is the last version whose device frameworks are arm64
  // only (the test below), and trunk has it; 19.0.1 was never in trunk, and a
  // podspec of the app's own for it is not the way (the owner's word, 01.12.2026).
  assert.deepEqual(pods, [['FBSDKCoreKit', ", '18.0.3'"]]);
  // Inside the app's target, so the app links it.
  const target = podfile.slice(podfile.indexOf("target 'Rehearsly' do"));
  assert.match(target, /^\s*pod 'FBSDKCoreKit', '18\.0\.3'$/m);
  assert.equal(count(podfile, /# rehearsly: meta-sdk \(T-435\)/g), 1);
  // Nothing of the SDK's is written into the project but the module.
  assert.equal(fs.existsSync(path.join(ios, 'meta-sdk')), false, 'no podspecs of the app\'s own');
  assert.doesNotMatch(podfile, /podspec|facebook-ios-sdk\/releases|FBSDKLoginKit|FBSDKShareKit|FBSDKGamingServicesKit|FacebookLogin|FacebookShare|fbsdk-next/);
  const packages = JSON.parse(read(ROOT, 'package.json'));
  assert.equal(Object.keys({ ...packages.dependencies, ...packages.devDependencies }).filter((name) => /fbsdk|facebook/i.test(name)).length, 0,
    'no npm package of Meta\'s: react-native-fbsdk-next brings Login, Share and GamingServices');
});

// facebook-ios-sdk #3997: 18.1.0 to 19.0.1 ship their device frameworks as
// arm64 + arm64e, and an app that embeds them does not start on iOS 17 and 18
// after an App Store update — in dyld, before any code of the app, and neither
// TestFlight nor e2e shows it. The app takes the last version without the
// slice, and the Podfile holds every later one to that: `pod install` stops.
// It does not take the slice out: that would change Meta's signed frameworks.
const KITS = ['FBAEMKit', 'FBSDKCoreKit', 'FBSDKCoreKit_Basics'];
const CHECK_FROM = '# rehearsly: meta-sdk, arm64 only (T-435)';
const CHECK_TO = '# rehearsly: meta-sdk, arm64 only: checked';
const ARM64 = [0x0100000c, 0];
const ARM64E = [0x0100000c, 2];
const X86_64 = [0x01000007, 3];
// The check asks Xcode's `lipo` for the architectures, and only a Mac has it:
// where `pod install` runs. By platform, never by whether the tool is there —
// on a Mac a missing lipo fails these (T-282, T-439). Linux still runs the rest:
// the Podfile's text, and the check's refusal that comes before any lipo.
const MAC_ONLY = process.platform === 'darwin' ? false : 'needs macOS: lipo';
/** A Mach-O of these architectures, as far as `lipo -archs` reads one: the headers. */
function machO(archs) {
  const thin = ([cpu, sub]) => {
    const header = Buffer.alloc(32);
    [0xfeedfacf, cpu, sub, 6, 0, 0, 0, 0].forEach((value, index) => header.writeUInt32LE(value, index * 4));
    return header;
  };
  if (archs.length === 1) return thin(archs[0]);
  const ALIGN = 14;
  const fat = Buffer.alloc((archs.length + 1) << ALIGN);
  fat.writeUInt32BE(0xcafebabe, 0);
  fat.writeUInt32BE(archs.length, 4);
  archs.forEach(([cpu, sub], index) => {
    const offset = (index + 1) << ALIGN;
    [cpu, sub, offset, 32, ALIGN].forEach((value, field) => fat.writeUInt32BE(value, 8 + index * 20 + field * 4));
    thin([cpu, sub]).copy(fat, offset);
  });
  return fat;
}
/** Pods/ as CocoaPods lays a vendored xcframework out, each kit's device framework of `device(kit)`'s architectures. */
function podsWith(device) {
  const pods = fs.mkdtempSync(path.join(os.tmpdir(), 'rehearsly-pods-'));
  for (const kit of KITS) {
    const slices = { 'ios-arm64_x86_64-simulator': [X86_64, ARM64], 'ios-arm64_arm64e_x86_64-maccatalyst': [X86_64, ARM64, ARM64E] };
    const archs = device(kit);
    if (archs) slices[archs.length > 1 ? 'ios-arm64_arm64e' : 'ios-arm64'] = archs;
    for (const [slice, of] of Object.entries(slices)) {
      const framework = path.join(pods, kit, 'XCFrameworks', `${kit}.xcframework`, slice, `${kit}.framework`);
      fs.mkdirSync(framework, { recursive: true });
      fs.writeFileSync(path.join(framework, kit), machO(of));
    }
  }
  return pods;
}
const everyFile = (root) => fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name)).sort().map((file) => [path.relative(root, file), fs.readFileSync(file).toString('hex')]);
/** The Podfile's own lines of the check, run by Ruby over `pods` as post_install would run them. */
function runCheck(pods) {
  const podfile = read(ios, 'Podfile');
  const lines = podfile.slice(podfile.indexOf(CHECK_FROM), podfile.indexOf(CHECK_TO));
  const script = path.join(pods, 'check.rb');
  fs.writeFileSync(script, `require 'pathname'\nSandbox = Struct.new(:root)\nInstaller = Struct.new(:sandbox)\ninstaller = Installer.new(Sandbox.new(Pathname.new(ARGV[0])))\n${lines}\n`);
  const before = everyFile(pods);
  const result = spawnSync('ruby', [script, pods], { encoding: 'utf8' });
  assert.deepEqual(everyFile(pods), before, 'the check changes no file under Pods/');
  fs.rmSync(pods, { recursive: true, force: true });
  return result;
}

test('the Podfile checks Meta\'s device frameworks for arm64e in post_install, and edits none', () => {
  const podfile = read(ios, 'Podfile');
  assert.equal(count(podfile, /# rehearsly: meta-sdk, arm64 only \(T-435\)/g), 1);
  const hook = podfile.search(/post_install do \|installer\|/);
  assert.ok(hook > 0 && podfile.indexOf(CHECK_FROM) > hook && podfile.indexOf(CHECK_TO) > podfile.indexOf(CHECK_FROM), 'inside post_install');
  // Nothing in the Podfile writes a binary: lipo is asked for the architectures only.
  assert.doesNotMatch(podfile, /-remove|-thin|-extract|-replace|-create|-output|codesign/);
  assert.equal(count(podfile, /lipo/g), count(podfile, /'lipo', '-archs'/g) + count(podfile, /rehearsly: lipo could not read/g));
});

test('pod install goes on when the three device frameworks are arm64 only', { skip: MAC_ONLY }, () => {
  const result = runCheck(podsWith(() => [ARM64]));
  assert.equal(result.status, 0, result.stderr);
});

test('pod install stops when a device framework has an arm64e slice, whichever of the three', { skip: MAC_ONLY }, () => {
  for (const fat of KITS) {
    const result = runCheck(podsWith((kit) => (kit === fat ? [ARM64, ARM64E] : [ARM64])));
    assert.notEqual(result.status, 0, `${fat} with arm64e must stop pod install`);
    assert.match(result.stderr, new RegExp(`${fat}\\.framework/${fat} has an arm64e slice \\(arm64 arm64e\\)`));
    assert.match(result.stderr, /#3997/);
  }
});

test('pod install stops when the check has nothing to read: a framework is not where it looks', () => {
  const result = runCheck(podsWith((kit) => (kit === 'FBAEMKit' ? null : [ARM64])));
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /no device framework of FBAEMKit/);
});

test('Info.plist names the app to Meta and asks for the install and the launch only', () => {
  const info = infoPlist();
  const { appId, displayName, clientToken } = settings();
  assert.equal(appId, '2213119382890326');
  assert.equal(displayName, 'Rehearsly');
  assert.equal(typeof clientToken, 'string', 'the client token is written in app.json, empty until the owner sends it');
  assert.equal(info.FacebookAppID, appId);
  assert.equal(info.FacebookDisplayName, displayName);
  assert.equal(info.FacebookClientToken, clientToken);
  // The install and the launch are the SDK's automatic events: this one stays on.
  assert.equal(info.FacebookAutoLogAppEventsEnabled, true);
  // Everything else the SDK has a key for is off. 18.0.3 does not read
  // FBSDKAutoLogMetaDataEnabled and FBSDKAutoLogProductImprovementEnabled —
  // screen titles and "product improvement" samples came with 19.0.0, on by
  // default; the keys stay false so that a later version cannot switch them
  // on unasked.
  const off = ['FacebookAdvertiserIDCollectionEnabled', 'FBSDKAutoLogMetaDataEnabled', 'FBSDKAutoLogProductImprovementEnabled',
    'FacebookCodelessDebugLogEnabled', 'FBSDKAutoAppLinkEnabled'];
  for (const key of off) assert.equal(info[key], false, `${key} must be false`);
  // Not FBSDKAemAutoSetupEnabled: false there makes the SDK log an opt-out
  // event on every launch; the module refuses the feature before the start.
  assert.equal('FBSDKAemAutoSetupEnabled' in info, false);
  // And no key of the SDK's but these: a new one is a new decision.
  const known = new Set(['FacebookAppID', 'FacebookDisplayName', 'FacebookClientToken', 'FacebookAutoLogAppEventsEnabled', ...off]);
  assert.deepEqual(Object.keys(info).filter((key) => /^(Facebook|FBSDK)/.test(key) && !known.has(key)), []);
});

test('nothing the events do not need: no fb… scheme, no query schemes, no ad network list, no tracking prompt', () => {
  const info = infoPlist();
  const schemes = (info.CFBundleURLTypes ?? []).flatMap((type) => type.CFBundleURLSchemes ?? []);
  assert.deepEqual(schemes.filter((scheme) => /^fb/i.test(scheme)), []);
  for (const key of ['LSApplicationQueriesSchemes', 'SKAdNetworkItems', 'NSUserTrackingUsageDescription']) {
    assert.equal(key in info, false, `${key} must not be in Info.plist`);
  }
});

test('the generated app target compiles the module once', () => {
  assert.ok(fs.existsSync(path.join(ios, 'Rehearsly', FILE)), `${FILE} is not in the generated project`);
  const pbxproj = read(ios, 'Rehearsly.xcodeproj', 'project.pbxproj');
  assert.equal(count(pbxproj, new RegExp(`/\\* ${FILE} in Sources \\*/ = \\{isa = PBXBuildFile`, 'g')), 1, 'one build file');
  const sources = pbxproj.slice(pbxproj.indexOf('/* Begin PBXSourcesBuildPhase section */'), pbxproj.indexOf('/* End PBXSourcesBuildPhase section */'));
  assert.equal(count(sources, new RegExp(`/\\* ${FILE} in Sources \\*/`, 'g')), 1, 'in the Sources phase once');
  // Debug is told apart at compile time: the module relies on this definition.
  assert.match(pbxproj, /GCC_PREPROCESSOR_DEFINITIONS = \(\s*"DEBUG=1",/);
});

test('the SDK is started in one place, and only past the refusals', () => {
  const source = code(read(ios, 'Rehearsly', FILE));
  // What the build is, is fixed when it is compiled.
  assert.match(source, /#if DEBUG\s+static const BOOL kReleaseBuild = NO;\s+#else\s+static const BOOL kReleaseBuild = YES;\s+#endif/);
  assert.match(source, /#if TARGET_OS_SIMULATOR\s+static const BOOL kRealDevice = NO;\s+#else\s+static const BOOL kRealDevice = YES;\s+#endif/);
  // The one initialisation in the whole project, in `start`.
  const everything = fs.readdirSync(path.join(ios, 'Rehearsly'), { recursive: true }).map(String)
    .filter((name) => /\.(m|mm|h|swift)$/.test(name)).map((name) => [name, code(read(ios, 'Rehearsly', name))]);
  // Imports it or messages it. (RehearslyAttribution.m reads the SDK's mark in
  // NSUserDefaults by its name, a string: that is not the SDK.)
  const touching = everything.filter(([, text]) => /import\s+<?(FBSDK|Facebook|FBAEM)|\[FBSDK|\bFBSDK\w+\.(shared|sharedInstance)/.test(text)).map(([name]) => name);
  assert.deepEqual(touching, [FILE], 'no other source of the app knows the SDK');
  assert.equal(count(source, /FBSDKApplicationDelegate/g), 1);
  assert.equal(count(source, /initializeSDK/g), 0);
  const start = source.slice(source.indexOf('RCT_EXPORT_METHOD(start'));
  const refusal = start.search(/if \(!kReleaseBuild \|\| !kRealDevice \|\| !RehearslyMetaConfigured\(\)\) \{\s*reject\([^;]*\);\s*return;\s*\}/);
  const first = start.search(/FBSDK/);
  const launch = start.indexOf('[FBSDKApplicationDelegate.sharedInstance application:UIApplication.sharedApplication didFinishLaunchingWithOptions:nil]');
  assert.ok(refusal > 0, 'start refuses a Debug build, a simulator and an app without its Meta keys');
  assert.ok(first > refusal, 'nothing of the SDK is touched before the refusal');
  assert.ok(launch > first, 'the SDK is started in start');
  assert.equal(source.slice(0, source.indexOf('RCT_EXPORT_METHOD(start')).search(/\[FBSDK/), -1, 'and nowhere before it');
  // What the server could switch on with no key to refuse it is refused here, before the start.
  const disabled = [...start.slice(0, launch).matchAll(/FBSDKFeature[A-Za-z]+/g)].map((match) => match[0]).filter((name) => name !== 'FBSDKFeatureManager' && name !== 'FBSDKFeature');
  assert.deepEqual([...new Set(disabled)].sort(), ['FBSDKFeatureAAM', 'FBSDKFeatureAEMAutoSetup', 'FBSDKFeatureCodelessEvents',
    'FBSDKFeatureInstrument', 'FBSDKFeaturePrivacyProtection']);
  assert.match(start.slice(0, launch), /\[FBSDKFeatureManager\.shared disableFeature:/);
});

test('nothing about the person goes to the SDK: no user id, no user data, no events of the app\'s own', () => {
  const forbidden = /setUserID|setUserData|setUserEmail|clearUserData|logEvent|logPurchase|logProductItem|logPushNotificationOpen|setPushNotificationsDeviceToken|FBSDKAppEvents|AppEventsLogger|FBSDKAccessToken|FBSDKProfile|FBSDKSettings|advertisingIdentifier|ATTrackingManager|AppTrackingTransparency|AdSupport/;
  const native = [path.join(ios, 'Rehearsly', FILE), path.join(ios, 'Rehearsly', 'AppDelegate.swift'), path.join(ios, 'Rehearsly', 'RehearslyAttribution.m')];
  const plugins = fs.readdirSync(path.join(ROOT, 'plugins'), { recursive: true }).map(String)
    .filter((name) => /\.(m|mm|h|swift|js|mjs)$/.test(name) && !name.split(path.sep).includes('__tests__')).map((name) => path.join(ROOT, 'plugins', name));
  const app = [path.join(ROOT, 'App.tsx'), path.join(ROOT, 'index.ts'), ...fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).map(String)
    .filter((name) => /\.(ts|tsx|js)$/.test(name) && !/__tests__|\.test\./.test(name)).map((name) => path.join(ROOT, 'src', name))];
  assert.ok(app.length > 100, 'the app\'s sources are read');
  const found = [...native, ...plugins, ...app].filter((file) => forbidden.test(code(fs.readFileSync(file, 'utf8')))).map((file) => path.relative(ROOT, file));
  assert.deepEqual(found, []);
  // The app reaches the SDK through this module's two methods and nothing else.
  const source = code(read(ios, 'Rehearsly', FILE));
  assert.deepEqual([...source.matchAll(/RCT_EXPORT_METHOD\((\w+)/g)].map((match) => match[1]), ['facts', 'start']);
});

test('the app\'s own privacy manifest says nothing of the SDK\'s: FBSDKCoreKit brings its own', () => {
  // app.json sets no ios.privacyManifests: the app's manifest is Expo's, for
  // the app's own code; the SDK's travels inside FBSDKCoreKit.framework.
  assert.equal(JSON.parse(read(ROOT, 'app.json')).expo.ios.privacyManifests, undefined);
});
