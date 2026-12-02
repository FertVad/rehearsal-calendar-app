// Meta's SDK in the app (T-435): FBSDKCoreKit alone, started for one thing —
// Meta's ads of the app need it to count an install and a launch. Meta's Ads
// Manager does not let an iOS 14+ app campaign pick an app without the SDK.
//
// Copied into the app target by withMetaSdk.js; ios/ is made anew by `expo
// prebuild`, so the source lives in plugins/.
//
// FBSDKCoreKit 18.0.3 (why this version: withMetaSdk.js). What is said of the
// SDK here was read in its sources at the tag v18.0.3
// (audit/evidence/T-435/SOURCES.md) and is to be read again when the version
// changes.
//
// The SDK does nothing until it is started: it has no +load and no
// constructor, and every request it makes follows from
// -[FBSDKApplicationDelegate application:didFinishLaunchingWithOptions:]
// (ApplicationDelegate.swift 327–349 and 65–106, initializeSDK and
// doSDKSetup). That call is here, in `start`, and nowhere else. It comes late,
// from JS, after the app became active — the SDK allows for it
// (handleDeferredActivationIfNeeded, 113–119: "If SDK initialization is
// deferred until after the applicationDidBecomeActive notification is
// received, then we need to manually perform this work"), so the install of
// the first launch is counted. The app's JS decides whether to call `start`
// (src/shared/services/metaSdk.ts, from what `facts` gives it): a Release
// build on a real device, with the app's Meta keys, in an App Store storefront
// where it is allowed. `start` refuses the first three again by itself — a
// Debug build, a simulator and an app without its keys start nothing whatever
// JS asks, so no e2e run ever reaches Meta.
//
// Nothing about the person is given to the SDK: no user id, no user data, no
// event of the app's own. Of the module's three methods only `start` touches
// the SDK.
//
// The storefront (T-440). `facts` gives the App Store storefront's country
// when iOS knows it, and waits for iOS up to kStorefrontWait seconds, off the
// main thread: RehearslyStorefront.swift, StoreKit 2's `Storefront.current`.
// Before, it read StoreKit 1's SKPaymentQueue.defaultQueue.storefront once,
// at once — nil on the phone on every cold launch, 7 ms before iOS had it —
// and the SDK never started. Apple, on SKStorefront: "Storefront information
// may not be used to develop or enhance a customer profile, or track customers
// for advertising or marketing purposes." It is used here for one decision —
// not to start the SDK where the app may not — and goes nowhere else: not
// kept, not logged (the log says "storefront closed" or "storefront unknown",
// never which), not sent to the server, not given to the SDK.
//
// The device log (T-440). The outcome of every launch is written here, with
// NSLog: `[Meta] the SDK is started`, or `[Meta] the SDK is not started:
// <why>`. JS logs the same with logger.warn, but on a phone a Release build's
// warning was in neither the collected device log nor the launch console
// (React Native writes it with os_log at the info level, RCTLog.mm 74–83 and
// 113, and never to stderr). NSLog goes to both.

@import FBSDKCoreKit;

#import <Foundation/Foundation.h>
#import <UIKit/UIKit.h>
#import <React/RCTBridgeModule.h>

// RehearslyStorefront.swift, as Swift's compiler gives it to Objective-C. It is
// written out here and not imported: the header Xcode makes for the target
// (Rehearsly-Swift.h) imports Expo and ExpoModulesCore for AppDelegate, and
// this file has no need of them. The plugin's test compiles the Swift file
// and holds this declaration to the compiler's own, line for line.
@interface RehearslyStorefront : NSObject
+ (void)countryWithin:(NSTimeInterval)seconds completion:(void (^ _Nonnull)(NSString * _Nullable))completion;
@end

// What the build is, fixed when it is compiled. The code below is compiled in
// every build, so a simulator build checks the SDK's names too; it runs only
// where both are YES.
#if DEBUG
static const BOOL kReleaseBuild = NO;
#else
static const BOOL kReleaseBuild = YES;
#endif
#if TARGET_OS_SIMULATOR
static const BOOL kRealDevice = NO;
#else
static const BOOL kRealDevice = YES;
#endif

static BOOL RehearslyMetaHas(NSString *key)
{
  id value = [NSBundle.mainBundle objectForInfoDictionaryKey:key];
  return [value isKindOfClass:NSString.class]
    && [(NSString *)value stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet].length > 0;
}

// The app id and the client token are both in Info.plist. Without the token
// the SDK's requests are refused by Meta, and without the key it throws
// (FBSDKInternalUtility.m, validateRequiredClientAccessToken).
static BOOL RehearslyMetaConfigured(void)
{
  return RehearslyMetaHas(@"FacebookAppID") && RehearslyMetaHas(@"FacebookClientToken");
}

