# T-435 — sources

Quotes only; the pages and the SDK's sources are not kept here (the repository
is public). `fetch-sources.mjs` fetches a page or the tag's tarball into a new
temporary folder, `unpack-sources.mjs` unpacks the tarball into another,
`search-sources.mjs` searches it, `find-text.mjs` prints the passages of a
page that match. Read on 01.12.2026.

The version changed on 01.12.2026, by the owner's word: **18.0.3, not 19.0.1**.
Everything below was read again in the sources of 18.0.3; what the two earlier
commits of this task quoted from 19.0.1 is gone from this file.

## The SDK's sources

`github.com/meta/facebook-ios-sdk` (the old address,
`github.com/facebook/facebook-ios-sdk`, redirects), tag `v18.0.3`, commit
`8c90832bf2302d9ecd0d23cb63b81f1fb9a36497`
(`codeload.github.com/facebook/facebook-ios-sdk/tar.gz/refs/tags/v18.0.3`,
1633 files). Paths are from the repository's root; line numbers are that
commit's.

### Which version, and why not the newest

- `CHANGELOG.md` at the tag, 15–19: "## 18.0.3 / - Added anonymous deferral
  deeplink support / [2026-02-10]". It is the last 18.0.x; after it come
  18.1.0, 18.1.1 (27.08.2026), 19.0.0 (24.09.2026) and 19.0.1 (30.10.2026).
- Issue #3997 (`github.com/meta/facebook-ios-sdk/issues/3997`, opened
  14.09.2026, closed 17.11.2026 by commit `9af3524`, in no release yet):
  "users on iOS 17.6 – 18.7 … crash at launch before any app code runs. dyld
  cannot load FBSDKCoreKit … (could not register fairplay decryption,
  mremap_encrypted() => -1)"; "Only when the app is installed via an App Store
  *update* … Fresh installs, delete-and-reinstall, and TestFlight installs
  (including TestFlight updates) work fine with the exact same binary";
  "Because the process dies inside dyld, no crash reporter … captures it". A
  later comment (24.09.2026): 133 devices, "Zero on iOS 26 or 27", and
  "Reinstalling is not a durable fix".
- `CHANGELOG.md` on `main` as of 01.12.2026, 15–23, under "Unreleased": "The
  prebuilt XCFrameworks no longer contain an `arm64e` slice; iOS device slices
  are `arm64` only again, as they were through 18.0.1. In 18.1.0 through 19.0.1
  the dynamic frameworks were fat `arm64` + `arm64e` binaries, and apps that
  embed them in an `arm64`-only app could fail to launch on iOS 17 and 18 after
  an App Store update, with dyld reporting `could not register fairplay
  decryption` (#3997). Apps on those versions can strip the slice in a build
  phase (`lipo -remove arm64e`) until they update." Meta's note says "through
  18.0.1"; 18.0.3's device frameworks are arm64 only as well — read with lipo
  on the release's own files, below.
- Stripping is not what the app does. It changes frameworks Meta signed (each
  xcframework carries `_CodeSignature`, and its Info.plist and its folder
  `ios-arm64_arm64e` go on naming the slice), and the fix on Meta's `main` is
  in no release, so nobody has seen either in the field. The owner, 01.12.2026:
  an app that does not start is the worst outcome — take the last version with
  nothing to strip.
- The released 18.0.3 frameworks (`frameworks-check.txt`, 1; `pod-install.txt`):
  device slice `ios-arm64`, architectures `arm64`, for `FBSDKCoreKit`,
  `FBSDKCoreKit_Basics` and `FBAEMKit`; each xcframework signed.
- iOS 15.1 is supported. `FBSDKCoreKit.podspec` 48: `s.ios.deployment_target =
  '12.0'`; the released framework's Info.plist: `MinimumOSVersion 12.0`.
- The pod is binary and brings two more: `FBSDKCoreKit.podspec` 54–56 —
  `s.vendored_frameworks = 'XCFrameworks/FBSDKCoreKit.xcframework'`,
  `s.dependency 'FBSDKCoreKit_Basics', "#{s.version}"`, `s.ios.dependency
  'FBAEMKit', "#{s.version}"`. No Login, Share or GamingServices.

### Where CocoaPods gets it: trunk

- `cdn.cocoapods.org/all_pods_versions_9_b_5.txt` (`pod-versions.mjs`,
  01.12.2026): the line of `FBSDKCoreKit` has "… 18.0.0 18.0.1 18.0.2 18.0.3
  18.1.0 18.1.1 19.0.0"; `…/Specs/9/b/5/FBSDKCoreKit/18.0.3/FBSDKCoreKit.podspec.json`
  is 200: `platforms.ios` "12.0", source
  `https://github.com/facebook/facebook-ios-sdk/releases/download/v18.0.3/FacebookSDK_Dynamic.xcframework.zip`,
  sha1 `af6532109a50e5ee1700bad34ae23b0f0764f8da` (the same as the podspec at
  the tag, line 52), dependencies `FBSDKCoreKit_Basics` 18.0.3 and, for iOS,
  `FBAEMKit` 18.0.3. Both are in trunk at 18.0.3 with the same source and sha1.
- 19.0.1 is not there (the line ends at 19.0.0): `pod 'FBSDKCoreKit',
  '19.0.1'` stopped the supervisor's `pod install` at 13:25, "None of your spec
  sources contain a spec satisfying the dependency". The podspecs commit
  a9a4b308 wrote into the project to get 19.0.1 from GitHub are removed.
- CocoaPods 1.16.2 over the plugin's Podfile lines (`check-pods.mjs`,
  `pod-install.txt`): exit 0 in 58 s, three pods at 18.0.3 from trunk; the
  post_install check passes and changes no file. The same lines asking for
  18.1.1: `pod install` exits 1 in the post-install hook, with the check's
  message, and the frameworks are left as downloaded.

