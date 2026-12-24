# B3 quiz + how-to designs: review 2 (2026-12-20, check-only)

Reviewer: same as review 1. Read: `quiz-howto.md` v2, `takes/*/{reel.json, *.spec.json, CHECKS.md}`, `design/rr.mjs`, `tl.mjs`.
Kit at this checkout: `templates.py` (quiz, tip, expand), `render.py` (SPEC_KEYS, SHOT_KEYS, end card), `timeline.py` (frame,
pts, cuts), `camera.py` (framing, follow, default_pts, creep), `draw.py` (Face, marks, hook_layout), `sound.py` (VO start),
`qa.py` (c6, c15, c16, c22, c23, timeline_rules), `tokens.py`.
Ran (no takes, no engine): `templates.expand` + the SPEC/SHOT key checks on all 4 drafts, `draw.hook_layout` with the kit fonts,
`camera.framing` on the draft points. `python -m reels.kit plan` needs take sidecars ("capture the take first"), so not run.
Frame maths below uses the drafts' world px and the CHECKS.md timelines (30 fps; quiz 18 f/beat, tip 21.18 f/beat).

## Scores

| Reel | Hook | Clarity | Truth | Package | Overall | Verdict |
|---|---|---|---|---|---|---|
| quiz-pocket-1 | 8.5 | 8.0 | 8.5 | 6.5 | 7.9 | FAIL |
| quiz-pocket-2 | 8.5 | 8.5 | 9.0 | 7.5 | 8.4 | FAIL |
| howto-1 | 8.0 | 8.5 | 9.0 | 7.0 | 8.1 | FAIL |
| howto-2 | 8.5 | 7.5 | 8.5 | 5.5 | 7.5 | FAIL (blocked) |

The truth work is now good: every number has a command, a filmed-line stroke and a legality check (`rr.mjs`). What fails is the
build: none of the four drafts would get through `kit qa`. Q2 and howto-1 need spec edits only, and should reach about 9 with them.
Q1 and howto-2 each need a new stroke: Q1's trap and howto-2's fix both stop moving well before END.

## quiz-pocket-1

Round-1 items: 1 new puzzle (replaces the rotation) OK · 2 T legal (the 5 drops) OK · 3 counted at the filmed line OK · 4 "The white
stays clear" backed at 0.65 (Pro 497, 0 scratch) OK · 5 hook at default, 300+ px clear OK · **6 letters NOT clear (N4)**; smin 1.0
alone fits A but not T (N3) · 7 ring at pocket 5 OK · 8 B decoy 0/801 OK · 9 b14/b14 OK · 10 VO4 5 words OK · 11 caption and
first comment OK · 12 cover OK.

New problems:
- **N1 `note_trim` breaks the build.** Not a shot key: `render.py:34` raises `shot T: unknown keys ['note_trim']`. Remove it
  (see N2 for the real fix).
- **N2 T stops 37 f before END (blocking).** Sync bb:8 at b18 = f324 → 8 drops f338, 5 drops f362, rest f395, app result card
  ~f405, END b24 = f432. Three failures: QA16 still run 37 f (max 15); the lost-game card is on screen for 27 f; QA6 (blocking)
  both pots are off the grid: the 8 is 5 f from b18.5, the 5 is 2.4 f from b20 (max 1 f). A rest-frame freeze would not help,
  because it is still a still run. Fix: re-tune T inside C's window (aim ±, power 0.5-0.8, or a touch of follow) for a stroke where
  (a) balls move until ≥ 108 f after the sync event (rest > END), and (b) every pot is within 1 f of a beat or half beat. Simplest
  target: a C stroke where only the 8 drops. Then set `trap.event` to `pocket:8` (flip on the drop, VO4 at `T.pocket:8+8f`) and
  you have one pot on b18. Re-run `rr.mjs` and noisy counts there.
- **N3 T framing puts its pot off-screen.** T is `frame: same A`. A's default follow points fit at s 1.0, cx 275.5. That puts
  pocket 1, where the 5 drops in T, at screen x 1063: outside BOX (QA22 FAIL). Fix the A follow so A and T share a frame:
  `{"id":"A","follow":{"at":"b4","smin":1,"pts":[{"pocket":3},{"pocket":1},{"pocket":5},{"ball":0},{"ball":5}]}}`.
  This gives s 1.0, cx 473.5, cy 580: pocket 3 at (156, 615), pocket 1 at (864, 615), pocket 5 at (136, 1304), the cue at
  (252, 1457). At full creep (3%) the pockets are at (145, 605), (874, 605) and (123, 1314): all inside. (If N2 drops the 5 pot,
  keep this anyway, so the C letter stays in view.)
