# B3 quiz + how-to designs: review 1 (2026-12-20)

Reviewer: fresh Opus, did not design these. Plan review only: nothing rendered, no kit dry-run, no engine sweep run.
Read: `quiz-howto.md`, `BRIEF.md`, the 8 take specs, `design/*.mjs` (ev, how1g, kick, kickn, one, look, tune, ghostblk),
`reels/tools/sweep.mjs` (`run`, `noisy`), `kit/templates.py` (quiz, tip), `kit/camera.py` (`framing`, `band_ok`),
`kit/draw.py` (`hook_size`, `hook_layout`, run with the kit fonts), `kit/tokens.py` (BOX, BANNED), `kit/story.py` (closing card),
MOTION-SYSTEM 3.1/3.4/3.6/5.2/5.3/6.1/6.2, `claims.txt`, `specs/callit-1/*`, `work/reposts/captions.md`.

## Scores

| Reel | Hook | Clarity | Truth | Package | Overall | Verdict |
|---|---|---|---|---|---|---|
| quiz-pocket-1 | 8.0 | 7.5 | 7.5 | 7.0 | 7.5 | FAIL |
| quiz-pocket-2 | 8.5 | 7.0 | 7.5 | 7.0 | 7.5 | FAIL |
| howto-1 | 8.5 | 8.0 | 8.0 | 7.5 | 8.0 | FAIL |
| howto-2 | 8.5 | 6.5 | 6.0 | 7.0 | 7.0 | FAIL (blocked) |

Pass bar 9.0 on the mean. None pass yet. The ideas are sound: Q2's "the ghost ball won't fit" and how-to 2's mirror kick are the
best pool content in the batch. Most fixes are plan edits. Two are blocking: the how-to-2 fix shot is probably a foul, and the
tip template cannot build a fix with no pot.

## Blocking for all four (kit, coordinator)

B1. **End card / closing line.** The quiz and tip templates end on the kit end card (`END_LINES` = "Play free: runout.win/play",
"Also on the App Store") plus the "Runout." logo sting. On the no-line reels (Q2 day 6, how-to 1 day 4) that puts the app name and
a link on screen and in the audio, which breaks the brief's no-line rule. On the line reels (Q1, how-to 2), "Free on iPhone. Link in
bio." fails `kit qa` check 23: `tokens.BANNED` holds `'iphone'`. B2's closing card is in `story.py` (story template only). The design
does not mention any of this. Needed: an `end: none` option for quiz/tip (no card, no logo, no "N == END + 62" length check) and the
story closing card for quiz/tip with an allowance for that one string. Until then no B3 quiz or tip passes QA 2, 12, 23 or 27.

B2. **Series tag param** (already in the open items): the slab must read LEAGUE NIGHT / LEAGUE TIP, not "CALL IT #n" / "HOW TO #n".

B3. **"Bar player" on screen.** Neither how-to count measures bar players. The counts come from the app's `Regular` tier
(`shot-ai.ts` TIERS: Rookie, Regular, ..., Pro). callit-1 names its tier ("Pro: ..."). Use the tier name: "Regular: 8 of 500
scratch". Otherwise the reel claims something no count backs (auto-fail 7).

B4. **Commands.** callit-1's CHECKS.md lists the exact command for every number. This doc lists only script names. Several numbers
can't be rebuilt from the names alone (see the per-reel items). Each reel needs a CHECKS.md with the real command lines, layout JSON
inline.

## Quiz 1: `quiz-pocket-1` (7.5)

What works: the hook is the proven re-edit question. Both top corners look open, which is a fair picture. The counts are strong
(B: 0/801 scan at four powers; control without the 12: Pro 500/500). The blocker tuning (1.8 R) was done properly and the wording
says "clips", not "blocked".

Problems and fixes:

