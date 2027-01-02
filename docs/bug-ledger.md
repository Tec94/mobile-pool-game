# Bug ledger: each fix, the test that guards it, and the rules never written down

Read this before you delete or move code. Every logic fix in the history of dev, up to 2026-12-24, is here once, under the rule it broke. New fix: add its hash to a row, or add a row.

264 fixes. 239 have a test that was seen to fail with the bug back in today's code. 25 do not (reasons below). How the bug was put back:

- **R** (58): the whole fix commit taken out.
- **r** (15): the parts of the fix that still fit today's code taken out.
- **M** (166): the code has moved on, so the same rule was broken again by hand.

A file ending in `.prop` holds properties: seeded random cases, or every state. The others are examples, some with a property among them. `SEED=<n> node <file>` runs one case of a property again.

| Rule | Guard (`.test.mjs`, under `src/` unless it says site) | Fixes |
| --- | --- | --- |
| **Physics and drawing of the shot** | | |
| A contact is found wherever the steps fall: pairs, cushions, points, pockets, a landing | `physics/physics.prop`, `physics/golden`, `physics/engine` | R 00c2f39; M f410f46 958a992 |
| Exact maths only: the same bits on every engine | `physics/exact`, `physics/golden` | R 8873766; M d4bad8f |
| The rack: the 9 on the foot spot, never perfect, from the seed | `physics/golden`, `physics/engine`, `online/replay` | R c9b1d46; M c4e880b 5e71b46 a82d077 |
| The aim guide says what the engine will do, and never past its limit | `shot/aim` (any guide), `career/sheet` (any guide) | R 17a94c0; M 9f2ff18 488b7f7 |
| A drag round the elevation ring adds up | `render/tip` | M 78b7bd3 |
| Frames keep pace: none lost, no catching up, the display's own rate | `render/pace` | R 229d4cc; M 31bced5 a255fd5 85391e2 |
| The newest aim guide shows; a failure never stops the pacer | `shot/pacer` | M a10b884 2ad22bd |
| A worklet runs from its code alone: no captured name in a default parameter, and it calls only worklets | `ui/loot/scenes`, `ui/worklets`, `ai/worklets` | R 53fef98 |
| Sound starts once a burst | `sound/play` | R e6c7999; M 008c64f |
| An iOS audio interruption (a call, an alarm) cannot freeze the match, and the sound comes back within a minute of its end | `sound/play` | M d037499 |
| A cue trick acts, and only where it should | `progress/tricks.prop`, `physics/engine` | r 99131f5; M 948cf6b |
| **Rules of play** | | |
| The HUD says only what the rules state knows: no guess at the 8 in a foul, the 9 stays full until the ruling, the pocket is asked for before how to shoot | `ui/hud` | R 78f0261 5fdac45 01866d1 |
| A friend link waits until the first table is over | `account/unlock` | R 1a67de8 |
| Every ruling, in every state | `rules/rules.prop` (every state), `rules/rules` | r 06cf19f; M 49c7b75 b63b39e |
| The 8 alone on an open table can be called and won, offline | `game/mode` | M 7452a8a |
| Lit cushions belong to the table, not to its id | `learn/lessons` | M 4dc71ce |
| A lesson's verdict names the right fault, and the control that made it | `learn/lessons` | R d8fc9a8 df866de; M 9820bf5 |
| "Tomorrow" on a cleared Daily Table names the pack of tomorrow's own pick | `daily/daily` | R 3d8c3ed |
| **AI** | | |
| It calls the pocket its ball drops in | `ai/turn` | M cde829c |
| It pots a ball that hangs in the jaws, past the middle of the mouth | `ai/turn`, `ai/shot-ai` | M dfc433f; R 889bd94 |
| Its aim sends its ball no further off its line than the ghost aim, however close the cue ball lies | `ai/aim`, `ai/tricks` | M fede821 95f79e1 |
| Its shots change only when someone means it | `ai/golden` | R e142ec1 73bdba1; M 8bb4ed8 a57c25a |
| It aims only at a ball it may hit, and counts a pot only as the rules do | `ai/turn`, `ai/aim`, `rules/rules.prop` (AI legal = rules legal) | r 385430f; M 7eb2e4d 0ac1dc6 92b06a5 488b577 1d74840 75d7641 |
| A safety stays a safety; a fancy pot only when as good | `ai/tricks` | R 3885e73 d5d3475; M c13e342 f2aab07 |
| A think that fails still plays a legal shot | `ai/turn` | M 7bfa7d4 |
| One think for a table; a move that stops leaves no called pocket shown | `game/phase` | M bc06214 3714cbd |
| The banner's hint goes at the strike, not at the ruling | `game/phase` | M 9ffba71 |
| **Money, rewards and saves** | | |
| A change is saved whole or not at all, whatever file call fails | `progress/jsonfile.prop`, `progress/progress.prop`, `daily/daily.prop`, `settings/settings` | R 8d0cbb3; M 42041a7 66df3e4 365a2fe 7feb6cb 130e279 4776ef0 2d3c5bc 5fb1139 00f259f 1744f7a 086092c |
| A reward pays once, and never after a reset | `progress/progress.prop`, `saves`, `progress/progress` | R 659335c; M b1583d6 6127303 c402318 b603ecd |
| Start again touches only the damaged file | `saves`, `saves.prop`, `progress/progress` | R de8b687; M af29b2d |
| Any damaged or older save reads as a good one, and unknown fields stay | `saves.prop`, `progress/progress.prop` | M 65dd53b 2459261 28343d4 |
| What the card shows is what was paid | `progress/progress.prop` (grant), `progress/cases`, `career/progress` | r 21bd800; M d93708a aa92aaa 94616b9 8b75162 4ac74c6 0969c24 |
| Match pay by tier, result and cap | `progress/progress`, `progress/economy`, `progress/pay`, `game/mode` | R e3cb2a9; r 80db878; M 44154dd 4378f19 e42e551 4674f97 8e2ab30 bb38346 f03d971 eea7af3 |
| A beaten boss's cue comes, also when his reward screen never opened | `progress/progress`, `route` | M 08b3f38 |
| The move from tuning loses nothing | `progress/levels`, `progress/progress` | r 6b4f772; M 21c204f 107434b 90b1223 1513c4b |
| A phone clock that falls back takes no day and no star from the Daily Table, and adds no 20,000 days | `daily/daily` | M 9e5ba1f |
| The rating sheet asks once a release, and a release it did not ask in is not marked | `account/review` | M 527d43e 67a503e |
| **Cloud save, account, unlock** | | |
| Phones on one account never lose the most progress, and end the same | `site/test/sync.prop`, `account/sync`, `progress/jsonfile.prop`, `account/account`, `progress/progress.prop`, `online/boards` | R f22db4b 9a14c2b 76148b8; r 2ad98cc; M e81844f 817d41f f87b471 008d6ca 796475f |
| A deleted account stays deleted until its player taps | `site/test/sync.prop`, `site/test/forget`, `account/sync`, `site/test/cups`, `site/test/signin` | R ae57476 91aa91a 09a2961; r 1939f5e; M ecf6814 07d3f5e |
| A stale /play tab writes nothing and reloads only on a menu | `account/tab`, `site/test/demo` | M 17b943a 3870a5c fa99b3d |
| A payer is never locked out; nothing opens unpaid | `account/unlock.prop`, `account/unlock`, `route` | R 84257cb; M ac832e7 562ee47 00f1fc2 fb612c7 148f99f 4c2df82 1e99313 7b83012 2cb6924 eb85c5d |
| The paywall names what was tapped for it, and nothing from an older sale | `account/unlock` | M c24ba6d |
| A gift code survives a slow or failed RevenueCat | `account/unlock`, `site/test/gifts` | R c7091ab 3293254 81e8a7f |
| One soft paywall for each nudged win, never over a match | `ui/screens/gate` (every order), `account/funnel`, `account/walls` | R d739b1c; M 8e681c7 |
| **Online** | | |
| A live match: one log, one result, both screens the same | `site/test/match.prop`, `site/test/match`, `site/test/async`, `game/phase` | R 156ed5d; r 7e33d2e; M 98d5a21 8b4dc16 fba65f2 aad194a a705708 e25aeb4 8ce4a14 fdc56c9 374ece7 9cda8c3 a343841 b37d29e |
| A socket that never opens is let go; one let go never joins a match or the queue | `online/device` | M ae12f83 |
| A live match hears only the socket in use: a late answer on one let go is dropped | `online/device` | M 6f726d1 |
| A shot played on a dead socket counts once the phone is back; one too late to count is off the table | `online/device`, `online/match` | M 0e8daf2 |
| A player who waits with no connection is told so | `online/device` | M 5ee4e9c |
| A rematch ask that the server did not get can be sent again | `online/match` | M 17a386d |
| An app killed in a live match starts in it again, with the shot it still owed; never in one over or left. Killed again in its first minute, the next start is Home and the match is lost | `online/device`, `account/unlock` | M 66c7feb |
| Each shot struck in a live match, one struck again from a file or a sync too, prices its pots from the balls as they lay at that strike | `online/device` | M 463a05a |
| A step of the opponent that comes with its ruling before the screen has laid a sync's table is played once, and pays and ends the match as for a player who stayed | `online/device`, `game/mode` | M e37e9d2 |
| The rematch of a ranked match says that it is not rated, also after the app was killed in it | `online/device` | M 1b2f061 |
| A live match played out pays once, also one that ended while the app was closed, and what it pays a player who stayed | `online/device`, `progress/progress.prop`, `online/cup` | M 7516a9d |
| A player paired in the queue with a phone that is gone is told to find another | `online/device` | M c2b003c |
| An invite sent or taken twice is one match | `site/test/invites`, `site/test/match` | R 46ae05f 7029e6d |
| Sockets opened again on a bad network leave the saves' limit alone | `site/test/match` | R ab324e2 |
| A player is told when the other is gone for good: after the end, or their account deleted | `site/test/match`, `site/test/async` | R 3f9fb82 da475d3 0e33b9b 1432ae6 3ecaeef |
| A live match both players left ends | `site/test/match` | R c25e423 91b50fe |
| A board takes only a real score, on its own day or week | `site/test/boards`, `online/week`, `online/clear`, `game/mode` | R b7db504; r ba5df78; M 0b8dd6b 8ebd9d2 5eb642c 9f019b8 4f527de |
| A clear is sent until the server answers | `online/boards` | M c805446 8299ce9 |
| A place on a board is never wrong | `site/test/boards` | R 6fb0e30; M 92ef1e3 |
| Ratings, seasons and tiers | `online/rating`, `site/test/ranked` | R b13d5a6 67aed32 cceb67e; r eda21d9 a40b039; M 32dca5d b73041a |
| Friends: a full or blocked list holds in the write itself | `site/test/friends`, `online/friends` | R cf64258; M 0c8a705 46a6752 |
| Names and chat | `online/names` | M 4e12bba |
| An invite taken with the answer lost still leads to its match | `online/friends` | M 50a14ce |
| A friend code opens Friends once | `online/friends` | M 2e8bdc4 |
| The queue's AI match plays the queue's game | `route` | M 552a63a |
| **Cups, Daily, Career** | | |
| Every state of a cup saves, resumes, pays once and ends | `tournament/bracket.prop`, `saves.prop`, `tournament/bracket`, `tournament/snap`, `tournament/match`, `game/mode` | R e8464f9 a446544; r 661b4ea 79c3d67; M c5e6169 6eb61e4 5e6495d 83b65fa c0c214a |
| A match left pays the shots played, at the score it had | `tournament/match` | M a0167db 099ff64 |
| The Daily: 4 am, one step a day, Chalk 0 to 7 | `daily/daily.prop`, `daily/daily` | R 058dcb0 cde088d |
| A try of the Career | `career/career.prop`, `career/run` | M 35b30f4 47d45a5 bb79a13 |
| **The start of the app** | | |
| The App Clip connects a scene delegate: iOS 27 stops it as it opens without one | `clip`, the `launch` job of `.github/workflows/ios.yml` | M 93ed792 |
| **Site waitlist** | | |
| A signup is stored or says it was not; a second one only fills gaps | `site/test/worker`, `site/test/join`, `site/test/events` | R 9bc74a4 2ee6775; r fe37118; M 3ab6189 46caffc f6034e5 505dafb 74bcfd5 71e49ef |
| The first source of a visit counts | `site/test/join` | R 46c8150; M 4be995d ea9cb00 |
| A shared link shows what it opens, and its visit counts once, under its own address | `site/test/preview`, `site/test/shot`, `site/test/events` | M d1e83c8 8fc2e44 977fc83 7c31da9 f83acbb |

