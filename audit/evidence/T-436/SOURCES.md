# T-436 — sources

Quotes only; the pages and the SDK's sources are not kept here (the repository
is public). Read on 01.12.2026. `fetch-page.mjs` (this folder) fetches a page
into a new temporary folder and prints the passages that match; the SDK's
sources were fetched, unpacked and searched with T-435's scripts
(`audit/evidence/T-435/fetch-sources.mjs`, `unpack-sources.mjs`,
`search-sources.mjs`), tag `v18.0.3`, 1633 files. What the SDK does and where it
is not started: `audit/evidence/T-435/SOURCES.md` and CLAUDE.md, "Реклама
установок"; only what the policy adds to them is here.

## Meta Business Tools Terms

`https://www.facebook.com/legal/terms/businesstools` — "Effective date: November
3, 2025". The page at www.facebook.com comes without its text to a plain
fetch; `https://m.facebook.com/legal/terms/businesstools` has it (28 KB).

**They cover the SDK.** "We may receive Business Tool Data that you collect as a
result of your use of Meta ad products, in connection with advertising,
matching, measurement and analytics. Those ad products include, but are not
limited to, Meta Pixel, Conversions API, Facebook SDK for App Events, Offline
Conversions and App Events API." And "Event Data" is "other information that you
share about people and the actions that they take on your websites and apps or
in your shops, such as visits to your sites, installations of your apps, and
purchases of your products."

**Which entity, and in what role.** The operator is an individual in Israel, and
the SDK is not started in the EU, the EEA, the United Kingdom or Switzerland, so
the clause that applies is the one for data "not subject to GDPR or UK GDPR":

> To the extent the Business Tool Data contain Personal Information which you
> Process not subject to GDPR or UK GDPR and you are not in any of the
> territories listed in Section 5.b, you acknowledge and agree that you are the
> Controller in respect of the Processing of such Personal Information for
> purposes of providing matching, measurement and analytics services described
> in Sections 2.a.i and 2.a.ii above (e.g. to provide you with Analytics and
> Campaign Reports), and you instruct Meta Platforms, Inc., 1 Meta Way, Menlo
> Park, CA 94025, USA to Process such Personal Information for those purposes on
> your behalf as your Processor pursuant to these Business Tools Terms and
> Meta's …

