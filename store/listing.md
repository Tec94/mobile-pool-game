# Store listing copy

Source of truth for the App Store and Google Play text. Change it here first, then paste into the stores.
The number after each heading is the store's character limit.

Rules (research 2026-12-07): the name and subtitle weigh most in search, so they carry the search terms; a word in the
name or subtitle is not repeated in the keywords; the first three lines of the description are what shows before "more";
no price in any field (the store shows it, and it differs per country); only claims the shipped build keeps.

## App Store

### Name (30)
```name
Runout: Pool & Billiards
```
If the old name "Runout: All about Pool" stays, use the second keyword line (it carries `billiards`).

### Subtitle (30)
```subtitle
8 Ball, 9 Ball Offline. No Ads
```

### Keywords (100, comma separated, no spaces)
```keywords
8ball,9ball,cue,trick,shot,bank,spin,table,physics,online,multiplayer,friends,masse,snooker,carom
```
With the old name:
```keywords-old-name
billiards,8ball,9ball,cue,trick,shot,bank,spin,table,physics,online,multiplayer,friends,masse,carom
```

### Promotional text (170, can change without a new version)
```promo
Real pool, no ads. Play 8-ball against the AI free. One purchase unlocks online play, 9-ball, tournaments, trick shots and every opponent. No subscription.
```

### Description (4000)
```description
Real pool on your phone. No ads, no energy timers, no coins to buy.

Play 8-ball against the AI free, for as long as you like. If you want the rest, one purchase unlocks the whole game for good.

THE TABLE PLAYS TRUE
• Physics calibrated to a real 8-foot table: banks, cuts and spin behave the way they do in a pool hall
• Full cue-ball control: draw, follow, side spin, massé and jump shots
• Official WPA rules for 8-ball and 9-ball, with called pockets
• Play in portrait or landscape

AI THAT PLAYS BACK
• Six skill levels, from Rookie to Master
• Opponents bank, play combinations and leave you nothing easy
• The Rival adapts to your level, so every match is close

A LOT OF POOL
• Tournaments: four cups, with rivals who each have a style of their own
• Daily Table: one new challenge every day
• 108 trick-shot scenarios with 324 stars to earn
• 13 lessons, from the stop shot to the massé
• Pass and play with a friend on one phone
• 25 cues to collect, each with its own trick. You earn every one by playing. None are sold.

PLAY PEOPLE ONLINE
• Quick matches, and ranked ladders for 8-ball and 9-ball
• Invite friends to a live match or a cup of your own
• Turn-by-turn games with friends: take your shot when it suits you
• Leaderboards, with a new table to play each week
• Report or block any player

FAIR BY DESIGN
• Free: 8-ball against the Rookie and the Regular, and the first five lessons
• One purchase unlocks everything else, online play too. No subscription.
• No ads. No in-game currency for sale.
• Works offline. No account needed. Sign in with Apple or an email code to keep your progress.

Runout is made by an independent developer. Questions or ideas: support@runout.win
```

### What's New (4000), version 1.4.0
```whatsnew
• Career mode: 3 chapters and 30 stages of matches, drills and rival bosses
• Cue levels: collect pieces to level every cue up to 10
• New Shop: open Soft, Hard and Tour Cases for cue pieces, with the odds shown
• New Cues tab for your whole collection
• Send us feedback from Settings or after a match
• New menu sounds, and menus fit better on small phones

Enjoying Runout? A rating helps other pool players find it.
```

## Google Play

### Title (30)
```play-title
Runout: Pool & Billiards
```

### Short description (80)
```play-short
Real 8-ball and 9-ball pool. No ads. Play free, unlock the whole game once.
```

### Full description (4000)
The App Store description, unchanged.

## Not in text fields
- Screenshots: `store/screenshots/` (6.9"), `store/screenshots-6.3/` and `store/screenshots-play/`, 9 each, made by
  `store/capture/run.sh` (copy in `store/capture/compose.mjs`). No price, no
  "free" and nothing the build does not have (Apple 2.3.7).
- Later, no new build needed: a product page test (App Store Connect > Product Page Optimization) of the first three
  screenshots; an app preview video (15 to 30 s of one run-out).
- App Clip card (1.2.0 on): header `store/clip-header.png` (1800x1200, the Play table turned on its side), subtitle "Play a
  quick 8-ball match against the AI.", action Play.