- **N4 Letters cross y 270 at f0.** QA22 boxes a letter at ±0.6 × 129 = 77 px, so an offset of y 100 (centre y 335) puts the top
  at 257.6. Use `off` y **120** for A and C (box 278-432, clear of the hook box at 465). In the N3 frame they sit at (226, 735)
  and (794, 735).
- **N5 Two slab faces are short of read time (QA23).** The tease "LEAGUE NIGHT / Picked C? / Easiest cut on the table…" is 9 words
  and needs 76.5 f; b14 → b18 gives 72. Use `tease_sub` "The easy cut…" (7 words, 61.5 f). The count "Pro: the 8 drops 500 of
  500" is 7 words and needs 61.5 f; b21 → END gives 54. Use "Pro: 500 of 500 lose" (46.5 f). Note that QA's "N OF N" grouping
  matches upper case only.
- **N6 The answer strike and take window.** Pot b10 = f180 and pot +1.035 s put the strike at f149 (4.97 s, 1 f under the
  5.0 s cap). A's `pre` 4.7 starts the take at reel f8, so `timeline_rules` fails with "shows take frames -8.." and f1-f8 are
  static (QA15 "quiz aim not moving"). Fix: `answer_beat` 9.5 (pot f171, strike f140 = 4.67 s) and A `pre` 5.0, so the take
  starts at f-10.
- N7 The countdown at (560, 1250): in the current frame the 5 sits about 4 px from the digit box. In the N3 frame the balls are at
  x 240-303, which is clear. Check it again in the dry run.
- N8 (note) "Where does the white go after contact" sits next to the tangent-line idea the doc says trial-nobody-1 owns. The
  stake (losing on the 8) makes it different enough. Not scored.

## quiz-pocket-2

Round-1 items: 1 renumbered to the 11, new task and count OK · **2 the layout moved (cue y 1082) but the framing is NOT fixed
(N2)** · 3 count = foul at the filmed line and power; the control has the 8 at its final spot OK · 4 ghost ring + 2 f hit-stop OK ·
5 A leaves the 11 untouched (checked) OK · 6 hover 9 f; dwells 9/12/12 f are within ±3 OK · 7 VO OK · 8 b14/b14 OK · 9 caption
and comment OK · 10 OK · 11 no line (needs kit end-off, below).

New problems:
- **N1 Letters cross y 270 at f0**: same as Q1 N4. Use `off` y 120.
- **N2 `follow.smin` 1 does not give s 1.0.** The kit uses s = max(smin, min(smax, fit)). The default points (cue, 5, pocket 5,
  cue rest) fit at **s 1.37**, which puts letters A/C at screen y ≈ 84, in the IG top band (QA22 FAIL). The red trap letter and the
  verdict letters are then out of view. The cue rest (world y 1137 → screen 1517) is what forces the zoom. Fix:
  `{"id":"A","follow":{"at":"b4","smin":1,"pts":[{"pocket":3,"off":[70,120]},{"pocket":1,"off":[-70,120]},{"pocket":5},{"ball":0},{"ball":5}]}}`.
  This gives s 1.0, cx 438.5, cy 580: letters at y 735, pocket 5 at (170, 1304), the cue at (608, 1462), the ghost ring at
  (540, 1397). The cue is not BOX-checked; the 5, its pocket and the contact are.
- **N3 The answer strike is late.** Pot +0.951 s at b10 → strike f151.5 = **5.05 s > 5.0 s** (QA15 FAIL). The take also starts
  at f10.5 (`timeline_rules` FAIL; f1-f10 static). Fix: `answer_beat` 9.5 and A `pre` 5.0 → strike f142.5 (4.75 s), take from
  f-7.5. The "1" still leaves at f138, before the strike.
- N4 The tease read (69 of 72 f) passes only with the 2-word `LEAGUE NIGHT` tag. With the kit's current default ("CALL IT #1")
  it fails, so this needs the `tag` kit change.
- N5 The countdown at (690, 1250): in the N2 frame the 8 is about 46 px from the digit box. OK; check in the dry run.
- N6 T rest f443 > END f432 (11 f margin). Confirm with `take validate` that the app's foul toast comes after END.

## howto-1 (new tip: "Drop the English")

Round-1 items are mostly moot (new tip). Carried over: aims move continuously OK · fix b16 = 11.3 s OK · A `pre` 3.0 OK · VO
8/7/6/6 words OK · count names the tier OK · new lesson, cover, US caption OK · **B `pre` still 0.03 s short (N2) · hook does not
fit (N1)**.

The truth is strong: centre ball Pro 500 / Regular 486, side 0.3 Pro 0 / Regular 65. B's miss is legal. The physics (squirt and
throw) is right.

