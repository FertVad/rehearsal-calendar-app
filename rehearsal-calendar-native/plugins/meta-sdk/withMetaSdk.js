/**
 * Expo config plugin: Meta's SDK in the app, for Meta's ads of the app to
 * count an install and a launch — and nothing else (T-435).
 *
 * Not react-native-fbsdk-next: it brings Login, Share and GamingServices and
 * always writes SKAdNetworkItems. This is FBSDKCoreKit alone, at one exact
 * version, with RehearslyMeta.m (what starts it and when — in that file) and
 * RehearslyStorefront.swift (the App Store storefront the decision needs,
 * waited for; T-440).
 *
 * The version is 18.0.3, not the newest, and the reason is the app starting
 * at all. 18.1.0 to 19.0.1 ship their device frameworks as arm64 + arm64e, and
 * an app that embeds them does not start on iOS 17 and 18 after an App Store
 * update — it dies in dyld, "could not register fairplay decryption", before
 * any code of the app (facebook-ios-sdk #3997: "Only when the app is installed
 * via an App Store *update* … Fresh installs, delete-and-reinstall, and
 * TestFlight installs (including TestFlight updates) work fine with the exact
 * same binary"; "no crash reporter … captures it"). 18.0.3 (10.02.2026) is
 * the last version whose device frameworks are arm64 only, and CocoaPods'
 * trunk has it (19.0.1 was never there). The slice is not taken out of a
 * later version with lipo: that changes frameworks Meta signed, and nobody
 * has seen the result in the field (the owner's word, 01.12.2026).
 *
 * So the Podfile's post_install only reads: it stops `pod install` if the
 * device framework of FBSDKCoreKit, FBSDKCoreKit_Basics or FBAEMKit has an
 * arm64e slice, or if one of them is not where it looks. A raise of the
 * version to a fat build fails here, loudly, and does not reach people. Raise
 * it only when Meta has released a version with arm64-only device frameworks
 * (its CHANGELOG, "Unreleased", says the next one is) and this check passes
 * on it — and then read the SDK's sources again for everything below.
 *
 * app.json gives the app's Meta keys, the one place they are written:
 *   ["./plugins/meta-sdk/withMetaSdk", { "appId", "displayName", "clientToken" }]
 * The client token is not a secret (Meta: "Because client tokens are embedded
 * in apps, they are not secret"). Empty, it is written empty, and the module
 * then never starts the SDK.
 *
 * Info.plist, by the SDK's own sources at v18.0.3 (Settings+PersistenceKey.swift,
 * Settings+AutoLogAppEvents.swift, ApplicationDelegate.swift):
 * - FacebookAutoLogAppEventsEnabled true — the install and the launch are the
 *   SDK's automatic events (activateApp), so this one stays on;
 * - every other switch it has for sending more, off: the advertising
 *   identifier, the codeless debug event, auto app links.
 * - FBSDKAutoLogMetaDataEnabled and FBSDKAutoLogProductImprovementEnabled
 *   false, though 18.0.3 does not read them: screen titles with link addresses
 *   and "product improvement" samples of the screen came with 19.0.0, on by
 *   default — the app's titles carry project names. The keys are here so that
 *   a raise of the version cannot switch those on unasked.
 * FBSDKAemAutoSetupEnabled is left out on purpose: set to false it makes the
 * SDK log an event of its own on every launch (fb_mobile_aem_auto_setup_opt_out;
 * ApplicationDelegate.swift 140–157, initializeAEMAutoSetup). What it would
 * refuse — the SDK wrapping the app's link handlers — RehearslyMeta.m refuses
 * before the start, with the other features only Meta's server could switch on.
 * No fb… URL scheme and no LSApplicationQueriesSchemes: the SDK asks for them
 * only for its dialogs (FBSDKBridgeAPIRequest.m 189, validateURLSchemes). No
 * SKAdNetworkItems (for apps that show ads), no tracking prompt.
 */
const fs = require('node:fs');
const path = require('node:path');
const { IOSConfig, withDangerousMod, withInfoPlist, withPodfile, withXcodeProject } = require('expo/config-plugins');

// The module, and what asks iOS for the App Store storefront on its behalf
// (T-440: StoreKit 2's `Storefront.current`, which Objective-C cannot call).
const FILES = ['RehearslyMeta.m', 'RehearslyStorefront.swift'];
/**
 * The last version whose device frameworks are arm64 only. Its podspec's
 * ios.deployment_target is 12.0, the app's is 15.1. It brings
 * FBSDKCoreKit_Basics and FBAEMKit at the same version, and nothing else.
 */
