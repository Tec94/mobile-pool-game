# Story reels: package review (covers, captions, first comments)

Batch: `trypost/analytics/batches/runout-story-2026-12-18` (under `code/projects/`, not the path in the brief). Videos not re-reviewed; all 8 mp4s are byte-identical to `reels/work/story-*/out`. Cover text extents measured from the yellow pixels.

| Reel | Script | Truth | Editing | Result | Cover text x / cap height |
|---|---|---|---|---|---|
| the-machine | 9.6 | 9.5 | 9.2 | FAIL | 72-1004 / 44 px |
| hasnt-played | 9.5 | 9.5 | 9.5 | PASS | 126-956 / 48 px |
| on-the-eight | 9.5 | 9.5 | 9.3 | FAIL | 92-988 / 60 px |
| never-missed | 9.6 | 9.5 | 9.1 | FAIL | 106-972 / 68 px |
| dad-412 | 9.5 | 9.5 | 9.3 | FAIL | 100-978 / 48 px |
| the-line | 9.6 | 9.5 | 9.3 | FAIL | 92-986 / 56 px |
| winner-stays-on | 9.3 | 9.2 | 9.5 | FAIL | 120-956 / 60 px |
| slop | 9.5 | 9.5 | 9.5 | PASS | 124-958 / 56 px |

Clean on all 8: covers 1080x1920, flat drawn art (nothing AI-looking), no cover spoils its payoff, text at y 926-994 (clear of the top 200 px and bottom 20%); captions end on the reel's spoken question, 4-5 hashtags, no price or CTA; first comment `runout.win/play/?ref=comment-<stem>` matches `ref` and the stem on every entry, same form as the trial batches.

## Fixes
1. **Cover text under the right column (the-machine, on-the-eight, never-missed, dad-412, the-line).** One line at y 930-990 runs 32-64 px past x 940. Wrap to two centred lines inside x 140-900, cap height >= 64 px: `YOU CAN'T BEAT / THIS MACHINE`, `YOU'RE ON / THE EIGHT`, `YOU NEVER / MISS`, `DAD NEVER / LET YOU WIN`, `YOU SEE / EVERY SHOT`. The-machine most: 44 px caps are the smallest of the set at grid size. hasnt-played, winner-stays-on and slop end at 956-958 and pass; wrap them too if the builder change is global.
2. **never-missed cover is the on-the-eight cover.** Same OTS drawing, and they post back to back (12-20 15:00, 12-21 00:00), so the grid shows the same tile twice. The spec's `cover.src: stills/s24.png` was not used. Use `stills/s15.png` (the kid in the blue cap; spoils nothing), or s24 as specced.
3. **winner-stays-on caption, line 2: "Rule 7 of the bar."** The reel never numbers a rule. Replace with a line from the VO: `He hasn't walked out that door since 1988.`

## Notes, no change needed
- slop's caption gives away the wrong pocket; the payoff (he drops the 8 in the corner he called) is kept.
- never-missed in the batch is the `music.in: 0` render b5 asked for and had not seen: bed back at -26 to -33 dBFS in the four gaps, s07 caption below the figure. It passes.
- Not checked: `at_utc` slots (12-19 to 12-23), `test_reel` (true only on the-machine), how the cover crops in the 3:4 profile grid.

## Round 2 (batch rebuilt 00:35): all 8 PASS
Checked: each cover jpg (1080x1920, text extents), posts.json, mp4 hashes. Titles now sit in two rows at y 845-1080, x 203-877 at the widest (on-the-eight), inside the 190-890 band and clear of every IG zone.

| Reel | Script | Truth | Editing | Result |
|---|---|---|---|---|
| the-machine | 9.6 | 9.5 | 9.5 | PASS |
| on-the-eight | 9.5 | 9.5 | 9.5 | PASS |
| never-missed | 9.6 | 9.5 | 9.5 | PASS |
| dad-412 | 9.5 | 9.5 | 9.5 | PASS |
| the-line | 9.6 | 9.5 | 9.5 | PASS |
| winner-stays-on | 9.5 | 9.5 | 9.5 | PASS |

- never-missed: cover is s24 (hero, the kid in the blue cap, the rack), no longer a twin of on-the-eight; it shows the kid but not the miss.
- winner-stays-on: line 2 is the VO's 1988 line; 4 hashtags, question intact.
- No regression: hasnt-played and slop wrap cleanly (x 336-744, 376-706); the 8 mp4s are unchanged and match the work renders; refs still `comment-<stem>`.
- Not blocking: the-machine's rows are 56 px caps (asked 64, was 44), the smallest of the set but readable at grid size. On on-the-eight the top row covers the back of the hero's head; the 8 ball stays visible.