1. **Same puzzle shape as callit-1** (Hook, Package). callit-1: trap B, the object ball's line clipped by a ball ~1.8 R off it
   (0.22 R overlap), "B clips the 8.", "Picked B?", "Pro: 0 of 500 potted". Q1 copies all of it with "12" in place of "8": trap B,
   1.8 R, 0.2 R overlap, "B clips the 12.", "Picked B?", "Pro: 0 of 500 potted". Only the question is different (pocket, not ball).
   A returning viewer learned from callit-1 that "the easy line is clipped", so they get this one free.
   Minimum fix: rotate the letters so the trap is not B. Answer = A at pocket 3, decoy = B at pocket 4, trap = C at pocket 1. Then
   callit-1, Q1 and Q2 have traps B, C, A and answers C, A, B. Reorder the A take's hovers to A, B, C:
   `[0.9,-25.15],[1.3,-26.1]`, `[1.9,-8.15],[2.3,-9.1]`, `[2.7,-15.4],[3.1,-16.35]`. Then move on to the pull as now, but do not land
   from the -3 side: after the last hover go to about -20, then to -31 at 4.5 s, then to -25.626 at 4.7 s.
   Better fix (see item 2): if T is also a foul, the trap gets a new consequence, "Ball in hand", that callit-1 never had.
2. **Check that T is legal before you call it a plain miss** (Truth). T's 5 rests at x 2.157. The top rail's ball-centre line is
   2.2352 - R = 2.207, so the 5 stops 5 cm short of the cushion, not "on the top rail". The cue ball (1.883, 0.939) and the 12
   (1.778, 0.463) also rest off every rail. If no ball reached a cushion after the first contact, T is a foul (APA/BCA/WPA), and
   ball in hand goes to the opponent. `sweep.mjs run()` counts only cue-ball rails, so nothing in the design checks this. Check the
   paths (`sweep.mjs paths takes/quiz-pocket-1/T.spec.json`). If it is a foul, use it: trap face "C clips the 12." with VO4
   `[laughs softly] Clips the 12. Ball in hand.` (6 words). If it is legal, use VO4 `[laughs softly] Clips the 12. Their shot.`
   (5 words). Drop "There goes league night": a missed ball doesn't lose the night.
