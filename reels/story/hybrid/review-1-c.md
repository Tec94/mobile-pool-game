# Hybrid story reels, review 1, reviewer C (12-20)

Reels: `story-one-shot-back` (arm A, 55.3 s) and `story-nobody-saw` (arm C, 44.0 s). Gate = every score >= 9.0.
**Neither reel passes: one-shot-back editing 8.9, nobody-saw props 8.9.** Both miss by one item that is a spec or scene-file change; no VO retake.

Method: 1 fps sheets of both reels, 4 fps for 0-6.5 s, 5 fps over every game scene, both pots and the end cards, frames 0 / 4 / 15, frame-difference per frame for 0-3 s, every still at 600 px wide for prop measures, whisper small.en on the mix (plus one isolated snippet), ebur128, silencedetect. Frame coords are fractions of 1080x1920.
Audio: one-shot-back -14.0 LUFS, peak -1.5 dBFS, LRA 3.0. nobody-saw -14.1 LUFS, peak -1.3 dBFS, LRA 2.9. No silence over 0.6 s in either; the bed runs through both tails.
VO: both say the script, every line. Whisper's "to the the one" at 40.3 s is a segment-join stutter (snippet 39.5-42.7 s: "Send this to the one who'd keep quiet.").

| reel | script | truth | editing | arm | props |
|---|---|---|---|---|---|
| one-shot-back (A) | 9.3 | 9.2 | 8.9 | 9.2 | 9.2 |
| nobody-saw (C) | 9.3 | 9.1 | 9.1 | 9.4 | 8.9 |

## story-one-shot-back (55.3 s, arm A)

Arm 9.2
- Frame 0 is the real table (zoom 1.33, the 8 one diamond from the ringed bottom-left pocket at (0.11, 0.78)). The picture changes in every frame of 0-3.5 s (frame difference never 0); the line's tail sweeps the pocket mouth. Hook card is not on frame 0, is full by f4 (0.13 s), leaves ~2.5 s. Second person. VO starts 0.10 s.
- Drawn scenes start at 6.01 s (s03), not ~3 s: s02 (3.52-6.01 s) is a second game clip, the scratch. It does not break the arm. The brief's reason for "second 3" is the real table up front, and this keeps it longer; there is still a cut and a new layout at 3.5 s. No fix asked. Two things to carry to the read-out: (a) the arm-A pair is not matched (you-at-twenty goes drawn at 3.4 s), so a skip difference between them may be this; (b) the app top bar ("On the 8") first shows at 3.5 s, as in batch 1.
- The app power strip shows at y 0.86-0.93 in the open, s12, s14, s17, s19. Under the IG caption. Accepted.

Editing 8.9
1. The miss does not read as a miss. s14 (33.36-35.0 s): the 8 reaches the jaw at ~34.7 s and sits on the lip, touching the red ring, for 0.3 s before the cut to the laugh. At phone size the 8 on the ring looks potted while the VO says "rattles out". The reel's turn is this miss against the make at 43.4 s. s14 `rate 1.25` -> `1.45` (the 8 hangs from ~34.45 s, 0.55 s on screen). sfx then: `l12+0.08` cue-2, `l12+0.70` clack-2, `l12+0.89`, `l12+0.97`, `l12+1.14` rail. Check on the frames that the cue ball has not rolled over the 8.
2. All three ladder shots end on the IG top-UI line, beside the app bar: the scratch drops top-left at (0.10, 0.11) at 5.8 s, the hanging ball sits at (0.95, 0.115) for 8.3-10.9 s, the overcut passes the top-left pocket at (0.10, 0.12) at ~14.6 s. s02, s05, s07: `focus [0, 0.15]` -> `[0, 0.0]` puts those pockets at y ~0.15 (by `warp()`, not rendered). It shows the whole app bar at y 0-0.08, which IG's own header covers.
3. Minor: s03 starts 0.18 s after the cue ball drops (5.83 -> 6.01 s). `s03 at: "l2.w8"` -> `"l2.w9"` if the scratch feels clipped.
4. Minor: the hook card sits on the aim line (the line crosses "shot back?"). Leave.
5. Passes as built: the 8 drops at 43.4 s on "drops", `HIS WINS 1` at 43.68 s after it; counter 1 -> 0 at 38.7 s as the rewind starts; pocket of the payoff at (0.13, 0.73); closing card 52.2-55.3 s at y 0.33-0.37; tail 1.5 s with the bed under it.

