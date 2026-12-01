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
// (src/shared/services/metaSdk.ts, from the facts `facts` gives it): a Release
// build on a real device, with the app's Meta keys, in an App Store storefront
// where it is allowed. `start` refuses the first three again by itself — a
// Debug build, a simulator and an app without its keys start nothing whatever
// JS asks, so no e2e run ever reaches Meta.
//
// Nothing about the person is given to the SDK: no user id, no user data, no
// event of the app's own. The module has these two methods only.

@import FBSDKCoreKit;

#import <Foundation/Foundation.h>
#import <StoreKit/StoreKit.h>
#import <UIKit/UIKit.h>
#import <React/RCTBridgeModule.h>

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

// The App Store storefront's country, ISO 3166-1 alpha-3 ("ISR"), or nil when
// iOS does not know it. The storefront is the account's, not the phone's
// language or region. SKStorefront is StoreKit 1, deprecated in iOS 18 and
// still answered; StoreKit 2's Storefront is Swift only.
static NSString *RehearslyMetaStorefront(void)
{
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
  return SKPaymentQueue.defaultQueue.storefront.countryCode;
#pragma clang diagnostic pop
}

@interface RehearslyMeta : NSObject <RCTBridgeModule>
@end

@implementation RehearslyMeta

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// What the decision is made of. Starts nothing. On the module's own queue, not
// the main one: Apple says of the storefront, "a synchronous API that may take
// significant time to return. Don't use storefront in a time-sensitive thread,
// such as during app launch."
RCT_EXPORT_METHOD(facts : (RCTPromiseResolveBlock)resolve reject : (RCTPromiseRejectBlock)reject)
{
  resolve(@{
    @"release" : @(kReleaseBuild),
    @"device" : @(kRealDevice),
    @"configured" : @(RehearslyMetaConfigured()),
    @"storefront" : RehearslyMetaStorefront() ?: NSNull.null,
  });
}

// Starts the SDK, once per launch. Rejects, having touched nothing of the SDK,
// in a Debug build, on a simulator and without the app's Meta keys.
RCT_EXPORT_METHOD(start : (RCTPromiseResolveBlock)resolve reject : (RCTPromiseRejectBlock)reject)
{
  if (!kReleaseBuild || !kRealDevice || !RehearslyMetaConfigured()) {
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
    });
    resolve(nil);
  });
}

@end
