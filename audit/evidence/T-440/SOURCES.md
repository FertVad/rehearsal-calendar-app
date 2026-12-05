# T-440 — what the fix rests on

Read on 02.12.2026. Apple's pages as its documentation service gives them:
`fetch-apple.mjs` fetches, `apple-pages.txt` is what it printed.

## What the monitor saw on the phone (not repeated here)

From the task, 1.0.3 (11), Release, on a phone, launch at 18:48:16:

- SKAdNetwork took the value and `RehearslyAttributionInstallRegistered` was
  written — the chain reached `startMetaSdk`;
- 16.557 the first use of `SKPaymentQueue.defaultQueue` (`facts`); 16.558
  "currentStorefront needs update", "Starting new storefront update task";
  16.565 "Storefront updated to …" — 7 ms after the question;
- no connection but the app's own in 18 seconds, and no `com.facebook.sdk:*`
  key in the app's preferences: `start` was not called;
- no line of React's in the device log (`log collect`) or in the console of
  `devicectl device process launch --console`.

release, device and configured were right, so the decision was `storefront
unknown`: the synchronous property answered nil and did not wait.

## Apple: the storefront at launch

<https://developer.apple.com/documentation/storekit/skpaymentqueue/storefront>
(`var storefront: SKStorefront? { get }`, iOS 13.0–18.0, deprecated):

> storefront is a synchronous API that may take significant time to return.
> Don't use storefront in a time-sensitive thread, such as during app launch.
> To get asynchronous behavior, dispatch it to a separate queue, or use the
> asynchronous current property of Storefront instead.

<https://developer.apple.com/documentation/storekit/storefront/current>
(`static var current: Storefront? { get async }`, iOS 15.0+; the app's minimum
is 15.1):

> The current App Store storefront for product purchases.

<https://developer.apple.com/documentation/storekit/storefront/countrycode>
(`let countryCode: String`):

> The three-letter code that represents the country or region associated with
> the App Store storefront. … This property uses the ISO 3166-1 Alpha-3
> country code representation.

So the code the decision reads is the same as before (`META_SDK_CLOSED_STOREFRONTS`
is alpha-3 and is not touched).

**The choice.** `Storefront.current`, the way Apple names, in
`plugins/meta-sdk/RehearslyStorefront.swift`; StoreKit 1's property is gone
from the app. **What Apple does not say**: whether `current` waits for iOS's
first fetch or may answer nil before it, as the old property did. So it is
asked again every 250 ms while it answers nil, until ten seconds have passed
(`kStorefrontWait` in `RehearslyMeta.m`); a second task ends the wait at that
time also when `current` itself never returns. nil reaches JS only then.

## Apple: what a storefront may be used for

<https://developer.apple.com/documentation/storekit/skstorefront>:

> Don't save the storefront information with your customer information;
> storefront information can change at any time. … Storefront information may
> not be used to develop or enhance a customer profile, or track customers for
> advertising or marketing purposes.

<https://developer.apple.com/documentation/storekit/storefront> (StoreKit 2,
the one the app now asks):

> Don't save the storefront information with your customer information
> because storefront information can change at any time. … Don't use
> storefront information to develop or enhance a customer profile, or to track
> customers for advertising or marketing purposes.

**The app's use.** One decision: Meta's SDK is not started in a storefront
where the app may not start it. The storefront is not kept (no NSUserDefaults,
no file), not logged (the log says `storefront closed` or `storefront unknown`),
not sent to the server and not given to the SDK; it is asked on each launch
and only where the SDK could start at all. Written in the comments of both
files; `meta-sdk.test.mjs`, "the storefront is used for the decision alone",
holds the sources to it. Whether deciding not to start an advertising SDK is
itself a use Apple means to forbid is the owner's reading, not shown here: the
sentence forbids a profile and tracking, and this use makes neither.

## The log: why JS's warning is not on a phone, and what is

`node_modules/react-native/React/Base/RCTLog.mm` (React Native 0.81.5):

- 74–83, `RCTLogTypeForLogLevel`: a level up to `RCTLogLevelWarning` is
  `OS_LOG_TYPE_INFO`; only above it `OS_LOG_TYPE_ERROR`;
- 113, the default log function: `os_log_with_type(RCTLogForLogSource(source),
  RCTLogTypeForLogLevel(level), "%{public}s", message.UTF8String);` — nothing
  to stderr;
- 85–105: JS's lines go to the category `com.facebook.react.log:javascript`.

<https://developer.apple.com/documentation/os/oslogtype/info>:

> The system stores info-level messages in memory buffers and, without a
> configuration change, purges the oldest messages as those buffers fill up.
> However, the system writes the messages to the data store when faults and,
> optionally, errors occur.

<https://developer.apple.com/documentation/os/oslogtype/default>:

> The system stores default-level messages in memory buffers and, without a
> configuration change, compresses the messages and writes them to the data
> store as those buffers fill up.

<https://developer.apple.com/documentation/foundation/nslogv(_:_:)> (what
NSLog calls):

> Logs an error message to the Apple System Log facility (see man 3 asl). If
> the STDERR_FILENO file descriptor has been redirected away from the default
> or is going to a tty, it will also be written there.

This agrees with what was seen: a live stream at the debug level has the
warning (the simulator's `e2e/out/release-device.log`, type `I`), a phone's
collected log and launch console do not. Hence NSLog in the two modules. That
NSLog's lines are in the phone's collected log and launch console is Apple's
description, **not seen in this session** — the monitor's check on the phone
is what shows it.

## What was run here

- `red-before.txt` — the tests on the code before the fix; `green-after.txt` —
  after.
- `compile-check.txt` (`node audit/evidence/T-440/compile-check.mjs`): clang
  takes both modules for the simulator, Debug and Release, with `-Wall
  -Werror`; swiftc builds the Swift file for a device (`arm64-apple-ios15.1`)
  and it links with a caller that declares the class as `RehearslyMeta.m`
  does; and the wait, run on this Mac with 2 seconds — one answer, off the
  main thread, at 2.0–2.2 s. A Mac's command-line tool is not an App Store app:
  what iOS answers on a phone is not shown by it.
- `e2e-release.txt` — `npm run e2e -- e2e/release/01-launch.yaml`, twice: both
  runs were cut off at ten minutes inside `pod install` (React Native's
  archives at about 60–80 KB/s). The machine, as in T-435; the whole app was
  not built in this session, and the simulator's device log with the module's
  line was not seen.