Truth 9.2
1. Minor, s13 (30.6-33.4 s): "a glass breaks behind the bar" shows a pint tipping off the front edge with the shards already on the floor under it, and no break sound (known). Leave, or drop the shards from s13 so the fall is still open when you catch it in s18.
2. Right: the scratch on the 8 (8 in the right side at 4.0 s, cue ball two rails into the top-left corner at 5.8 s, top bar "On the 8"); the hanging ball stays up after a rail-first hit; the miss and the make are the same layout; the rewind runs the same take back.

Props 9.2
- Chalk (s04, s09, s16, s22): 77 px beside a cue ball of r 100 px (0.77 r), a fingertip and a half wide in the hand. Right.
- Cues: s11 planted cue tip 12.5 px, top at his lower chest; s15, s20 the same cue; s21 wide 4.4 head units, Buddy's case 4.1.
- Knock, not a gate item: in s11, s15, s20 only the Cream shaft is lit. The Wood forearm (from 0.66 of the length) falls in the floor shadow or behind his arm, so the cue reads as a thin white rod. `one-shot-back.py` s20 (line 139): hold it lower on the shaft so the Wood band shows above his fist.
- Wall rack in s21: old cue drawing (accepted).

Script 9.3: no change. Hook voice ends 2.44 s by words.json. Length 55.3 s is 0.3 s over the brief's 40-55.

## story-nobody-saw (44.0 s, arm C)

Arm 9.4
- Frame 0 is the real table (the 8 and the cue ball level, left side pocket ringed), the line moves from frame 0 (every fourth frame repeats: `rate 0.75`), hook full by f4, VO 0.16 s, first drawing 2.72 s.
- Dilemma: question card 38.4 s at y 0.33 as the VO asks it (38.40-39.68), CALL IT 38.8 s, KEEP QUIET 39.0 s (y 0.41-0.50, x 0.07-0.85), send line text and VO 39.7-42.5 s at y 0.55-0.59. All clear of the IG zones. Two options, 2 words each.
- Caption carries the play link and ends on the question (brief).

Props 8.9
1. The chalked tip is a blue bulb. s02, s03, s15 (9.5 s of the reel, and its only close prop): shaft 105 px beside the r 230 ball is right (0.455 r), but the tip is a 19 px Ink band with a round-ended chalk-blue cap about 84 px wide and 100 px long on it. It reads as a blue marble or a marker pen, and in s02 it runs ~40 px inside the ball's outline. Rule 11.5: the tip is Ink, 0.008 of the length (71 px here), flat end, chalk blue on it. `nobody-saw.py` line 67: replace `cap(add(tip, DIR, 3), add(tip, DIR, 22), 0.455 * R_TIP * 0.8, CHALK)` with a flat-ended (butt, not round) chalk-blue band the full tip width, `0.455 * R_TIP` = 105 px wide, from `tip` to `add(tip, DIR, 21)`, so the Ink tip keeps its flat end and only its face is blue. With `back=0` the face then touches the ball and does not overlap it.
2. Minor, s08: the phone is 112 x 198 px beside a head of ~216 px (0.52 u wide; a phone is ~0.3 u). It is the scene's action prop (rule 9.5), so leave, or 80 x 150.
3. Right as drawn: s07 planted cue, tip 12.5 px, 4.1 heads to the floor line; cue cases in s05, s06, s11, s12; the pint in s13. No chalk cube in this reel. Wall rack in s05, s11, s16 (accepted).

Truth 9.1
1. Minor, s03: the ball has rolled ~49 px, which is 0.21 r, a third of a dime (17.9 mm = 0.63 r = 144 px), while the smudge has turned about 70 degrees. `tip_set` call for s03: cue ball +144 px along the stroke, not +49; the ghost ring then shows a full dime.
2. Minor, s12 (28.2-30.9 s): the captain stands shoulder to shoulder with the hero under the window while the VO says he "doesn't speak to you in the parking lot". Move the captain ~160 px right, toward the car, so there is rain between them.
3. Right: tip touching the cue ball outside a stroke is a foul, ball in hand; the 3 then the 8 is a real two-shot chain from one layout (3 down 23.5 s, 8 down 25.6 s in the left side at (0.07, 0.47)); "He sets the cue ball down" is the cut to the placed ball (noted in the spec).

Editing 9.1
1. The 3 drops at (0.94, 0.79), on the action column and the caption line (23.5 s). s09: `zoom 1.5, focus [0.65, 1.0]` puts it at ~(0.78, 0.75) by `warp()`; it shows the app's power strip at x 0.82-1.0. Owner call; the beat is "One ball.", not the payoff.
2. Cue ball jumps ~30 px on the s09 -> s10 cut (24.72 s): it is still rolling at (0.68, 0.71) and s10 opens with it at rest. s09 `"rate": 1.15` so the take reaches its end; s09 sfx become `l8+1.09`, `l8+1.20`, `l8+1.35`, `l8+1.63`.
3. The counter plate (YEARS WITHOUT THE TITLE 12) stays on over the dilemma card, a fourth text block. s16: `"hud": false`.
4. Minor: the hook card colours its last word ("it."), the script asked for "Nobody". Kit rule (`card()`), no spec key.
5. Passes as built: counter 11 at 17.2 s, 12 at 27.7 s on "twelve"; music out for "Foul." and "I saw it"; last still 5.6 s under the card (QA 6 WARN) reads as a card, not a hold.

