# Conversion review: reel to purchase (2026-12-08)

Live data pulled 2026-12-08 02:00 UTC: D1 `runout-waitlist` (read-only SELECTs, `bot = 0`) and RevenueCat project `projd82ae39b`.
Small numbers throughout: read every rate as a direction, not a measurement.

## TL;DR

1. **First sale is in.** One `full_unlock`, $4.99, App Store, 2026-12-07. RevenueCat: 108 new customers since Dec 3 (58 web, 26 iOS, 23 Android). iOS 1/26, web 0/58, Android 0/23.
2. **Almost nobody reaches the paywall.** The web game logged 3 paywall views from 2 people since its funnel events went live (Dec 7 16:00 UTC). The web free slice (8-ball to Pro, 5 lessons) never forces one: a player won twice and never saw it.
3. **The web game loses most visitors before the table draws.** About 30 human `/play/` views on Dec 7-8 gave about 9 real `load` events. 4.3 MB (1.0 MB JS + 3.3 MB CanvasKit, compressed) comes before the first frame, mostly inside Instagram's in-app browser.
4. **Volume is the bottleneck, not paywall polish.** Free-to-try unlock games convert 0.5 to 2% of players (sources below). At about 10 real players a day that is one sale every 5 to 10 days.
5. **Ranked fixes:** (1) a soft paywall after the first win, (2) cut or mask the load wait, (3) on iPhone, lead with the App Store, (4) fix the funnel's blind spots, then (5) A/B the paywall once more than ~100 people a week see it.

## Numbers

| Step | Count | Note |
|---|---|---|
| Landing `/` page views (server) | 627 | 396 no referrer, 92 `l.instagram.com` in-app, 21 Google |
| Landing page loads that ran JS (distinct `pid` with `hero` view) | 62 | server views overcount people (prefetch, link scanners, instant bounces) |
| Landing CTA clicks (distinct page loads) | play 15, iOS 6, buy 7, join 4 | `cta` events |
| `/play/` page views (server) | 192 | 53 from the landing page inside Instagram's browser, 26 from Facebook, 69 no referrer; 23 carry a `comment-*` ref |
| Web game `load` (since Dec 7 16:00) | 18 events, ~9 real | 9 are 3 triples ~34 s apart, same `comment-*` ref, country hopping US/SE/IE: Instagram's DM link scanner |
| Web game `match` / `win` / `loss` | 22 / 4 / 1 | `match` fires at load (first-run Rookie match) |
| Web game `paywall` | 3 (2 people) | one after a win, one from a locked tap |
| Waitlist signups | 53 | |
| RevenueCat new customers (Dec 3-8) | 108 | web 58, iOS 26, Android 23 |
| Purchases | 1 | iOS, $4.99, Dec 7 |

## The flow, step by step

### 1. Reel to site

- Instagram strips the referrer: 396 of 627 landing views carry none. The `?ref=comment-*` links (comment-to-DM) are the only reliable source tag, and they work: every tagged `/play/` view is a comment DM.
- Each DM link is fetched by Instagram's scanner, which runs the page (3 loads, ~34 s apart, rotating countries). They pass the bot filter and inflate `load`/`match`.
- Evidence: comment-to-DM links get 18 to 48% click-through against 1 to 3% for a bio link (vendor and self-reported studies, directional) [5][6].

### 2. Landing

- 62 JS page loads, 15 tapped Play, 6 tapped App Store, 7 tapped Buy (Buy goes straight to `/play/?checkout`).
- The hero already says "Real pool. Free to play." and is device-aware. No change needed until step 3 is fixed.

### 3. `/play/` load (biggest web leak)

- ~30 human `/play/` views gave ~9 real `load` events: about 70% leave during the download (n is small).
- 1,046 KB JS + 3,260 KB `canvaskit.wasm` (Brotli) before React draws. The wait screen is a breathing 8 ball with no text or progress.
- `canvaskit.wasm` is served `max-age=0, must-revalidate` from an unhashed path, so even a repeat visit revalidates.
- In-app browsers lose sessions and payment options. One vendor test: visitors moved out of Instagram's browser converted at 3.21% vs 1.24% left in it (directional) [4].

### 4. Match

- First-run Rookie match starts at load. Of the people with a stable id, 3 of 6 finished a match; 3 wins, 1 loss.

### 5. Paywall (nobody gets here)

- The web free slice is generous (`WEB_FREE_TIERS = 5`, 8-ball, lessons 1-5). A paywall opens only on a locked tap or the quiet "Full game" button on a result. One player won twice and never saw it.
- RevenueCat data: over 80% of trial starts happen on day 0, and paywalls shown early convert far better (hard paywall median D35 download-to-paid 12.1% vs freemium 2.2%) [1].
- Games research: willingness to pay peaks right after progress at a gate; easing difficulty before a gate raised gate spending [7]. Hard gates that feel like a bait-and-switch draw 1-star reviews [9][10], so the prompt should be soft (dismissable) and the free game should stay free.

