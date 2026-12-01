/**
 * Expo config plugin: Meta's SDK in the app, for Meta's ads of the app to
 * count an install and a launch — and nothing else (T-435).
 *
 * Not react-native-fbsdk-next: it brings Login, Share and GamingServices and
 * always writes SKAdNetworkItems. This is FBSDKCoreKit alone, at one exact
 * version, with RehearslyMeta.m (what starts it and when — in that file).
 *
 * The pods come by podspecs this plugin writes into the project
 * (ios/meta-sdk/), not by a version asked of CocoaPods' trunk: 19.0.1 was
 * released on GitHub and is not in trunk, whose last is 19.0.0
 * (cdn.cocoapods.org, 01.12.2026), so `pod 'FBSDKCoreKit', '19.0.1'` stops
 * `pod install` — "None of your spec sources contain a spec satisfying the
 * dependency". And 19.0.0 is not a way out: its FBSDKBasicUtility has a
 * `+load` that writes Meta's anonymous id to the device as the app's
 * frameworks are loaded, before anything here can refuse (19.0.1 reverted
 * it). The podspecs say what the SDK's own say at the tag v19.0.1: the
 * release's archive, held to its sha1, one framework of it each. All three
 * are named in the Podfile — a dependency without a podspec there would be
 * asked of trunk.
 *
 * app.json gives the app's Meta keys, the one place they are written:
 *   ["./plugins/meta-sdk/withMetaSdk", { "appId", "displayName", "clientToken" }]
 * The client token is not a secret (Meta: "Because client tokens are embedded
 * in apps, they are not secret"). Empty, it is written empty, and the module
 * then never starts the SDK.
 *
 * Info.plist, by the SDK's own sources at 19.0.1 (Settings+PersistenceKey.swift,
 * ApplicationDelegate.swift):
 * - FacebookAutoLogAppEventsEnabled true — the install and the launch are the
 *   SDK's automatic events (activateApp), so this one stays on;
 * - every other switch it has for sending more, off: the advertising
 *   identifier, screen titles and link addresses (on by default since 19.0.0),
 *   "product improvement" samples of the screen (the same), the codeless debug
 *   event, auto app links.
 * FBSDKAemAutoSetupEnabled is left out on purpose: set to false it makes the
 * SDK log an event of its own on every launch (fb_mobile_aem_auto_setup_opt_out,
 * ApplicationDelegate.swift, initializeAEMAutoSetup). What it would refuse —
 * the SDK wrapping the app's link handlers — RehearslyMeta.m refuses before
 * the start, with the other features only Meta's server could switch on.
 * No fb… URL scheme and no LSApplicationQueriesSchemes: the SDK asks for them
 * only for its dialogs (FBSDKBridgeAPIRequest.m, validateURLSchemes). No
 * SKAdNetworkItems (for apps that show ads), no tracking prompt.
 *
 * The Podfile's post_install takes the arm64e slice out of the three
 * frameworks the pod brings. 18.1.0 to 19.0.1 ship them as arm64 + arm64e,
 * and an app that embeds them did not start on iOS 17 and 18 after an App
 * Store update — dyld: "could not register fairplay decryption"
 * (facebook-ios-sdk #3997; the SDK's changelog says to strip the slice until
 * a release without it). A slice that stayed stops `pod install`.
 */
const fs = require('node:fs');
const path = require('node:path');
const { IOSConfig, withDangerousMod, withInfoPlist, withPodfile, withXcodeProject } = require('expo/config-plugins');

const FILE = 'RehearslyMeta.m';
const SOURCE = path.join(__dirname, FILE);
/** The last 19.x (30.10.2026); its podspec's ios.deployment_target is 15.0, the app's is 15.1. */
const VERSION = '19.0.1';
/** The release's archive of all its frameworks and its checksum, as FBSDKCoreKit.podspec at v19.0.1 names them. */
const ARCHIVE = {
  http: `https://github.com/meta/facebook-ios-sdk/releases/download/v${VERSION}/FacebookSDK_Dynamic.xcframework.zip`,
  sha1: '27ff0783d9d93525ff44042ab3e109b0a2117168',
};
/** The three pods, a dependency before what needs it, with what each podspec of the SDK's adds to the common part. */
const PODS = {
  FBSDKCoreKit_Basics: { libraries: 'z' },
  FBAEMKit: { dependencies: { FBSDKCoreKit_Basics: [VERSION] } },
  FBSDKCoreKit: { dependencies: { FBSDKCoreKit_Basics: [VERSION], FBAEMKit: [VERSION] } },
};
/** Where the podspecs are written, from the Podfile's folder. */
const SPECS = 'meta-sdk';

