# Round 2: shared meaning changes (T-436)

The monitor checked every item below against the SDK's code (v18.0.3), Meta's terms and
Apple's pages. They apply to **all four languages**. The English lines give the meaning
only. Write each one as a native writer would in your language, in the policy's register.

## Settled since round 1 (owner, 01.12.2026)
- **No ATT prompt in 1.0.3.** The policy says precisely what that means; see E6.
- **The email goes out after the new policy is on the site and before 1.0.3 is released.**
  The email therefore speaks of 1.0.3 in the future tense ("will include").
- **Kept as is:** Russia stays on the closed list, worded as now; the controller's name in
  "Who is responsible"; "we never sell"; the Russian legal status of Meta goes unmentioned.
- **The developer has added a paragraph to the email** about Meta's own use. It is in
  `messages-r2.js` (your `policyChange.<lang>`), and the policy changes are in `r2.diff`.
  The email states the own-use sentences **word for word as the policy does**, because a test
  checks that they match. If you change one, give the same text for both places.

## The changes
- **E1. Who else processes your data: the Meta item.**
  - Meaning: "Meta (Meta Platforms, Inc., United States) — unlike the others, it does not
    work only for us: it receives what 'Meta and install measurement' describes, prepares
    the reports on our ads for us, and also uses what it receives for its own purposes."
  - The current text ("not a service provider like the others" / «не наш подрядчик» /
    "kein Dienstleister wie die anderen") is either too absolute or ambiguous.
- **E2. The sentence under that list.** Put the exception at the front, so that it covers
  both halves of the sentence: "We confirm that, with the exception of Meta, each of these
  providers that receives your data from us protects it at least as well as this policy
  promises, and uses it only to provide its service to us. Meta handles what it receives
  under its own terms and privacy policy, as described below." It must not read as though
  Meta receives nothing from us.
- **E3. The lede.** Add one short sentence: Meta also uses what it receives for its own
  purposes (details below).
- **E4. "How Meta uses it", opening.** Replace "Meta is not one of the service providers
  listed above, which work only for us" with "Unlike the other providers listed above, Meta
  does not work only for us." Meta is in that list. Use "for us" or "on our behalf" for the
  reports.
- **E5. Linking.** "Facebook or Instagram" is too narrow. Meta's terms say "people who use
  Meta Company Products". Meaning: "Its terms allow it to link what it receives to people
  who use Facebook, Instagram or other Meta products."
- **E6. New, from the ATT decision.** Place it after the sentences on Meta's own use and
  linking, and before "In Meta's reports we see totals only…". Meaning: "The app does not ask
  for permission to track you. On iOS 17 and later, the SDK therefore tells Meta, with what
  it sends, that tracking has not been allowed. For data sent without that permission, Meta's
  documentation says only that Meta may restrict how it uses it; we cannot check what Meta
  does with it."
  - SDK `Settings.swift`, lines 408–423: if the app has not asked, `notDetermined` gives
    `unspecified`.
  - `FBSDKAppEventsUtility.m`, lines 83–86, and `FBSDKDomainHandler.m`, lines 136–140: on iOS
    17 and later the flag `advertiser_tracking_enabled` is always sent, set to false.
  - Meta's page "Advertiser Tracking Enabled": "we may restrict our use of that event".
  - Do not say more than "may restrict".
- **E7. "How to stop it", the opt-out sentence.** Remove aboutads.info and
  youronlinechoices.eu. Meta's terms name them only for websites, they are browser opt-outs,
  and they never reach the SDK. Meaning: "If you use Facebook or Instagram, you can choose in
  the ad preferences in Meta's Accounts Center whether Meta uses information from its
  partners, such as apps, to show you ads. That choice does not stop the SDK from sending
  what is listed above."
  - Use Meta's current name for Accounts Center and ad preferences in your language, if you
    know it. Otherwise describe it plainly. No links.
- **E8. "Where the SDK is not used", first bullet.** This is the reason for the EU, Iceland,
  Liechtenstein, Norway, the UK and Switzerland. Swiss law (FMG Art. 45c) asks for notice and
  a way to refuse, not prior consent. Meaning: "The rules there do not allow an identifier
  for measuring ads to be stored on your device unless you are first given a choice, and
  Rehearsly does not offer one."
  - English: write "An EU country, Iceland, …", not "A country of the European Union, …".
- **E9. How long we keep data.**
  - Scope the opening claim ("Your data exists as long as your account") to the data **we**
    keep.
  - At the end of the section, after the Vercel logs sentence, add: "What Meta has received
    through its SDK is not tied to your account: deleting the account does not delete it,
    and under Meta's terms Meta may keep it for up to two years. Only deleting the app stops
    the sending."
- **E10. Your rights.** Add an item: "Stop the sending to Meta: delete the app from your
  device (see 'Meta and install measurement')."
- **E11. What Meta receives, device details.** Change "screen size" to "screen size and
  pixel density" (`densityString` in `extinfo`).
- **E12. Apple's install report.**
  - Meaning: "Separately from Meta's SDK, in every country, including those where the SDK is
    not used, the app tells iOS once that it has been installed and opened (Apple's
    SKAdNetwork)."
  - "Once" is correct: since 1.0.3 it is once per install.
  - The last sentence keeps the English meaning, "identifies neither you nor your device".
    Russian: not «нет сведений ни о вас».
- **E13. Internal statistics.** Meta is a third party. Meaning: "They are not shared with
  third parties, Meta included."
- **E14. The email, as a whole.**
  - Future tense for 1.0.3.
  - What the SDK reports: installed, opened and closed.
  - What Meta does not receive: include availability.
  - Replace the developer's "Meta is not one of our service providers, which work only for
    us" with the E4 wording.
  - The own-use and linking sentences (E4/E5 wording) must be identical to the policy's.
  - Do **not** add E6 to the email. Keep it short; the policy link carries the detail.
  - Greeting and sign-off follow the other emails in `messages.js`.

## What to send back: one block, the file `natives-<lang>.md` as the developer will commit it
```
# T-436 — native editor, <language>
## Part A — language fixes
| # | where | current (exact) | final (exact) | why |
## Part B — meaning findings of round 1 (short; already decided by the monitor)
## Part E — shared meaning changes (round 2)
| E# | where | current (exact) | final (exact) |
## Email — final text
subject: …
text: … (with \n\n between paragraphs, ${POLICY} and ${SUPPORT} kept)
## Checked and left
```

Rules:
- "current" must be the exact text in the policy as it now stands, after `r2.diff`, with
  line breaks shown as one space, so that a developer can find it.
- A sentence touched by both A and E appears only once, in E, in its final form.
- In Part A, keep only the round-1 preferences you still stand by, plus fixes to the
  developer's new email paragraph and to the two phrases changed in `r2.diff`.
- The email is given whole, and replaces `policyChange.<lang>` entirely.
