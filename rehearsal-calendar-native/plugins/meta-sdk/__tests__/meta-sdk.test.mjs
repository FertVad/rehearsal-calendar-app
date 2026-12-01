// T-435: Meta's SDK is in the app for one thing — Meta's ads of the app need it
// to count an install and a launch. The project `expo prebuild` makes from
// app.json must carry FBSDKCoreKit alone, at one exact version, with every
// switch the SDK has for sending more turned off; start it from one place,
// after the decision to start; and hand it nothing about the person.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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

test('the Podfile has FBSDKCoreKit alone, at one exact version of 19', () => {
  const podfile = read(ios, 'Podfile');
  const KITS = ['FBSDKCoreKit_Basics', 'FBAEMKit', 'FBSDKCoreKit'];
  // Every line of the Podfile that names a pod of Meta's, whatever follows the name.
  const pods = [...podfile.matchAll(/^\s*pod\s+'(FB[^']*|Facebook[^']*)'(.*)$/gm)].map((match) => [match[1], match[2].trim()]);
  // 19.0.1 is not in CocoaPods' trunk (19.0.0 is its last there), so a bare
  // version stops `pod install`: "None of your spec sources contain a spec
  // satisfying the dependency". Each of the three comes by a podspec the
  // plugin writes into the project, so nothing of Meta's is asked of trunk.
  assert.deepEqual(pods, KITS.map((kit) => [kit, `, :podspec => 'meta-sdk/${kit}.podspec.json'`]));
  // Inside the app's target, so the app links it.
  const target = podfile.slice(podfile.indexOf("target 'Rehearsly' do"));
  assert.match(target, /^\s*pod 'FBSDKCoreKit', :podspec => 'meta-sdk\/FBSDKCoreKit\.podspec\.json'$/m);
  // The podspecs: the release's own archive, held to its checksum, and no
  // dependency but on each other at the same exact version.
  const specs = Object.fromEntries(KITS.map((kit) => [kit, JSON.parse(read(ios, 'meta-sdk', `${kit}.podspec.json`))]));
  for (const kit of KITS) {
    const spec = specs[kit];
    assert.equal(spec.name, kit);
    assert.equal(spec.version, '19.0.1');
    assert.deepEqual(spec.platforms, { ios: '15.0' }, 'the SDK\'s minimum iOS; the app\'s is 15.1');
    assert.deepEqual(spec.source, {
      http: 'https://github.com/meta/facebook-ios-sdk/releases/download/v19.0.1/FacebookSDK_Dynamic.xcframework.zip',
      sha1: '27ff0783d9d93525ff44042ab3e109b0a2117168',
    });
    assert.equal(spec.vendored_frameworks, `XCFrameworks/${kit}.xcframework`);
  }
  assert.deepEqual(specs.FBSDKCoreKit_Basics.dependencies, undefined);
  assert.deepEqual(specs.FBAEMKit.dependencies, { FBSDKCoreKit_Basics: ['19.0.1'] });
  assert.deepEqual(specs.FBSDKCoreKit.dependencies, { FBSDKCoreKit_Basics: ['19.0.1'], FBAEMKit: ['19.0.1'] });
  assert.deepEqual(fs.readdirSync(path.join(ios, 'meta-sdk')).sort(), KITS.map((kit) => `${kit}.podspec.json`).sort());
  assert.doesNotMatch(podfile, /FBSDKLoginKit|FBSDKShareKit|FBSDKGamingServicesKit|FacebookLogin|FacebookShare|fbsdk-next/);
  const packages = JSON.parse(read(ROOT, 'package.json'));
  assert.equal(Object.keys({ ...packages.dependencies, ...packages.devDependencies }).filter((name) => /fbsdk|facebook/i.test(name)).length, 0,
    'no npm package of Meta\'s: react-native-fbsdk-next brings Login, Share and GamingServices');
});

test('the Meta frameworks lose their arm64e slice as the Pods are installed', () => {
  // facebook-ios-sdk #3997: 18.1.0 to 19.0.1 ship arm64 + arm64e, and an app
  // that embeds them did not start on iOS 17 and 18 after an App Store update.
  const podfile = read(ios, 'Podfile');
  const hook = podfile.slice(podfile.search(/post_install do \|installer\|/));
  assert.equal(count(podfile, /# rehearsly: meta-sdk, no arm64e \(T-435\)/g), 1);
  assert.match(hook, /\{FBSDKCoreKit,FBSDKCoreKit_Basics,FBAEMKit\}/, 'the three frameworks FBSDKCoreKit brings');
  assert.match(hook, /'lipo', '-remove', 'arm64e'/);
  // A slice that stayed stops pod install: nobody ships it unknowing.
  assert.match(hook, /raise .*arm64e/);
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
  // Everything else the SDK has a key for is off.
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
    'FBSDKFeatureInstrument', 'FBSDKFeatureMetadataCollection', 'FBSDKFeaturePrivacyProtection']);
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
