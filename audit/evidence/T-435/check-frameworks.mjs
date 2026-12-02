// Checks RehearslyMeta.m and the plugin's Podfile check against the real
// FBSDKCoreKit binaries of the plugin's version (18.0.3), without `pod install` (which on this Mac does
// not fit a ten-minute command: React Native's tarballs from Maven).
//
//   node check-frameworks.mjs <work-dir> <app-root>
//
// <work-dir> is a NEW or reused scratch folder outside git (e2e/out/...): the
// three per-kit zips of the release are downloaded and unpacked there.
// Then, on what CocoaPods would put in Pods/:
//   1. the slices' architectures, and the Podfile's arm64e check (the Ruby
//      lines of withMetaSdk.js, run as they are) over them: it must pass,
//      and must leave every file as it was;
//   2. RehearslyMeta.m compiled against the frameworks' own headers, for the
//      simulator and for a device, Release and Debug, and linked for both;
//   3. the privacy manifests inside the frameworks;
//   4. the Info.plist keys and the NSUserDefaults mark the app relies on, read
//      in the binary.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [work, root] = process.argv.slice(2).map((arg) => path.resolve(arg));
if (!work || !root) { console.error('usage: node check-frameworks.mjs <work-dir> <app-root>'); process.exit(2); }
const plugin = fs.readFileSync(path.join(root, 'plugins', 'meta-sdk', 'withMetaSdk.js'), 'utf8');
const VERSION = /const VERSION = '([^']+)'/.exec(plugin)[1];
const KITS = ['FBSDKCoreKit_Basics', 'FBAEMKit', 'FBSDKCoreKit'];
const sh = (command, args, options = {}) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }).trim();
const say = (line = '') => console.log(line);

// The layout CocoaPods gives a vendored xcframework: Pods/<pod>/XCFrameworks/<pod>.xcframework
const pods = path.join(work, 'Pods');
for (const kit of KITS) {
  const zip = path.join(work, `${kit}.zip`);
  const dest = path.join(pods, kit);
  if (!fs.existsSync(zip)) {
    // Kept as it comes and taken up where it stopped: the network here gives
    // some 60 KB/s, and a command has ten minutes.
    const url = `https://github.com/facebook/facebook-ios-sdk/releases/download/v${VERSION}/${kit}-Dynamic_XCFramework.zip`;
    const part = `${zip}.part`;
    fs.mkdirSync(work, { recursive: true });
    const have = fs.existsSync(part) ? fs.statSync(part).size : 0;
    const response = await fetch(url, { headers: { 'User-Agent': 'docs-fetch', ...(have ? { Range: `bytes=${have}-` } : {}) }, redirect: 'follow' });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    if (have && response.status !== 206) fs.rmSync(part);
    const out = fs.openSync(part, 'a');
    try {
      for await (const chunk of response.body) fs.writeSync(out, chunk);
    } finally {
      fs.closeSync(out);
    }
    fs.renameSync(part, zip);
  }
  say(`${kit}.zip ${fs.statSync(zip).size} bytes, sha1 ${sh('shasum', ['-a', '1', zip]).split(' ')[0]}`);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(dest, { recursive: true });
  sh('unzip', ['-q', '-o', zip, '-d', dest]);
}

const slices = () => KITS.flatMap((kit) => {
  const xcframework = sh('find', [path.join(pods, kit), '-name', `${kit}.xcframework`, '-maxdepth', '3']).split('\n')[0];
  return fs.readdirSync(xcframework).filter((name) => name.startsWith('ios-')).map((slice) => {
    const binary = path.join(xcframework, slice, `${kit}.framework`, kit);
    return { kit, slice, binary, xcframework, archs: sh('lipo', ['-archs', binary]) };
  });
});

say('\n1. Architectures as released:');
for (const { kit, slice, archs } of slices()) say(`   ${kit} ${slice}: ${archs}`);
say(`   layout: ${path.relative(pods, slices()[0].xcframework)}`);