### Fixes with no test, and why

- In the wiring of `App.tsx` or `GameScreen.tsx`: only a mounted screen can check it. **No test guards these. Move the rule into a pure function first, then change it**: 99562d4 c119635 ab41d92
- On one screen: a key, a tap, a card (`src/ui`): e2122dc 3334d61 3368178 90d279a f3b9812 f454b0a
- How it looks: a property would only repeat the drawing code: 23e0317 cd9ddf8 c979c04 581eed7
- No behaviour of the app changed: a comment, words, a test, a bench script, a table added to the schema: 49b1db7 173db5e a48c378 5080d8b ee8674a 9a9de1b 2c0287b cb73a7b 10fc121 159f866 2fccfd5
- Only another engine shows it (a local time that does not exist, on the day the clocks change): Node gives the same day with the old code. The rule itself is searched in `daily/daily.prop`: 8d88998

Not listed: about 160 fixes of words, layout, drawing, the site page, the reels and the build. There is no rule in them that a property could hold.

The aim errors of 520ea75 are tuning, not a fix. They keep each level within 4 points of its win rate before dfc433f, in 8-ball and in 9-ball (Masters: 8-ball only). The largest gaps are Hustler against a beginner in 8-ball (3.5 points harder) and Pro in 9-ball (3.5 points easier). The measurements are above `TIERS` in `src/ai/shot-ai.ts`.

