# Kit changes

Every change to the kit, and every place where the kit differs from MOTION-SYSTEM.md, with the reason. Newest last.

## kit 1 (Phase B build)

Spec deviations (the smallest fix that keeps the spec's intent):

- **1.1 sim test.** A 120 Hz semi-implicit Euler is 3-6% off the closed-form springs (its own step error). The test runs the sim at 2400 Hz, which holds the 0.5%.
- **P2 creep.** The 0.1% frame-to-frame scale limit holds on the ramp (strike to pot). The S-cam return of the 2% after the pot steps up to 0.28% a frame; it still lands within 0.1% of base by pot + 17, and the gulp sits on top of it.
- **P6 slam test.** P6's own formula gives ty = -0.036 px at t0 + 10 (0 from t0 + 11). The test allows 0.05 px at t0 + 10 and holds 0.01 from t0 + 11.
- **Slab swap.** A face swapped to or from a sub-line keeps its tag and headline still only if both faces reserve the sub-line row: set `"reserve_sub": true` on the face without one. The slab refuses a swap that moves them.
- **Time model.** A take's path maps to take frames from the strike stamp + the strike lag, one app-clock step (dt) per frame. Default lags: strike 1 f; bb, rail, pocket 3 f. `kit lag` writes measured lags into the sidecar. On the launch takes, t2's pocket lag measures 2 (2.4): with it the s2 cut moves from f123 to f124. `test_launch.py` uses the sidecars as they come (default lags), so it asserts f123.
- **Launch cuts.** s2 is a match cut (camera travel 12 px, under the 80 px whip rule); s2 and s3 cut at rest + 2 f (`cut`, `cut_type` shot params in `runout`).
- **Capture judder (tool change 1).** 32 ms per frame alone left half steps about every 12.5 frames (26 of 181 moving frames over 15%). The rest came from the app's pacer snapping to 60 Hz frames. `build-web.sh` also sets `globalThis.__frameMs = 16` in the scratch copy: 6 of 182 frames left, all under 6 px of movement (tracker noise about 1.3 px). QA 18 ignores moves under 4 px; `judder()` has a 1.5 px floor.
- **Points and framing.** Added the point form `{"path": id, "every": n}`, framing keys `"add"` (extra points on the default framing) and `"same"` (reuse an earlier shot's framing), and a dive on an event (`{"ev": "pocket:8"}`).
- **beats.** The onset envelope uses a trailing 10 ms window: a centred window put onsets 4 ms early. Onsets from the two bands within 25 ms count once; each onset is then placed to the sample on the full band (first sample 10% of the way to its peak). Tempo and phase come from one non-negative comb search (70-160 BPM in 0.5 ms steps, 1 ms phase steps, each onset weighted by its peak level and by (1 - d / 25 ms)), not from a cosine kernel: off-beat onsets subtracted from the true phase and put 100 BPM from 0.5 s at 0.5625 s. Drift is the 90th percentile of the grid error over every beat that has an onset within 60 ms; stable = drift <= 20 ms and an onset on >= 60% of the beats. On click tracks at 85-140 BPM with off-beat hats: BPM within 0.001, phase within 1 ms. On `tips-bounce_4`: 111.984 BPM, stable (drift 12.1 ms). Before: 112.218 BPM, not stable (drift 42 ms). The launch reel keeps the launch table's 112.345 BPM (its frames are fixed by it), and that grid drifts against the track (in-point 22 ms from an onset), so the launch spec keeps `beat_locked: false`.
- **Music is source-agnostic.** `music.file` is any audio file (absolute, or a name under `RUNOUT_MUSIC`). `beat_locked: false` makes QA 6 and 7 warn, not fail (r2: QA 7 now has two FAIL floors that also apply then, below). Only one continuous music segment is made (no joins yet: QA 14 passes trivially).
- **plan.** The static QA checks (2, 6, 10, 14, 15, 19-23, 25, 26) run from `qa.py`, not from `timeline.py`, so `plan` and `qa` share one rule set.
- **QA 4.** Each sound is measured on its own onset, in a window from 8 ms after the previous sound's onset to 1 ms before the next sound. A sound that starts under a louder tail (envelope over half its peak, at the master gain, in the 20 ms before) has no onset to hear: it is listed in the note, not measured (on the launch reel: the pocket at f104 under the f103 rail, and a whoosh).
- **QA 13.** The 0.5 s after the logo (QA 12 asks for it) is part of the close silence.
- **QA 17, 29.** From END - 4 in a dive the disc and the Ground lerp hide the table by design: not checked. QA 17 ignores a ball under the slab.
- **QA 21.** The settle limit is max(2 px, 0.3% of the travel), so a long follow move is not failed for a sub-pixel tail.
- **QA 22.** On a shot with a follow, only the cue ball is held to BOX before follow + 17 f (P4: the camera brings the rest in).
- **QA 23.** A slab exit counts as one more frame up; the 6 f slab/felt text rule does not apply on a pot or beat frame; "k OF N" reads as one word.
- **QA 24.** Checked only at s >= 1.08 (full mask alpha), 2 px off the ramp edge (4:2:0 chroma), and 40 px around the slab (a flipping slab is wider in perspective).
- **QA 27.** "Identical" means no more than 0.1% of px change over 12 levels: h264 settles a few px after the card stops.
- **Felt chalk.** Not drawn when s > 6 (deep in the dive), where it would be a huge smear.
- **Templates.** `quiz` creeps from strike to pot. The `hook` template has no `hook.vo` (no VO in `runout`; quiz and tip VO come from their own `vo`).
- **4.1 sounds.** Synths: rail, whoosh, thud, knock, slam, flip, tap, scratch. App samples: strike, click, pocket, countdown tick.
- **Model names.** The copy of `MOTION-SYSTEM.md` here names the reviewer as "a separate reviewer agent" (no model names in the repo).
- **Tools.** `chain.mjs` reads a recipe (tool change 3); `lib.mjs` defaults `REPO` to the repo that holds it.

## kit 1, code review r1

- **QA 20, timeline rules (P5).** `plan` and `qa` now fail: a shot rate outside 0.95-1.05; a hit-stop not on a `bb` or `strike` event, or more than 2 hit-stops; a shot that shows frames outside its take; a slab entry, mark, caption, cut, follow or pull-out time with no cause (a beat, an event, or f0; a bare frame or seconds number is not a cause). QA 21 fails a creep over 3%. QA 23 fails a caption over 4 words or 372 px, or one at rest for less than its read time.
- **Aim hold is a warning (P5).** The spec asks for >= 12 f of aim after the camera settles. The approved launch reel holds 4, 9, 11 and 8 f on s2-s5, so a FAIL would fail it. QA 20 warns instead. A match cut's camera move is hidden by the cut and does not count as a move.
- **Countdown captions.** A caption with `tick` (the quiz countdown digits) is a beat clock, not a read: QA 23 does not hold it to the read time.
- **QA 2.** Fails when the end card is longer than its template's share (runout 25%, quiz 15%, tip 13%).
- **Kick trail (P9).** The spec table gives a kick the object ball's trail from `bb` to the pot. The template draws the cue ball from `strike` to `bb:0`: in a kick the cue ball's rail path is the shot, and the object ball path is short.
- **Quiz timing (P3).** At its defaults the quiz failed its own gate: the tease face was up 54 f (read time 69 f), and the table was still for 85 f after the answer pot (QA 16 allows 15). A creep does not fix this (3% over 100 f moves an edge under 0.1 px a frame, and the spec says creep alone is not change). The trap moves to b20 (tease up 72 f). A now cuts to T at `answer_cut` (default b12, the first beat after A's rest) in place of b16, and T's live pre-roll carries the answer face to the b16 tease flip. VO3 starts after that cut (a word may not cross a cut). Reel length and END do not change. MOTION-SYSTEM.md 5.2 has the new Q5-Q7 rows.
- **QA 9 (P7).** A strike inside a VO line, or less than 0.1 s after it, fails. Ticks duck under words like clicks and rails; words get a 0.05 s pad (`WORD_PAD`) for the duck and the check.
- **QA 15 (P6).** Quiz: answer strike <= 5.0 s, picture change on every frame f1-f72, and the take spec's `aims` dwell the same +-3 f on every option. All templates: a hook of <= 4 words is on <= 2 lines, else <= 4.
- **QA 23 claims (A6).** Each allowed phrase is removed from a text before the claim words are searched, so an allowed phrase clears only itself. This is still a keyword screen: a person reads every claim.
- **QA 22, 25 (A7, A8).** A text mark's half-box is half its measured width. The slab rect is masked out of the red-px count while the slab is up.
- **Trail fade (P11).** The tail fades over 12 reel frames, not take frames, so a 3x ramp does not fade it 3x faster. The pocket lag stays fitted on the engine path: the strike lag is fitted on the picture and QA 5 cross-checks both on the picture.
- **Jolt (A12).** The slam jolt shifts layers 2-6 as one picture (MOTION-SYSTEM.md 2.0).
- **Take frames (A9).** The kit takes the nearest take frame, half up. A rate other than 1 repeats or drops a frame; QA 20 holds the rate to 0.95-1.05.
- **Removed.** Tokens `CENTRE`, `PXM`, `TABLE`, `TABLE_L`, `TABLE_W`, `FELT_C`, `SLAM_SETTLE`, `GULP_LEN`, `POP_LEN`, `SFX_LAG`; `camera.to_world`; `motion.gravity`; `lib.mjs` `px`. Nothing called them.
- **Tools (S5).** `sweep.mjs` imports the engine and the shot loop (`play`) from `lib.mjs`; the launch take paths do not change.
- **QA 7.** An 8th beat with no onset within 60 ms is a rest in the music, not drift (the same rule as `beats()`).
- **Hook position.** The `hook` template takes an optional `hook.at`: a `close_pull` open frames the balls close, and the default place can sit on a ball.
- **Chain tools (Pilot 2).** `chain.mjs`: draw scores the cue ball's travel back along the shot line (it was any direction); follow uses powers 0.25-0.45 (0.45-0.65 rejected almost every layout under the 2.2 s roll limit); a `kick` generator (the cue ball meets a rail before the object ball); `two_rails` counts only rails more than 12 cm from a pocket and limits the roll after the pot to 2.4 s; the first shot may be any type (a stop keeps the fixed opening layout; any other type starts from the cue ball at (0.56, 0.56) and may use a side pocket). `sweep.mjs paths` writes 0.1 mm, not 1 mm: a 1 mm step is a 0.6 px jitter at hires, which `judder()` read as uneven steps.
- **Hook place (Pilot 2 draft 2).** The default hook centre is the felt's middle, x 444 (`HOOK_AT`), not x 300: at x 300 "4 balls." sat on the left rail. QA 15 fails a hook box off the felt (x 108-780). The synthetic ball 2 moves to (1.45, 0.3) to stay 36 px clear of the hook.

## kit 1, code review r2

- **QA 12.** The tail after the logo is measured to N / FPS, not to the end of the decoded audio. The AAC encoder pads 0 to 20 ms past the last frame, by frame count, and 3 of every 16 lengths failed.
- **QA 7 floor.** The rest filter stays, with two FAILs under it (also when `beat_locked` is false): fewer than half the beats from the in-point to END have an onset within 60 ms; or `beats` is stable and the spec tempo and the track tempo are more than 20 ms apart by END. The launch spec (112.345 on a 111.974 track, 46 ms by END) now fails QA 7.
- **Onsets (`sound.onsets`).** An onset is placed by walking back from the peak to the last sample under 10% of the rise over the background, the highest level 20-10 ms before the novelty frame (it was the first sample over 10% of the rise from the window minimum). A sustained pad rippled over that minimum and put onsets 12-19 ms early (`make_music`); now within 1 ms. On the launch track `beats` now reads 111.974 BPM (was 111.984), first beat 15.6 ms later, drift 15.5 ms (was 12.1), still stable.
- **QA 4.** A pot sound under a louder tail (often one frame after a rail) is still not measured, but QA 4 is now a WARN that names its frame, not a PASS. Other sounds under a louder tail stay in the note. On launch: pocket f104.
- **QA 15, quiz.** With no aim dwells in the take spec (no `<take>.spec.json`, or no `aims` in it), the no-spoiler dwell check cannot run: QA 15 is a WARN that says so, not a PASS.
- **Aim hold floor (QA 20).** A strike before the camera settles (hold < 0 f) fails again: the camera still moves at the strike. A hold of 0 to 11 f stays a WARN (the launch holds 4, 9, 11 and 8 f). Pilot 2's s3 (-3 f) and s4 (-4 f) now fail.
- **Master (R2-10).** `master` keeps one loudness target: it carries the offset between the encoded file and the pre-encode measure into the next pre-encode check. Before, the two checks pulled the gain apart for 20 rounds when the offset was over 0.5 LU (white noise).
- **QA 12 audio length (R3-2).** With the tail on the timeline, nothing checked the file's audio. QA 12 now also fails when the decoded audio ends outside 0 to +25 ms (one AAC frame) of N / FPS (-1 ms allowed for rounding).
- **QA 7 tempo fold (R3-3).** The tempo floor compares the spec with the track tempo, its double or its half, whichever is nearest. `beats` can read a slow track with off-beat hats at double tempo (R2-4, open); a spec with the true tempo now passes.
- **Bar-start margin (R3-1).** `beats` reports `bar_margin`: how far the best bar phase's low-band energy is ahead of the next (`kit beats` prints it). Under 15% the bar start is a guess, and an in-point off it is a QA 7 WARN, not a FAIL, also on a locked reel. On the launch track the margin is 1% (a kick on every beat). The pick itself is unchanged (measuring the accent over a window after the beat is not done).
