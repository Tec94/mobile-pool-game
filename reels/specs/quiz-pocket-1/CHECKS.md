# quiz-pocket-1 v3: engine checks (v3: new trap stroke §4, §4b, §6-§9)

Engine: this repo, `src/` as at 1bd6a99 (unchanged), Node 26. Run from the repo root. Scripts: `reels/story/b3/design/`.
Noise: `src/ai/shot-ai.ts` tiers (Pro, Regular), n = 500, seed 42. Engine-only: nothing captured or rendered.

Layout: cue (0.863, 0.9893), 5 (1.067, 0.9047), 8 (1.0763, 1.0096). You on solids, the 5 is the last one.
World px at wide: cue (185, 1077), 5 (236, 955), 8 (173, 949). Pockets: 3 top-left (90, 235), 1 top-right (798, 235),
4 right side (819, 924), 5 left side (69, 924).

Trap mechanism (new, not callit-1's lane clip): the white's stun line. Pot the 5 in the easy corner (pocket 1) and the
white runs on into the 8, which sits 0.18 m from the left side pocket: the 8 drops, the game is lost.

## 1. Search
```
node reels/story/b3/design/search8.mjs 5 150
```
361 layouts tested in 150 s, 15 hits. Picked: `{"T":1,"A":3,"Q":5,"cuts":{"1":15.4,"3":34,"4":64.5,"5":102.2},"sT":[{"clean":0,"potIn":18,"in8":51},{"clean":0,"potIn":17,"in8":61},{"clean":0,"potIn":15,"in8":61}],"wA":0.99,...}`
(sT = pocket 1 scans at powers 0.35 / 0.5 / 0.65: 0 clean at every aim; wA = pocket 3 window, deg).
Chosen for the smallest trap cut (15.4 deg: the obvious one).

## 2. Options (scan +-4 deg, 0.01 deg steps; tries at the window middle or ghost line), power 0.5
```
node reels/story/b3/design/ev.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"ball":5,"pockets":[3,1,4],"n":500}'
```
```
{"pocket":3,"cut":34,"ghost":-32.959,"scanClean":"110/801","win":{"from":-33.519,"to":-32.489,"width":1.03,"mid":-33.004},"Pro":{"clean":500,"potAny":500,"scratch":0,"in8":0,"touch":{}},"Regular":{"clean":371,"potAny":383,"scratch":16,"in8":0,"touch":{}}}
{"pocket":1,"cut":15.4,"ghost":-17.282,"scanClean":"0/801","win":null,"Pro":{"clean":0,"potAny":12,"scratch":0,"in8":500,"touch":{}},"Regular":{"clean":3,"potAny":229,"scratch":0,"in8":479,"touch":{}}}
{"pocket":4,"cut":64.5,"ghost":-7.798,"scanClean":"0/801","win":null,"Pro":{"clean":0,"potAny":0,"scratch":69,"in8":27,"touch":{}},"Regular":{"clean":0,"potAny":0,"scratch":185,"in8":150,"touch":{}}}
```

## 3. Control: the 8 off the table (the T line is the middle of this window)
```
node reels/story/b3/design/ev.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047]},"ball":5,"pockets":[1],"n":500}'
```
```
{"pocket":1,"cut":15.4,"ghost":-17.282,"scanClean":"81/801","win":{"from":-16.982,"to":-16.182,"width":0.8,"mid":-16.582},"Pro":{"clean":500,"potAny":500,"scratch":0,"in8":0,"touch":{}},"Regular":{"clean":368,"potAny":380,"scratch":13,"in8":0,"touch":{}}}
```

## 4. Filmed lines, with WPA legality (`rr.mjs`: any ball's rail after contact)
T, the trap, **v3** (-17.275 deg, power 0.65, tip (0, 0.15) = a touch of follow; the pocket-1 ghost line is -17.282):
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"aim":-17.275,"power":0.65,"tip":[0,0.15],"ball":5,"pocket":1,"n":500}'
```
```
stroke {"first":5,"pots":[{"ball":8,"pocket":5},{"ball":5,"pocket":1}],"scratch":false,"railAfter":true,"ends":{"0":[1.952,0.68],"5":"in","8":"in"},"foul":false}
Pro {"called":0,"potAny":498,"firstBall":500,"firstOther":{},"scratch":0,"railAfter":500,"foul":0,"in8":500}
Regular {"called":0,"potAny":427,"firstBall":500,"firstOther":{},"scratch":0,"railAfter":480,"foul":0,"in8":496}
```
The 8 drops on 500 / 500 Pro tries: the game is lost (an 8 pocketed before the last solid). Control, the 8 off the table,
same line, power and tip:
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047]},"aim":-17.275,"power":0.65,"tip":[0,0.15],"ball":5,"pocket":1,"n":500}'
```
```
stroke {"first":5,"pots":[{"ball":5,"pocket":1}],"scratch":false,"railAfter":true,"ends":{"0":[1.998,0.733],"5":"in"},"foul":false}
Pro {"called":498,"potAny":498,...,"in8":0}   Regular {"called":396,"potAny":425,...}
```
A, the answer (-32.759 deg, power 0.65, centre: the window middle at 0.65, step 5), unchanged from v2:
```
node reels/story/b3/design/rr.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"aim":-32.759,"power":0.65,"ball":5,"pocket":3,"n":500}'
```
```
stroke {"first":5,"pots":[{"ball":5,"pocket":3}],"scratch":false,"railAfter":true,"ends":{"0":[1.792,0.664],"5":"in","8":[1.076,1.01]},"foul":false}
Pro {"called":497,"potAny":497,"firstBall":500,"firstOther":{},"scratch":0,"railAfter":500,"foul":0,"in8":0}
Regular {"called":282,"potAny":303,"firstBall":500,"firstOther":{},"scratch":50,"railAfter":498,"foul":50,"in8":0}
```