## Rules the code relies on and never states

How each is settled:

- **Proof**: a written argument, below.
- **Full**: every state or value is checked by a test. As good as a proof for the code as it is.
- **Search**: random cases from fixed seeds. Not a proof. `SEED=<n> node <file>` runs one case again, `WIDE=<k>` runs k times as many (money, sync, match, device, unlock, tricks, physics).
- **Broken**: a counterexample is known.

| Rule | Settled | Where |
| --- | --- | --- |
| **Physics** | | |
| No distance check in `step()` skips a contact that `since()` would find | Proof 1 | `engine.ts` step |
| Finished frames that wait never cover more than 40 ms plus one frame | Proof 2 | `pace.ts` nextFrame |
| Same shot, same bits, on every machine and after every speed-up | Search, pinned hashes | `physics/golden`, `ai/golden`, `exact` |
| Quiet steps taken in one go (`coast`) give the bits of `step()` | Search | `physics/ahead.test` |
| Energy only falls; each ball ends at rest, down or off; none overlap; none stay up over a hole | Search | `physics/physics.prop` |
| The table is the same from each side; ball numbers mean nothing | Search | `physics/physics.prop` |
| **Rules of play** | | |
| Each ruling: over = a winner; a foul never wins and gives the table away; the 9 or 8 never lost from the count | Full (all states a rack can reach, balls told apart as the rules do) | `rules/rules.prop` |
| Every state has a legal shot | **Broken** 1 online and in the weekly table; offline `game/mode` mends it | `rules/rules.prop` (`dead`), `game/mode.test` |
| A cue trick changes only its own ruling, at most as often as its dial | Search | `progress/tricks.prop` |
| The power rail's stops rise with the pull | Full (20,000 pulls) | `progress/tricks.prop` |
| The aim guide names the ball that the engine hits, the object line square to it | Search | `shot/aim.test` |
| Any drag round the elevation ring adds up, over the top too | Search | `render/tip.test` |
| **Money, rewards, saves** | | |
| `true` from a save = it loads next time. A kill or one failed call at any file step leaves the old or the new save, whole | Full over the file steps, search over the contents | `progress/jsonfile.prop` |
| Any damaged save reads as a good one, and reading it again changes nothing | Search | `saves.prop` |
| A pay is saved whole or not at all, and once | Full over the file steps, search over the plays | `progress/progress.prop` |
| A star, a first clear, a level's diamonds and a Daily star pay once | Search | `career.prop`, `progress.prop`, `daily.prop` |
| **Career, cups, Daily** | | |
| A try ends once; the way on is never shut | Search, every stage | `career/career.prop` |
| An AI cup in play always has a match for the player; its prize is paid once; a saved cup reads back the same | Full over the ways through a cup, 20 draws of the field (3 in best of 5) | `tournament/bracket.prop` |
| A friend cup has one champion, and a bye or a walkover is no match won | Full, 4 to 8 players | `tournament/bracket.prop` |
| A day is one step from the next, and turns at 4 am local | Full: 60 years of days, each half hour of 2026 in 8 time zones | `daily/daily.prop` |
| Chalk stays 0 to 7 | Search | `daily/daily.prop` |
| **Unlock** | | |
| A payer is never locked after an answer, nor offline once it was kept; nothing opens with no purchase | Search | `account/unlock.prop` |
| A week pass is 7 paid days, whatever the order of the purchases | Search | `account/unlock.prop` |
| Each win owes the soft paywall at most once, and it never opens over a match | Full, every order of 8 steps | `ui/screens/gate.test` |
| **Online** | | |
| The quick queue: forward only, ends once, never stuck | Full (all states, 6 times) | `online/queue.test` |
| A live match: one log, one result, no time bought back, both screens end on the server's table | Search | `site/test/match.prop` |
| Any trouble of network, app or server, at any moment: both phones come back by themselves and end on the server's table and result | Search | `online/device.test` |
| Phones on one account: the most progress is never lost, and all end the same | Search | `site/test/sync.prop` |
| A win never lowers a rating or its points; seasons and tiers have no gap | Search; seasons and tiers full (each hour to 2040, each tenth of a point) | `online/rating.test` |
| Only the newest aim guide is on screen, and the last one asked for always comes | Search | `shot/pacer.test` |