3. **The count line is measured on the wrong line** (Truth). `ev.mjs` counts noisy tries at the scan window's middle, or at the
   ghost line when the window is empty. So "Pro: 0 of 500 potted" comes from -15.885 (ghost). The filmed T stroke and the no-12
   player line are both -15.935, and callit-1 counted at both. Run 500 Pro and 500 Regular at -15.935, power 0.5, through
   `tries()` (the CLI can't pass a line). Also, `potAny` in `tries` counts only pots in the called pocket. Either count pots in any
   pocket, as callit-1's "potted" did, or word the line "Pro: 0 of 500 in C" (with the rotated letter).
4. **"It's the clean one." isn't backed at the filmed power** (Truth). The A take strikes at power 0.7, which was never counted.
   The nearest counts scratch a lot: Pro 54/500 at 0.65 and 138/500 at 0.8. Either film at 0.5 (Pro 440 clean, 0 scratch: the
   reel's best number), or count at 0.7. Then change the sub to `The only one that drops.`, which the counts back: B and C are 0.
   If power 0.5 changes the pot time, sync the pot to b10 again.
5. **The suggested hook position doesn't work** (Clarity). `"at": [330, 400]` gives the line "would you call?" a box from x 20 to
   639. That is off the felt, which starts at x 108, so check 15 fails. The hook is 75 px: the kit's `hook_size` puts
   ["Which pocket","would you call?"] at 75, against callit-1's 129. Any centre y from 400 to 540 is less than 36 px from the 12.
   The 14 rules out the band below it, and the corner letters rule out the top. The only clear spot I found is low:
   `"hook": {"lines": ["Which pocket", "would you call?"], "at": [444, 1372], "open": "wide"}`. That gives a box of y 1297-1464 and
   puts the nearest ball edge (the 8) 56.8 px away (computed with the kit fonts). It stays inside y 270-1500.
6. **The top corners are under the IG top zone at f0** (Clarity). At wide, pockets 1 and 3 are at screen y ~235, inside the IG
   top band (0-269). The 5.2 layout rule ("everything the question needs in world y 600-1470") exists for this reason, and callit-1
   used side pockets only. The re-edit used a top corner and still reached 20.6k, so a top corner can work. But the letters must sit
   wholly below y 270: give them offsets of y +90..+100, not +60. After the slam the framing works only at s = 1.0, with
   cy ≈ 580, the pocket at screen 615 and the cue at 1455: 15 px of margin each side. Set `smin` 1.0 in A's follow and dry-run it
   before capture.
7. **No blocked mark is planned** (Clarity). callit-1's trap reads muted because a red `blocked` aid sits on its trouble frame.
   Add one: `{"type":"blocked","from":{"ball":5},"to":{"pocket":1},"blocker":{"ball":12},"t0":"T.bb:12","t1":"b24","shot":"T","color":"red"}`.
8. **The C decoy can't be played** (Clarity). A 79.5° cut into the side is something nobody picks, so the quiz is really a 2-way
   choice. 5.2 says "3, all plausible". I see no plausible third pocket on this layout, so keep it, but don't count it as a real
   option.
9. **Beat timings aren't stated** (Package). `answer_cut` and `tease_at` aren't set. With the trap on b18, the tease face needs
   69 f, so the tease must flip by b14 (b16 → b18 is only 36 f). Copy callit-1: `"answer_cut": 14, "tease_at": "b14"`. VO3 then
   goes before the cut, as the design says. Also check A's rest time against b14 at power 0.7 or 0.5 (`one.mjs` prints `t`); add
   callit-1's tail ramp if needed.
10. **VO4 doesn't fit its slot** (Package). The slot runs from the trap flip + 8 f to the count swap at b21, which is 46 f
    (1.53 s). Q7 has no VO. The current line is 8 words, 5.2 w/s against a 4.5 limit. Use the 5-6 word lines in item 2.
11. **Caption and first comment** (Package). The brief asks for dollars or a US place, and none of the captions has one. Use:
    ```
    Which pocket would you call? A, B or C?
    Last solid, then you're on the 8. Tuesday league, $5 a rack, your shot.
    #pool #billiards #8ball #poolquiz #poolleague
    Runout: free on iPhone. Link in bio.
    ```
    The first comment "Call it before the answer drops" makes no sense once the reel has been watched. Use
    `A, B or C? What did you call before it dropped? 👇`.
12. **Cover**: "Which pocket / would you call?" on two lines. Check the 900 px width (check 30).

## Quiz 2: `quiz-pocket-2` (7.5)

What works: this is a new mechanism. The ghost-ball spot is occupied: the 12 sits 1.4 R from it, so the white can't get there.
That makes the answer absolute: 0/801 at ±4°, 0/41 at three powers. It is a real bar lesson ("check the ghost ball fits") that a
viewer can apply. The answer is solid (Pro 500, Regular 455). The default hook spot is clear of every ball. Frame 0, two balls
almost touching, makes people look twice.

Problems and fixes:

1. **Shares too much surface with Q1** (Package). Same blocker number (the 12), task, tag, count string and a top-corner trap
   four days apart. The hook and VO1 are fixed by the brief, so change the rest. Renumber the blocker to the 11: it is the same
   geometry, only the ball number changes; events become `bb:11`. Change the task to `Your 5. Call it.` and the count to item 3's.
2. **Framing after the slam loses letters A and C** (Clarity). For T, `frame: same A`. A's points are the cue (548, 1131), the 5,
   the 12, pocket 5 (y ~923) and the cue rest. They frame at s ≈ 1.42, which puts the letters at pockets 3 and 1 above the screen
   or off its right edge. The verdict's blue/dim letters and the trap letter turning red happen out of view. Showing the top
   letters together with the cue start can't be done at s ≥ 1.0. If the slab-band rule forces cy ≤ 580, the cue lands at screen
   1511, past BOX's 1470. The other band choice puts the letters under the slab. Fix one of two ways: (a) move the whole layout up
   the table by ≥ 0.07 m (cue world y ≤ 1090) and re-run `ghostblk.mjs` and `ev.mjs` with `smin` 1.0 to fit pockets 3 and 1; or
   (b) accept that the letters go off screen after the whip, and make the trap read from item 4's aid plus the face text. Decide
   this in a dry-run, not at capture.
3. **The count doesn't match the take, and isn't the trap's best number** (Truth). The noisy tries ran at power 0.45. T is
   filmed at 0.3, and at 0.45 Pro scratches 318 of 500. The trap is the foul, so count that: at T's line (43.953, power 0.3), count
   `first === 11` for Pro and Regular (`tries` already gets `o.first`). Show `Pro: 500 of 500 hit the 11 first` (or the real
   number) and keep "0 potted" in CHECKS.md. Also re-run the "A without the blocker" control with the 8 in its final spot,
   (1.35, 0.15); the current control had it at (1.6, 1.0).
4. **"Hits the 12 first" is hard to see at phone size** (Clarity). The gap between the 12 and the 5 is 0.44 R, about 12 mm or
   7 px at wide. A muted viewer sees the white hit "the pair". Add `aids`: a red chalk ring at the trap's ghost spot (from
   `ev.ghost`, pocket 3) at `T.bb:11`, so it visibly overlaps the 11 (the lesson in one picture), plus a 2 f hit-stop on that
   contact.
5. **The answer take may touch the blocker** (Clarity, Truth). The A take's cue rest is (1.0, 0.595). That is 0.0545 m (1.9 R)
   from the 12's start at (0.9464, 0.6051), so either the 12 was moved, meaning the white kissed it after the pot, or the rounding
   hides a contact. If the white touches the 12 in the answer take, viewers will say "B hit the 12 too". Print `one.mjs` ends for
   the A stroke. If the 12 moved, adjust the stroke (a touch of draw, or change the power) until the white stops clear.
6. **The aim line may give the trap away in the hook** (Clarity, check). With the guide off, the app still draws the aim line to
   the ghost ball. On A's hover (reel f12-24) that ghost sits on the 12, not the 5. That may be fair as a clue, but check those
   frames at phone size. If it gives the answer away, shorten that hover to 9 f (still within ±3 f of the others).
7. **VO4 is too long** (Package). "The 12's on your spot. That's ball in hand." is 9 words: it breaks "< 9 words" and, at
   5.9 w/s in the 1.53 s slot, the pace limit. Use `[whispers] The 11's first. Ball in hand.` (6 words, 3.9 w/s). For VO3, use
   `[grinning] B! Side pocket, easy money.` "Relieved" doesn't suit the narrator.
8. **`answer_cut` / `tease_at`**: the same as Q1 item 9: b14 / b14.
9. **Caption and first comment** (Truth, Package). "and the 12 is right there" gives away the trap in the caption. "Most people
   call A" is a claim with no data behind it, and it gives away the answer. Use:
   ```
   Which pocket would you call? A, B or C?
   Last solid before the 8. League night, $10 on the table. Read it before you shoot.
   #pool #billiards #8ball #poolquiz #poolleague
   ```
   First comment: `A, B or C? Be honest, what did you call? 👇`
10. **The C decoy can't be played** (a 66.9° cut). Same note as Q1 item 8.
11. **No line**: drop the end card and the logo (B1).

## How-to 1: `howto-1` (8.0)

What works: the physics is right and it's the classic bar scratch. From 0.63 m back, a centre-ball hit has rolled by contact and
follows the 5 in; low at the same speed stops it. The counts are clean: centre scratches at all 11 powers, low at none; Pro
468 → 0, Regular 225 → 8. The mistake and the fix read with no words. The stake (ball in hand) is right. You can use the tip
tonight.

Problems and fixes:

1. **The B pre-roll is too short** (Clarity, blocking for build). Per 5.3, B plays from f0, the slam is at the first bar start
   (85 BPM: b4 = f85, 2.83 s), and the strike comes after the whip settles (f102) and by 3.5 s (f105). The B spec has `pre` 2.4,
   so f0 would need take frames from before the take starts. Set B `pre` 3.4. Also `"sync": "strike"` on `beat 5` = f106 (3.53 s)
   fails the 3.5 s first-strike check (qa line 436) by 1 f. Use a time sync instead: strike at f103 (the half-beats b4.5 = f95 and
   b5.5 = f116: one falls inside the whip, the other is too late). The tip template syncs the mistake strike to a beat, so either set the mistake beat to 4.85 (f103), if the kit
   allows fractional beats, or ask for a time sync.
2. **Dead air in the pre-roll** (Clarity). `aims` stop at 1.4 s, then hold until the pull. With `pre` 3.4 that is 1.4 → 2.9 s:
   45 still frames before the slam, failing check 16 (≤ 15). Keep the aim moving with ≤ 1° hovers until the pull, e.g.
   `[[0,-84],[1.0,-89.2],[1.6,-90.6],[2.2,-89.5],[2.9,-90]]`. Do the same for A (`pre` 2.4 → 3.0; item 3).
3. **The fix beat must be ≤ b16** (Clarity). The template default fix beat is 20, which is 14.1 s at 85 BPM and fails "fix pot
   ≤ 12 s". Plan: slam b4, mistake strike ~f103, cue in at +1.22 s (~4.7 s), trap face up ≥ 1.6 s, reset b11 (7.76 s, after VO2),
   fix pot b16 (11.3 s), count swap at pot + 48 f, end b23-24. A needs ≥ 3.53 s from the reset to its pot, and A's
   `pre` 2.4 + 0.51 = 2.91 s is short, so set A `pre` 3.0.
4. **Hook placement** (Hook). The 7-word hook auto-fits to 3 lines at 72 px. At the default (444, 540) the bottom line ends 35.8
   px from the 11, so the 36 px check fails. Use `"hook": {"lines": ["Still scratching", "on straight", "shots in league?"], "at": [444, 500]}`
   (75.9 px clear, kit fonts). Or, to keep "straight shots" together: `["Still", "scratching on", "straight shots", "in league?"]`
   at `[444, 460]`, 82 px (48.3 px clear; top at y 280).
5. **Doc error**: the cue's world px is (269, 924), not (269, 1085). The cue and the 5 share x = 1.1176. Fix it before anyone
   frames or checks the hook from it.
6. **VO lines are over the per-line limit** (Package). VO2 (10 words) and VO4 (10) break "< 9 words". Use
   `[sighs] Middle ball... the white follows it in.` (7) and `[pleased] It just stops. No ball in hand.` (7). VO1 must end by
   2.72 s, the slam minus 0.1 s: performed at 2.6 w/s, 7 words take 2.7 s. Ask for a slightly quicker read, or the slam slips a
   bar.
7. **The count line** (Truth). Use `Regular: 8 of 500 scratch (middle: 225)` (B3). The VO says "middle", so use the same word, not
   "centre". Rebuild command: `node reels/story/b3/design/how1g.mjs 0.85 0.65`. Without the args it runs the old layout (cue
   1.0) at power 0.45 and doesn't reproduce the table.
8. **Same lesson as two posted reels** (Hook). The account has posted "hit low to stop the white" twice: t2-sp19-d ("only low
   stopped in the circle", the 2 in the side) and v4-what-spin-10 (full draw). It isn't the same body, and the scratch stake makes
   this a new angle. But keep "low" out of the hook and cover so the reel doesn't look like a repeat; as written it already is.
9. **Cover** (Package). Nothing is specified, so the template falls back to "Stop the white.", which isn't a question. Set
   `"cover_hook": "Still scratching on straight shots?"`, or the full hook.
10. **Caption**: add a US marker. Use
    `Same speed, hit the white low and it stops. Middle ball follows it in. Don't hand your Tuesday league opponent ball in hand.`
    No app name anywhere; drop the end card and the logo (B1).

## How-to 2: `howto-2` (7.0, blocked)

What works: the mirror method is correct as built. The ring sits at the reflection across the ball-centre line, 1 R inside the
cushion: (1.55, -0.0928). The window is wide at 0.35 and 0.5 (about ±3.5°). "Rail spot across" is a real, common error, and it
sits outside that window (+4.57°, legal 0/500 Pro). It holds up even for a viewer who mirrors across the cushion nose instead: aim
(1.55, -0.15) is -1.84° off the mirror, inside the -3.44° edge. "Hooked behind the 8" is the most familiar bar problem there is.

Problems and fixes:

1. **"No ball in hand" is probably false** (Truth, blocking). After the cue hits the 5, the 5 rolls to (1.991, 1.013). That is
   7.6 cm short of the left cushion's ball line (1.089) and short of the top (2.207). The cue rests at (1.599, 0.209). Unless a
   path bounced back, no ball touches a cushion after contact: a foul in APA, BCA and WPA, so ball in hand anyway. `kickn.mjs`
   counts "legal" as "the 5 first, no scratch", with no rail-after-contact test, and `sweep.mjs run()` can't see one: it counts
   only cue-ball rails. Fix: add `railAfter` to `run()`, set when any rail event comes after the first ball-ball contact, and make
   it part of "legal". Then raise the fix power until the 5 or the cue reaches a cushion (try 0.65-0.75) and re-run `kick.mjs` and
   `kickn.mjs` there. Best fix (also item 2): re-layout so the kick pots the 5.
2. **The tip template can't build a fix with no pot** (Clarity, blocking). `templates.tip` hard-wires `A.pocket:{ball}` for the
   fix sync, the answer flip, the count swap (+48 f) and the cover frame. QA 31 also needs a "fix pot". A legal hit has none of
   these. Either (a) move the 5 to hang in a pocket's jaws (e.g. near pocket 1 or 4), with the 8 still blocking the direct line.
   The mirror kick then pots it, the fix face becomes `In. No ball in hand.`, and the payoff is a pot. Or (b) ask the coordinator
   for a `fix.event` param (sync, flip and count on `A.bb:0`) plus a QA 31 exception. (a) is the better reel and needs no kit
   change.
3. **The mistake event isn't set** (Clarity). `rail:0` is the kick rail, before the miss is visible. Use the kit's second-rail
   form, `"event": "rail:0#1"`, if the cue has passed the 5 by then. Check against the B paths; otherwise use `rail:0#2`.
4. **Only two powers were reported** (Truth). `kick.mjs` runs 0.35/0.5/0.7 by default, and the doc shows 0.35 and 0.5 only.
   Report 0.7. If the window moves off the mirror at speed, which real cushions do, add "Medium speed." to the reset sub or the
   caption.
5. **Hook placement** (Hook). At the default (444, 540) the 2-line hook (73 px) comes 17.8 px from the 5, so the 36 px check
   fails. The 3-line form at 92 px overlaps the 5. Use `"hook": {"lines": ["Hooked behind", "the 8 in league?"], "at": [444, 500]}`
   (57.5 px clear, kit fonts).
6. **VO lines** (Package). VO2 (10 words) and VO3 (9) break "< 9". Use `[wincing] The rail right across from it... clean miss.`
   (8) and `[conspiratorial] Picture its twin behind the rail.` (6). The chalk ring and line show "aim there". VO4 speaks a
   Regular-tier number as if it were about people. Use `[satisfied] Clean hit. No ball in hand.` once item 1 makes that true, or
   `[satisfied] Pocketed. No ball in hand.` with fix 2(a).
7. **The count line** (Truth). Use `Regular: 499 of 500 hit it (rail spot: 2)` (B3), re-counted with the rail-after-contact rule
   and at the new power or layout. With 2(b), the template's +48 f count swap has no anchor.
8. **Ring placement**: it sits at world x 836, past the felt (780), with the world mask from x 862. Check in the dry-run that the
   ring and its dashed line show at the fix framing and inside BOX x ≤ 940.
9. **Caption**: add a US marker. Use
   `Don't aim at the rail across from your ball. Picture its twin behind the rail and aim there. Works on any bar table, league night or not.`
   The closing line needs B1.

## Distinctness check

| Pair | Verdict |
|---|---|
| Q1 vs callit-1 | Too close: same trap mechanism, letter, faces and count (Q1 item 1). |
| Q1 vs re-edit | Same question (as the brief asks). The trap is different: the re-edit is a scratch, Q1 an object-ball clip. OK. |
| Q2 vs callit-1 / re-edit | Different mechanism (cue path / ghost spot, foul). OK. |
| Q1 vs Q2 | Different mechanism. The shared blocker number, task, count string and top-corner trap make them feel like one reel. Fix with Q2 item 1. |
| how-to 1 vs how-to 2 | Different skill (cue-ball control after a pot vs escaping a hook). OK. |
| how-to 1 vs posted | Same "low stops it" lesson as t2-sp19-d and v4-what-spin-10. New stake, old lesson (how-to 1 item 8). |

## Not checked

No kit plan or dry-run, no capture, no paths. The rail-after-contact doubts (Q1 T, how-to 2 A) and the 1.9 R gap in Q2's A are
read from the reported rest positions, not run. The hook boxes and ball clearances were computed with the kit's own `hook_layout`
and fonts. The framing feasibility comes from `camera.framing` by hand, with approximate pocket centres (top pockets at world
y ~235). Nothing was listened to (no VO yet). The 8-ft geometry (2.2352 x 1.1176 m) is not a 7-ft bar box, which is fine for the
game but not for "bar table" literalism. Not raised as an issue.