### 4b. How the v3 trap stroke was found (review 2 N2: the v2 T went still 37 f before END, both pots off the grid)
```
node reels/story/b3/design/q1t.mjs
```
Grid: aim -19.5..-13.5 (0.05), power 0.45-0.95 (0.05), tip b -0.3..0.3. Kept: first contact the 5, the 8 drops, no scratch,
balls moving >= 3.6 s after the 8 drops, any other pot before END within 1 f of the half-beat grid (9 f) after it. 4,796 hits;
838 with the white hitting the 8 and the aim within the C window (-17.3..-15.9). Of those, power 0.65 / follow 0.15 puts the 5
in C exactly one beat (18 f) after the 8, and holds over 0.35 deg:
```
node reels/story/b3/design/q1fine.mjs 0.65 0.15 -17.45 -17.1 0.05
```
```
-17.450 first 5 w08 0.115 p8 [ 5, 0.447 ] p5 [ 1, 0.586, 0.42 ] run 4.55
-17.400 first 5 w08 0.115 p8 [ 5, 0.442 ] p5 [ 1, 0.59, 0.3 ] run 4.57
-17.350 first 5 w08 0.114 p8 [ 5, 0.438 ] p5 [ 1, 0.593, 0.21 ] run 4.6
-17.300 first 5 w08 0.114 p8 [ 5, 0.433 ] p5 [ 1, 0.598, 0.06 ] run 4.63
-17.250 first 5 w08 0.113 p8 [ 5, 0.429 ] p5 [ 1, 0.602, 0.06 ] run 4.65
-17.200 first 5 w08 0.112 p8 [ 5, 0.424 ] p5 [ 1, 0.607, 0.21 ] run 4.68
-17.150 first 5 w08 0.112 p8 [ 5, 0.42 ] p5 [ 1, 0.612, 0.36 ] run 4.71
-17.100 first 5 w08 0.111 p8 [ 5, 0.416 ] p5 [ 1, 0.617, 0.51 ] run 4.74
```
(p5 = [pocket, s after the 8 drops, f off the half-beat grid]; run = s from the 8 drop to rest.) Filmed: -17.275 (0.0 f off).

## 5. A window at the filmed power
```
node reels/story/b3/design/look.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"ball":5,"k":3,"powers":[0.5,0.65],"w":1}'
```
```
p0.5 tip0,0: clean 35/67 potIn 35 win {"from":-33.509,"to":-32.489,"width":1.02,"mid":-32.999} | at -32.999: pots [[5,3,1.502]] first 5 cueEnd 1.790,0.985
p0.65 tip0,0: clean 25/67 potIn 25 win {"from":-33.119,"to":-32.399,"width":0.72,"mid":-32.759} | at -32.759: pots [[5,3,1.035]] first 5 cueEnd 1.792,0.664
```