### 6. Purchase

- iOS 1/26 bought; web 0/58. Web checkout inside Instagram's browser is the weakest path (no saved cards, PayPal/Link missing, sessions lost) [3][4]. RevenueCat's Bandle case shows web checkout can reach 60 to 65% completion, but on desktop, not inside an in-app browser [8].

## Benchmarks for a free-to-try, pay-once game

| Game | Model | Paid share of players |
|---|---|---|
| Gasketball (2012) | free + $2.99 unlock | 0.67% [11] |
| Nubs' Adventure (2015) | free + $4.99 gate at ~25% | ~1% [9] |
| Tetra (2013) | free + $1.99 unlock | 2% US, 0.3% elsewhere [12] |
| Glyph Quest | free + one unlock | 7% [13] |
| The Room Pocket | free + full unlock | 12% (premium-quality outlier) [14] |
| RevenueCat gaming, D35 download-to-paid | subscriptions | median ~1% [1][15] |

Target: 1 to 2% of players who load the game. Price: keep $4.99 (Pro Pool $12.99, Fuse $3.99, Tournament Pool $2.99 premium upgrade [16][17][18]). The "no coins, no ads, no pay-to-win" line is a real differentiator: coin economies and pay-to-win cues are the standard complaint about 8 Ball Pool-style games [19].

## Recommendations, ranked

| # | Change | Why (evidence) | Size |
|---|---|---|---|
| 1 | **Soft paywall after the first win** on web and in the apps: the existing paywall, headline "Nice win. Keep going.", a clear "Keep playing free" back. Once per session, again after match 3. | Paywall reach is ~0 now; day-0 and post-progress moments convert best [1][7]; soft keeps reviews safe [9][10]. | Small: `played(won)` in `App.tsx` opens `paywall` once. |
| 2 | **Fix the `/play/` wait**: text + progress on the wait screen ("Racking the table… 2.1 / 4.3 MB"), prefetch `canvaskit.wasm` from the landing page when Play is shown, hashed wasm name with `immutable` cache. | ~70% leave during 4.3 MB download (n small). | Small to medium: `site/public/play/index.html`, `scripts/demo-web.mjs`. |
| 3 | **On iPhone, lead with the App Store**; keep "Play in browser" second. Android: Play Store when listed. | The only sale is iOS; web checkout in Instagram's browser is the weakest path [3][4]. Dropped for now: Jack chose web first (Decisions, 2). | Small: landing CTA order by device. |
| 4 | **Funnel blind spots**: a `boot` event from the HTML before the wasm (splits "left during download" from "never ran JS"); a `pid` fallback when `crypto.randomUUID` is missing; drop scanner triples in analysis; send the `ref` to RevenueCat as a subscriber attribute (`$campaign`) so a sale traces back to its reel. | Today a sale cannot be tied to a reel; scanner rows look like players. | Small. |
| 5 | **Reels**: keep comment-to-DM on every reel, one `ref` per reel (already done). Put "free in your browser" and "pay once, no ads" on screen. | DM links click 18 to 48% vs 1 to 3% bio [5][6]. | Content only. |
| 6 | **Paywall polish, later**: add a rating or player count once real ones exist; price anchor ("less than one rack at the bar"). No timers, no fake discounts. | Top paywalls: one highlighted price, value list, social proof; timers are under 1.4% adoption [2][20]. | Only once #1 to #3 bring >100 paywall views a week. |