// The plugin's own Ruby lines, as it writes them into the Podfile.
const check = new Function(`${plugin.slice(plugin.indexOf('const CHECK_TAG'), plugin.indexOf('/** \`text\` with'))}; return CHECK;`)();
const ruby = `require 'pathname'\nSandbox = Struct.new(:root)\nInstaller = Struct.new(:sandbox)\ninstaller = Installer.new(Sandbox.new(Pathname.new(ARGV[0])))\n${check}\n`;
const script = path.join(work, 'check.rb');
fs.writeFileSync(script, ruby);
const sums = () => sh('find', [pods, '-type', 'f', '-exec', 'shasum', '-a', '1', '{}', '+']).split('\n').sort().join('\n');
const before = sums();
let left = 0;
for (const { slice, archs } of slices()) if (!/simulator|maccatalyst/.test(slice) && /arm64e/.test(archs)) left += 1;
say(`   device slices with arm64e: ${left}`);
try {
  sh('ruby', [script, pods]);
  say('   the Podfile\'s post_install check (withMetaSdk.js, CHECK): passed');
} catch (error) {
  say(`   the Podfile's post_install check (withMetaSdk.js, CHECK): STOPPED\n   ${String(error.stderr).trim().split('\n')[0]}`);
  left += 1;
}
say(`   files under Pods/ after the check: ${sums() === before ? 'every one as it was (sha1)' : 'CHANGED'}`);
if (sums() !== before) left += 1;
say(`   signed: ${slices().map(({ xcframework }) => `${path.basename(xcframework)} ${fs.existsSync(path.join(xcframework, '_CodeSignature')) ? '_CodeSignature' : 'no _CodeSignature'}`).filter((line, index, all) => all.indexOf(line) === index).join(', ')}`);

