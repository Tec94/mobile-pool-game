# B3: two quizzes, two how-tos (v3, after review-quiz-howto-2.md; v2 text below, Round 3 changes override it)

Engine: this repo, `src/` as at 1bd6a99 (unchanged), Node 26 running the `.ts` engine through `reels/tools/sweep.mjs`.
Scripts: `reels/story/b3/design/` (new in v2: `rr.mjs` legality + noisy counts, `tl.mjs` event timeline, `search7.mjs` pot-kick
search, `search8.mjs` stun-line search, `side.mjs` side-spin test, `mkspecs.mjs` writes every draft spec below).
Per reel: `reels/story/b3/takes/<stem>/` holds the take specs, a `reel.json` draft and `CHECKS.md` (exact commands and outputs
for every on-screen number, at the filmed line and power). Nothing captured, rendered or kit-checked (not allowed on this PC).

Coordinates: table metres, engine frame (x up the portrait screen; y across, 0 = right rail). World px at wide:
(780 - 601.03 y, 1596 - 601.03 x). Pockets used: 1 top-right, 3 top-left, 4 right side, 5 left side.

## Kit assumptions (coordinator's decisions, round 3)

- No end card on any reel: top-level `"end": null` in every `reel.json` (replaces v2's `end_lines: []`).
- With-line reels (quiz-pocket-1, howto-2): top-level `"close": {"lines": ["Free on iPhone.", "Link in bio."], "dur": 1.5}`,
  a text card over the final frame after END. No-line reels have no `close`.
- Slab faces take a `tag` param: quizzes `LEAGUE NIGHT`, how-tos `LEAGUE TIP` (no number). Read times below count the tag.
- `note_trim` is dropped: Q1's trap stroke is re-tuned so the balls still roll past END (no rest hold needed).
- Framing: `follow.pts` on every reel's first shot (an override replaces the whole `follow` dict, so each keeps `at`).
- Assumed but unverified: `follow.smin` 1.0; ring `color: "red"`; a `spin` aid with `tip`; event offsets like `T.bb:8+8f`;
  `rail:0#1` (the n-th event of a kind) as a mistake event in howto-2; `shots` overrides merged by id.
- Count lines name the app tier: "Pro: …", "Regular: …".
- Quizzes: `answer_cut` 14, `tease_at` b14 (as callit-1). First comment = the question only, no link.

---

## Quiz 1: `quiz-pocket-1` (day 2, WITH the line)

### Round 3 changes (proof: `takes/quiz-pocket-1/CHECKS.md` §4, §4b, §6-§9)
- **New trap stroke T** (N2): aim -17.275 (the pocket-1 ghost line), power 0.65, a touch of follow (tip 0, 0.15). The 5 is
  hit first, the white runs on into the 8: the 8 drops in pocket 5 at +0.431 s, the 5 drops in C 0.600 s (18.0 f) later.
  Pro 500 / 500 drop the 8 (Regular 496); with the 8 gone the same line pots C 498 / 500 (the "easy cut" is real).
- Trap synced on `pocket:8` at b18 (f324); the 5 lands on b19 (f342.0, 0.0 f off); balls roll to f463, 31 f past END (f432).
- Count "Pro: 500 of 500 lose" (5 words, 54 f shown vs 46.5 needed). Trap face "C sinks the 8.".
- `answer_beat` 9.5: A strike f140 = 4.67 s (≤ 5.0); A `pre` 5.0 so the take starts at f-10; aim keys 0.3 s later (dwells 12 f).
- Letters A / C `off` y 120 (clear of the hook, QA22 boxes 277-432); `follow.pts` = pockets 3 / 1 / 5, the white, the 5.
- Tease sub cut to "The easy cut…" (7 words with the tag: 61.5 f vs 72 shown). Ring (red) on pocket 5 from `T.bb:8`.
- `end: null`, `close` card. No `note_trim`.
- VO: 1 f0 `[curious] Which pocket would you call?` · 2 b4+13f `[teasing] C's the easy one... right?` ·
  3 `A.pocket:5+6f` `[excited] A! The white stays clear.` · 4 `T.pocket:8+8f` `[laughs softly] There goes the 8. Game over.`


Layout: cue (0.863, 0.9893), 5 (1.067, 0.9047), 8 (1.0763, 1.0096). World px: cue (185, 1077), 5 (236, 955), 8 (173, 949).
You on solids, the 5 is the last one. The 8 sits next to the 5, 0.18 m from the left side pocket.

New mechanism (not a lane clip): the white's path after contact. The easy cut sends the white straight into the 8.
- A = pocket 3, top-left, 34 deg cut. THE ANSWER. The white goes up the table, away from the 8.
- B = pocket 4, right side, 64.5 deg (decoy: thin but on-looking; 0 / 801 clean).
- C = pocket 1, top-right, 15.4 deg: the obvious one. THE TRAP. The 5 drops but the white runs into the 8 and the 8 drops in the
  left side: game lost. Letters rotated as the review asked (answer A, trap C).

| Line | Pro / 500 | Regular / 500 |
|---|---|---|
| C (T take) -16.582, power 0.5: the 8 drops | 500 | 489 |
| C, same line, the 8 off the table: clean | 500 | 368 |
| A (A take) -32.759, power 0.65: clean, 8 untouched | 497 (0 scratch) | 282 (50 scratch) |
| A at power 0.5 (window middle -33.004) | 500 | 371 |
| B, C scans | 0 / 801 clean each | |

T is legal (the 5 drops), and the 8 drop loses the game. Timelines: A pot +1.035 s; T bb:8 +0.141, 8 down +0.608, 5 down +1.42,
rest +2.51.

Takes: `A.spec.json` (pre 4.7, pull 0.6, guide off; hovers A -32.3..-33.25 at 0.9-1.3 s, B -7.35..-8.3 at 1.9-2.3,
C -16.1..-17.05 at 2.7-3.1, past and back -24 / -35, landing -32.759 at 4.7). `T.spec.json` (pre 3.6, guide off, -16.582, 0.5).
Guide off: it would draw the white into the 8.

Screen: hook "Which pocket / would you call?" at the default (444, 540): the balls sit at x 173-236, y 949-1077, the letters at
y ~335. Letters: A at pocket 3 off (70, 100), B at pocket 4 off (-90, 0), C at pocket 1 off (-70, 100). Countdown at (560, 1250).
- task "Last solid. Call it." · answer "A. Top left." / "The white stays clear."
- tease (b14) "Picked C?" / "Easiest cut on the table…" · trap (bb:8 at b18) "C sinks the 8." · count (b21) "Pro: the 8 drops 500 of 500"
- aid: red ring at pocket 5 from `T.bb:8`.

VO (eleven_v4, performed):
1. f0: `[curious] Which pocket would you call?`
2. f85: `[teasing] C's the easy one... right?`
3. f190 (after the pot, before f252): `[excited] A! The white stays clear.`
4. `T.bb:8+8f` (46 f to b21): `[laughs softly] And there goes the 8.`

Caption:
```
Which pocket would you call? A, B or C?
Last solid, then you're on the 8. Tuesday league, $5 a rack.
#pool #billiards #8ball #poolquiz #poolleague
Free on iPhone. Link in bio.
```
First comment: `Which pocket would you call? A, B or C? 👇` · Cover hook: "Which pocket would you call?"

Frame 0: the 5 and the 8 side by side by the side pocket, a short cut to the open corner: the question looks easy, but the 8
right there makes the viewer wonder where the white goes.

---

## Quiz 2: `quiz-pocket-2` (day 6, NO line: no app name, link or price)

### Round 3 changes (proof: `takes/quiz-pocket-2/CHECKS.md` round 3 §5-§7; strokes unchanged)
- `answer_beat` 9.5: A strike f142.5 = 4.75 s (≤ 5.0); A `pre` 5.0, aim keys 0.3 s later (dwells 9 / 12 / 12 f).
- Letters A / C `off` y 120, B `off` [90, 0]; `follow.pts` keeps both corner letters, pocket 5, the white and the 5 in BOX.
- T kept at power 0.3 (counts unchanged: Pro 500 / 500 foul); rest f445.3, 13 f past END. Slowest ball at END 0.7 px/f:
  the dry run's QA16 decides; fallback power 0.35 (same counts).
- `end: null`, no `close` (no line). VO3 moved onto the pot (`A.pocket:5+6f`), VO2 at b4+13f.
- VO: 1 f0 `[curious] Which pocket would you call?` · 2 b4+13f `[teasing] Corner. Obviously... right?` ·
  3 `A.pocket:5+6f` `[grinning] B! Side pocket, easy money.` · 4 `T.bb:11+8f` `[whispers] The 11's first. Ball in hand.`


Layout v2: cue (0.855, 0.4556), 5 (1.0148, 0.5917), 11 (0.9464, 0.6051), 8 (1.35, 0.15), 10 (0.6, 0.9).
The cue moved 0.21 of the way along its old line to the 5: cuts unchanged, cue world y 1131 -> 1082. The blocker is now the 11.
World px: cue (506, 1082), 5 (424, 986), 11 (416, 1027), 8 (690, 785), 10 (239, 1235).

- A = pocket 3, top-left, 16.5 deg: the obvious one. THE TRAP. The 11 sits on the corner's contact spot (ghost 1.4 R from the 11).
- B = pocket 5, left side, 39.7 deg. THE ANSWER.
- C = pocket 1, 66.9 deg (decoy, 0 / 801 clean).

| Line | Pro / 500 | Regular / 500 |
|---|---|---|
| A (T take) 47.483, power 0.3: the 11 first (foul) | 500 | 500 |
| A, same power, the 11 off (the 8 at (1.35, 0.15)): clean | 499 | 310 |
| B (A take) 27.911, power 0.45: clean | 500 | 474 (3 scratch) |
| A, C scans at 0.45 | 0 / 801 clean each | |

The A take leaves the 11 where it was (checked). Timelines: A pot +0.951 s; T bb:11 +0.121, rest +4.10.

Takes: `A.spec.json` (A hover 47.0..47.95 kept to 9 f at 0.9-1.2 s: the aim line there ends on the 11; B 27.45..28.4 at
1.9-2.3; C 55.6..56.55 at 2.7-3.1; landing 27.911 at 4.7). `T.spec.json` (47.483, 0.3; shot override `hit_stop` 2 f at bb:11).
Framing: `follow.smin` 1.0 so the top letters stay in frame after the whip.

Screen: hook default (444, 540) (nearest ball: the 8 at (690, 785)). Letters: A at pocket 3 off (70, 100), B at pocket 5
off (90, 0), C at pocket 1 off (-70, 100). Countdown moved to (690, 1250) (the default sits on the cue ball).
- task "Your 5. Call it." · answer "B. The side." / "Easy money."
- tease "Picked A?" / "The corner's wide open…" · trap "A hits the 11 first." · count "Pro: 500 of 500 foul"
- aid: red ring (r 30) at the pocket-3 ghost spot (0.9626, 0.5685) = world (438, 1017) from `T.bb:11`.

VO:
1. f0: `[curious] Which pocket would you call?`
2. f85: `[teasing] Corner. Obviously... right?`
3. f190: `[grinning] B! Side pocket, easy money.`
4. `T.bb:11+8f`: `[whispers] The 11's first. Ball in hand.`

Caption (no spoiler, no line):
```
Which pocket would you call? A, B or C?
League night, $10 on the table. Read it before you shoot.
#pool #billiards #8ball #poolquiz #poolleague
```
First comment: `Which pocket would you call? A, B or C? 👇` · Cover hook: "Which pocket would you call?"

Frame 0: two balls almost touching in the middle of a real table: "what's the catch" reads at once; the corner looks like a gimme.

---

## How-to 1: `howto-1` (day 4, NO line) — new tip: drop the English

### Round 3 changes (proof: `takes/howto-1/CHECKS.md` round 3 §4-§6; strokes unchanged)
- Hook cut to 3 lines: "Do you put / English on easy / league shots?" (75 px, 151 px from the nearest ball).
- B strike synced to f105 = 3.50 s (cap 3.5 s); B `pre` 3.6, aim keys 0.2 s later. Slam stays on b4 (f85, a bar start after
  VO1, motion system 5.3) instead of the review's b3.5: the title gets f85 → mistake flip f134.8 = 50 f vs 48 needed.
- `follow.pts` = the white, the 5, pocket 4, B's white: s 1.17, pocket 4 at (858, 1435) inside BOX.
- Spin aid moved to `{ball 0, off [100, -150]}` (screen 259, 1183), second aid ends b22.
- `end_beat` 22: count "Regular: 486 of 500 in (English: 65)" shown 79 f vs 61.5; the white's last rail 10 f before END
  (A rest f480, 14 f past END f466).
- `end: null`, no `close`.
- VO: 1 f0 `[curious] Do you put English on easy league shots?` · 2 `B.rail:5+6f` `[sighs] Side spin pushed it off the line.` ·
  3 b12+4f `[confident] Dead centre. Same line, same speed.` · 4 `A.pocket:5+6f` `[pleased] Drops. Save the English for position.`


"Hit low to stop the white" was already posted twice (t2-sp19-d, v4-what-spin-10); pocket speed (trial-why-1) and the
tangent line (trial-nobody-1) are taken too. New tip, not found in reels/specs, reels/work, reels/story or the handoff:
on an easy cut, side spin (English) pushes the shot off; hit centre.

Layout: cue (1.226, 0.95), 5 (1.25, 0.35) into the right side (pocket 4), a ~20 deg cut, 8 (0.75, 0.55), 11 (0.6, 0.25).
World px: cue (209, 859), 5 (570, 845), 8 (449, 1145), 11 (630, 1235), pocket 4 (819, 924).

| Stroke (line -85.298, power 0.5) | Pro / 500 | Regular / 500 |
|---|---|---|
| centre (A, fix) | 500 in | 486 in |
| side 0.3 (B, mistake) | 0 in | 65 in |
Single strokes 0.3-0.8: centre pots at all 6 powers; side 0.3 misses at 0.3-0.7. B's miss is legal (the 5 reaches a rail):
their turn, no ball in hand. Timelines: B miss `rail:5` +0.994 s; A pot +0.756 s.

Takes: `B.spec.json` (tip (0.3, 0), pre 3.4, continuous <= 1 deg hovers -84.5 / -85.9 / -84.8 / -85.0, landing -85.298 at 3.4;
shot override `sync: ["strike", "f103"]`). `A.spec.json` (centre, pre 3.0). Fix beat 16 (pot 11.3 s), reset b12, end b21.

Screen:
- hook (spoken, chalk, default at): "Do you put English / on easy league shots?" (8 words, one question, second person, league)
- title "Drop the English." (17) · mistake (`rail:5`) "English pushed it." · reset "Hit dead centre."
- fix "It drops." / "Same line. Centre ball." · count "Regular: 486 of 500 in (English: 65)"
- aids: `spin` dot right of centre (0.3, 0) b4-b12, then centre b12-b21, beside the cue ball.
- cover hook: "Drop the English."

VO:
1. f0 (ends <= 2.72 s): `[curious] Do you put English on easy league shots?`
2. `B.rail:5+6f`: `[sighs] Side spin pushed it off the line.`
3. b12+4f: `[confident] Dead centre. Same line, same speed.`
4. `A.pocket:5+6f`: `[pleased] Drops. Save the English for position.`

Caption:
```
Do you put English on easy league shots?
Side spin pushes the white and the ball off line. On a plain cut at $5 a rack, hit dead centre.
#pool #billiards #8ball #pooltips #poolleague
```
First comment: `Do you put English on easy league shots? 👇`

Frame 0: an ordinary cut into the side every league player has; the hook names a habit the viewer may have.

---

## How-to 2: `howto-2` (day 8, WITH the line) — kick at the mirror, re-laid out to pot the 5

### Round 3 changes (proof: `takes/howto-2/CHECKS.md`; the v2 layout, strokes and counts below are replaced)
- **New layout** (N1): cue (1.4219, 0.6001), 5 (1.5786, 0.2285), 8 (1.5454, 0.3073); mirror (1.5786, -0.1714). The v2 layout
  had no kick with a ball rolling ≥ 3.4 s after the pot (`h2a.mjs`: 0 of 265 pots).
- Fix A: mirror -78.517, power 0.75, centre (window -78.617..-78.427, 0.19 deg). The 5 drops in pocket 3 at +1.276 s; the 8 is
  still rolling 4.19 s later (its rail 14 f before END). Pro 361 / 500, Regular 107. Flaw kept: the 5 brushes the 8 0.027 s
  after contact (legal; no cleaner layout found in 39 searched hits, see CHECKS §2).
- Mistake B: rail spot -74.673, power 0.75: the 8 first on 500 / 500 (Pro and Regular), pots nothing on the filmed stroke.
- Mistake flip on `rail:8#1` (the 8's second cushion, +2.696 s, f185.9): title up 101 f (N2). B strike f105 = 3.50 s, `pre` 3.6.
- Fix beat 16 (f339), reset b12, `end_beat` 21: count "Pro: 361/500 in (rail spot: 0)" 58 f vs 54 (N5); A rest f464.6, 20 f past END.
- `follow.pts` = the white, the 5, the mirror, pocket 3 (N3): s 1.00, mirror ring (896, 1194) and pocket 3 (104, 782) in BOX;
  hook at [444, 500] clears the 5 by 41 px.
- `end: null`, `close` card. VO2 cut to 6 words (N6).
- VO: 1 f0 `[groans] Hooked behind the 8 in league?` · 2 `B.bb:8+6f` `[wincing] Rail spot... right into the 8.` ·
  3 b12+4f `[conspiratorial] Picture its twin behind the rail.` · 4 `A.pocket:5+6f` `[satisfied] Pocketed. No ball in hand.`


Layout: cue (1.1632, 0.638), 5 (1.5427, 0.1295), 8 (1.47, 0.2268) on the straight line (the hook).
World px: cue (397, 897), 5 (702, 669), 8 (644, 713). Mirror point (1.5427, -0.0724) = world (824, 669): inside BOX.
Search: search7.mjs seed 3, 150 s, 403 hits; this one pots at all 7 powers 0.4-0.7 with the rail-spot aim on the 8.

| Stroke | Pro / 500 | Regular / 500 |
|---|---|---|
| mirror -61.884, power 0.5 (A, fix): the 5 in pocket 3 | 417 | 127 (484 legal hits) |
| mirror, power 0.7 | 415 | 132 |
| rail spot -58.086, power 0.5 (B, mistake): the 8 first = foul | 500 fouls (8 drops 50) | 500 fouls (8 drops 155) |

Legality via `rr.mjs` (any ball's rail after contact): B is a foul on first contact (the 8), not on rails, so "ball in hand"
is true. A: first contact the 5, the 5 pocketed, no foul. Timelines: B `bb:8` +0.287 s; A pot +2.49 s (the 5 crosses the
table). So reset b9, fix beat 16 (pot 11.3 s), end b21.

Takes: `B.spec.json` (pre 3.4, hovers -57.4 / -58.6 / -57.8 / -58.3, landing -58.086; strike f103). `A.spec.json` (pre 3.0).

Screen:
- hook `{"lines": ["Hooked behind", "the 8 in league?"], "at": [444, 500]}` (top-level override; nearest ball the 8 at (644, 713))
- title "Kick at the mirror." (19) · mistake (`bb:8`) "Hits the 8 first." · reset "Aim at its twin."
- fix "Pocketed." / "No ball in hand." · count "Pro: 417 of 500 in (rail spot: 0)"
- aid: ring r 30 at the mirror point from b9 to b21.
- cover hook: "Kick at the mirror."

VO:
1. f0: `[groans] Hooked behind the 8 in league?`
2. `B.bb:8+6f`: `[wincing] Rail spot across... right into the 8.`
3. b9+4f: `[conspiratorial] Picture its twin behind the rail.`
4. `A.pocket:5+6f`: `[satisfied] Pocketed. No ball in hand.`

Caption:
```
Hooked behind the 8 in league?
Don't aim at the rail right across from your ball. Picture its twin behind the rail and aim there. Works on any bar table, $1 a game or league night.
#pool #billiards #8ball #pooltips #poolleague
Free on iPhone. Link in bio.
```
First comment: `Hooked behind the 8 in league? 👇`

Frame 0: the white snookered behind the 8 is the most hated spot in bar pool; the problem reads without words.

---

## Open items (not verified)

- No capture, render or kit dry-run (not allowed on this PC): every frame number is the engine timeline plus the reviewer's
  model (strike = `pre` × 30; the real capture adds the pull). Kit keys `tag`, `end: null`, `close` are the coordinator's.
- QA16 margins: Q2's slowest ball at END is 0.7 px/f (fallback T power 0.35, same counts); howto-2's A rest is 20 f past END.
- howto-1 keeps the slam on b4 (review asked b3.5): the title clears by 2 f only.
- howto-2: the 5 brushes the 8 just after contact in the fix; B's white leaves the frame bottom after the 8 contact.
- App UI (toasts, next-turn banners) during the takes is not checked; whether the spin widget shows the tip in howto-1 B.
- Regular pots the howto-2 kick 107 / 500: the count uses Pro.