// How long `facts` waits for iOS to say the storefront, in seconds. After it
// the storefront is unknown for this launch, and the next launch asks again.
static const NSTimeInterval kStorefrontWait = 10;

// The device log's line for a launch without the SDK; the reason follows.
static NSString *const kNotStarted = @"[Meta] the SDK is not started: %@";

@interface RehearslyMeta : NSObject <RCTBridgeModule>
@end

@implementation RehearslyMeta

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// What the decision is made of. Starts nothing. The storefront is the App
// Store account's country, ISO 3166-1 alpha-3 ("ISR") — not the phone's
// language or region — or null when iOS has not said it in kStorefrontWait
// seconds. The answer comes when iOS gives it, on a thread of Swift's, never
// the main one. Where the SDK cannot start whatever the storefront — a Debug
// build, a simulator, an app without its keys — iOS is not asked at all.
RCT_EXPORT_METHOD(facts : (RCTPromiseResolveBlock)resolve reject : (RCTPromiseRejectBlock)reject)
{
  BOOL configured = RehearslyMetaConfigured();
  void (^answer)(NSString *) = ^(NSString *storefront) {
    resolve(@{
      @"release" : @(kReleaseBuild),
      @"device" : @(kRealDevice),
      @"configured" : @(configured),
      @"storefront" : storefront ?: NSNull.null,
    });
  };
  if (!kReleaseBuild || !kRealDevice || !configured) {
    answer(nil);
    return;
  }
  [RehearslyStorefront countryWithin:kStorefrontWait completion:answer];
}

// The app decided not to start the SDK in this launch, and says why — for the
// device log, which a Release build's JS does not reach. Only a reason of the
// decision's own (MetaSdkRefusal in metaSdk.ts) is written; anything else is
// "failed", so nothing JS holds can get into the log through here.
RCT_EXPORT_METHOD(refused : (NSString *)why)
{
  NSSet<NSString *> *known = [NSSet setWithObjects:@"debug build", @"simulator", @"no client token", @"storefront unknown", @"storefront closed", nil];
  NSLog(kNotStarted, [why isKindOfClass:NSString.class] && [known containsObject:why] ? why : @"failed");
}

// Starts the SDK, once per launch. Rejects, having touched nothing of the SDK,
// in a Debug build, on a simulator and without the app's Meta keys.
RCT_EXPORT_METHOD(start : (RCTPromiseResolveBlock)resolve reject : (RCTPromiseRejectBlock)reject)
{
  if (!kReleaseBuild || !kRealDevice || !RehearslyMetaConfigured()) {
    NSLog(kNotStarted, !kReleaseBuild ? @"debug build" : !kRealDevice ? @"simulator" : @"no client token");
    reject(@"meta", @"Meta's SDK starts only in a Release build on a real device with the app's Meta keys", nil);
    return;
  }
  // On the main thread, as UIApplicationDelegate would call it.
  dispatch_async(dispatch_get_main_queue(), ^{
    static dispatch_once_t once;
    dispatch_once(&once, ^{
      // What Meta's server could switch on and Info.plist has no key to
      // refuse: events from taps with no code (codeless), matching by what is
      // typed into fields (AAM), on-device models that read the screen's
      // texts (PrivacyProtection and what is under it: suggested events),
      // crash and error reports (Instrument), wrapping the app's link
      // handlers (AEMAutoSetup — its Info.plist key, set to false, would log
      // an event on every launch). 18.0.3 has no feature for screen titles
      // and link addresses (FBSDKFeatureMetadataCollection came with 19.0.0):
      // a version that has it must have it refused here too. The SDK keeps a
      // refusal per feature and version in NSUserDefaults and reads it before
      // it asks the server (_FeatureManager.swift 25–38 and 51–62, isEnabled
      // and check), so it is written before the start.
      const FBSDKFeature refused[] = {
        FBSDKFeatureCodelessEvents,
        FBSDKFeatureAAM,
        FBSDKFeaturePrivacyProtection,
        FBSDKFeatureInstrument,
        FBSDKFeatureAEMAutoSetup,
      };
      for (size_t index = 0; index < sizeof(refused) / sizeof(refused[0]); index++) {
        [FBSDKFeatureManager.shared disableFeature:refused[index]];
      }
      [FBSDKApplicationDelegate.sharedInstance application:UIApplication.sharedApplication didFinishLaunchingWithOptions:nil];
      NSLog(@"[Meta] the SDK is started");
    });
    resolve(nil);
  });
}

@end
