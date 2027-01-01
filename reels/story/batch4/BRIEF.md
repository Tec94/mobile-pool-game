# Batch 4: 20 reels, 2027-01-05 to 2027-01-25

Jack, 2026-12-24: "pull current instagram stats and analyze it to create next batch of reels, do around 20."
Owner of the plan, rules and reads: thread "Track reel results and plan batches". The build thread builds, reviews and books. Scripts: `scripts.md`. Shots: `shots.json`, proven by `node --no-warnings check.mjs`.

## The ask, reframed and sharpened

- **Outcome:** more iPhone installs from US, UK and Canadian pool players. The chain is reach, profile visits, bio taps, App Store. Measured: visits per day = 13 + 3.56 per 1,000 accounts reached, and only 17.9% of reached accounts are in the US, Canada, UK or Australia.
- **So each reel must do two things:** get past Instagram's first test audience (few early skips), and give an English-speaking pool player a reason to send it to someone.
- **Outside view, opened and read:** Instagram names watch time, likes per reach and sends per reach as its top ranking signals, with sends weighing more for people who don't follow you ([Social Media Today](https://www.socialmediatoday.com/news/instagram-shares-algorithm-insights-2025/738034/)). Meta's own description of reel ranking lists "skipped within two seconds", "watch less than 3 s", and the time viewers *from your country* spent on the reel ([Meta](https://transparency.meta.com/en-us/features/explaining-ranking/ig-reels-chaining/)). Testing practice: most slots on proven formats, a minority on new ones, one change at a time ([Superscale](https://superscale.com/resources/mobile-game-ad-creative-testing)).
- **Not in scope:** bio, pinned posts, paid boost, new Instagram features, any change to reels already booked.

## What the numbers say (125 reels, Nov 24 to Dec 24)

| Format | Reels | Median views | Best | Median skip | Likes per 1k views |
|---|---|---|---|---|---|
| Story | 11 | 2,064 | 12,344 | 26.1% | 30.1 |
| "Which pocket" quiz | 11 | 1,780 | 72,280 | 26.5% | 5.9 |
| How-to | 3 | 1,552 | | | most saves and shares |
| What spin | 15 | 1,509 | 8,982 | 38.4% | |
| Foul or not / Pro or rookie / How many rails | | 1,322 to 1,499 | | 40 to 46% | |

1. **Skip decides reach.** Under 23% skip: median 4,068 views, 6 of 9 passed 2,500. 23 to 27%: 6 of 11. 27 to 31%: 1 of 14. Over 37%: 0 of 47.
2. **The opening decides skip.** 21 to 23% reels open on the full live game screen, big hook, and the aim line already swinging between the options. The same quiz with a still aim line got 26 to 30%. A text card first: 38 to 45%.
3. **Stories get liked, quizzes travel.** The lowest skip measured is a story that opens on the table: "You fouled on the eight. Nobody saw it.", 19.1%.
4. **Sends and saves come only from reels with something to argue about or use.** So every reel here names who you would send it to.

## Slate

Slot = 01:00Z on that date = 7 PM Central the evening before. One a day. Jan 6 belongs to "Cut it or bank it?" (already scheduled).

| Slot | Reel | Type | Shot or script | Hook on frame 0 |
|---|---|---|---|---|
| Jan 5 | quiz-w-goes-too | Quiz | shots.json | Which pocket? A, B or C |
| Jan 7 | story-and-losing | Table story | T1 | One ball left. And you're losing. |
| Jan 8 | quiz-eleven-first | Quiz | shots.json | One of these is a foul. Which pocket? |
| Jan 9 | rule-8-on-break | House rule | H1 | 8 on the break. Did you win? |
| Jan 10 | drop-rattle | Does it drop | shots.json | Does it drop? |
| Jan 11 | story-back-in-five | Drawn story | S1 | Nobody's allowed to break this rack. |
| Jan 12 | quiz-hanger | Quiz | shots.json | Which pocket? A, B or C |
| Jan 13 | story-if-it-drops | Table story | T2 | If this drops, she stays. |
| Jan 14 | gate-shot-2 | Gate shot | career set gates-3 | same hook pattern as gate-shot |
| **Jan 15** | quiz-eight-game | Quiz | shots.json | 8 for the game. Which pocket? |
| **Jan 16** | story-slow-eight | Table story | T3 | This eight is still rolling. |
| **Jan 17** | rule-scratch-on-8 | House rule | H2 | You miss the 8 and scratch. Is it over? |
| **Jan 18** | story-beat-her-dad | Drawn story | S2 | Want to marry her? Beat her dad first. |
| Jan 19 + | quiz-eleven-back | Quiz | shots.json | One of these is a foul. Which pocket? |
| Jan 20 + | story-one-shot-year | Table story | T4 | You practiced one shot for a whole year. |
| Jan 21 + | drop-long-way | Does it drop | shots.json | Does it drop? |
| Jan 22 | story-last-ball | Drawn story | S3 | This is the last ball on this table. |
| Jan 23 + | quiz-hanger-2 | Quiz | shots.json | Which pocket? A, B or C |
| Jan 24 + | drop-count | Does it drop | shots.json | How many drop? |
| Jan 25 + | rule-one-solid | House rule | H3 | You make a solid on the break. Are you solids? |

Bold = profile-line test, without the line. `+` = with the line (see below). 13 of 20 repeat what works (6 quizzes, 4 table stories, 3 drawn stories), 7 test something new.

## Build order, and what waits

1. **Start now, no verdict needed (16):** the 6 quizzes, 3 "does it drop", rule-8-on-break, rule-scratch-on-8, rule-one-solid, and the 4 table stories. Within that, slot order. Prepare drop-count and rule-one-solid but finish them only after point 4's read.
2. **Wait for the Dec 27 read of the story-opening test (3):** S1, S2, S3. Prepare drawings and voice now; the first 3 seconds follow the verdict, which I send. Default if the test is unclear: open on the table, as in nobody-saw.
3. **Wait for gate-shot's own result (1):** gate-shot posts Dec 28. gate-shot-2 is built only if gate-shot ends at 23% skip or less on Dec 30. Otherwise Jan 14 gets a spare quiz from `search.mjs`.
4. **House rules and "does it drop" are new.** Finish the first two of each. Finish the third (rule-one-solid, drop-count) only if the first of its type passes (below), which I read on Jan 13. Fallback: a spare quiz from `search.mjs`.
5. **Lines go on last, as a separate export step.** Keep every reel buildable both ways from one spec. The closing line has its verdict about Jan 7: Jan 5, 7 and 8 go without it (the verdict comes after Jan 7 posts), Jan 9 and later take the winner. **Never say or show "free" (Jack, Dec 25).** The line is "Play it on iPhone. Link in bio.", and the caption's last line is "Runout: play it on iPhone. Link in bio." No price either. The profile line's wording is below, under E-04.

Finish Jan 5 to 14 first and book it, then Jan 15 to 25. A reel that is late moves its slot to the next ready one of the same side; never move one across Jan 15, 19 without asking me. No filler.

## Rules for each type

**All reels**
- Frame 0: the full live game screen with its controls visible, the complete hook in large text over it, and something already moving. No text card, no title card, no series number.
- 30 fps, 1080x1920, one MP4 under 100 MB, JPEG cover, 90 s at most.
- US bar and league wording. Dollars and US places only. Jack's voice clone for narration, owned music, no AI images. AI label ON when the reel uses the cloned voice or ElevenLabs music (Jack, Jan 1).
- First comment = the closing question. No link anywhere on reels without the closing line.
- No two reels share a first shot, and none repeats a posted puzzle.
- Leave about 1.5 s with a clean lower third at the payoff, so a line can go on without covering a ball or pocket.
- The game picture is the real app doing the real stroke. Never fake a pot.

**Quizzes (6), 20 to 26 s.** Same edit as quiz-pocket-2 (`reels/specs/quiz-pocket-2`), with one change: the aim line swings through A, B and C from the first frame, not after a hold. Letters per pocket are in `shots.json`; the answer letter changes from reel to reel on purpose. Name A, B, C, then 3-2-1, strike at 8.5 to 11.5 s (10.3 s is the reference). Show the answer first (the strike), then the trap failing, as in quiz-pocket-2. Ring the ball to pot. In the two hanger quizzes the 11 must be seen resting on the lip, not in the hole: check it at 360 px, and move it out along the pocket line and re-prove if it isn't clear. Caption: "No side spin. Soft to medium. How would you play it?"

**Does it drop (3), 12 to 18 s, new.** Frame 0: the ball is already rolling. Freeze where a good player could not be sure (before the jaws for drop-rattle, after the first long rail for drop-long-way, just after the first pot for drop-count). YES / NO on screen, or 1 / 2 / 3 for drop-count. 3-2-1. Play on in real time, and hold the result for a second. Answers across the three: no, yes, two. Miniclip's account posts outcome questions daily; that shows the genre exists, not that it works. Don't copy its look, name or wording.

**House rules (3), 20 to 25 s, new.** The shot plays from frame 0, the question lands with it, 3-2-1, then both answers, and the viewer's bar settles it. H1's break: the House break leaves at 9.3 to 10.3 m/s, not at power 1 (3.9 m/s), so give the stroke a `speed`. Use the sweep in `reels/story/b3/engine-proof.md` (cue ball at 2.4, 6.4 in its units, 41 racks) and take a different one of its 15 hits than put-up-earl, mirrored if the picture is close.

**Table stories (4), 26 to 32 s.** Live table all the way, no drawn scenes, the look of nobody-saw's opening. The picture must show what the voice says at each line.

**Drawn stories (3), 45 to 55 s.** As batch 3. Check frames for visible faults as a separate pass from the score.

**gate-shot-2.** Career set `gates-3` in `src/scenarios/sets.ts` (reference stroke there): new layout, same edit as `reels/specs/gate-shot`. Prove with `sweep.mjs`.

## Review bar

Jack picks on a card. Until he answers, build to the recommended one: **same as the last nine**: no blocker, no known visible fault, automatic checks clean, and the blind mean of one fresh reviewer above the best posted reel of its type in the same sitting (never-missed for stories, the CALL IT re-edit for quizzes, "does it drop" and house rules, gate-shot for gate-shot-2). A changed file needs a new check. The build thread states its criteria and keeps the scores per reel.

## Pass lines (I read these)

- Per reel at 48 h: skip 23% or less is a hit, 27% or more a miss.
- "Does it drop" and house rules continue if the first one has skip at 27% or less, or at least 5 real comments.
- Batch: median views above 2,000 (now 1,435 in 24 h), at least 4 of 20 past 4,000, and US + Canada + UK + Australia above 17.9% of reached accounts.
- Installs: App Store downloads from Instagram, read weekly. One reel cannot be judged on installs.

## Profile-line test (E-04, Jan 15 to 30)

One on-screen line that ties the shot to the game: does it bring more people to the profile? Blocks: 15-18 without, 19-27 with except Jan 22, 28-30 without. Jan 22 (story-last-ball) has no room for the line, so it goes without it and is not counted; Jan 27 takes its place. 1.5 times the expected visits keeps it, under 1.2 drops it. Each block has a quiz, a table story or "drop", and a drawn story or house rule, so the sides match. **Jan 26 to 30 is open on purpose (5 slots):** chosen from what the first reels show. Reels in those slots: Jan 26 and 27 with, the rest without.

**The line (final, Dec 28):** two lines on screen, "This is my pool game, Runout." / "It's on my profile." Text only: no voice, no caption change, no "free", no price.

- On these reels only: Jan 19, 20, 21, 23, 24, 25, 26 and 27. Jan 21 (drop-long-way) included, Jan 22 (story-last-ball) not.
- 2.0 s, right after the payoff (the ball drops, or the answer is shown), over the live table or its replay, in the reel's own caption style. In a drawn story, over the last shot of the real table, not over a drawing.
- Never in the first 5 s, never over a moving ball or a label, and at least 2 s before the closing line if that wins on Jan 7.
- Do not make a reel longer for it. If there is no free 2 s after the payoff, tell me which reel.
- Add it after the Jan 7 verdict, in the same export as the closing line, so each booked file changes once.

## Booking

- TryPost, account alla_boutpool, post type Instagram Reel, one MP4. Put the first comment in the post. No story, no Facebook or TikTok copy.
- Since Dec 25 reels are handed to the cloud publisher when booked, so the PC must be on when booking but not at posting time. After booking, check `select post_id, state, locked, error from x_cloud_posts`: `held`, `t`, no error. Read only; never write to that table. If "Cloud publishing failed" shows, tell the thread "Post reels without the PC".
- Stop edits at least 10 minutes before a slot. Book at least 10 minutes ahead.
- Automatic reels had their first slot on Jan 5: this batch takes Jan 5 and Jan 7 to 25. Take automatic builds out of those days.
- Never touch reels booked up to Jan 4 or the Jan 6 one.

## Report back to me

When a wave is booked: slot, post id, score per reel, known faults, final hook text if it changed. Say so early if a type costs more than twice the time planned.
