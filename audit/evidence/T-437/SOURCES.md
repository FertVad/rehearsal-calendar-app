# T-437: what Apple says of campaign links and of the Smart App Banner

Read on 01.12.2026 with `fetch-apple.mjs` (the page's text) and `raw-around.mjs`
(its source, for where a link leads). The pages are not kept here, the quotes
and their addresses are.

## The campaign link (the button)

App Store Connect Analytics Help, "Campaign links":
https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links

> When a user clicks a campaign link, they are redirected to your app's product
> page on the App Store. Analytics captures the impressions, product page views,
> downloads, usage, sales, and subscriptions tied to each campaign token.

> Copy the campaign link to use in your marketing materials.
> Example: https://apps.apple.com/app/apple-store/id123456789?pt=123456&ct=test1234&mt=8

> Media type token (identified by the mt= parameter)
> Campaign token (identified by the ct= parameter)
> Provider token (identified by the pt= parameter)
> Your provider token identifies your developer account, it isn't specific to a
> "provider" like an ad network. You generate it the first time you create a
> campaign link, and it stays the same across all your campaigns.

> You must generate a campaign link in App Store Connect first to obtain your
> provider token. You can't create one manually.

The page's link is the owner's from App Store Connect, to the letter:
`https://apps.apple.com/app/apple-store/id6830809401?pt=129331369&ct=invite&mt=8`
- the form of Apple's example, `pt` the developer account, `ct` the campaign,
`mt` the media type. Nothing in it is of the person or the invitation.

What Apple shows of it, and when (the same page):

> Each metric for your campaign will appear in the dashboard if the metric meets
> a minimum threshold of 5 in the date range selected.

> When a user downloads your app for the first time within 24 hours of using
> your campaign link or campaign token, they're counted as a First-Time
> Download.

> Campaigns appear in Analytics only after a minimum of 24 hours since their
> launch.

## The Smart App Banner: left as it was

The same help page says a banner can carry the tokens, and does not say how:

> **Smart App Banners**
> To promote your app using Smart App Banners in Safari, add your campaign token
> and provider token when implementing a Smart App Banner on your website.

"Smart App Banners" there is a link to the banner's own page
(`https://developer.apple.com/documentation/webkit/promoting_apps_with_smart_app_banners`),
"Promoting Apps with Smart App Banners":
https://developer.apple.com/documentation/webkit/promoting-apps-with-smart-app-banners

> To add a Smart App Banner to your website, include the following meta tag in
> the `head` element of each page where you'd like the banner to appear:
> `<meta name="apple-itunes-app" content="app-id=myAppStoreID, app-argument=myURL">`
> You can include two comma-separated parameters in the content attribute:

- `app-id` ("Required. Your app's unique identifier.") and `app-argument`
("Optional. A URL that provides context to your native app."). The words
"campaign", "token", "affiliate", `pt` and `ct` are not on the page
(`raw-around.mjs https://developer.apple.com/tutorials/data/documentation/webkit/promoting-apps-with-smart-app-banners.json "affiliate|campaign|token|[^a-z]pt=|[^a-z]ct="`:
"no match" over the JSON the page is drawn from).

The parameter Apple once named for it is gone from both pages:

- The banner's page as it was (Safari Web Content Guide, copy of 01.01.2016,
  https://web.archive.org/web/20160101194856/https://developer.apple.com/library/ios/documentation/AppleApplications/Reference/SafariWebContent/PromotingAppswithAppBanners/PromotingAppswithAppBanners.html):

  > `<meta name="apple-itunes-app" content="app-id=myAppStoreID, affiliate-data=myAffiliateData, app-argument=myURL">`
  > You can include three comma-separated parameters in the content attribute:
  > affiliate-data: (Optional.) Your iTunes affiliate string, if you are an
  > iTunes affiliate.

  That address now redirects to today's page, with two parameters.

- iTunes Connect Developer Help (copy of 14.02.2018,
  https://web.archive.org/web/20180214090114/http://help.apple.com/itunes-connect/developer/en.lproj/static.html):

  > If you promote your app with Smart App Banners in Safari, you can add your
  > campaign token and provider token in the affiliate-data parameter when
  > implementing a Smart App Banner on your website.

- App Store Connect Help (copy of 22.12.2020,
  https://web.archive.org/web/20201222043805/https://help.apple.com/app-store-connect/en.lproj/static.html),
  the same sentence with the parameter taken out:

  > If you promote your app with Smart App Banners in Safari, you can add your
  > campaign token and provider token when implementing a Smart App Banner on
  > your website.

So: Apple says a banner can carry a campaign, and its documentation of the
banner today has no parameter to carry it in. `affiliate-data=pt=...&ct=...` is
what Apple wrote until 2018 and has since removed from both documents; nothing
of Apple's read here says Safari still reads it, or how the two tokens are
written inside it (no example of Apple's was found). The task's rule is "if
Apple's documentation says the banner can carry it, add it; else leave it": the
documentation gives no way to write it, so the banner is not touched. It cannot
be tried here either - "Banners don't appear in the iOS simulator" (the
banner's page) - and the same meta tag hands the app this invitation's address
(`app-argument`, T-267), which a parameter Safari is not documented to know
should not be put at risk for a count.

The owner's call if the banner's installs should be counted: put
`affiliate-data=pt=129331369&ct=invite` into the tag on a phone-reachable
stand, see the banner still shows and still opens the invitation, and after 24
hours and five installs whether App Store Connect counts them under "invite".

Not found: an Apple page of today with a banner example that has a campaign in
it; searched the two pages above and their archived copies only.
