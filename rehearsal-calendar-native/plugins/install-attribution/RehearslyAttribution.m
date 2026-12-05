// Tells iOS the app was installed and opened, so an ad network whose ad led to
// the install gets Apple's install postback (T-424, T-435).
//
// Copied into the app target by withInstallAttribution.js; ios/ is made anew by
// `expo prebuild`, so the source lives in plugins/.
//
// SKAdNetwork is the system's: the app sends nothing anywhere and reads no
// identifier. Apple keeps the ad's impression, waits out the conversion window
// and sends the postback itself — but only for an advertised app that has
// called one of the update-conversion-value methods (StoreKit's SKAdNetwork.h:
// registerAppForAdNetworkAttribution, "Participating apps should call this on
// launch to complete the install+open action associated with a product view",
// is deprecated in iOS 15.4 for updatePostbackConversionValue:completionHandler:).
// AdAttributionKit (iOS 17.4) picks up a conversion value set through
// SKAdNetwork, so one framework is enough, and SKAdNetwork reaches the app's
// iOS 15.1 as well.
//
// The value says "installed and opened", nothing more: fine value 0, coarse
// value low, the window left open.
//
// Once per install, not once per launch (T-435). Meta's SDK is in the app now
// and sets conversion values of its own, by its own scheme, when its server
// lets it (FBSDKAppEvents.m of 18.0.3, 1082–1106: updatePostbackConversionValue:0 once,
// under the mark below, then FBSDKSKAdNetworkReporter's values). Apple says of
// the 3.0 call that only "a valid conversion value greater than the previous
// value" counts; of the 4.0 call it says no such thing — lockWindow:NO
// "continues updating the conversion value throughout the conversion window"
// — and Meta asks not to lower a value. So a 0 from here on every launch could
// undo Meta's. The rule:
// - the call is made until iOS has taken it once; then the mark kRegistered
//   stops it for good (a reinstall clears NSUserDefaults, and is an install);
// - it is not made once Meta's SDK has registered the install itself — the
//   SDK's own mark, which it writes before it sets any value;
// - in each launch the app calls this before it starts the SDK, and waits for
//   the answer (src/shared/services/attribution.ts).
// So the install is registered whether or not Meta's server lets the SDK do
// it, in every country and where the SDK is not started at all, and no call
// from here comes after a value of the SDK's.
//
// The device log (T-440). Each outcome is written here, with NSLog: taken,
// kept (and why no call was made), or iOS's error. JS logs them too, but a
// Release build drops logger.debug, and on a phone its logger.warn was in
// neither the collected device log nor the launch console (React Native
// writes it with os_log at the info level, and never to stderr).

#import <Foundation/Foundation.h>
#import <StoreKit/StoreKit.h>
#import <React/RCTBridgeModule.h>

// iOS took our value once in this install.
static NSString *const kRegistered = @"RehearslyAttributionInstallRegistered";
// FBSDKCoreKit 18.0.3, FBSDKAppEvents.m 1085–1092: set in
// NSUserDefaults.standardUserDefaults right after the SDK's own
// updatePostbackConversionValue:0, before its reporter is enabled (1094–1103).
// To be read again when the pod's version changes.
static NSString *const kMetaRegistered = @"com.facebook.sdk:FBSDKIsSkAdNetworkInstallReported";

@interface RehearslyAttribution : NSObject <RCTBridgeModule>
@end

@implementation RehearslyAttribution

RCT_EXPORT_MODULE()

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// Resolves @"taken" when iOS took the value now, @"kept" when no call was made
// (the install is registered already, or this launch has asked before);
// rejects with iOS's error, which the app only logs — the next launch asks
// again.
RCT_EXPORT_METHOD(install : (RCTPromiseResolveBlock)resolve reject : (RCTPromiseRejectBlock)reject)
{
  static dispatch_once_t once;
  __block BOOL first = NO;
  dispatch_once(&once, ^{
    first = YES;
  });
  NSUserDefaults *defaults = NSUserDefaults.standardUserDefaults;
  if (!first || [defaults boolForKey:kRegistered] || [defaults boolForKey:kMetaRegistered]) {
    NSLog(@"[Attribution] the install conversion value is kept: %@",
          !first ? @"asked before in this launch" : [defaults boolForKey:kRegistered] ? @"registered before" : @"Meta's SDK registered the install");
    resolve(@"kept");
    return;
  }
  void (^done)(NSError *) = ^(NSError *error) {
    if (error) {
      NSLog(@"[Attribution] the install conversion value was not taken: %@ (%@ %ld)", error.localizedDescription, error.domain, (long)error.code);
      reject(@"attribution", error.localizedDescription, error);
    } else {
      [defaults setBool:YES forKey:kRegistered];
      NSLog(@"[Attribution] the install conversion value was taken");
      resolve(@"taken");
    }
  };
  if (@available(iOS 16.1, *)) {
    [SKAdNetwork updatePostbackConversionValue:0
                                   coarseValue:SKAdNetworkCoarseConversionValueLow
                                    lockWindow:NO
                             completionHandler:done];
  } else if (@available(iOS 15.4, *)) {
    [SKAdNetwork updatePostbackConversionValue:0 completionHandler:done];
  } else {
#pragma clang diagnostic push
#pragma clang diagnostic ignored "-Wdeprecated-declarations"
    // iOS 15.1 to 15.3: the only call there is; it reports no error.
    [SKAdNetwork registerAppForAdNetworkAttribution];
#pragma clang diagnostic pop
    done(nil);
  }
}

@end