Not recommended now: changing price, tightening the web free slice to 2 tiers (do #1 first and read the numbers), RevenueCat Paywalls switch (below).

## RevenueCat paywalls (drafts)

Two unpublished drafts, not attached to any offering:

- **Runout · Slabs (in-app match)**: the in-app paywall rebuilt in Paywalls V2: felt green, six mode tiles as slabs, gold "Unlock everything · {{ product.price }}", "Pay once. No ads. No subscription."
- **Runout · Loot case (after a win)**: an opened cue case with rarity cards (Common/Rare/Epic/Legendary), drop tiles for what the unlock opens, same gold CTA. No currency for sale.

IDs: `pw1066eb8c31b64373` (Slabs), `pw3ff66924fa984aea` (Loot case). The $119.99 in the renders is RevenueCat's sample price for an unattached draft; on the `default` offering it shows the store's $4.99. Fonts fall back to the system font until Bricolage Grotesque and Instrument Sans are uploaded to the project. Publishing needs Terms and Privacy URLs.

| Slabs | Loot case |
|---|---|
| ![Slabs draft](img/rc-paywall-slabs.png) | ![Loot case draft](img/rc-paywall-loot-case.png) |

### Wiring needed to use them

- Attach the paywall to an offering and publish it (Jack's call). Safer: a new offering (e.g. `paywall_test`) with the same `$rc_lifetime` package, served through a RevenueCat Experiment, so `default` stays untouched.
- iOS/Android: add `react-native-purchases-ui` (matching `react-native-purchases` ~10.16), a new EAS build (native code), then show `RevenueCatUI.Paywall` in place of `src/ui/screens/Paywall.tsx`. Keep the gate logic in `App.tsx`; the "what you tapped" headline needs paywall custom variables or one paywall per gate.
- Web: `@revenuecat/purchases-js` `presentPaywall({ htmlTarget, offering })` (the game ships `purchases-js-hybrid-mappings` 19.17.4; check its purchases-js supports `presentPaywall`). Web paywalls cap at 968 px wide and hide Restore. The recovery-key step after a web purchase must stay.
- Worth it only when the paywall gets enough views to A/B (hundreds a week). Until then the in-app paywall is fine: it already has one CTA, a value grid, a localized price and a risk-reducer line.

## Decisions (Jack, 2026-12-08)

1. **Success metric:** all four: first buyers, a higher conversion rate on web and mobile, total revenue, and proof that the $4.99 one-time unlock converts.
2. **Where buying happens first:** web `/play/` via Web Billing first, so recommendation 3 is dropped. Today the landing already leads with "Play free now" on Android and desktop; on iPhone it leads with the App Store badge, with "Play in your browser" under it. That iPhone order stays until Jack says to flip it (the only sale so far came from the App Store).
3. **RevenueCat Paywalls:** later. Keep the in-app paywall. **To do:** switch to RevenueCat Paywalls (option B, wiring above) once paywall views pass ~100 a week and the conversion rate is up, so copy and layout can be A/B tested from the dashboard.
4. **Free slice and paywall timing:** open to change; price fixed. Do recommendation 1 (soft paywall after the first win) and read the numbers before tightening the web free slice.

Next: recommendations 1, 2 and 4, in that order.

## Sources

1. RevenueCat, State of Subscription Apps 2025: https://www.revenuecat.com/state-of-subscription-apps-2025 (PDF: https://www.revenuecat.com/pdf/state-of-subscription-apps-2025.pdf)
2. RevenueCat Codelabs, Design a paywall that converts: https://revenuecat.github.io/codelabs/monetization-success-formula/paywall-design/
3. Bouncy, Why Instagram links lose sales (2026): https://blog.bouncy.ai/blog/instagram-links-lose-sales/
4. Vayda, In-app browser report 2026 (quotes an EscapeHatch vendor test): https://vayda.link/research/in-app-browser-report
5. Cacto, Linktree vs DM automation study 2026 (vendor): https://cacto.cc/blog/linktree-vs-instagram-dm-automation-conversion-study
6. r/SocialMediaMarketing, link in bio vs DM test: https://www.reddit.com/r/SocialMediaMarketing/comments/1r8j3fr/link_in_bio_vs_dm_for_link_i_tested_the/
7. Ascarza et al., Personalized game design for retention and monetization in freemium games: https://www.hbs.edu/ris/Publication%20Files/Personalized%20Game%20Design_628b85ef-5028-4032-a0b7-4d0f3edf33a1.pdf
8. RevenueCat, Bandle case study: https://www.revenuecat.com/customers/how-bandle-unlocked-30-more-players-with-60-web-checkout-conversion-using-revenuecat
9. Nubs' Adventure post-mortem: https://www.gamedeveloper.com/business/post-mortem-part-ii-for-nubs-adventure-an-exploratory-platformer-for-ios-and-android
10. FullBlast post-mortem: https://www.gamedeveloper.com/business/fullblast-another-indie-project-that-bites-the-dust
11. Gasketball (NBC News, 2012): https://www.nbcnews.com/tech/tech-news/how-app-200-000-downloads-led-developer-homelessness-flna946720
12. Tetra numbers: https://txt.jazzychad.net/post/19a05ad4e7ef77072b44
13. Glyph Quest (PocketGamer.biz): https://www.pocketgamer.biz/dont-make-a-premium-app-on-mobile-unless-youre-monument-valley/
14. The Room Pocket (PocketGamer.biz): https://www.pocketgamer.biz/iphone-version-of-the-room-had-12-percent-conversion-rate/
15. Download-to-paid D35 benchmarks: https://khalyushev.com/en/benchmarks/metric/download-to-paid-d35
16. Pro Snooker & Pool 2026, App Store: https://apps.apple.com/us/app/pro-snooker-pool-2026/id611726016
17. ST Studios, best pool apps (Fuse): https://www.st-studios.com/best-pool-apps-for-iphone
18. Tournament Pool, App Store: https://apps.apple.com/us/app/tournament-pool/id1584786409
19. iGeeksBlog, best pool games 2026: https://www.igeeksblog.com/best-iphone-ipad-pool-games/
20. RevenueCat, paywall redesign case studies: https://www.revenuecat.com/blog/growth/paywall-redesigns-case-studies