const podspec = (name) => ({
  name,
  version: VERSION,
  summary: `${name} of Meta's SDK for iOS, as released at v${VERSION}`,
  homepage: 'https://developers.facebook.com/docs/ios/',
  license: { type: 'Facebook Platform License' },
  authors: 'Facebook',
  platforms: { ios: '15.0' },
  source: ARCHIVE,
  vendored_frameworks: `XCFrameworks/${name}.xcframework`,
  ...PODS[name],
});

const POD_TAG = '# rehearsly: meta-sdk (T-435)';
const POD_ANCHOR = /^([ \t]*)use_expo_modules!(?:\([^\n]*\))?[ \t]*$/m;
const THIN_TAG = '# rehearsly: meta-sdk, no arm64e (T-435)';
const THIN_ANCHOR = /^([ \t]*)post_install do \|installer\|[ \t]*$/m;

const THIN = [
  `    ${THIN_TAG}`,
  "    Dir.glob(File.join(installer.sandbox.root.to_s, '{FBSDKCoreKit,FBSDKCoreKit_Basics,FBAEMKit}', '**', '*.xcframework', 'ios-*', '*.framework')).each do |framework|",
  "      next if File.basename(File.dirname(framework)) =~ /simulator|maccatalyst/",
  "      binary = File.join(framework, File.basename(framework, '.framework'))",
  "      next unless File.file?(binary) && `lipo -archs \"#{binary}\"`.split.include?('arm64e')",
  "      system('lipo', '-remove', 'arm64e', '-output', binary, binary)",
  "      raise \"#{binary} still has its arm64e slice\" if `lipo -archs \"#{binary}\"`.split.include?('arm64e')",
  '    end',
].join('\n');

/** `text` with `addition` on the line after `anchor`; once, however many prebuilds run over it. */
function after(text, anchor, tag, addition, what) {
  if (text.includes(tag)) return text;
  const match = anchor.exec(text);
  if (!match) throw new Error(`withMetaSdk: the Podfile has no \`${what}\``);
  const end = match.index + match[0].length;
  return `${text.slice(0, end)}\n${addition}${text.slice(end)}`;
}

/** The Podfile with the pods in the app's target and the arm64e slice taken out in post_install. */
function addPod(podfile) {
  const pods = Object.keys(PODS).map((name) => `  pod '${name}', :podspec => '${SPECS}/${name}.podspec.json'`);
  const withPod = after(podfile, POD_ANCHOR, POD_TAG, [`  ${POD_TAG}`, ...pods].join('\n'), 'use_expo_modules!');
  return after(withPod, THIN_ANCHOR, THIN_TAG, THIN, 'post_install do |installer|');
}

const withPod = (config) => withPodfile(config, (mod) => {
  mod.modResults.contents = addPod(mod.modResults.contents);
  return mod;
});

const withKeys = (config, { appId, displayName, clientToken }) => withInfoPlist(config, (mod) => {
  Object.assign(mod.modResults, {
    FacebookAppID: appId,
    FacebookDisplayName: displayName,
    FacebookClientToken: clientToken,
    FacebookAutoLogAppEventsEnabled: true,
    FacebookAdvertiserIDCollectionEnabled: false,
    FBSDKAutoLogMetaDataEnabled: false,
    FBSDKAutoLogProductImprovementEnabled: false,
    FacebookCodelessDebugLogEnabled: false,
    FBSDKAutoAppLinkEnabled: false,
  });
  return mod;
});

const withSourceCopied = (config) => withDangerousMod(config, ['ios', (mod) => {
  const projectName = IOSConfig.XcodeUtils.getProjectName(mod.modRequest.projectRoot);
  fs.copyFileSync(SOURCE, path.join(mod.modRequest.platformProjectRoot, projectName, FILE));
  const specs = path.join(mod.modRequest.platformProjectRoot, SPECS);
  fs.mkdirSync(specs, { recursive: true });
  for (const name of Object.keys(PODS)) {
    fs.writeFileSync(path.join(specs, `${name}.podspec.json`), `${JSON.stringify(podspec(name), null, 2)}\n`);
  }
  return mod;
}]);

// Added once: a second prebuild over the same project finds it in the group
// and leaves it.
const withSourceInTarget = (config) => withXcodeProject(config, (mod) => {
  const projectName = IOSConfig.XcodeUtils.getProjectName(mod.modRequest.projectRoot);
  mod.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
    filepath: `${projectName}/${FILE}`,
    groupName: projectName,
    project: mod.modResults,
  });
  return mod;
});

const withMetaSdk = (config, settings = {}) => {
  const { appId, displayName, clientToken } = settings;
  if (!/^\d+$/.test(appId ?? '') || typeof displayName !== 'string' || !displayName || typeof clientToken !== 'string') {
    throw new Error('withMetaSdk: app.json must give appId (digits), displayName and clientToken (a string, empty until the owner sends it)');
  }
  return withSourceInTarget(withSourceCopied(withKeys(withPod(config), { appId, displayName, clientToken })));
};

module.exports = withMetaSdk;