**Proof 1.** Take a contact that `since()` finds, `t` ago with 0 ≤ t ≤ h, at distance r. The two move apart at a relative velocity w, so at the end of the step the distance is |q| ≤ r + |w|·t ≤ r + |w|·h (triangle inequality). A pair still inside r passes too.

- Two balls: r = 2R, and no ball is faster than √vm, so |w| ≤ 2√vm. The code skips a pair only from 2R + 2√vm·h.
- A hole or a pocket point does not move, so |w| is the speed of the ball, and |vx| + |vy| is never less. With m = R + (|vx| + |vy|)·h, a hole is skipped only from its reach plus m, a point only from 2m. Both are larger than r + |w|·h, with a whole R to spare for a ball that a cushion has just turned.
- The first gate skips a ball more than m inside every nose line. No contact lies there: no nose is inside the lines, and a hole comes 12.4 mm in at most, less than R.

For two balls a tighter bound holds: q came in with p·w ≤ 0, so |q|² ≤ 4R² + |w|²h² ≤ 4R² + 4·vm·h². A faster loop can use it, plus a little for rounding.

**Proof 2.** `nextFrame` adds a frame only while `next ≤ now + 40`, so after it `next ≤ now + 40 + frame`. Nothing else raises `next`, except up to `now − 40`. On screen the wait can reach 80 ms plus two frames, once the JS thread ran just under 40 ms late: play then lags by that much until the shot ends. It never grows past it (search, `render/pace.test`).

