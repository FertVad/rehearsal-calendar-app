# T-435 — sources

Quotes only; the pages and the SDK's sources are not kept here (the repository
is public). `fetch-sources.mjs` fetches a page into a new temporary folder,
`find-text.mjs` prints the passages that match. Read on 01.12.2026.

## The SDK's sources

`github.com/meta/facebook-ios-sdk`, tag `v19.0.1`, commit
`7c3fb7856063fa1074d330616f4070f2ed10a49b` (2 Nov 2026). Paths are from the
repository's root; line numbers are that commit's.

### Which version

- `CHANGELOG.md` 15: "## 19.0.1" is the last 19.x; above it only
  "## Unreleased". The releases list (`api.github.com/repos/meta/facebook-ios-sdk/releases`):
  `v19.0.1` published 2026-11-02, `v19.0.0` 2026-10-19.
- iOS 15.1 is supported. `FBSDKCoreKit.podspec` 48: `s.ios.deployment_target = '15.0'`.
  `CHANGELOG.md` 37: "**Breaking**: the minimum supported deployment target is
  now iOS 15.0 (was iOS 12.0)." The released framework's Info.plist:
  `MinimumOSVersion 15.0` (`frameworks-check.txt`).
- The pod is binary and brings two more: `FBSDKCoreKit.podspec` 54–56 —
  `s.vendored_frameworks = 'XCFrameworks/FBSDKCoreKit.xcframework'`,
  `s.dependency 'FBSDKCoreKit_Basics'`, `s.ios.dependency 'FBAEMKit'`. No Login,
  Share or GamingServices.

### Where CocoaPods gets it: not from trunk

- CocoaPods' trunk does not have 19.0.1 (read on 01.12.2026, `pod-versions.mjs`):
  `cdn.cocoapods.org/all_pods_versions_9_b_5.txt`, the line of `FBSDKCoreKit`
  ends "… 18.1.0 18.1.1 19.0.0"; `…/Specs/9/b/5/FBSDKCoreKit/19.0.1/FBSDKCoreKit.podspec.json`
  is 404, `…/19.0.0/…` is 200. `FBSDKCoreKit_Basics` and `FBAEMKit` the same.
  "The last 19.x" above was read in the SDK's repository and its releases; the
  supervisor's `pod install` was the first to ask CocoaPods, and stopped:
  "None of your spec sources contain a spec satisfying the dependency:
  `FBSDKCoreKit (= 19.0.1)`".
- 19.0.0 is not taken instead. `CHANGELOG.md` (main) 30–32, "## 19.0.1":
  "Reverted the 19.0.0 change that created the anonymous ID at app launch. It
  is again created when App Events is first used." The compare
  `v19.0.0...v19.0.1` (`api.github.com/repos/meta/facebook-ios-sdk/compare/…`,
  `compare-tags.mjs`), commit `815c57c97` "Revert "Make anonymous id more
  readily available"": 19.0.0's `FBSDKCoreKit_Basics/FBSDKCoreKit_Basics/FBSDKBasicUtility.m`
  had "+ (void)load { [self.class persistNewAnonymousIDIfNeeded]; }" — run by
  dyld as the framework is loaded, before any code of the app, whatever the
  build and the storefront. "Nothing happens before the start" below is true
  of 19.0.1 and was not of 19.0.0.
- So the plugin writes the podspecs itself (`ios/meta-sdk/`), with what the
  SDK's say at the tag: `FBSDKCoreKit.podspec` 50–56, `FBSDKCoreKit_Basics.podspec`
  47–53 (`s.library = 'z'`, no dependency), `FBAEMKit.podspec` 48–53
  (`s.dependency 'FBSDKCoreKit_Basics'`) — one archive for the three,
  "https://github.com/meta/facebook-ios-sdk/releases/download/v#{s.version}/FacebookSDK_Dynamic.xcframework.zip",
  "sha1: '27ff0783d9d93525ff44042ab3e109b0a2117168'". The archive downloaded
  here has that sha1, and CocoaPods installs the three from these podspecs:
  `pod-install.txt`.

### The arm64e slice (facebook-ios-sdk #3997)

- `CHANGELOG.md` on the `main` branch as of 01.12.2026 (the note is later
  than the tag), 15–23, under "Unreleased": "The prebuilt XCFrameworks no longer
  contain an `arm64e` slice; iOS device slices are `arm64` only again, as they
  were through 18.0.1. In 18.1.0 through 19.0.1 the dynamic frameworks were fat
  `arm64` + `arm64e` binaries, and apps that embed them in an `arm64`-only app
  could fail to launch on iOS 17 and 18 after an App Store update, with dyld
  reporting `could not register fairplay decryption` (#3997). Apps on those
  versions can strip the slice in a build phase (`lipo -remove arm64e`) until
  they update."
- Issue #3997 (`github.com/meta/facebook-ios-sdk/issues/3997`, opened
  14.09.2026, closed 17.11.2026 by commit `9af3524`, not yet in a release):
  "users on iOS 17.6 – 18.7 … crash at launch before any app code runs. dyld
  cannot load FBSDKCoreKit … (could not register fairplay decryption,
  mremap_encrypted() => -1)"; "Only when the app is installed via an App Store
  *update* … Fresh installs, delete-and-reinstall, and TestFlight installs
  (including TestFlight updates) work fine with the exact same binary";
  "Because the process dies inside dyld, no crash reporter … captures it". A
  later comment (24.09.2026): 133 devices, "Zero on iOS 26 or 27", and
  "Reinstalling is not a durable fix".