### Nothing happens before the start

- No code of the SDK runs when its frameworks are loaded. In `FBSDKCoreKit/`,
  `FBSDKCoreKit_Basics/` and `FBAEMKit/` there is no `+ (void)load`, no
  `__attribute__((constructor))` and no `__mod_init` (searched,
  `search-sources.mjs`). The ten `+ (void)initialize` there —
  `FBSDKAppEvents.m` 147, `FBSDKSwizzler.m` 172, `FBSDKGateKeeperManager.m` 45,
  `FBSDKUserDataStore.m` 25, `FBSDKPaymentProductRequestor.m` 52,
  `FBSDKEventBinding.m` 48, `FBSDKFeatureExtractor.m` 56, `FBSDKCrashShield.m`
  58, `FBSDKBase64.m` 20, `FBSDKLibAnalyzer.m` 19 — run when their class is
  first messaged, which nothing does before the start. (19.0.0 had a `+load`
  in `FBSDKBasicUtility.m` that wrote the anonymous id as the frameworks
  loaded; 18.0.3 has no `persistNewAnonymousIDIfNeeded` at all — the id is
  made in `+anonymousID`, `FBSDKBasicUtility.m` 302–316, when first asked for.)
- `FBSDKCoreKit/FBSDKCoreKit/ApplicationDelegate.swift` 65–87, `initializeSDK`:
  "guard !hasInitializeBeenCalled else { return }", then "DO NOT MOVE THIS
  CALL / Dependencies MUST be configured before they are used /
  configurator.performConfiguration()", then the domain configuration is
  fetched and `doSDKSetup` (89–106) adds the observers and logs. 327–349,
  `application(_:didFinishLaunchingWithOptions:)`, is what calls it. Before
  it, logging is refused: `AppEvents/FBSDKAppEvents.m` 1181–1184 —
  "FBSDKAppEvents: Cannot log app events before the SDK is initialized."
- So the app decides first and calls `application:didFinishLaunchingWithOptions:`
  after, in one place (`plugins/meta-sdk/RehearslyMeta.m`, `start`). On a
  simulator and in Debug that call is not in the binary at all
  (`frameworks-check.txt`, 2).

### A late start still counts the install

The app starts the SDK from JS, after the app became active.

- `ApplicationDelegate.swift` 89–98, `doSDKSetup`: "addObservers() / … /
  handleDeferredActivationIfNeeded()". 113–119: "If SDK initialization is
  deferred until after the applicationDidBecomeActive notification is
  received, then we need to manually perform this work in case it hasn't
  happened at all. / if UIApplication.shared.applicationState == .active {
  applicationDidBecomeActive(nil) }".
- 404–410, `applicationDidBecomeActive`: "Auto log basic events in case
  auto-logging of app events is enabled / if
  components.settings.isAutoLogAppEventsEnabled {
  components.appEvents.activateApp() }".
