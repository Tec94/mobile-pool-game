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

### Subtitle (30)
```subtitle
8 Ball, 9 Ball Offline. No Ads
```

### Keywords (100, comma separated, no spaces)
```keywords
8ball,9ball,cue,trick,shot,real,realistic,physics,career,tournament,puzzle,practice,2,player,online
```
`snooker` and `carom` left the list: the game has neither, and Apple rejects terms that are not relevant. `2,player` is
pass and play, `puzzle` the scenarios. `multiplayer`, `friends`, `wifi` and `1v1` left it for 1.5.1 (Jack, 2027-01-01): the
largest apps hold them. The picks are judgement: no search volumes were measured.

### Promotional text (170, can change without a new version)
```promo
New in 1.5: three new Career venues. 60 stages, a boss in every venue, 26 cues to win. Real pool, no ads, no coins for sale. Start free; one purchase unlocks the rest.
```

### Description (4000)
```description
Real pool. No ads, no coins for sale.
Free: 8-ball and the first Career venue.
One purchase unlocks 9-ball, online and more.
New: three more Career venues. 60 stages, a boss in every venue, and 26 cues to win.

THE TABLE PLAYS TRUE
• Physics calibrated to a real 8-foot table: banks, cuts and spin behave the way they do in a pool hall
• Full cue-ball control for trick shots: draw, follow, side spin, massé and jump
• WPA rules for 8-ball and 9-ball, with called pockets
• Play in portrait or landscape

A CAREER TO WIN
• 60 stages in six venues: the Garage, the Corner Bar, the Social Club, the Pool Hall, the Tournament Floor and the Penthouse
• Five kinds of stage: matches, drills, solo runs, arcade challenges and handicap games
• A boss holds each venue. Five have a trick cue and a house rule of their own; the last plays the cues of the bosses you beat
• Three stars to earn on every stage
• The first venue, the Garage, is free to play

CUES WORTH EARNING
• 26 cues in four rarities. All but two have a trick, like the Banker's sight line on bank shots
• Win cue pieces to unlock a cue, then level it up to 10 with pieces and coins. Each level adds a stat point, a pay bonus or a stronger trick
• Win Soft, Hard and Tour Cases by playing and open them for cue pieces. The Shop shows the odds for every case
• Ranked matches are played on equal cues
• The Shop takes only the coins and diamonds you win. None are sold

AI THAT PLAYS BACK
• Seven skill levels, from Rookie to Master
• Opponents bank, play combinations and leave you nothing easy
• The Rival adapts to your level to keep matches close

CUPS, PUZZLES AND LESSONS
• Tournaments: four knockout cups against opponents with different styles. Level up or win gold to open the next cup
• Daily Table: one new challenge every day
• 108 shot puzzles in nine Scenario packs, from pots to trick shots, with 324 stars to earn. A new pack opens every few levels
• 13 lessons, from aiming to the massé
• Pass and play with a friend on one phone

PLAY ONLINE
• Quick matches, and ranked ladders for 8-ball and 9-ball
• Invite friends to a live match or to a cup you set up
• Turn-by-turn games with friends: take your shot when it suits you
• Leaderboards, and a new weekly challenge to rank on
• Report or block any player

WHAT IS FREE, WHAT IS PAID
• Free: 8-ball against the Rookie and the Regular, the first Career venue, the first five lessons, and the cues, cue levels, cases and Shop
• One purchase unlocks everything else for good: 9-ball, the stronger AI levels and the Rival, cups, puzzles, the Daily Table, pass and play, online play and the other five venues
• Or open the whole game for a week with a one-time pass. Nothing renews by itself
• No ads, no energy timers
• Works offline. No account needed. Sign in to carry your progress to another device

Runout is made by an independent developer. Questions or ideas: support@runout.win
```

### What's New (4000), version 1.5.0
Covers everything since 1.4.1: 1.4.2 does not go to the store.
```whatsnew
THE CAREER GOES ON
• Three new venues: the Pool Hall, the Tournament Floor and the Penthouse
• 30 new stages, 60 in all
• Three new bosses: Dez, Mara and Vesper. Beat Vesper to win the Heirloom cue
• New kinds of stage: play each shot with a different cue, or take a missed shot again

ALSO NEW
• A clearer Play tab: one key changes the match, and Learn is up front
• Online is easier to find your way in, with the leaderboards inside
• The Three-Ball and The Ghost stages now break at full speed

Enjoying Runout? A rating helps other pool players find it.
```

## Google Play

### Title (30)
```play-title
Runout: Pool & Billiards
```

### Short description (80)
```play-short
Real 8-ball and 9-ball pool. No ads. Start free, unlock the whole game once.
```

### Full description (4000)
The App Store description, unchanged.

## Not in text fields
- Screenshots: `store/screenshots/` (6.9"), `store/screenshots-6.3/` and `store/screenshots-play/`, 9 each, made by
  `store/capture/run.sh` (copy in `store/capture/compose.mjs`). No price, no
  "free", no "No subscription" (the week pass is a non-renewing subscription by Apple's product type) and nothing the
  build does not have (Apple 2.3.7).
- Later, no new build needed: a product page test (App Store Connect > Product Page Optimization) of the first three
  screenshots; an app preview video (15 to 30 s of one run-out).
- App Clip card (1.2.0 on): header `store/clip-header.png` (1800x1200, the Play table turned on its side), subtitle "Play a
  quick 8-ball match against the AI.", action Play.
