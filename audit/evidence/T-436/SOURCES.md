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
**Not verified: Section 5.b's list of territories.** It is not in the text the
fetch returned (searched for "Israel", "Section 5.b", "following territories"
and several countries' names: only this clause's own mention of it came back),
so that the operator's country is not on it is an assumption, not a reading. If
Israel is on that list, a different clause — and possibly a different Meta
entity for the reports — applies, and the policy's "Meta Platforms, Inc.
(United States)" has to be checked against it. For the owner or the monitor to
open the page in a browser before the policy goes on the site.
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

Hence the policy: Meta is not one of the providers that "use it only to provide
its service to us"; it "also uses what it receives for its own purposes … to
measure, target and deliver ads, to personalize what it shows people, and to
secure and improve its products", and "may connect what it receives with a
person who uses Facebook or Instagram". And hence the sentence about equal
protection now says "other than Meta".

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

and, in the same section, for the choice: "http://www.aboutads.info/choices",
"http://www.youronlinechoices.eu/". The policy's section says (a) and (b), and
for (c) says what is true: the app has no switch, deleting the app stops the
sending, and Meta's terms point to those two pages for the use of such
information to target ads. It does not say those pages switch anything off in
this app — they do not reach the SDK.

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
region, time zone, mobile carrier, screen size and number of processor cores".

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

## The reading by native speakers

Not done by people, and not by separate editors: this session has no
subagents. Each language was written on its own terms and read twice by the
same author; what the second reading changed, by meaning, in every language it
touched:

- ru: «не подрядчик, как остальные» could be read as "the others are not
  either" → «в отличие от остальных, не наш подрядчик»; «сколько длился» →
  «продолжительность каждого сеанса» (also a past-tense form the page's own
  gender test is wary of); «в этот запуск» → «при этом запуске».
- es: «en esa apertura de la aplicación» → «en ese arranque de la aplicación».
- en, de: no change of meaning.

**The owner's usual reading by native speakers is still owed** for the new
section, the changed sentences and the email, in all four languages.