- The released 19.0.1 device slices do carry it, and the Podfile's step takes
  it out: `frameworks-check.txt`, 1.

### Nothing happens before the start

- No code of the SDK runs when its frameworks are loaded. In `FBSDKCoreKit/`,
  `FBSDKCoreKit_Basics/` and `FBAEMKit/` there is no `+ (void)load`, no
  `__attribute__((constructor))` and no `__mod_init` section (searched; the
  ten `+ (void)initialize` there — `FBSDKSwizzler.m` 172, `FBSDKAppEvents.m`
  151, `FBSDKGateKeeperManager.m` 45 and others — run when their class is
  first messaged, which nothing does before the start).
- `FBSDKCoreKit/FBSDKCoreKit/ApplicationDelegate.swift` 79–106, `initializeSDK`:
  the dependencies are configured there ("DO NOT MOVE THIS CALL / Dependencies
  MUST be configured before they are used", `configurator.performConfiguration()`),
  the domain configuration is fetched there, and `doSDKSetup` (108–126) adds the
  observers and logs. 442–465, `application(_:didFinishLaunchingWithOptions:)`,
  is what calls it. Before it, logging is refused: `FBSDKAppEvents.m`
  1198–1201 — "FBSDKAppEvents: Cannot log app events before the SDK is
  initialized."
- So the app decides first and calls `application:didFinishLaunchingWithOptions:`
  after, in one place (`plugins/meta-sdk/RehearslyMeta.m`, `start`). On a
  simulator and in Debug that call is not in the binary at all
  (`frameworks-check.txt`, 2).

### The install and the launch need automatic logging

- `ApplicationDelegate.swift` 534–540, `applicationDidBecomeActive`: "Auto log
  basic events in case auto-logging of app events is enabled / if
  components.settings.isAutoLogAppEventsEnabled { components.appEvents.activateApp() }".
- `FBSDKCoreKit/FBSDKCoreKit/AppEvents/FBSDKAppEvents.m` 455–469, `activateApp`:
  `[self publishInstall]`, then the time-spent data, "which will, when
  appropriate, result in logging an "activated app" and "deactivated app" (for
  the previous session) App Event". 892–934, `publishInstall`: one
  `MOBILE_APP_INSTALL` to `<app id>/activities` per install (the mark
  `com.facebook.sdk:lastAttributionPing<app id>`).
- `Settings+AutoLogAppEvents.swift` 15–26: "Auto logging requires both the
  client-side flag and the server-side control to be on." Hence
  `FacebookAutoLogAppEventsEnabled` true and the owner's switch in Meta.
- Meta's page: "There are three key events collected as part of the Automatic
  App Event Logging: App Install, App Launch, and Purchase." And: "If you've
  turned off automatic event logging in Events Manager, the feature will be
  disabled even if you enable it in code."
  (`developers.facebook.com/docs/app-events/getting-started-app-events-ios`)

### The keys

`FBSDKCoreKit/FBSDKCoreKit/Settings+PersistenceKey.swift` 10–24 names them:
`FacebookAppID`, `FacebookClientToken`, `FacebookDisplayName`,
`FacebookAutoLogAppEventsEnabled`, `FacebookAdvertiserIDCollectionEnabled`,
`FBSDKAutoLogMetaDataEnabled`, `FBSDKAutoLogProductImprovementEnabled` ("`FBSDK`
rather than the `Facebook` prefix the other plist keys use", line 17),
`FacebookCodelessDebugLogEnabled`, `FacebookSKAdNetworkReportEnabled`. All but
the last are found in the released binary too (`frameworks-check.txt`, 4).

- Screen titles and link addresses. `CHANGELOG.md` 30: "Starting on 10/31/2026,
  Screen Title and AppLink URL will be included with events logged with
  Facebook SDK. You can disable additional metadata by setting
  FBSDKAutoLogMetaDataEnabled false in your Info.plist". `Settings.swift`
  165–171: "Controls metadata collection: the current screen title and the app
  link URLs. The default value is `true`." `ApplicationDelegate.swift` 239–245:
  "An app that has opted out is never swizzled."
- Product improvement. `CHANGELOG.md` 32: "FB SDK will automatically send
  sampled information about your app, such as the layout of elements on app
  screens. … You can disable the feature by setting the
  FBSDKAutoLogProductImprovementEnabled false in your Info.plist".
  `Settings.swift` 207–213: "The default value is `true`." In 19.0.1 nothing
  but `Settings` reads the property (searched the whole repository): the key is
  honoured by a consumer that is not in this version, and is set for the one
  that will be.
- The advertising identifier. `FBSDKAppEventsUtility.m` 146–151: "if
  (!self.settings.isAdvertiserIDCollectionEnabled) { return nil; }".
- `FBSDKAemAutoSetupEnabled` is left out. `ApplicationDelegate.swift` 160–171:
  with the key false the SDK calls `logAutoSetupStatus(false, source:
  "client_flag")` on every start — an event, `fb_mobile_aem_auto_setup_opt_out`
  (`FBSDKAppEventName.m` 87). The feature is refused before the start instead
  (below), and then line 166's `featureChecker.isEnabled(.aemAutoSetup)` is
  false and nothing is logged.
- `FBSDKAutoAppLinkEnabled`: `ApplicationDelegate.swift` 649–664, off unless
  true; written false so that it is said.

### What only Meta's server could switch on, refused before the start

- `FBSDKAppEvents.m` 1086–1100: codeless events, `FBSDKFeatureAAM` →
  `[self.metadataIndexer enable]`, `FBSDKFeaturePrivacyProtection` →
  `[self.onDeviceMLModelManager enable]` — each behind `featureChecker` alone.
  966–988: codeless needs `serverConfiguration.isCodelessEventsEnabled`. No
  Info.plist key for any of them.
- `Internal/Instrument/FBSDKInstrumentManager.m` 53–69: crash and error reports,
  on when automatic logging is on and the server's gatekeeper says so.
- `Internal/FeatureManager/_FeatureManager.swift` 25–38, `isEnabled`: "check if
  the feature is locally disabled by Crash Shield first / let version =
  dependencies.store.fb_string(forKey: storageKey(for: feature)) / if version
  == dependencies.settings.sdkVersion { return false }"; 51–62, `check`, the
  same before the gatekeepers are loaded; 70–76, `disableFeature`, writes that
  mark; 44–48: a feature under a refused one is refused. Its store is
  `UserDefaults.standard` (216–220), there before the SDK is configured.
- The class and the enum are marked "@warning INTERNAL - DO NOT USE"
  (`include/FBSDKFeature.h` 33). They are used all the same, with the pod's
  version exact: it is the SDK's own switch, read before the server's answer,
  and a version that drops it stops the build, not the refusal.

### No fb… scheme, no query schemes

- `FBSDKInternalUtility.m` 462–470, `validateURLSchemes`: "fb%@%@ … is not
  registered as a URL scheme. Please add it in your Info.plist". Its only
  caller is `FBSDKBridgeAPIRequest.m` 189 — Login's and Share's dialogs.
- The start calls `validateFacebookReservedURLSchemes` instead
  (`ApplicationDelegate.swift` 151; `FBSDKInternalUtility.m` 472–485), which
  only refuses an app that registered Meta's own schemes as its own.
- `LSApplicationQueriesSchemes`: `FBSDKInternalUtility.m` 666, "is missing from
  your Info.plist under LSApplicationQueriesSchemes and is required" — asked
  when a dialog checks whether Meta's apps can be opened, never by events.

### The client token

- Meta: "Client tokens identify your app when calling app-level APIs from native
  or desktop apps. Because client tokens are embedded in apps, they are not
  secret. Find your client token in the Meta App Dashboard."
  (`developers.facebook.com/docs/facebook-login/guides/access-tokens`)
- Without it the SDK is not started: `FBSDKInternalUtility.m` 450–460,
  `validateRequiredClientAccessToken` — "ClientToken is required to be set for
  this operation" — throws when the key is absent; an empty one makes the
  token `"<app id>|"`, which Meta refuses.

### SKAdNetwork: the SDK's own calls

- `FBSDKAppEvents.m` 1101–1125: "if ([self.settings isSKAdNetworkReportEnabled])"
  → `checkFeature:FBSDKFeatureSKAdNetwork` → "if (![self.primaryDataStore
  fb_boolForKey:@"com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported"]) { …
  [SKAdNetwork updatePostbackConversionValue:0 completionHandler:nil]; …
  [self.primaryDataStore fb_setBool:true forKey:@"com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported"]; }"
  and only then `checkFeature:FBSDKFeatureSKAdNetworkConversionValue` →
  `[self.skAdNetworkReporterV2 enable]` or `[self.skAdNetworkReporter enable]`.
  So the install is registered by the SDK only if Meta's server enables the
  feature (`_FeatureManager.swift` 94–132: its default is false), and the mark
  is written before any reporter is enabled.
- `primaryDataStore` is `UserDefaults.standard`:
  `Internal/Configuration/CoreKitComponents.swift` 349,
  `CoreKitConfigurator.swift` 93.
- A reporter sets nothing until it is enabled:
  `AppEvents/Internal/SKAdNetwork/FBSDKSKAdNetworkReporterV2.m` 98–100, "if
  (!self.isSKAdNetworkReportEnabled) { return; }"; enabled, it sets values by
  its rules — 246–260 `updatePostbackConversionValue:value`, 262–284 with
  `SKAdNetworkCoarseConversionValueHigh`, `…Medium` or `…Low`.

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