So the recipient is **Meta Platforms, Inc.** (United States). For the reports
on our ads it acts on our instructions; that is as far as "processor" goes.
**Section 5.b's list of territories: Israel is not on it**, so the clause above
(5.d.i) is the one that applies, and the processor for the reports is Meta
Platforms, Inc. This is a reading by people, not by this folder's script: the
English page of the terms effective November 3, 2025 was read in a browser by
the English native editor (`natives-en.md`, Part B, last item) and by the
reviewer of T-436 (first and second rounds: "Израиля в п. 5.b условий нет"),
and the monitor's note of 01.12.2026 takes "not verified" off it. The plain
fetch still does not return the list itself (01.12.2026, again: "Israel" and
"following territories" match nothing but this clause's own mention of 5.b).
For the GDPR the terms name "Meta Platforms Ireland Limited, Block J, Serpentine
Avenue, Dublin 4 Ireland" instead, and for the UK GDPR Meta Platforms, Inc.
again — neither applies where the SDK is not started.

**What else Meta does with it — its own purposes.** Section 2, under "Event Data
to Improve Ad Delivery, Personalize Features and Content and to Improve, Provide
and Secure the Meta Company Products":

> We may correlate Event Data to people who use Meta Company Products to support
> the objectives of your ad campaign, improve the effectiveness of ad delivery,
> and determine the relevance of ads to people. We may use Event Data to
> personalize the features and content (including ads and recommendations) that
> we show people on and off our Meta Company Products.

> To improve the experience for people who use Meta Company Products, we may
> also use Event Data to promote safety and security on and off the Meta Company
> Products, for research and development purposes and to maintain the integrity
> of and to provide and improve the Meta Company Products.

> In connection with ad targeting and ads delivery, we will: (i) use your Event
> Data for ads delivery only after aggregating such Event Data with other data
> collected from other advertisers or otherwise collected on Meta Company
> Products; and (ii) not allow other advertisers or third parties to target
> advertising solely on the basis of your Event Data.

Hence the policy: "Unlike the other companies we rely on, Meta does not work
only for us"; it "also uses what it receives for its own purposes: to measure,
target and deliver ads, to personalize what it shows people, and to secure and
improve its products", and "Meta's terms allow it to link what it receives to
people who use Facebook, Instagram or other Meta products" — the terms'
"people who use Meta Company Products", which "Facebook or Instagram" alone was
narrower than (E5 of `natives-round2.md`). And hence the sentence about equal
protection now opens "with the exception of Meta" (E2).

**How long.** "Subject to these Business Tools Terms, we may retain the Event
Data for a maximum of two years."

**The notice an app owes its users**, Section 3:

> For apps, a clear and prominent link that is easily accessible inside your app
> settings or any privacy policy and from within any store or website where your
> app is distributed that links to a clear explanation (a) that … may collect and
> share with third parties, including Meta, information from your app and other
> apps through the use of technologies from third parties, including Meta, (b)
> that these third parties, including Meta,use that information to provide
> measurement services, target and deliver ads, and (c) how and where users can
> opt-out of the collection and use of information for ad targeting.

The two addresses the first version of the section gave,
"http://www.aboutads.info/choices" and "http://www.youronlinechoices.eu/",
stand in the item **for websites**, not in this one (read again 01.12.2026):

> For websites, a clear and prominent notice on each web page where our pixels
> are used that links to a clear explanation (a) that you may use pixels, web
> beacons, and other storage technologies from third parties, including Meta,
> … (b) how users can opt-out of the collection and use of information for ad
> targeting, and (c) where a user can access a mechanism for exercising such
> choice (e.g., providing links to: http://www.aboutads.info/choices …

For apps the terms ask only for "how and where users can opt-out", with no
address. Those two pages are browser opt-outs and never reach the SDK, so the
policy no longer names them (E7; `privacyPage.test.js` keeps them off the
page). The section says (a) and (b), and for (c) what is true: the app has no
switch, deleting the app stops the sending, and a person who uses Facebook or
Instagram can choose in Meta's ad preferences (Accounts Center) whether Meta
uses information from its partners to show them ads — a choice that "does not
stop the SDK from sending what is listed above". The names of Meta's setting in
each language are the native editors', with how sure each is, in their files.

**Not sent, and forbidden to send anyway**: "You represent and warrant that you
will not share Business Tool Data with us that (i) you know or reasonably should
know is from or about children under the age of 13 …". The policy's "Children"
section stands: the app is not for children under 13. The SDK starts before
sign-in and knows no age; nothing in the app asks for one. For the owner to
know, not changed here.

## Meta's Privacy Policy

`https://www.facebook.com/privacy/policy/` — the address the policy links to;
`https://m.facebook.com/privacy/policy/` answered 200, "Effective July 23, 2026".

## The 2022 list of what the SDK collects

The task names `developers.facebook.com/blog/post/2022/07/18/…` with the rest of
the address cut off. `https://developers.facebook.com/blog/post/2022/07/18/`
answers 200 with the blog's frame and no text of a post (241 KB, nothing on
"anon_id" or "extinfo"), and the full address is not in the repository. **Not
read.** The list in the policy is taken from the SDK's own sources at the
version the app ships instead, which is the stronger source:

`FBSDKCoreKit/FBSDKCoreKit/AppEvents/Internal/FBSDKAppEventsDeviceInfo.m`, tag
v18.0.3 — the parameter is `extinfo` (line 69), an array (162–179):

    @"i2", // version - starts with 'i' for iOS, we'll use 'a' for Android
    self.bundleIdentifier ?: @"",
    self.longVersion ?: @"",
    self.shortVersion ?: @"",
    self.sysVersion ?: @"",
    self.machine ?: @"",
    self.language ?: @"",
    self.timeZoneAbbrev ?: @"",
    self.carrierName ?: @"",
    self.width ? @((unsigned long)self.width) : @"",
    self.height ? @((unsigned long)self.height) : @"",
    densityString,
    @(self.coreCount) ?: @"",
    @-1,
    @-1,
    self.timeZoneName ?: @""

with `self.language = NSLocale.currentLocale.localeIdentifier` (108: language
and region), `self.machine = @(systemInfo.machine)` (123: the device model),
the carrier from `CTTelephonyNetworkInfo … subscriberCellularProvider` (208–210;
"NoCarrier" when there is none) and two `-1` where the disk sizes used to be —
so no storage size is sent, and the policy names none. In the policy's words:
"device model, iOS version, the app's version and identifier, language and
region, time zone, mobile carrier, screen size and pixel density, and the
number of processor cores" — `densityString`, in the array above after the
width and the height, is the screen's density, which the first version of the list left out (E11).

The rest of the policy's "What Meta receives" — the install once, the session
and its length, the SDK's own events, the anonymous id, the settings it
downloads — is T-435's: `audit/evidence/T-435/SOURCES.md`, "A late start still
counts the install" and "The install and the launch need automatic logging",
and the monitor's note to this task.

## Apple's install report

The policy's last paragraph of the section ("Apple's install report") is
T-424's and T-435's SKAdNetwork call, made once per install in every country,
whether or not the SDK is started (CLAUDE.md, "Our own SKAdNetwork value").
Apple's page on the call is quoted in `audit/evidence/T-435/SOURCES.md`,
"Apple". That the postback carries no data of the person or the device is
Apple's description of SKAdNetwork, not read again here.

## No App Tracking Transparency prompt (the owner, 01.12.2026) — E6

1.0.3 does not ask for the tracking permission. What the policy's paragraph on
it rests on, read 01.12.2026 at tag `v18.0.3` with `fetch-lines.mjs` (this
folder; it prints the matching lines of a public file with their numbers and
keeps nothing):

`FBSDKCoreKit/FBSDKCoreKit/Settings.swift`, 408–424 — an app that has not
asked is `notDetermined`, and that is `unspecified`:

    private var _advertisingTrackingStatusFromATT: AdvertisingTrackingStatus {
      var advertisingTrackingStatus: AdvertisingTrackingStatus = .unspecified
      if #available(iOS 14.0, *) {
        let status: ATTrackingManager.AuthorizationStatus = ATTrackingManager.trackingAuthorizationStatus
        switch status {
        case .authorized:
          advertisingTrackingStatus = .allowed
        case .denied, .restricted:
          advertisingTrackingStatus = .disallowed
        case .notDetermined:
          advertisingTrackingStatus = .unspecified

and the flag is true only for `.allowed` (355–356: `public var
isAdvertiserTrackingEnabled: Bool { get { advertisingTrackingStatus == .allowed
}`), read from ATT whenever domain handling is on (386–389), where the app's
own setter does nothing (366–370: "isAdvertiserTrackingEnabled setter has been
deprecated and the value will be read from ATT status").

`FBSDKCoreKit/FBSDKCoreKit/Internal/DomainHandler/FBSDKDomainHandler.m`,
136–140 — on iOS 17 and later domain handling is always on:

    - (BOOL)isDomainHandlingEnabled
    {
      if (@available(iOS 17.0, *)) {
        return YES;
      }

`FBSDKCoreKit/FBSDKCoreKit/AppEvents/Internal/FBSDKAppEventsUtility.m`, 83–86 —
so on iOS 17 and later the parameter goes with the app events although the
status is unspecified, and its value is false:

    FBSDKAdvertisingTrackingStatus advertisingTrackingStatus = self.settings.advertisingTrackingStatus;
    if (advertisingTrackingStatus != FBSDKAdvertisingTrackingUnspecified || [[FBSDKDomainHandler sharedInstance] isDomainHandlingEnabled]) {
      [FBSDKTypeUtility dictionary:parameters setObject:@(self.settings.isAdvertiserTrackingEnabled).stringValue forKey:@"advertiser_tracking_enabled"];
    }

This is the method that builds the parameters of app events (the anonymous id
is set two lines above, 81), not of the SDK's requests for its settings — hence
"the app events it sends", the monitor's correction in all four languages, and
not "everything it sends". Below iOS 17 the same condition is false for an app
that never asked (unless Meta's configuration turns domain handling on for
14.5+, 141–148), and nothing is said either way — hence "on iOS 17 and later".

`FBSDKCoreKit/FBSDKCoreKit/PrivacyInfo.xcprivacy`, 57–62 — the SDK declares
tracking and one tracking domain:

    <key>NSPrivacyTracking</key>
    <true/>
    <key>NSPrivacyTrackingDomains</key>
    <array>
        <string>ep1.facebook.com</string>
    </array>

and `getURLPrefixForSingleRequest:isAdvertiserTrackingEnabled:` of
FBSDKDomainHandler.m (157–185) takes the opt-in domain prefix only `if
(isATTOptIn)` (182–184); without the permission the request goes by the other
branch. Read here: the branch's condition; which host the other branch names
was not read line by line in this session — the monitor's note says it is not
`ep1`.

Meta's page "Advertiser Tracking Enabled",
`https://developers.facebook.com/docs/app-events/guides/advertising-tracking-enabled/`
(answers from `…/documentation/app-events/guides/advertising-tracking-enabled`):

> If you don't set the Advertiser Tracking Enabled parameter indicating that an
> iOS 14.5 and later event is opted-in for tracking, we may restrict our use of
> that event.

> For iOS 17.0 and later devices, you are no longer required to set the
> Advertiser Tracking Enabled parameter for Facebook SDK for iOS 17.0.0 and
> later versions. We now rely on Apple's App Tracking Transparency (ATT) system
> API to determine ATT permission status for app events sent through Facebook
> SDK for iOS 17.0.0 and later versions.

"May restrict" is all Meta says, so it is all the policy says: "Meta's
documentation says only that Meta may restrict its use of such data; we have no
way to check what Meta actually does with it." `privacyPage.test.js` holds the
paragraph in every language and refuses a promise that Meta does not use the
data.

## Switzerland — E8

The first version gave one reason for the EU, the EEA, the United Kingdom and
Switzerland: the rules "require your consent". For Switzerland that is too
strong: Art. 45c of the Fernmeldegesetz (FMG) allows data to be stored on
another's device if the person is told of the processing and its purpose and
that they may refuse it — notice and a way to refuse, not prior consent. The
finding is the English and the German editors' (R1-E5, F2), checked by the
monitor; the article itself was not fetched in this session. The sentence now
covers all six without overstating any: the rules "do not allow an identifier
for measuring ads to be stored on your device unless you are first given a
choice, and Rehearsly does not offer one".

## The reading by native speakers

Done by the monitor on the owner's word (01.12.2026), by the scheme of
`natives-brief.md`: four editors, one per language, two rounds. The first round
was each editor alone; the second was the shared list of changes of meaning,
E1–E14, checked by the monitor against the SDK's code, Meta's terms and Apple's
pages and carried into all four languages. The five files are here as the
monitor gave them, unchanged:

- `natives-round2.md` — E1–E14 and what the owner settled between the rounds;
- `natives-en.md`, `natives-ru.md`, `natives-es.md`, `natives-de.md` — for each
  language Part A (language), Part B (what round 1 found, and where it went),
  Part E (the shared changes in that language's words), the email's final text,
  and what was checked and left. Lines marked "monitor" / «монитор» are the
  monitor's correction over the editor's.

Parts A and E of each file are in `privacy.html`, and each "Email — final text"
is `policyChange.<lang>` of `services/email/messages.js`, whole. Where A and E
touch one sentence the E wording stands. In German "Apple Account" replaces
"App-Store-Account" in all four places together (A9, A10, E3, the email).
"Last updated" is not touched: the monitor sets it in the release PR, on the
day the policy goes on the site.

Before this the reading had been one author's, twice over each language
(commits a3d4f3f7 and c9792497); what that author's second reading had changed
is superseded by the editors' files.
