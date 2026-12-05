// The App Store storefront's country, for one decision: whether Meta's SDK is
// started in this launch (RehearslyMeta.m, src/shared/services/metaSdk.ts).
// T-440.
//
// Copied into the app target by withMetaSdk.js, next to RehearslyMeta.m, which
// declares this class for itself as the compiler gives it to Objective-C.
//
// Why a Swift file: StoreKit 1's SKPaymentQueue.defaultQueue.storefront, asked
// once as the app launched, was nil on the phone on every cold launch — iOS
// started to fetch the storefront at that question and had it 7 ms later
// (the monitor's device log of 02.12.2026; audit/evidence/T-440/SOURCES.md
// has Apple's pages) — so the
// decision was "storefront unknown" and the SDK was never started. Apple, on
// that property: "storefront is a synchronous API that may take significant
// time to return. Don't use storefront in a time-sensitive thread, such as
// during app launch. To get asynchronous behavior, dispatch it to a separate
// queue, or use the asynchronous current property of Storefront instead."
// `Storefront.current` is StoreKit 2 (iOS 15.0; the app's minimum is 15.1) and
// has no Objective-C name.
//
// What the storefront is used for. Apple, on Storefront: "Don't save the
// storefront information with your customer information", and "Don't use
// storefront information to develop or enhance a customer profile, or to
// track customers for advertising or marketing purposes" (on SKStorefront, the
// same: "Storefront information may not be used to develop or enhance a
// customer profile, or track customers for advertising or marketing
// purposes"). Here it decides one thing — the SDK is not started where the app
// may not start it — and goes nowhere: it is not kept, not logged, not sent to
// the server, and not given to the SDK. This file answers the question and
// holds nothing.

import Foundation
import StoreKit

@objc(RehearslyStorefront)
public final class RehearslyStorefront: NSObject {
  /// The storefront's country, ISO 3166-1 alpha-3 ("ISR"), as soon as iOS
  /// knows it; nil only when iOS has not said within `seconds`. `completion`
  /// is called once, off the main thread.
  ///
  /// iOS is asked again while it answers nil: Apple does not say whether
  /// `current` waits for the first fetch, and StoreKit 1's property did not.
  @objc(countryWithin:completion:)
  public static func country(within seconds: TimeInterval, completion: @escaping (String?) -> Void) {
    let answer = Answer(completion)
    let asking = Task.detached(priority: .utility) {
      while !Task.isCancelled {
        if let storefront = await Storefront.current {
          answer.give(storefront.countryCode)
          return
        }
        try? await Task.sleep(nanoseconds: 250_000_000)
      }
    }
    // The end of the wait, also when `current` itself never returns.
    Task.detached(priority: .utility) {
      try? await Task.sleep(nanoseconds: UInt64(max(seconds, 0) * 1_000_000_000))
      asking.cancel()
      answer.give(nil)
    }
  }
}

/// One answer, whichever comes first: the storefront, or the end of the wait.
private final class Answer: @unchecked Sendable {
  private let lock = NSLock()
  private var completion: ((String?) -> Void)?

  init(_ completion: @escaping (String?) -> Void) {
    self.completion = completion
  }

  func give(_ country: String?) {
    lock.lock()
    let completion = self.completion
    self.completion = nil
    lock.unlock()
    completion?(country)
  }
}