New problems:
- **N1 The hook crashes the build.** `hook_size` raises: "on easy league shots?" is 843 px at the 72 px floor (max 620). Use
  `["Do you put", "English on easy", "league shots?"]` (8 words, 3 lines ≤ 4): 75 px, 151+ px from every ball at (444, 540).
- **N2 B take window.** Strike at f103 with `pre` 3.4 (102 f) → reel f0 = take frame -1 (`timeline_rules` FAIL; f0 = f1 →
  QA15 "no change at f1"). Use `pre` 3.5.
- **N3 The fix pocket is off-screen.** B has no pot, so `default_pts` = cue start + cue rest → s 1.42. Pocket 4 lands at screen
  x 1209, and A (`same B`) pots there → QA22 BOX FAIL. The 5 is at x 855. Fix:
  `{"id":"B","sync":["strike","f103"],"follow":{"at":"b4","smin":1,"pts":[{"ball":0},{"ball":5},{"pocket":4},{"ball":0,"take":"B"}]}}`.
  This gives s 1.17: pocket 4 at (858, 1435), (863, 1443) at full creep.
- **N4 The spin aid is off the felt.** `{"ball":0,"off":[-150,0]}` = world x 59, which is over the rail. On screen it lands at
  x ≈ -33 (N3 frame) or 130 (current frame). QA22 checks only the y bands, so it passes QA and nobody sees it. Use `off`
  `[100,-150]` → world (309, 709), screen (259, 1183): clear of the balls and the cue→5 line (y ≈ 850).
- **N5 The count is short of read time.** "Regular: 486 of 500 in (English: 65)" is 7 words and needs 61.5 f; the swap at pot +48
  (f387) → END b21 (f444.7) gives 57.7 → QA23 FAIL. Use `end_beat` 22 (f466; A rests at f480, still after END).
- N6 The title only just passes its read time: slam b4 (f84.7) → mistake flip at `rail:5` (f132.8) = 48.1 f against 48 needed.
  If the event moves 1 f, it fails. Use `slam_beat` 3.5 (f74.1 → 58.7 f). The 8-word hook needs 69 f, so it still reads.

## howto-2 (mirror kick, re-laid out to pot the 5)

Round-1 items: 1 legal and pots (the re-layout) OK · 2 the template has its pot OK · 3 mistake `bb:8` OK · 4 power 0.7 reported OK ·
5 hook at [444, 500] OK (62.5 px; the nearest ball is the **5**, not the 8 as the doc says) · 6 VO mostly OK (N6) · 7 count tier
OK · **8 ring NOT on screen (N3)** · 9 caption OK.

New problems:
- **N1 Nothing moves after the pot (blocking).** In A the 5 is the last ball moving and drops at rest (pot = rest = +2.490 s).
  From the pot (b16, f339) to END (b21, f445) only the slab changes: still runs of about 38 f and 48 f either side of the count
  swap (QA16 FAIL). A's take (post 1.5 s) also ends at f384, so the shot shows frames past the take (`timeline_rules` FAIL). The tip
  template assumes the white keeps rolling after the fix pot. Fix: pick a new A stroke where balls keep moving ≥ 3.6 s after the pot
  (filter the `search7.mjs` hits on rest − pot ≥ 3.6 s; more power, or the 5 nearer pocket 3 so it drops early and the white runs
  on). Set `post` so the take runs past END. Then re-run `rr.mjs` and the noisy counts.
- **N2 The title is up 27 f against 54 needed** ("LEAGUE TIP / Kick at the mirror.", QA23 FAIL): slam b4 (f84.7), `bb:8` flip at
  f111.6. Fix: mistake `event` `rail:8` (+1.550 s → f149.5, 64.8 f up). The flip then lands as the 8 hits the cushion, 1.26 s
  after the contact. The other option, `slam_beat` 2.5, is off a bar start (5.3).
- **N3 The mirror and the fix pocket are off-screen.** Same cause as howto-1 N3. At s 1.42 the 5 is at x 1003 (outside BOX), the
  mirror ring at x 1175 (not visible), and pocket 3 at (133, 266), so A's pot fails QA22 BOX. Fix:
  `"follow":{"at":"b4","smin":1,"pts":[{"ball":0},{"ball":5},{"m":[1.5427,-0.0724]},{"pocket":3},{"ball":0,"take":"B"}]}` on B.
  This gives s 1.01: the cue at (439, 1368), the 5 at (747, 1139), the mirror at (869, 1139), pocket 3 at (131, 702), (121, 696)
  at full creep.