// 2. Compile and link the module against the real headers.
const include = path.join(work, 'include');
fs.rmSync(include, { recursive: true, force: true });
fs.mkdirSync(include, { recursive: true });
fs.symlinkSync(path.join(root, 'node_modules', 'react-native', 'React', 'Base'), path.join(include, 'React'));
fs.symlinkSync(path.join(root, 'node_modules', 'react-native', 'ReactApple', 'Libraries', 'RCTFoundation', 'RCTDeprecation', 'Exported'), path.join(include, 'RCTDeprecation'));
const source = path.join(root, 'plugins', 'meta-sdk', 'RehearslyMeta.m');
say('\n2. RehearslyMeta.m against the frameworks\' headers:');
let failed = 0;
for (const [name, sdk, target, pick] of [
  ['simulator', 'iphonesimulator', 'arm64-apple-ios15.1-simulator', (slice) => /simulator/.test(slice)],
  ['device', 'iphoneos', 'arm64-apple-ios15.1', (slice) => !/simulator|maccatalyst/.test(slice)],
]) {
  const sdkPath = sh('xcrun', ['--sdk', sdk, '--show-sdk-path']);
  const frameworks = slices().filter(({ slice }) => pick(slice)).flatMap(({ binary }) => ['-F', path.dirname(path.dirname(binary))]);
  for (const [configuration, defines] of [['Release', []], ['Debug', ['-DDEBUG=1', '-DRCT_ENABLE_INSPECTOR=1']]]) {
    const object = path.join(work, `RehearslyMeta-${name}-${configuration}.o`);
    try {
      const warnings = execFileSync('xcrun', ['--sdk', sdk, 'clang', '-x', 'objective-c', '-fobjc-arc', '-fmodules', '-target', target, '-isysroot', sdkPath,
        ...frameworks, '-I', include, ...defines, '-Wall', '-Wno-nullability-completeness', '-c', source, '-o', object], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
      say(`   ${name} ${configuration}: compiled${warnings.trim() ? `\n${warnings}` : ''}`);
      const symbols = sh('nm', ['-u', object]).split('\n').filter((line) => /FBSDK/.test(line)).map((line) => line.trim());
      say(`     the SDK's symbols it needs: ${symbols.join(', ')}`);
      if (configuration === 'Release') {
        // Linked as a dylib with React's and the app's symbols left to the app: every FBSDK symbol must resolve in the frameworks.
        const dylib = path.join(work, `RehearslyMeta-${name}.dylib`);
        execFileSync('xcrun', ['--sdk', sdk, 'clang', '-dynamiclib', '-target', target, '-isysroot', sdkPath, ...frameworks,
          '-framework', 'FBSDKCoreKit', '-framework', 'Foundation', '-framework', 'StoreKit', '-framework', 'UIKit',
          '-Wl,-U,_RCTRegisterModule', object, '-o', dylib], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
        say(`     linked against FBSDKCoreKit (${name}): ${sh('otool', ['-L', dylib]).split('\n').filter((line) => /FBSDK|FBAEM/.test(line)).map((line) => line.trim().split(' ')[0]).join(', ')}`);
      }
    } catch (error) {
      failed += 1;
      say(`   ${name} ${configuration}: FAILED\n${String(error.stderr ?? error.message).split('\n').slice(0, 40).join('\n')}`);
    }
  }
}

// 3. Privacy manifests inside the frameworks the app embeds.
say('\n3. Privacy manifests in the device frameworks:');
for (const { kit, slice, binary } of slices().filter(({ slice }) => !/simulator|maccatalyst/.test(slice))) {
  const manifest = path.join(path.dirname(binary), 'PrivacyInfo.xcprivacy');
  if (!fs.existsSync(manifest)) { say(`   ${kit} ${slice}: none`); continue; }
  const json = JSON.parse(sh('plutil', ['-convert', 'json', '-o', '-', manifest]));
  say(`   ${kit} ${slice}: NSPrivacyTracking ${json.NSPrivacyTracking}, domains ${JSON.stringify(json.NSPrivacyTrackingDomains ?? [])}`);
  for (const type of json.NSPrivacyCollectedDataTypes ?? []) {
    say(`     collects ${type.NSPrivacyCollectedDataType.replace('NSPrivacyCollectedDataType', '')}: linked ${type.NSPrivacyCollectedDataTypeLinked}, tracking ${type.NSPrivacyCollectedDataTypeTracking}, for ${type.NSPrivacyCollectedDataTypePurposes.map((purpose) => purpose.replace('NSPrivacyCollectedDataTypePurpose', '')).join(', ')}`);
  }
  for (const api of json.NSPrivacyAccessedAPITypes ?? []) say(`     API ${api.NSPrivacyAccessedAPIType.replace('NSPrivacyAccessedAPICategory', '')}: ${api.NSPrivacyAccessedAPITypeReasons.join(', ')}`);
}

// 4. The names the app relies on, in the binary itself.
say('\n4. Names the app relies on, in the device binary of FBSDKCoreKit:');
const core = slices().find(({ kit, slice }) => kit === 'FBSDKCoreKit' && !/simulator|maccatalyst/.test(slice)).binary;
const text = fs.readFileSync(core).toString('latin1');
for (const name of ['FacebookAppID', 'FacebookClientToken', 'FacebookDisplayName', 'FacebookAutoLogAppEventsEnabled', 'FacebookAdvertiserIDCollectionEnabled',
  'FacebookCodelessDebugLogEnabled', 'FBSDKAemAutoSetupEnabled', 'FBSDKAutoAppLinkEnabled',
  'com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported', 'com.facebook.sdk:FBSDKFeatureManager.FBSDKFeature']) {
  say(`   ${text.includes(name) ? 'found  ' : 'MISSING'} ${name}`);
  if (!text.includes(name)) failed += 1;
}
// What came with 19.0.0 and must not be in this version: the keys are written
// false in Info.plist all the same, for the version that reads them.
for (const name of ['FBSDKAutoLogMetaDataEnabled', 'FBSDKAutoLogProductImprovementEnabled', 'MetadataCollection']) {
  say(`   ${text.includes(name) ? 'FOUND  ' : 'absent '} ${name}`);
  if (text.includes(name)) failed += 1;
}
const info = JSON.parse(sh('plutil', ['-convert', 'json', '-o', '-', path.join(path.dirname(core), 'Info.plist')]));
say(`   FBSDKCoreKit.framework: version ${info.CFBundleShortVersionString}, MinimumOSVersion ${info.MinimumOSVersion}`);

if (left || failed) { say(`\nFAILED: ${left} in the arm64e check, ${failed} other failures`); process.exit(1); }
say('\nOK');