Script 9.3: no change. Hook voice ends 2.72 s (QA 5 WARN); the next scene cuts on it.

## Not verified
No fix above was rendered. The focus and zoom values come from `warp()` in `reels/kit/story.py`; the s14 and s09 rates and their sfx offsets are scaled from the current ones, not read from frames. Sound was measured, not listened to. `stills/_ai/` in both work folders was not opened. First comments and post settings are outside the files.

## Round 2: fix-check (12-20, re-renders of 06:56)

Fix-check only: the spec notes, the changed stills at 600 px, 4-6 fps over the changed scenes, a 3 s overview of both reels, ebur128. Not a fresh review.
**Both reels pass: every score >= 9.0.** Lengths unchanged (55.3 s, 44.0 s). Audio unchanged: -14.0 LUFS / -1.5 dBFS and -14.1 LUFS / -1.3 dBFS. Kit QA: one-shot-back 0 FAIL 0 WARN; nobody-saw 0 FAIL, WARN 5 and 6 as before.

| reel | script | truth | editing | arm | props |
|---|---|---|---|---|---|
| one-shot-back (A) | 9.3 | 9.2 | 9.1 (was 8.9) | 9.2 | 9.2 |
| nobody-saw (C) | 9.3 | 9.2 (was 9.1) | 9.2 (was 9.1) | 9.4 | 9.2 (was 8.9) |

### one-shot-back
- Editing 1, landed. s14 at 1.45x: the 8 is on the lip from ~34.4 s to the cut at 35.0 s (0.55-0.6 s), clear of the red ring at full size, the cue ball stops short of it. It reads as a miss. sfx moved with it; a sixth entry (`l12+1.48` rail) was added, on the 8 still settling in the jaw. Not listened to.
- Editing 2, landed. s02, s05, s07 at `focus [0, 0]`: the scratch, the hanging ball and the overcut now end at y ~0.155. The whole app bar shows at y 0-0.09 with "You" and "Benji" on it, under IG's header (known and accepted).
- Editing 3, landed. s03 on `l2.w9`: the cue ball is in the pocket for ~0.4 s before the cut.
- Not changed, not gate: s13 shards, the white-rod cue in the Buddy mids, the hook card on the aim line.
- No regression seen: cold open, counters (1, 0 at 38.7 s, HIS WINS at 43.7 s), the make at 43.4 s, closing card.

### nobody-saw
- Props 1, landed. The tip is the Ink band with a flat chalk-blue face the full tip width (105 px), about 0.7 of a width long in all. In s02 the face meets the ball and no longer runs inside it. It reads as a chalked tip in s02, s03 and s15.
- Truth 1, landed. s03: the ball is a full dime on (144 px), the ghost ring shows the roll.
- Truth 2, landed. s12: the captain is ~180 px to the right, half behind the car, rain between him and the hero.
- Editing 3, landed. s16 `hud: false`: the card is the question, two options and the send line only.
- Editing 2, landed by another route (the known deviation). s09 is `H3-three-ramp.mp4`: 1x through the strike and the pot (3 down 23.5 s), then ~5x from ~24.0 s to rest at 24.7 s. s10 now keeps s09's framing (`focus [0, 1.0]`), so the cut is a match cut: the cue ball is at (0.66, 0.41) on both sides, no jump. The 8 drops at (0.07, 0.34).
  The fast-forward does not read badly. It is ~0.7 s under "One ball.", one ball on an empty table, and it ends at rest on the cut. What shows, on a second look, is the start: the ball drifts off the rail at 1x and then speeds up with nothing hitting it. Not a gate item. If the clip is rebuilt, ease the ramp over ~0.3 s or start it on the rail contact (~23.7 s) so the speed change has a cause.
- Not changed (owner call): the 3 still drops at (0.94, 0.79), on the action column. The hook card still colours "it." (kit). The phone in s08.
- No regression seen: cold open, counter 11 / 12, music outs, dilemma timing (38.4 / 38.8 / 39.0 / 39.7 s).

### Remaining fixes under 9.0
None.

### Not verified
Sound was measured, not listened to (the added rail hit, the ramp's sfx). The ramp was judged from 5 fps frames, not played at speed.
