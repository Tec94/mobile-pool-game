# Maker reels M1 to M5: build brief (2026-12-25)
Analysis: https://claude.ai/artifact/AH8dE6wnXSkKgPoN2nZs3D . No footage, logo, room, wording or look from the reference reel goes into ours; its pink attempt lines and card-on-blur layout stay out.

## Format (every maker reel)
1. First person, spoken. First word heard by 0.1 s. Voice: Jack's ElevenLabs voice (the one behind the "Runout dot win" sound logo). Jack hears M1's voice track before M2 to M5 are voiced.
2. Frame 0 is the full live table, and something moves by 0.5 s. No title card first. The brand slab lands on the first proof (about 3 to 4 s), not on frame 0 (batch 4: text-first openings skip at 38 to 45%, live-table openings at 21 to 23%).
3. One shot per spoken claim, cut on the noun. No shot longer than 3 s except a run-out at speed. Draw the ball's path on every physics shot.
4. Pace about 3 words a second. Captions: 2 or 3 words at a time, low, key word in the brand accent.
5. Every claim is true in the build that is live on the day it posts. If a shot can't be made in the app, change the line, never the footage.
6. Last line: the name, "free on iPhone", and one question. Caption repeats the claims in 3 or 4 lines and ends on the question. Close with the sound logo. Reel brand kit applies to all else.
7. No AI label, no trial reel, account alla_boutpool, real editor on the PC.

## M1 The tour, 40 s, about 120 words
| s | Voice | Picture |
| 0-4 | I'm building a pool game for your phone. One rule: it has to play like a real table. | Full live table, cue drawn back at frame 0, break lands at 0.5 s (House break, speed 9.3 to 10.3 m/s) |
| 4-6 | So every ball runs on real physics. | One slow roll that just reaches the pocket |
| 6-11 | Draw. Follow. Side spin off the rail. Swerve. Massé. | Five shots, one per word, path drawn |
| 11-14 | Jump shots too. The ball really leaves the table. | Jump over a blocker, dashed path in the air |
| 14-18 | Spin throws the object ball, and it carries into the bank. | The M3 bank, plain and with side spin, both paths |
| 18-22 | Hit it soft and it drops. Too hard and it rattles. | Same pocket twice (batch 4 drop.mjs finds these) |
| 22-26 | Eight-ball and nine-ball, real rules. You call your pocket. | Pocket call ring, then ball in hand |
| 26-30 | The AI goes from a beginner to one that runs the table on you. | A weak miss, then a run-out at speed |
| 30-35 | There's a career, a daily table, and online matches. | Three screens, 1.5 s each |
| 35-40 | It's called Runout. It's free on iPhone. Link in bio. | Table, then the sound logo |
Caption question: "What should I add next?"

## M2 Not flat, 20 s, about 60 words
| 0-3 | Most pool games are flat. Mine isn't. | Live table, cue ball already in the air over a blocker at 0.5 s |
| 3-8 | Raise the cue and the ball jumps. Hit it too hard and it leaves the table. | The jump lands and pots. Then one that flies off: foul sign |
| 8-13 | Raise it more and it curves. That's a massé. | Massé around a blocker, path drawn |
| 13-17 | Even a level cue bends the ball a little with side spin. | Long shot with side spin, curved path over a straight ghost line |
| 17-20 | It's Runout, free on iPhone. Which shot should I try next? | Table, sound logo |

## M3 Spin and the bank, 20 s, about 55 words
| 0-3 | Same shot. Same aim. The only thing I change is the spin. | Live table, the plain bank already rolling at 0.5 s, it drops |
| 3-8 | No spin: it banks in. | Replay with the path drawn |
| 8-14 | Left spin: it comes off the rail short. Right spin: long. | Same aim twice more, each path in its own colour, both miss |
| 14-17 | Three paths, one aim. | All three paths on one table |
| 17-20 | Real tables do this. So does Runout, free on iPhone. | Table, sound logo |
Checked on the engine 2026-12-25 (real cue, squirt on): 1,145 one-rail banks drop with no spin and still drop at +-0.15 degrees of aim; with side spin a = +-0.4 and the same aim, 796 miss on both sides, and the rail contact moves a median 24.5 cm between left and right spin. One layout, metres, x along the table: cue ball (0.755, 0.227), object ball (0.868, 0.45), aim 66.25 degrees, speed 2.2 m/s. Pick a layout where both misses are clear at phone size (rail contact 10 cm or more from the plain one). The script doesn't say which pocket takes the ball: look before you film. A stronger variant, if the search finds one: a bank that misses plain and drops only with spin ("This bank doesn't go. Unless you add left.").
## M4 The AI, 25 s, about 70 words
| s | Voice | Picture |
| 0-3 | I built an AI for my pool game. Then it started beating me. | Live table, top level mid run-out, a ball dropping at 0.5 s |
| 3-9 | The first level misses like a beginner. | A soft miss, then a miscounted position |
| 9-18 | The top one plans the next ball before it shoots this one. | Run-out at speed, a ghost circle where the cue ball will stop, it stops there |
| 18-22 | No rigged shots. It plays the same physics you do. | Its aim line, same look as the player's |
| 22-25 | Runout, free on iPhone. Which level could you beat? | Level ladder, sound logo |
Truth checks, both done: (a) Jack confirmed on a card that the top level beats Jack. (b) "No rigged shots" was checked in the code (main 6f8d09a): levels differ only in aim, speed and tip error and in how far they plan (Tier in src/ai/shot-ai.ts); nothing in src/ai changes the physics constants. Career bosses have special powers: film the ladder, never a boss.

## M5 You asked, 20 s: shell now, content after M1 posts
| 0-3 | You told me what to add. This one came up most. | Live table moving, a real comment from M1 pinned over it |
| 3-15 | (answer the comment with the feature) | The feature, one shot per claim |
| 15-20 | Keep them coming. Runout, free on iPhone. | Table, sound logo |
Only a real comment, shown as written, from M1 or an earlier alla_boutpool reel. Never an invented one. Pick an ask the live app already answers. If M1 brings fewer than 5 real comments, M5 waits.

## Calendar
- M1: Sunday Jan 10, 2 PM Central (2027-01-10 20:00Z), that day's second reel. If iOS 1.5.0 isn't live or M1 isn't ready, the only fallback is Monday Jan 11, same hour. After that M1 moves to Jan 31, 7 PM Central, and M2 to M4 each move back one day.
- M2, M3, M4: Jan 31, Feb 1, Feb 2 at 7 PM Central. M5: first open day after its comment exists.
- Batch 4 slots (Jan 5 to 25) and the open Jan 26 to 30 slots are not touched.

## Judging (72 h, installs first; the planner does this)
App Store downloads from Instagram against 1.6 a day; profile visits against 13 a day + 3.6 per 1,000 reached; reach share in US, CA, UK, AU against 17.9%; skip rate 23% or lower; shares per reach 0.3% or higher. If M1 fails on skip rate, recut the openings of M2 to M4 once before they post.

## Review bar
9.0, the hand-built bar. Independent reviewers, written gaps, no visible fault, repeat until 9.0. M1 has no posted reel of its type, so its blind check is against the best table-told story. Don't post below the bar to save a slot.

The M3 script follows in the next message.