## 6. Take timelines (s after the strike)
```
node reels/story/b3/design/tl.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"aim":-32.759,"power":0.65}'
node reels/story/b3/design/tl.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"aim":-17.275,"power":0.65,"tip":[0,0.15]}'
```
```
A: 0.072 bb 0-5 | 0.794 rail 0 | 1.035 pocket 5 -> 3 | 2.747 rail 0 | rest 6.178
T: 0.072 bb 0-5 | 0.113 bb 0-8 | 0.363 rail 8 | 0.431 pocket 8 -> 5 | 1.031 pocket 5 -> 1 | rest 5.070
```

## 7. Reel timeline v3 (30 fps, 100 bpm: 18 f a beat; bf(9.5) = 171)
| Item | Frame | Rule |
|---|---|---|
| A strike | 171 - 1.035 × 30 = **f140 (4.67 s)** | QA15 answer strike ≤ 5.0 s |
| A take start | 140 - 5.0 × 30 = **f-10** (f-28 with the 0.6 s pull) | `timeline_rules` |
| A pot / answer flip | b9.5 f171 (synced) | QA6 |
| tease | b14 f252 → b18 f324: 72 f; "LEAGUE NIGHT / Picked C? / The easy cut…" 7 words = 61.5 f | QA23 |
| T strike | 324 - 0.431 × 30 = f311.1; T take start ≤ f203 | `timeline_rules` |
| ring at pocket 5 | `T.bb:8` = f314.5, 9.5 f before the drop | |
| the 8 drops / trap flip | **b18 f324** (synced on `pocket:8`) | QA6 |
| the 5 drops in C | 324 + 0.600 × 30 = **f342.0 = b19** (0.0 f off) | QA6 (max 1 f) |
| count swap | b21 f378 → END b24 f432: 54 f; "Pro: 500 of 500 lose" 5 words = 46.5 f | QA23 |
| T rest | 311.1 + 5.070 × 30 = **f463.2**, 31 f after END | QA16 |
| close card | END f432 → f477 (1.5 s), "Play it on iPhone. / Link in bio." | kit `close` |
| aim dwells | A 12 / 12 / 12 f | QA15 ±3 f |

## 8. Motion up to END (QA16, no render): `design/endspd.mjs`
```
node reels/story/b3/design/endspd.mjs '{"balls":{"0":[0.863,0.9893],"5":[1.067,0.9047],"8":[1.0763,1.0096]},"aim":-17.275,"power":0.65,"tip":[0,0.15],"t0":4.031}'
```
```
END at 4.031 s after the strike; rest 5.07 s; fastest ball px/f at END-15f..END: -12f 2.26, -9f 2.11, -6f 1.95, -3f 1.79, 0f 1.63
```

## 9. Framing (no takes): `python reels/story/b3/design/frame3.py`
```
quiz-pocket-1 A/T: follow s 1.00 cx 473.6 cy 580.0
  pocket 3 (A pot): (157, 615) BOX ok       pocket 1 (T: the 5): (864, 615) BOX ok   pocket 5 (T: the 8): (136, 1304) BOX ok
  the 5: (303, 1335) BOX ok                 the 8: (240, 1329) BOX ok                cue: (252, 1457) (not BOX-checked)
  letter A f0: (160, 355) box y 277-432 ok  letter A follow: (227, 735) box y 657-812 ok
  letter B f0: (729, 924) box y 847-1002 ok letter B follow: (795, 1304) box y 1227-1382 ok
  letter C f0: (728, 355) box y 277-432 ok  letter C follow: (794, 735) box y 657-812 ok
  hook ['Which pocket', 'would you call?'] at [444, 540]: 75 px (floor 72), 2 lines, nearest ball edge 300 px (min 36)
```
(creep 3% checked: every pocket, ball and contact stays in BOX.) Countdown at (560, 1250): the balls sit at screen x 240-303.

## On-screen claims
| Text | Backing |
|---|---|
| "C sinks the 8." (trap face) | §4 T stroke: the 8 in pocket 5, then the 5 in pocket 1; noisy: Pro 500 / 500, Regular 496 / 500 drop the 8 |
| "Pro: 500 of 500 lose" (count) | §4 T, Pro `in8` 500 at the filmed line, power and tip: the 8 before the last solid loses the game |
| "The easy cut…" (tease) | §2: pocket 1 is a 15.4 deg cut; §4 control: Pro 498 / 500 pot it with the 8 gone |
| "A. Top left." / "The white stays clear." | §4 A: Pro 497 / 500 in pocket 3, `in8` 0, scratch 0 (Regular 282, `in8` 0) |
| B (pocket 4) decoy | §2: 0 / 801 clean |