- **N4 B `pre` 3.4**: same as howto-1 N2. Use 3.5.
- **N5 The count needs 69 f and has 57.7.** "Pro: 417 of 500 in (rail spot: 0)" is 8 words. Use "Pro: 417/500 in (rail spot: 0)"
  (54 f), or `end_beat` 22 together with N1.
- N6 VO2 is 7 words in a 2.57 s slot (VO3 at b9+4f), which overruns at 2.6 w/s. Use `[wincing] Rail spot... right into the 8.` (6).

## Spec keys and params the drafts assume, against the kit at this checkout

| Key / param | Supported? | Where / smallest fix |
|---|---|---|
| `follow.smin` | Yes, as a floor only | `camera.py:82`. s = max(smin, min(smax, fit)). To get s 1.0 also pass `follow.pts` (supported, `camera.py:81`; any `tl.pts` form: `{pocket}`, `{ball}`, `{ball,take}`, `{m}`, `off`). Spec fix: see Q1 N3, Q2 N2, howto N3. |
| `note_trim: "rest"` | **No**: build error | `render.py:34` rejects unknown shot keys. No kit change worth making: a freeze is still a QA16 still run. Spec fix: drop it and re-tune T (Q1 N2). |
| ring `color: "red"` | Yes | `draw.py:16/288` (`COLOR` has red); `r` is honoured too. |
| `spin` aid with `tip` | Yes | `draw.py:306-309`: `at`, `tip [a,b]`, `r` (54), optional `label`. QA22 checks only the y bands, not whether it is on screen (howto-1 N4). |
| VO `start` as an event expression (`T.bb:8+8f`, `B.rail:5+6f`, `b12+4f`, `A.pocket:5+6f`) | Yes | `sound.py:161` → `tl.frame` (TEXPR: prefix, event[:ball][#n], ±Nf). |
| shot overrides by id | Yes | `templates.expand:146`. The merge is shallow: an override's `follow` replaces the whole template follow (keep `"at"`). |
| top-level `hook` (`at`, `open`) | Yes | `expand` puts top-level keys on top; `hook` is in SPEC_KEYS; `hook_layout` reads `at`. Keep `"open":"wide"` (howto-2 does). |
| `sync: ["strike","f103"]` | Yes | Frame time expression (`timeline.py:94`). |
| `hit_stop` on T at `bb:11` | Yes | SHOT_KEYS; ≤ 3 f; ≤ 2 per reel (A + T = 2); `bb`/`strike` only. |
| `countdown_at` / `countdown_size`, `answer_cut`, `tease_at`, `answer_beat`, `slam_beat`, `end_beat`, `cover_hook`, aids `shot`/`t0`/`t1`, `{m:[x,y]}` points, events `rail:5`/`bb:8`/`bb:11`/`pocket:8` | Yes | Template params / `timeline.pts` / `EVENTS`. |
| `tag` (LEAGUE NIGHT / LEAGUE TIP) | **No**: silently ignored | Not in DEFAULTS; quiz/tip series faces get the default tag ("CALL IT #1", "HOW TO #1"). `draw.Face` already reads `d['tag']`. Kit change (about 3 lines): DEFAULTS `'tag': None` for quiz and tip; in `quiz()` add `**({'tag': p['tag']} if p['tag'] else {})` to the series and tease faces; in `tip()` to the title and reset faces. Q2's tease read depends on it (Q2 N4). |
| `end_lines: []` = "no end card" | **No** | `render.py:45/98` still draws the logo + RUNOUT card (no lines) for END_TAIL, and QA 2 (N == END + 62), 12 (logo VO / close audio) and 27 still expect it. Kit change: `end: null` (or `lines: null`) → N = END (+ the close card), no logo VO, skip the end rows of QA 2/12/27. |
| 1.5 s "Free on iPhone. / Link in bio." card on quiz/tip | **No** (coordinator adding) | Only `story.py` has `close`; `'iphone'` is in `tokens.BANNED` (QA 23). Needs a quiz/tip `close` key plus the exemption for that one string. |

Not params, but QA rules the drafts did not check and fail: answer strike ≤ 5.0 s (QA15), take window ≥ 0
(`timeline_rules`), slab read times (QA23), still runs (QA16), pots within 1 f of a beat or half beat (QA6), BOX on every pot
(QA22), letter boxes ≥ y 270 at f0 (QA22). Run these by hand in `mkspecs.mjs`, or ask for a take-free `kit plan` that skips the
sidecars.

## Not checked

No capture, no dry run, no engine runs: every timeline is from CHECKS.md. The pocket centres are approximate (world y ~235 for the
top pockets), so the framing margins (8-15 px) need the dry run. Draw-on and flip animation lengths are not modelled in the
still-run estimates. The app's UI events (result card, foul toast) are estimated at rest +0.33 s, as the doc does.