- `AppEvents/FBSDKAppEvents.m` 439–453, `activateApp`: `[self publishInstall]`,
  then the time-spent data, "which will, when appropriate, result in logging an
  "activated app" and "deactivated app" (for the previous session) App Event".
  874–916, `publishInstall`: one `MOBILE_APP_INSTALL` to `<app id>/activities`
  per install — the mark `com.facebook.sdk:lastAttributionPing<app id>` is
  written before the request and removed if the request fails, so a failed one
  is sent again at the next activation.
- In 18.0.3 `doSDKSetup` waits for the domain configuration first
  (`initializeSDK` 78–83; `Internal/DomainHandler/FBSDKDomainConfigurationManager.m`
  88–139: a request with `kTimeout = 4.0`, line 36, and the completion is
  called on an error too, 181–216). So the install and the launch are sent up
  to four seconds after `start`; the request is asynchronous and nothing of
  the app waits for it. If the app is left before that, the observer added in `doSDKSetup`
  takes the next activation; if it is killed before that, the next launch
  starts over. (18.1.1 removed the wait: below.)

### The install and the launch need automatic logging

- `Settings+AutoLogAppEvents.swift` 15–33, `checkAutoLogAppEventsEnabled`: the
  server's `auto_log_app_events_enabled`, when Meta's server sends it, decides
  either way; without it the client's value does — NSUserDefaults, then
  Info.plist's `FacebookAutoLogAppEventsEnabled` (47–53) — then the server's
  default, then true. Hence the key true and the owner's switch in Meta on.
  (19.0.0 changed this: there a false key wins over the server. Ours is true.)
- Meta's page: "There are three key events collected as part of the Automatic
  App Event Logging: App Install, App Launch, and Purchase." And: "If you've
  turned off automatic event logging in Events Manager, the feature will be
  disabled even if you enable it in code."
  (`developers.facebook.com/docs/app-events/getting-started-app-events-ios`)
- The events' names in 18.0.3, `AppEvents/FBSDKAppEventName.m` 35–39 and 79–80:
  `fb_sdk_initialize`, `fb_sdk_background_status_available` / `_denied` /
  `_restricted`, `fb_sdk_settings_changed`, `fb_mobile_activate_app`,
  `fb_mobile_deactivate_app`.

### The keys

`FBSDKCoreKit/FBSDKCoreKit/Settings+PersistenceKey.swift` 10–30 names them:
`FacebookClientToken` (12), `FacebookDisplayName` (13),
`FacebookAutoLogAppEventsEnabled` (15), `FacebookAdvertiserIDCollectionEnabled`
(16), `FacebookCodelessDebugLogEnabled` (17), `FacebookAppID` (19),
`FacebookSKAdNetworkReportEnabled` (21). All the app writes are found in the
released binary too (`frameworks-check.txt`, 4).

- **Screen titles and "product improvement": not in 18.0.3 at all.**
  `FBSDKAutoLogMetaDataEnabled`, `FBSDKAutoLogProductImprovementEnabled` and
  `MetadataCollection` are nowhere in the three kits' sources (searched) and
  nowhere in the released binary (`frameworks-check.txt`, 4: absent).
  `include/FBSDKFeature.h` 36–86 has no `FBSDKFeatureMetadataCollection`. They
  came with 19.0.0 (`CHANGELOG.md` on `main`, 40–42: "Starting on 10/31/2026,
  Screen Title and AppLink URL will be included with events logged with
  Facebook SDK. You can disable additional metadata by setting
  FBSDKAutoLogMetaDataEnabled false in your Info.plist"; "FB SDK will
  automatically send sampled information about your app, such as the layout of
  elements on app screens. … You can disable the feature by setting the
  FBSDKAutoLogProductImprovementEnabled false in your Info.plist"). The two
  keys stay false in Info.plist: 18.0.3 does not read them, and a raise of the
  version will not switch the features on unasked. The feature is taken out of
  `RehearslyMeta.m` — the name does not exist in 18.0.3 and would not compile.
- The advertising identifier. `AppEvents/Internal/FBSDKAppEventsUtility.m`
  144: "if (!self.settings.isAdvertiserIDCollectionEnabled) {" → nil.
- `FBSDKAemAutoSetupEnabled` is left out, and 18.0.3 gives the same reason as
  19.0.1 did. `ApplicationDelegate.swift` 147–151: "let flag =
  components.infoDictionaryProvider.fb_object(forInfoDictionaryKey:
  "FBSDKAemAutoSetupEnabled") as? Bool / let enabled = flag ?? true / if
  !enabled { components.aemManager.logAutoSetupStatus(false, source:
  "client_flag") }" — and `AppEvents/Internal/AEM/FBSDKAEMManager.m` 240–247,
  `logAutoSetupStatus`: "[self.eventLogger logEvent:event parameters:@{
  @"source": source ?: @"" }]", the event `fb_mobile_aem_auto_setup_opt_out`
  (`FBSDKAppEventName.m` 87), on every start. The feature is refused before
  the start instead (below), and then line 152's
  `featureChecker.isEnabled(.aemAutoSetup)` is false and nothing is logged.