const VERSION = '18.0.3';

const POD_TAG = '# rehearsly: meta-sdk (T-435)';
const POD_ANCHOR = /^([ \t]*)use_expo_modules!(?:\([^\n]*\))?[ \t]*$/m;
const CHECK_TAG = '# rehearsly: meta-sdk, arm64 only (T-435)';
const CHECK_ANCHOR = /^([ \t]*)post_install do \|installer\|[ \t]*$/m;

// Reads, and changes nothing. A device slice is every `ios-*` folder of the
// xcframework but the simulator's and Mac Catalyst's.
const CHECK = [
  `    ${CHECK_TAG}`,
  '    meta_kits = %w[FBAEMKit FBSDKCoreKit FBSDKCoreKit_Basics]',
  "    meta_device = Dir.glob(File.join(installer.sandbox.root.to_s, \"{#{meta_kits.join(',')}}\", '**', '*.xcframework', 'ios-*', '*.framework'))",
  '      .reject { |framework| File.basename(File.dirname(framework)) =~ /simulator|maccatalyst/ }',
  "    meta_missing = meta_kits - meta_device.map { |framework| File.basename(framework, '.framework') }",
  "    raise \"rehearsly: no device framework of #{meta_missing.join(', ')} under Pods/ - the arm64e check of plugins/meta-sdk has nothing to read\" unless meta_missing.empty?",
  '    meta_device.each do |framework|',
  "      binary = File.join(framework, File.basename(framework, '.framework'))",
  "      archs = IO.popen(['lipo', '-archs', binary], :err => File::NULL, &:read).split",
  '      raise "rehearsly: lipo could not read #{binary}" unless $?.success? && !archs.empty?',
  "      next unless archs.include?('arm64e')",
  "      raise \"rehearsly: #{binary} has an arm64e slice (#{archs.join(' ')}). An app that embeds it does not start on iOS 17 and 18 after an App Store update \" \\",
  "        '(facebook-ios-sdk #3997). Keep FBSDKCoreKit at a version whose device frameworks are arm64 only (plugins/meta-sdk/withMetaSdk.js); do not strip the slice.'",
  '    end',
  '    # rehearsly: meta-sdk, arm64 only: checked',
].join('\n');

/** `text` with `addition` on the line after `anchor`; once, however many prebuilds run over it. */
function after(text, anchor, tag, addition, what) {
  if (text.includes(tag)) return text;
  const match = anchor.exec(text);
  if (!match) throw new Error(`withMetaSdk: the Podfile has no \`${what}\``);
  const end = match.index + match[0].length;
  return `${text.slice(0, end)}\n${addition}${text.slice(end)}`;
}

/** The Podfile with the pod in the app's target and the arm64e check in post_install. */
function addPod(podfile) {
  const withPod = after(podfile, POD_ANCHOR, POD_TAG, `  ${POD_TAG}\n  pod 'FBSDKCoreKit', '${VERSION}'`, 'use_expo_modules!');
  return after(withPod, CHECK_ANCHOR, CHECK_TAG, CHECK, 'post_install do |installer|');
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
    // Not read by 18.0.3; for the version that will (19.0.0 on), above.
    FBSDKAutoLogMetaDataEnabled: false,
    FBSDKAutoLogProductImprovementEnabled: false,
    FacebookCodelessDebugLogEnabled: false,
    FBSDKAutoAppLinkEnabled: false,
  });
  return mod;
});

const withSourceCopied = (config) => withDangerousMod(config, ['ios', (mod) => {
  const projectName = IOSConfig.XcodeUtils.getProjectName(mod.modRequest.projectRoot);
  for (const file of FILES) fs.copyFileSync(path.join(__dirname, file), path.join(mod.modRequest.platformProjectRoot, projectName, file));
  return mod;
}]);

// Added once: a second prebuild over the same project finds each in the group
// and leaves it.
const withSourceInTarget = (config) => withXcodeProject(config, (mod) => {
  const projectName = IOSConfig.XcodeUtils.getProjectName(mod.modRequest.projectRoot);
  for (const file of FILES) {
    mod.modResults = IOSConfig.XcodeUtils.addBuildSourceFileToGroup({
      filepath: `${projectName}/${file}`,
      groupName: projectName,
      project: mod.modResults,
    });
  }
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