### Counterexamples

1. **The 8 alone on an open 8-ball table: every shot is a foul.** All other balls went down on fouls or in pockets not called, so no group is set, and `rules.ts` lets no one hit the 8 first. The rack still ends when the 8 drops, as a loss. Seen in two of three racks of Bank shots on every ball between two players who pot straight; in none of 300 racks with no bank asked. Offline, `onlyEight` (`src/game/mode.ts`) puts both players on the 8. Not fixed in a live match or the weekly table: the rules are part of the online version, and raising it locks every live app out of online play until it updates. Make the 8 legal there with the next change that raises `PROTOCOL`, and take `onlyEight` out.

### Known limits, left as they are

- A phone killed between the two writes of `levelUpCue` or of an unlock paid in pieces keeps the item, with its price not paid. The order is on purpose: the player never pays for nothing.
- A kill while a finished Career try is saved loses the coins and XP of that try, never the star.
- Two file calls that fail in one save are not covered: the tests break one at a time.
- A whole save bundle wins by XP, so the other phone's session since the last sync is lost.
- Live match pay goes by the result this screen saw, not by the server's.
- A live match that ended while the app was closed pays only when the app is opened within 5 minutes of its last write to the file that leads back to the match. It pays nothing when the app dies again on the way in, or when it is closed as the last shot rolls in the first minute after such a start.
- A turn-by-turn game that ended while the player was out of it pays them nothing: the save of an older app has no mark that says if it was paid.
- A live match shot played on a dead network can be taken again when the app is killed within 1 s of it, or in the first minute after a start into the match and the match is then opened from Cups. A turn-by-turn shot can be taken again after any kill before it is sent.
- The computer player calls the pocket of the ball it shoots at, not of another ball that drops in its place (six balls a side, seed 352, Pro and Legend: called for the 14, the 12 went down, and the turn passed).