- `FBSDKAutoAppLinkEnabled`: `ApplicationDelegate.swift` 521–537, off unless
  true ("if enabled ?? false"); written false so that it is said.

### What only Meta's server could switch on, refused before the start

- `FBSDKAppEvents.m` 1067–1081: `FBSDKFeatureCodelessEvents` →
  `[self enableCodelessEvents]`, `FBSDKFeatureAAM` → `[self.metadataIndexer
  enable]`, `FBSDKFeaturePrivacyProtection` → `[self.onDeviceMLModelManager
  enable]` — each behind `featureChecker` alone. 950–972: codeless also needs
  `serverConfiguration.isCodelessEventsEnabled`. No Info.plist key for any.
- `ApplicationDelegate.swift` 169–175, `enableInstrumentation`:
  `featureChecker.check(.instrument)`; `Internal/Instrument/FBSDKInstrumentManager.m`
  53–69: crash and error reports, when automatic logging is on and the
  server's gatekeeper says so.
- `Internal/FeatureManager/_FeatureManager.swift` 25–38, `isEnabled`: "check
  if the feature is locally disabled by Crash Shield first / let version =
  dependencies.store.fb_string(forKey: storageKey(for: feature)) / if version
  == dependencies.settings.sdkVersion { return false }"; 51–62, `check`, the
  same before `loadGateKeepers` (65); 70–76, `disableFeature`, writes that
  mark; 44–48: a feature under a refused one is refused. Its store is
  `UserDefaults.standard` (203–207), there before the SDK is configured.
  94–132, the defaults when the server has not answered: codeless events are
  **on** by default (127), the other four off.
- All five names the module refuses exist in 18.0.3, `include/FBSDKFeature.h`:
  `FBSDKFeatureCodelessEvents` (42), `FBSDKFeatureAAM` (44),
  `FBSDKFeaturePrivacyProtection` (45), `FBSDKFeatureAEMAutoSetup` (65),
  `FBSDKFeatureInstrument` (71). The module compiles and links against the
  released 18.0.3 frameworks (`frameworks-check.txt`, 2).
- The class and the enum are marked "@warning INTERNAL - DO NOT USE"
  (`include/FBSDKFeature.h` 33, `_FeatureManager.swift` 16). They are used all
  the same, with the pod's version exact: it is the SDK's own switch, read
  before the server's answer, and a version that drops it stops the build, not
  the refusal.

### No fb… scheme, no query schemes

- `FBSDKInternalUtility.m` 474–482, `validateURLSchemes`: "%@ is not
  registered as a URL scheme. Please add it in your Info.plist". Its only
  caller is `FBSDKBridgeAPIRequest.m` 189 — Login's and Share's dialogs.
- The start calls `validateFacebookReservedURLSchemes` instead
  (`ApplicationDelegate.swift` 131; `FBSDKInternalUtility.m` 484–497), which
  only refuses an app that registered Meta's own schemes as its own.
- `LSApplicationQueriesSchemes`: `FBSDKInternalUtility.m` 682, "is missing from
  your Info.plist under LSApplicationQueriesSchemes and is required." — asked
  when a dialog checks whether Meta's apps can be opened, never by events.

### The client token

- Meta: "Client tokens identify your app when calling app-level APIs from native
  or desktop apps. Because client tokens are embedded in apps, they are not
  secret. Find your client token in the Meta App Dashboard."
  (`developers.facebook.com/docs/facebook-login/guides/access-tokens`)
- Without it the SDK is not started: `FBSDKInternalUtility.m` 462–472,
  `validateRequiredClientAccessToken` — "ClientToken is required to be set for
  this operation." — throws when the key is absent; an empty one makes the
  token `"<app id>|"`, which Meta refuses.

### SKAdNetwork: the SDK's own calls

