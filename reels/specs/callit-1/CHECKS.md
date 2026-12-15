# CALL IT pilot 1: engine checks

Engine: pool-dev 8e65d72 (`REPO=/home/claude/pool-dev`). Scripts: `reels/work/callit-1/design/` (uncommitted).
Layout (table metres, engine frame): cue (0.3487, 0.9868), 1 (1.0348, 0.2648), 2 (0.6905, 0.7467), 3 (0.5772, 0.6345),
8 (0.8016, 0.4273). Every option goes to the right side pocket (pocket 4). 8-ball, you on solids (1, 2, 3 left), Pro on the 8.

Question: "Which ball?" (draft 2 letters) A = the 2 (31 deg cut), B = the 3 (5.5 deg cut, the easy-looking one: the trap),
C = the 1 (31 deg cut, the answer). The 8 sits 1.78 ball radii off the 3's line to the pocket: it overlaps the 3's path by
0.22 R (about 6 mm). Draft 1 had the 3 as A and the 1 as B; past CALL IT answers were nearly all B, so the answer is C now.

## Search

`search5.mjs` (side pockets only, so every ball and pocket the question needs sits in world y 600-1470 at wide):
the trap = the smallest cut, its line shut by the 8 at 1.75-1.95 R; the others ranked under 40 Pro / 40 Regular noisy tries.
Lower-half layouts with the bottom corners were dropped: those pockets sit at world y 1613, under the IG caption zone at f0.

## Counts (`verify5.mjs` grid and player line; `potted.mjs` any pot at a line; n = 500 per tier, seed 42)

"Player line" = the middle of the widest run of the ball's aim window with the 8 taken off the table.
Grid = aim +-1.5 deg in 0.01 deg steps x power 0.35/0.55/0.75/0.95 x side -0.15/0/0.15 x roll -0.3/0/0.3 (10,836 shots).

| Option | Grid clean pots | Best grid line, Pro | Line | Pro | Regular |
|---|---|---|---|---|---|
| B: 3 (trap) | 7 / 10,836 | 6 % (power 0.95) | -58.334 deg, power 0.3, centre (player line) | 0 / 500 potted (500 touch the 8) | 0 / 500 potted (500 touch the 8) |
| B: 3 (trap) | | | -58.349 deg, power 0.3, centre (the T take) | 0 / 500 potted (500 touch the 8) | 0 / 500 potted (500 touch the 8) |
| C: 1 (answer) | 3,095 / 10,836 | 100 % | -44.933 deg, power 0.82, draw 0.5 (the A take) | 499 / 500 clean | 407 / 500 clean (430 potted) |
| C: 1 (answer) | | | -44.848 deg, power 0.74, draw 0.4 (player line) | 500 / 500 clean | 440 / 500 clean (25 scratch) |
| C: 1 (answer) | | | -44.858 deg, power 0.25, centre (draft 1 stroke) | 500 / 500 clean | 460 / 500 clean |
| A: 2 | 607 / 10,836 | 75 % | -31.018 deg, power 0.4, roll 0.2 | 237 / 500 (259 touch the 8) | 134 / 500 |
| A: 2 | | | -30.913 deg, power 0.25, centre | 190 / 500 (252 touch the 8) | 84 / 500 |

Claims, all for the Pro and Regular tiers of `src/ai/shot-ai.ts` noise:
- "B clips the 8." (trap face): every one of the 1,000 noisy tries at the player line touches the 8, and so does the filmed T stroke.
  The 8 does not shut the 3 completely: 7 grid shots of 10,836 pot it clean, the best of them 6 % under Pro noise (power 0.95).
  So the reel says "clips", not "blocked".
- "Pro: 0 of 500 potted" (count line): Pro tries at the 3's player line, 0 pots in any pocket (Regular: 0 of 500 too).
- "C. The 1. / The surest pot." (answer face): the 1 pots 499-500 of 500 under Pro and 407-460 of 500 under Regular,
  against 0 for the 3 and 134-237 for the 2.
Without the 8 the T shot pots the 3 at 2.19 s (`shots5.mjs`).

Moving the 8 (review item 5, `move8.mjs`): 0.3 R toward the 3's line (8 at 0.7949, 0.4221) does not shut the 3 (9 clean grid
shots, the best line 15 % under Pro, passing the 8's other side) and lifts the 2 to Pro 289 / 300, as sure as the answer.
The layout stays; the claim is worded to the counts.

## Takes (`reels/work/callit-1/takes`)

| Take | Spec | Shot | Events | Engine check |
|---|---|---|---|---|
| A | `takes/A.spec.json`, pre 4.7 s, pull 0.6 s, guide off | -44.933 deg, power 0.82, tip (0, -0.5) | strike take f159, 1 in pocket 4 at +1.11 s, cue ball rests at (1.719, 0.384), take f310 | 1 mm |
| T | `takes/T.spec.json`, pre 3.6 s, pull 0.5 s, guide off | -58.349 deg, power 0.3, centre | strike 4.07 s, 3 hits the 8 at +0.87 s, no pot; "Pro is thinking" at 8.60 s (after the end cut) | 0.7 mm |

Guide off: with the app guide on, the object-ball line draws the 3 into the 8 (a spoiler). The aim line to the ghost ball stays.
A aims (draft 2): 12 f live hovers of 0.95 deg on A (the 2), B (the 3), C (the 1) at take 0.9-1.3, 1.9-2.3, 2.7-3.1 s
(reel f12-24, f42-54, f66-78), moving between them; then on past the 1 and back, landing on the stroke line at the pull (take 4.7 s).
A trim (`note_trim` in `A.json`; untrimmed `A.full.mp4/.json/.paths.json`): take frames 312+ (the app's next-turn cue and aim line)
replaced by 45 copies of frame 311, all balls at rest, re-encoded at crf 6.
A firm draw stroke: the cue ball draws back off the 1 and stays in the lower half of the table (cue path max x 1.72 m, world y 562),
so a second follow after the pot keeps it below the slab to its rest. Tail ramp 1.7x from 8 take frames after the pot.
`kit lag`: both takes strike +1, bb/rail/pocket +3, fit rms ~1 px. `kit check-take`: no duplicate frames, judder 0.

## Commands

    REPO=/home/claude/pool-dev node reels/work/callit-1/design/verify5.mjs '<layout json>' 500
    REPO=/home/claude/pool-dev node reels/work/callit-1/design/potted.mjs '<balls json>' <ball> <pocket> <aim> <power> <side> <roll> 500
    REPO=/home/claude/pool-dev node reels/tools/capture.mjs reels/specs/callit-1/takes/A.spec.json reels/work/callit-1/takes/A
    REPO=/home/claude/pool-dev node reels/tools/sweep.mjs paths reels/specs/callit-1/takes/A.spec.json --json reels/work/callit-1/takes/A.paths.json --take reels/work/callit-1/takes/A.json
    python3 -m reels.kit lag reels/work/callit-1/takes/A ; python3 -m reels.kit check-take reels/work/callit-1/takes/A
    python3 -m reels.kit beats /home/claude/reels3/music/owned/quiz-tick_4.mp3
