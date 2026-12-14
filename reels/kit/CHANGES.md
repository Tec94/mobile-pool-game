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
- **Music is source-agnostic.** `music.file` is any audio file (absolute, or a name under `RUNOUT_MUSIC`). `beat_locked: false` makes QA 6 and 7 warn, not fail. Only one continuous music segment is made (no joins yet: QA 14 passes trivially).
- **plan.** The static QA checks (2, 6, 10, 14, 15, 19-23, 25, 26) run from `qa.py`, not from `timeline.py`, so `plan` and `qa` share one rule set.
- **QA 4.** A sound that starts under a louder tail (envelope over half its peak in the 20 ms before) is listed, not measured; the onset window stops at the next sound. The synth whoosh starts at its 10% point (3 ms fade-in), so its heard onset is on the cut.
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