- `FBSDKAppEvents.m` 1082–1106: "if ([self.settings isSKAdNetworkReportEnabled])"
  → `checkFeature:FBSDKFeatureSKAdNetwork` → "if (![self.primaryDataStore
  fb_boolForKey:@"com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported"]) { if
  (@available(iOS 15.4, *)) { [SKAdNetwork updatePostbackConversionValue:0
  completionHandler:nil]; } else { [SKAdNetwork
  registerAppForAdNetworkAttribution]; } [self.primaryDataStore fb_setBool:true
  forKey:@"com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported"]; }" (1085–1093)
  and only then `checkFeature:FBSDKFeatureSKAdNetworkConversionValue` →
  `[self.skAdNetworkReporterV2 enable]` or `[self.skAdNetworkReporter enable]`
  (1094–1103). The mark has the name `RehearslyAttribution.m` reads, and it is
  written before any reporter is enabled — as in 19.0.1. So the install is
  registered by the SDK only if Meta's server enables the feature
  (`_FeatureManager.swift` 116–118: its default is false).
- `primaryDataStore` is `UserDefaults.standard`:
  `Internal/Configuration/CoreKitComponents.swift` 342,
  `CoreKitConfigurator.swift` 97.
- A reporter sets nothing until it is enabled:
  `AppEvents/Internal/SKAdNetwork/FBSDKSKAdNetworkReporterV2.m` 101, "if
  (!self.isSKAdNetworkReportEnabled) {" → return;
  `FBSDKSKAdNetworkReporter.m` 81 and 103 the same.

## What 18.0.3 lacks against 19.0.1

By `CHANGELOG.md` on `main`, 18.1.0 to 19.0.1, and the sources of 18.0.3. The
app's path is the automatic events only: the start, the install, the session.

| What later versions fixed or changed | In 18.0.3 | On the app's path? |
|---|---|---|
| 18.1.0: "Fixed crashes from concurrent access in `SensitiveParamsManager` (#3626)" | `AppEvents/Internal/Integrity/SensitiveParamsManager.swift` 13–15 and 26–38: `enable()` fills `sensitiveParamsConfig` and `defaultSensitiveParams` with no lock; `processParameters` (40–64) reads them for every event that has parameters (`FBSDKAppEvents.m` 1226–1228). `enable()` is called each time the server configuration is loaded (1048–1052). | Only if Meta's server gives the app the gatekeeper `FBSDKFeatureFilterSensitiveParams` (the SDK's default is off, `_FeatureManager.swift` 123) **and** rules for it. Then yes: the automatic events pass through it. Not refused here — the task is the version alone; one more name in `RehearslyMeta.m`'s list would close it, and the filter protects nothing of ours (the app gives the SDK no parameters). The monitor's call. |
| 18.1.0: "… and during server-configuration archiving" | `Internal/ServerConfiguration/FBSDKServerConfigurationManager.m` 357–363: `NSKeyedArchiver archivedDataWithRootObject:serverConfiguration` each time the configuration comes from the network. | Yes: every start loads the configuration (`ApplicationDelegate.swift` 339, `FBSDKAppEvents.m` 447). No switch avoids it. The changelog does not say how often it crashed; it is a crash while the app runs, not a failure to start. |
| 18.1.0: "Fixed a main-thread hang when persisting time-spent data on backgrounding (#2349)" | `AppEvents/Internal/FBSDKTimeSpentData.m` 98–143: `suspend` runs on the main queue and writes the session's file there, `writeToFile:atomically:YES`. | Yes: the session is an automatic event, and the write happens each time the app leaves the foreground. A small file; a hang is possible where the disk is slow. |
| 18.1.1: "SDK initialization no longer blocks on the network or on the first frame, so less work happens during app launch" | `ApplicationDelegate.swift` 78–83: `doSDKSetup` waits for the domain configuration, up to `kTimeout = 4.0` s. | Only as a delay of the SDK's own events, up to four seconds after `start`. Nothing of the app waits: `start` is called from JS, and the request is asynchronous. |
| 18.1.1: "The default Graph API version is now v26.0" | `include/FBSDKCoreKitVersions.h` 10: `#define FBSDK_DEFAULT_GRAPH_API_VERSION @"v17.0"`. | Yes, every request. Below. |
| 18.1.1: "Queued graph requests are flushed in bounded batches"; "Two `SDKFeature` values were not resolved correctly"; Fast App Switching; 18.1.0: Limited Login refresh, ShareDialog, token refresh, `zip`/`dateOfBirth` user data, the Swift Package's schemes, the App ID/Client Token warning | — | No: Login, Share, user data and Swift Package Manager are not used. The requests queued before the domain configuration are a handful. Which two features 18.1.1 means the changelog does not say. |
| 19.0.0: screen titles and "product improvement" samples, on by default | Not there (above). | A gain: nothing to switch off. |
| 19.0.0: minimum iOS 15.0; a false `FacebookAutoLogAppEventsEnabled` wins over the server | iOS 12.0; the server's value wins. | No: the app's minimum is 15.1 and its key is true. |
| Unreleased: device frameworks arm64 only again (#3997) | arm64 only. | The reason for 18.0.3. |

**The Graph API version.** 18.0.3 asks `graph.facebook.com/v17.0/…`. Meta's
changelog (`developers.facebook.com/docs/graph-api/changelog`): v17.0 was
introduced May 23, 2023 and was available until September 12, 2025 — it has
expired. Meta's versioning guide
(`developers.facebook.com/docs/graph-api/guides/versioning`): "Each version is
guaranteed to operate for at least two years. A version will no longer be
usable two years after the date that the subsequent version is released." and
"For APIs, once a version is no longer usable, any calls made to it will be
defaulted to the next oldest, usable version." By the same table the oldest
usable version on 01.12.2026 is v21.0 (until January 21, 2027), then v22.0
(until May 20, 2027), v23.0 (until October 8, 2027). So the SDK's requests are
answered by the oldest version Meta still serves, and that version moves
forward by itself every few months; what the app relies on — `<app
id>/activities` and the SDK's settings requests — is what every released SDK
calls. Nothing is pinned here: `Settings.shared.graphAPIVersion` would be one
more thing to keep, and the app touches no setting of the SDK's.

## Apple

- `developer.apple.com/documentation/storekit/skadnetwork/updatepostbackconversionvalue(_:coarsevalue:lockwindow:completionhandler:)`:
  "Call this method when the user first launches an app to register the app
  installation, and again to update conversion values as the user engages with
  the app." "Setting the lockWindow parameter to false continues updating the
  conversion value throughout the conversion window." Of the 3.0 call, the
  same page: "The 24-hour timer restarts each time the app calls this method
  with a valid conversion value greater than the previous value." The 4.0 call
  has no such "greater than" in Apple's text: a later, lower value is not said
  to be ignored. "Both the fineValue and coarseValue represent conversion
  values. The method ignores the fineValue after the first conversion window."
- `developer.apple.com/documentation/storekit/skpaymentqueue/storefront`: "The
  storefront information tells you the device's App Store region." "storefront
  is a synchronous API that may take significant time to return. Don't use
  storefront in a time-sensitive thread, such as during app launch. To get
  asynchronous behavior, dispatch it to a separate queue, or use the
  asynchronous current property of Storefront instead." Deprecated: "Use
  Storefront.current." The module reads it on its own queue, never the main one.

## Meta, for the check on a phone

- `developers.facebook.com/docs/ios/getting-started`, "Step 5: See the Results
  in Events Manager": "The Events Manager displays the events you send to
  Facebook. If this is the first time you launched your app with this code,
  you may have to wait at least 20 minutes before your events appear."
  (`https://www.facebook.com/events_manager2/`)
- `developers.facebook.com/docs/app-events/faq`, "How can I verify my App
  Events integration?": "The App Ads Helper allows you to test the app events
  in your app to ensure that your app is sending events to Facebook." "Open the
  App Ads Helper." (`https://developers.facebook.com/tools/app-ads-helper/`);
  the iOS page adds: "In Select an App, choose your app and choose Submit" and
  "Scroll to the bottom and choose Test Event".
- `developers.facebook.com/docs/app-events/getting-started-app-events-ios`:
  "App Install | The first time a new user activates an app or the first time
  an app starts on a particular device." "You can disable automatic event
  logging or limit the app details included with logged events in Events
  Manager by editing dataset settings."

## Not found again

- Meta's "don't decrease conversion values" is quoted in the task, from the
  owner's notes of 30.11 (AUTODEV/CLAUDE-DECISIONS.md, not in this tree). Its
  page was not found among those fetched here (Meta's business help pages
  come without their text to a plain fetch). The rule built on it does not
  need it to be exact: no value of ours follows one of the SDK's at all.
