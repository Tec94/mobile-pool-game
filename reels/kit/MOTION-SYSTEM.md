# Runout reel motion system (v1, 2026-12-13)

Spec for the builder (Phase B). Implement it as the Python package `reels/kit/` in the `mobile-pool-game` repo. Every Runout reel after this is a spec file rendered by this kit and passed by its gate.

- Sources audited: `reels/system/BRIEF.md`, `reels/launch-motion/CONCEPTS.md` + `review-r1..r4.md` + the final mp4, `brand/brand-kit.md`, `reels/strategy/DISCOVERY-VS-FUNNEL.md`, toolchains in `/home/claude/reels-src/` (`kit/`, `lm/`, `tools/`, `ed/`, `trial/`), trial `PHASE-C.md` and `REVIEW-BRIEF.md`, v4 `BUILD-BRIEF.md` and `audit-clip-words.md`, the app's `src/sound/mix.ts`.
- Where this file and `brand-kit.md` disagree, this file wins. Three brand-kit rules are replaced: "hard cuts only, no moves" (now section 1-2), "slab on frame 0" (now section 3.1), "end card all up at the cut" (now P13).
- Nobody in this pipeline can listen. Every sound rule below is a measurement. Jack's ear is the only listening check.

## 0. Terms and coordinates

| Term | Meaning |
|---|---|
| Canvas | 1080x1920, 30 fps. Frame index `f` from 0. Time = f / 30. |
| Take | One capture: `<p>.mp4` + `<p>.json` sidecar (engine events, px mapping) + `<p>.paths.json` (engine ball paths). |
| World px | Reel px of the raw capture at camera scale 1.00 ("wide"). A hires take (1620x2880) is 1.5 take px per world px. Table metres to world px comes from each take's own `mapping.note` (`px = a - k*y, py = b - k*x`, divided by `view.sc`). At the standard 360x640 viewport: 601.03 px/m, felt x 108-780, y 252-1596, table with rails x 24-864, y 168-1680, ball radius 17.2 px. |
| Camera | `c = (s, cx, cy)`. World point (cx, cy) shows at screen (540, 960). `screen = s * (world - (cx, cy)) + (540, 960)`. Wide = (1.00, 540, 960). |
| P | Pot frame: the last reel frame the potted ball is visible on the lip. Engine `pocket` stamp + lag, through the timeline. |
| BOX | (60, 600, 940, 1470): where a shot's cue ball, object ball, target pocket and the rail or blocker that matters must sit while the slab is up. |
| Zones | IG top y 0-269. IG caption y 1500-1920. Action column x 940-1080, y 1000-1750. Slab slot x 48-1032, y 290-540. Type floor 42 px. |
| `bf(n)` | Beat frame: `floor(n * beat_s * 30 + 0.5)`, `beat_s = 60 / bpm`. Beat 0 = frame 0 = the music in-point. Store `bpm` to 3 decimals: a 0.05 BPM error moves b18 by a frame. |
| Time expression | Used everywhere in specs. A number = seconds. `"f123"` = reel frame. `"b6.5"` = beat. `"A.pocket:5"`, `"A.strike"`, `"A.bb:0"` (first ball-ball contact of ball 0), `"A.rail:4#1"` (second rail event of ball 4), `"A.rest"` (all balls at rest), `"A.end"`: an event of take A, lag-corrected, mapped to a reel frame. Optional offset `+3f`, `-0.2`. Inside a shot the take prefix may be left out. |

## 1. Motion tokens

One table. Code lives in `tokens.py`. No other spring, easing or duration may appear in a reel.

### 1.1 Springs (unit step response, closed form, `m = 1`)

| Token | k | c | zeta | Overshoot | Within 1% | Within 0.33% | Peak speed at | Use |
|---|---|---|---|---|---|---|---|---|
| S-cam | 120 | 20 | 0.913 | 0.1% | 0.49 s (15 f) | 0.54 s (17 f) | 0.093 s (2.8 f) | every camera move |
| S-pop | 260 | 20 | 0.620 | 8.3% | 0.39 s (12 f) | 0.59 s | 0.071 s | chalk words, wordmark letters |
| S-bounce | 320 | 16 | 0.447 | 20.8% | 0.49 s | 0.67 s | 0.069 s | pocket gulp only (as an impulse, see P5) |
| S-land | 320 | 20 | 0.559 | 12.0% | 0.48 s (15 f) | 0.53 s | 0.066 s | end-card icon |

- Step values per frame (for tests). S-cam f0-f18: 0, .053, .172, .313, .451, .575, .679, .764, .830, .880, .918, .945, .964, .977, .986, .992, .996, .998, 1.000. S-pop f0-f8: 0, .114, .355, .612, .823, .968, 1.049, 1.081, 1.080.
- S-land is new as a name only: launch r1 raised the icon's damping from 16 to 20 so the card is still in time.
- Sim rate: evaluate the closed form at the frame time. It must equal a 120 Hz semi-implicit Euler simulation of the same k, c within 0.5% of travel at every frame (test). Blur sub-frames evaluate at fractional frame times.

### 1.2 Easings

| Token | Value | Use |
|---|---|---|
| E-out | cubic-bezier(0.23, 1, 0.32, 1) | every entrance or exit that is not a spring (same as the app's EASE_OUT) |
| E-inout | cubic-bezier(0.77, 0, 0.175, 1) | the dive only |
| Linear | t | camera creep, slab flip rotation, strike mark, trail head |
| Gravity | `1 - (1 - t)^2` on position (accelerating) | the slab slam's 3-frame drop only |

### 1.3 Durations (frames at 30 fps)

| Motion | Frames | Notes |
|---|---|---|
| Slab slam | drop 3, settled by 10 (0.34 s) | jolt 9 px during frames 3-6 |
| Slab flip | 3 out + 3 in | edge-on on the cause frame |
| Hook exit | 5 | opacity 1 to 0, 24 px up, E-out |
| Pocket ring | 9 | E-out |
| Gulp | visible 10 | impulse, see P5 |
| Camera move (frame, whip, follow, pull-out) | at rest by start + 17 | S-cam |
| Hit-stop | 2 (max 3) | P10 |
| Chalk line draw-on | `clamp(length_px / 1800, 0.2, 0.5)` s | answer line fixed 0.5 s, blocked line 0.2 s |
| Strike mark | 4 (0.12 s) | linear |
| Struck word dim | 5 | to 55% opacity, E-out |
| Chalk word pop | S-pop, visible motion 12 | opacity = clamp(spring) |
| Caption pop | 4 in, 3 out | P9 |
| Trail fade | tail: each point 12 f (0.4 s). hold: last 10 f before the cut | P8 |
| Dive | 10, last 3 lerp to Ground | E-inout |
| End card | at rest by END + 26 (0.85 s) | P13 |

### 1.4 Stagger

| Group | Offset |
|---|---|
| Chalk words popping as a set | 2 f |
| Wordmark letters | 1 f |
| End-card lines | 4 f |
| Pot frame P | gulp, ring, slab flip and pocket SFX all on P (no stagger) |

### 1.5 Blur

| Rule | Value |
|---|---|
| Shutter | 0.75 frame, centred on the frame time |
| When | frame-centre travel >= 4 px/frame or scale change >= 0.6%/frame. Otherwise 1 sample (no blur). |
| Blur length | 0.75 x that frame's camera travel, capped at 60 px (shorten the shutter to hold the cap) |
| Sub-frames | odd, `>= blur_px / 6`, min 3, max 11. Dive: 11 on its first 2 frames, then 33. No sub-frame comes from the other side of a cut: the camera resets on the cut frame (Pilot 1 d2 f252 blended two framings). |
| Never blurred | slab, captions, screen-fixed chalk, end card |

### 1.6 Rules

| Rule | Value |
|---|---|
| What may bounce | gulp (S-bounce), slab slam (kit curve, 15 px), end-card icon (S-land), chalk words and wordmark letters (S-pop). Nothing else. |
| What never bounces | the camera. Overshoot <= 1 px or 0.2% of travel, whichever is larger. |
| What never moves | text at rest (snap to whole px once offset < 0.25 px and speed < 0.1 px/f), the slab between slam and flips, slab tag and headline on a sub-line swap, anything in the IG zones, the end card after END + 26. |
| Min start scale | 0.6 for the icon, 0.9 for chalk words, 0.95 for captions. Nothing starts from scale 0. |
| Ease-in | only the dive (E-inout) and the slam drop (gravity). |
| Opacity | things appear from opacity 0 with motion, or hard on a cause frame (slab, ring). No crossfade between two pictures, ever. |
| Cause | every move, flip, cut and mark names its cause in the spec: a contact (strike, ball-ball, rail, pocket) or a beat. The schema has no way to start motion from a bare time unless it is a beat or f0. |
| Camera overlap | a camera move may start only when the previous one started >= 17 f earlier. Gulp (additive) and creep (multiplicative) are exempt. |
| Creep | <= 3% scale per shot, linear. It is released by a spring, never by a cut. |

## 2. Primitives

Each is one function. "Inputs" names the sidecar events it needs. "Test" is a pytest in `reels/kit/tests/`; all tests run without takes or music unless marked (takes).

### 2.0 Layer order (bottom to top)

| # | Layer | Space |
|---|---|---|
| 1 | Ground #101F1C | screen |
| 2 | Footage through the camera (with blur) | world |
| 3 | World masks (HUD, aim slider, power bar) to Ground when s > 1.00 | world |
| 4 | Felt chalk: trails, lines, rings, zones, letters, chalk words. Trails and lines have alpha 0 inside (ball radius + 1 px) of any ball on the table, so they sit under the balls. | world |
| 5 | Pocket ring | world |
| 6 | Dive disc | world |
| 7 | Hook chalk, captions | screen |
| 8 | Slab | screen |
| 9 | Dive Ground lerp, then the end card (replaces 1-8) | screen |

The slam jolt shifts layers 2-6 as one composed picture (Ground fills the rows it opens), so a mask or a chalk mark never slides off the footage under it.

### P1. Camera framing: `framing(pts, smin=1.12, smax=1.42, pad=70) -> (s, cx, cy)`

| | |
|---|---|
| Inputs | world points: cue ball start, object ball, target pocket, cue-ball rest (paths), plus the rail contact (bank), the blocker (jump), the path samples that matter. From sidecar `spec.balls`, `ev`, paths. |
| Behaviour | Bounding box of pts + pad each side. `s = clamp(min(880 / bw, 870 / bh), smin, smax)`. Centre the box on BOX's centre (500, 1035). Then the slab-band rule: screen y of world y 168 (table top edge) must be >= 548, or screen y of world y 252 (felt top) must be <= 290. If broken, shift cy by the smaller fix; if a pt then leaves BOX, lower s in 0.02 steps to smin and retry; if it still fails raise an error naming the shot. |
| Limits | Hires take (1620 wide): s <= 1.45. Normal take: s <= 1.30. Frame 0 is always wide (1.00) unless the hook opens `close_pull` (section 5.4). |
| World masks | When s > 1.00: Ground over world y < 167, world y > 1690 (the aim slider and spin ball) and world x > 862, alpha `clamp((s - 1) / 0.08)`, linear ramp over the 30 screen px outside each line. Applied to each blur sample with that sample's camera, and on through the dive. |
| Test | For 50 random point sets: every pt inside BOX; s within limits; slab-band rule holds. Mask: on a synthetic white frame at s 1.3, zero non-Ground px above (screen y of world 167) - 30 and right of (screen x of world 862) + 30 (launch r3 slivers). |
| Port | `lm/render.py` `framing`, `corner_frame`, `shot_pts`, `M`, the mask block in `frame()`. |

### P2. Camera creep: `creep(f, strike, pot, amount=0.02)`

| | |
|---|---|
| Inputs | `strike`, `pocket` events. Quiz lock-in: two beat frames instead. |
| Behaviour | Scale x `(1 + amount * clamp((f - strike) / (pot - strike)))`, linear. After `pot` the extra scale is multiplied by `1 - spring_S-cam(f - pot)`. amount 0.02 on played shots, 0.03 on a quiz lock-in. A shot's `creep` is a number (strike to the sync event) or a list; a list item may be `{amount, from, to}` with time expressions, e.g. a held finish after the last pot: `{"amount": 0.03, "from": "pocket:8+10f", "to": "b20"}` (the dive takes over before its release). |
| Test | Scale at pot = base x 1.02 +-0.0005; no frame-to-frame scale step > 0.1%; back within 0.1% of base by pot + 17. |
| Port | `lm/render.py` `cam_base` creep loop. |

### P3. Whip: `whip(f, start, a, b)` and the hidden cut

| | |
|---|---|
| Inputs | outgoing take `rest` (paths `t` after `strike`), `ui` events, both takes' ball positions. |
| Behaviour | `CUT = rest + 1`. Pull CUT up to 2 f earlier when an app banner (`ui` event) would show before it and every ball is within 0.5 px of rest. `start = CUT - 3`. Camera = `a + (b - a) * spring_S-cam((f - start) / 30)`. The take changes on frame CUT (peak camera speed is at start + 2.8 f). Blur per 1.5. Slow roll-outs are shortened by the tail ramp (section 3.3), never by cutting a moving ball. |
| Needs | camera travel >= 80 px or scale change >= 8%. Below that it is a match cut (section 3.2): no whoosh, no blur. |
| Test | Camera within 2 px of b by start + 17 for travel <= 600 px. Overshoot <= 1 px. Cut frame = start + 3. (takes) Max ball jump across the cut <= 2.0 px, target <= 0.5 (launch r4: 0.03-0.19). Frame-diff at the cut <= 2.0 x the median of the 4 frames each side (launch r3 pop: 23.8 against 1.5). |
| Port | `lm/render.py` `cam_base` whip loop, `CUT`, `WHIP0`, `footage` blur loop, `take_at`. |

### P4. Follow and pull-out: `follow(f, start, a, b)`

| | |
|---|---|
| Inputs | `strike`, the target ball, its pocket, the contact point (`bb` event x, y). |
| Behaviour | A second framing inside one take: S-cam step from the aim framing to the destination framing, `start = strike + 3`. Pull-out to wide after the last pot: `start = P + 5`. No cut. No continuous ball tracking in v1. |
| Needs | The cue ball stays on screen and outside the slab slot at every frame of the move; the target ball and pocket are inside BOX by pot - 8. `kit plan` fails otherwise (launch r1, r2). |
| Test | Same settle and overshoot numbers as P3. Simulated cue-ball screen y stays >= 560 through the move on the launch t5 data (takes). |
| Port | `lm/render.py` `follow_pts`, `FR5B`, `OUT0`. |

### P5. Pocket gulp + ring: `gulp(f, P, pocket)`, `pocket_ring(f, P, pocket, color)`

| | |
|---|---|
| Inputs | `pocket` event: ball, pocket index (world centre from HOLES through the mapping). |
| Gulp | For f >= P: camera scale x `(1 + 0.04 * bump((f - P + 1) / 30))` about the pocket centre (the pocket's screen position does not move). `bump` = S-bounce impulse response normalised to peak 1. Per frame from P: 0.757, 0.999, 0.873, 0.566, 0.234, -0.023, -0.168, -0.208, -0.176, -0.110, -0.042. Change from launch: launch started the gulp at P + 1; shifting it one frame puts its first frame on the pot frame. |
| Ring | World-anchored at the pocket centre. Stroke 12 px, radius `30 + 60 * E-out(u)`, opacity `1 - E-out(u)`, `u = (f - P) / 9`, drawn for f in P..P+8. Thin chalk grain. Chalk; blue #5B93F0 only when the pot is a quiz answer. |
| Test | Scale at P >= 1.025 x base; max 1.04 at P + 1; within 0.2% of base from P + 10. Pocket screen position constant within 0.5 px through the gulp. Ring radius 30 at P, 90 at P + 9, alpha 0 at P + 9. `gulp frame == ring frame == P` read from the manifest. |
| Port | `lm/render.py` `bump`, `cam` gulp loop, `ring`, `pocket_rings`. |

### P6. Slab slam: `slab_slam(f, t0, face)`

| | |
|---|---|
| Inputs | cause frame t0: a pot (trick-shot) or a beat (quiz, tip). Never f0 (section 3.1). |
| Behaviour | Visible from t0 at 60 px above the slot, full opacity. `dt = (f - t0) / 30`. dt < 0.1: `ty = -60 * (1 - (dt / 0.1)^2)`. 0.1 <= dt < 0.34: `q = (dt - 0.1) / 0.24`, `ty = -15 * abs(sin(q * pi)) * (1 - q)`, `sy = 1 - 0.07 * max(0, 1 - 4q)`. Footage jolt: `9 * sin((dt - 0.1) / 0.1 * pi)` px down for 0.1 < dt < 0.2. Slam SFX at t0 + 3. Geometry, lip, disc, type: brand kit, unchanged. |
| Test | ty = -60 at t0, 0 at t0 + 3; min sy 0.93 at t0 + 3; abs(ty) and abs(1 - sy) < 0.01 from t0 + 10; jolt peak 9 px between t0 + 4 and t0 + 5; jolt 0 outside t0 + 3..t0 + 6. |
| Port | `kit/kit.py` `Face`, `place_slab`, `perspective_coeffs`, `SERIES`, `ink_on`, `lip_of`; slam math from `lm/render.py` `slab`, `jolt`. |

### P7. Slab flip: `slab_flip(f, t0, old, new)`

| | |
|---|---|
| Inputs | cause frame t0: a pot or a beat. Sub-line swaps need no flip (headline and kind must match). |
| Behaviour | rotateX, perspective 1500 px, linear. Old face at t0 - 3, t0 - 2, t0 - 1: 0, 30, 60 deg. t0: edge-on (nothing drawn). New face at t0 + 1, t0 + 2: -60, -30 deg; flat from t0 + 3. Flip tick SFX at t0 - 3. Each face stays up >= max(1.6 s, read time). Exit before a dive: rotate 0 to 90 over 3 f, then gone. |
| Evidence rule | If a face names a shot ("Bank.", "Draw."), the chalk path of that shot's defining feature is on the felt for >= 12 f while the face is up (launch r4 fix 1). |
| Test | Rotation values on the 6 frames above; slab bbox height < 2 px at t0; tag and headline baselines identical across a sub-line swap (0 px). |
| Port | `kit/kit.py` `Reel.frame` flip branch (`flip_at: cut`), `Face.render` line boxes. |

### P8. Chalk: `chalk_line`, `chalk_ring`, `chalk_strike`, `chalk_trail`, `chalk_text`

All chalk is #EEF2EA with the grain mask; thin strokes use the thin grain. Blue only for a quiz answer. Supersample 2x. Felt chalk is world-anchored and rides with the camera.

| Mark | Signature | Behaviour | Test |
|---|---|---|---|
| Line | `chalk_line(pts, t0, draw=None, width=12, color)` | Draws on along its length from t0, E-out, duration per 1.3. Round caps and joins. Stops 36 px (at the 92% scale; scale with px/m) from a ball point's centre. Answer line: 15 px blue over a 21 px Ground underlay, 0.5 s, starts 5 f after its flip. Blocked: line 0.2 s, then a 72 px bar and the blocker's ring; `color: red` to match a red trap letter. | Drawn length / total = E-out(u) +-1%; no chalk px inside any ball's keep-out disc. |
| Ring | `chalk_ring(at, r=None, t0)` | 12 px stroke, radius = on-screen ball radius + 8 px. Appears on its cause frame. (The pocket ring is P5.) | Radius and stroke within 1 px. |
| Strike | `chalk_strike(word_box, t0)` | 15 px, -11 deg, word width + 30 px each side, drawn left to right in 4 f, linear. The struck word dims to 55% over 5 f. Scratch SFX at t0. | Length fraction 0.28, 0.56, 0.83, 1.0 on t0..t0+3. |
| Trail | `chalk_trail(take, ball, from_ev, to_ev, fade, gap_over=[])` | 12 px line along the engine path of `ball` between two events, sampled every 0.25 take frame. The head stays 2 take frames behind the ball. `fade="tail"`: each point fades over 12 f. `fade="hold"`: stays, then fades over the 10 f before the next cut. `gap_over`: alpha 0 within 32 world px of each listed ball's centre, so a jump reads as an arc with a gap over the blocker, never a line through it. Drawn under the balls (layer 4 keep-out). | Head lag = 2 take frames; alpha 0 inside the gap radius; alpha 0 on the frame before the cut for `hold` (launch r2 fix 5). |
| Text | `chalk_text(text, at, size, t0, anchor)` | Shantell Sans 700. Hook: up at f0, at rest, with a 9 px rgba(16,31,28,0.55) stroke behind. Pocket letters 129 px, 130 px from the pocket centre toward the felt middle. Words popping mid-reel: scale 0.9 to 1 and opacity 0 to 1 on S-pop, stagger 2 f. | Hook alpha = 1 and offset = 0 on f0; pop scale at t0 = 0.9; >= 42 px. |

Not allowed (brand): arrows, ticks, crosses, filled shapes, red on the felt, dashed lines, a mark over a ball that matters.

Port: `kit/kit.py` `mark_layers` (letter, ring, zone, spin, spot, line, answer, strike, blocked), `trim_strokes`, `grain`, `grain_thin`, `letter_label`, `spot_parts`; `lm/render.py` `trails`, `path_at`, `put`, `hook`, `deal`.

### P9. Caption pop: `caption(parts, t0, t1, at=(516, 1056), size=63)`

| | |
|---|---|
| Inputs | VO word onset measured on the waveform, or a beat. |
| Behaviour | Shantell 700, 63 px (`size`: a countdown digit may be larger), chalk, 9 px Ground stroke at 55% behind. One line, <= 4 words, <= 372 px. In: `u = E-out((f - t0) / 4)`, opacity u, scale 0.95 + 0.05u, rise 8(1 - u) px. Out: 3 f, opacity only. t0 = the word's onset frame - 1. Two stacked one-line captions are allowed. Up only while no line is drawing; verdict words go on the slab. |
| Test | Scale 0.95 at t0, 1.0 and alpha 1 at t0 + 4; rest time >= read time (section 3.5); width <= 372 px; >= 36 px from any mark or needed ball (from paths). |
| Port | `kit/kit.py` `draw_cap`, `cap_slot`, `check_caps`. |

### P10. Hit-stop: `hit_stop(at, frames=2)`

| | |
|---|---|
| Inputs | one `bb` (cue ball on the object ball) or `strike` event of a hero shot. |
| Behaviour | The footage holds the contact frame for `frames` extra frames; overlays and the camera keep running; the timeline shifts every later take frame by `frames`. The contact SFX plays on the first held frame. Max 3 frames, max 1 per shot, max 2 per reel. Never on a pot (the gulp is the pot's accent). The sync point of the shot (its pot on a beat) is computed after the shift. |
| Test | `reel_frame(event after the stop) - reel_frame(same event without the stop) == frames`; the held frames are listed in the manifest as `hit_stop`, and the duplicate-frame check ignores exactly those. |
| Port | new. Timeline only. |

### P11. Beat grid and beat-synced cut: `beat_grid(music)`, `cut(type="beat", at="bN")`

| | |
|---|---|
| Inputs | music file; `bpm` and `in` in the spec, written by `kit beats`. |
| Behaviour | `kit beats <file>`: onset envelope (10 ms RMS, half-wave rectified difference, 5 ms hop), tempo and phase = the 70-160 BPM grid that collects the most onset strength (non-negative comb: an off-beat onset adds nothing), then a least-squares line through the onsets matched to the grid refines both; prints BPM (3 decimals), first beat, bar starts (the phase 0-3 whose every-4th beat carries the loudest hit: the mean full-band peak in the 50 ms after the beat), and in-point candidates (bar starts after the intro). The reel's beat n is at source `in + n * 60 / bpm`. A beat cut is a hard cut on `bf(n)`. |
| Checks | `kit beats` stable: the 90th percentile of the grid error over the beats with an onset within 60 ms <= 20 ms, and an onset on >= 60% of the beats. In-point within 15 ms of a detected onset. In-point is a bar start. Drift: the onset nearest every 8th beat across the used section is within 20 ms of the grid. If the bar starts one beat either side, move the in-point, not the picture. |
| Test | On a synthetic 30 s, 112.30 BPM click track with accented 1s: BPM within 0.02, phase within 5 ms, bar start found. On 40 s click tracks with off-beat hats (85, 100, 112.345, 128, 140 BPM, two phases): BPM within 0.01, phase within 5 ms, stable; a track whose tempo rises 3% is not stable. `bf` equals the launch table at bpm 112.345 (beat 0.53407 s): b2.5 = 40, b6.5 = 104, b11 = 176, b14 = 224, b18 = 288, b21 = 336, b22 = 352, b23 = 369, b24 = 385, b25 = 401, b26 = 417. |
| Port | `kit/audio.py` `onsets`, `load`; grid constants from `lm/render.py` `BEAT`, `bf`. Tempo and bar detection are new (numpy only). |

### P12. Dive to end card: `dive(f, start, pocket)`

| | |
|---|---|
| Inputs | the last pot's pocket; END on a beat. |
| Behaviour | `start = END - 10`. Slab exits at start - 7 (P7 exit). `u = E-inout((f - start) / 10)`. Scale `s0 * (34 / s0)^u` about the pocket, whose screen position glides to (540, 960) by u. Pocket-black disc (9, 12, 11), world-anchored, radius `56 * s * clamp((f - start - 1) / 3)` screen px: it covers the app's red called-pocket ring before that ring can fill the frame. Frames END - 3, END - 2, END - 1 lerp the whole frame to Ground by 1/3, 2/3, 1. Blur per 1.5. Whoosh at `start`, 0.36 s. |
| Test | Frame END - 1 is Ground on every px (+-1 level). No frame in the dive has more than 0.5% red-dominant px (R > 170, G < 120, B < 120). Scale monotonic. No flash: frame mean luma never rises after start + 4. |
| Port | `lm/render.py` `cam` dive block, disc and lerp blocks in `frame()`. Disc radius grown 27% over the launch value 44 (r3, r4). |

### P13. End card: `end_card(f, END)`

| | |
|---|---|
| Layout | Ground. Icon 336x336, corner radius 78, slot centre (540, 558). "RUNOUT" Bricolage 800, 150 px, letter-spacing -1.5 px, top y 804, chalk. "Play free: runout.win/play" Instrument Sans 600, 54 px, top y 996, chalk 100%. "Also on the App Store" Instrument Sans 600, 45 px, top y 1080, chalk 82%. Nothing below y 1500. |
| Motion | `dt = (f - END) / 30`. Icon: centre from (540, 960) to its slot and scale 0.6 to 1 on S-land; opacity `clamp(dt / 0.1 + 0.34)` (visible on END). Letters from END + 3, 1 f apart, rise 40 px with opacity on S-pop. Line 1 from END + 12, line 2 from END + 16: 12 px rise + fade, 6 f, E-out. |
| Entry | After a dive (trick-shot), or a hard cut on END (quiz, tip, hook). Same card and motion either way. |
| Length | Reel length N = END + 62 f: thud, 0.30 s silence, logo 0.96 s, 0.55 s hold. |
| Test | Icon visible on END (alpha >= 0.34). Every px identical from END + 26 to N - 1. Text boxes above y 1500. No blank frame at or after END (launch r1 fix 10). |
| Port | `lm/render.py` `end_card`, `icon_img`, `paste_rgba`, `text_layer`, `blend`. |

## 3. Edit grammar

### 3.1 Frame 0

| Rule | Value | Check |
|---|---|---|
| Composition | Finished on f0. No fade-in, no logo, no sting. | f0 mean luma >= 16; hook alpha 1 in the manifest |
| Picture | Full-bleed live game screen at wide (1.00), app HUD showing, cue and aim line on the table. No slab on f0 in any template. | camera = wide at f0; no slab entry in the manifest before its cause |
| Movement | Aim line sweeping or cue pulling back from f1. | changed px (> 12 levels, full size) f0 to f2 >= 300; every pair of consecutive frames f0..f15 >= 50 (launch r1: f4-13 identical) |
| Hook text | Big chalk on the felt, screen-fixed. Question or number first. Size: the largest whole size <= 129 px at which every line is <= 620 px (the felt is 672 px wide; Shantell runs about 0.57 em a character). Short hook (<= 4 words): <= 2 lines, floor 96 px. Spoken hook (9-12 words): <= 4 lines, floor 72 px. | manifest: size at or over its floor, box inside y 270-1500 and on the felt (x 108-780; default centre (444, 540), the felt's middle), >= 36 px from every ball and from the shot's paths until it exits |
| No spoiler | No app called-pocket ring, no red no-entry marker, and the aim line dwells the same time (+-3 f) on every option. A dwell is a live hover: its `aims` keys move <= 1 deg (`AIM_HOVER`), so no hook frame is a copy. | port `check_frame0`; sweep dwell from the take spec's `aims` |
| Slab arrival | On the first pot (trick-shot) or the first bar start after the hook line ends (quiz, tip, hook). The hook chalk exits under it (5 f). | cause in spec |
| First action | Trick-shot: strike <= f24, pot <= f48. Quiz: aim moving f0-f72, answer strike from 8.5 to 11.5 s. Tip and hook: a real strike <= 3.5 s. | `kit plan` |

### 3.2 Cuts

| Type | When | Rule | Auto-check |
|---|---|---|---|
| Whip (hidden) | same layout carries on: take N+1 starts on take N's rest positions | P3. Whoosh on it. | ball jump <= 2.0 px; diff spike <= 2.0x |
| Match | same layout, camera barely moves (< 80 px and < 8%) | cut at rest; no whoosh, no blur; trails faded 10 f before; only the cue and HUD change | ball jump <= 0.5 px |
| Beat | new layout, a replay, a reset to the question layout | on `bf(n)`; a slab flip is edge-on on the same frame; flip tick; the incoming camera is either identical to the outgoing one (within 0.5 px and 0.1%) or differs by >= 10% scale or >= 100 px. Nothing in between (a small reset reads as a snap). | cut frame == beat frame; camera delta in an allowed band |
| End | into the end card | on END; END is on a beat; trick-shot arrives through the dive | END == `bf(n)` |

- No other cut exists. No crossfade, wipe, flash or zoom transition.
- A cut never lands while a ball moves more than 0.5 px/frame, never inside a VO word, and never within 6 f after a contact.
- Inside one take there are no cuts: the camera moves instead.

### 3.3 Timeline rules

| Rule | Value |
|---|---|
| Sync | Each shot pins one take event to one reel frame (`sync`). Pots land on a beat or half-beat within 1 f. Fit by choosing shots and trimming the aim hold. |
| Take rate | 1.00. 0.95-1.05 allowed to land a sync. Never more. |
| Tail ramp | After a pot the roll to rest plays faster until the cut. Default (the runout template): 8 take frames at 1x, then 3x. A spec may set `ramp.from` and `ramp.rate`, up to 6x (Pilot 2: 6x, 5x and 4.5x). The ramp starts no earlier than the pot frame, and starts on the pot frame only when the speed step lands under the pot accent (gulp, ring, flip). Only on shots that end in a cut (whip, match or beat). The kit does not enforce these limits and QA does not check them: the reviewer checks them on frame-step. |
| Aim hold | >= 12 settled frames (camera at rest, cue visible) before each strike after the first. |
| App UI | No `ui` event (banner, toast, result card) may fall inside a shown take window, except the f0 HUD. Cut before it or pick the frames before it. |
| Capture lag | Picture lags the sidecar stamp: `strike` 1 f, `bb` / `rail` / `pocket` 3 f. `kit lag` measures it per take and writes `lag` into the sidecar; the kit uses the measured values and fails if a take disagrees with itself by more than 1 f. |

### 3.4 Dead air and pacing

| Rule | Value | Check |
|---|---|---|
| Still run | <= 15 consecutive frames with no visible change before END. "No change" = fewer than 20 px differ by > 12 levels at 540x960 gray, both on screen and with the camera taken out (frame f - 1 warped into frame f's camera, both blurred sigma 0.7; px the camera brings in are not counted). Creep or a camera move alone does not count as change. | auto, FAIL |
| Held frame | None. A question is carried by a live pre-roll with the aim sweeping, never by a freeze. A take's last frame may hold only while chalk draws on, text pops, or the slab moves. One more case is legal, the **rest hold**: after every ball has stopped, a take may repeat its last rest frame (in place of the app UI that comes next: auto-aim, call prompt, win screen) with every ball at rest in each repeated frame. It counts against the 15 f still-run limit above: frames with no content change. A creep or camera move over it is not a content change; slab, text and chalk motion are (Pilot 2 draft 4: copies f295-f311 under a 3% creep, cut by the slab exit at f305). Note the trim in the take's sidecar (`note_trim`) and in `CHECKS.md`. | auto (still run) |
| Something new | A new event (strike, contact, pot, flip, text, camera move) at least every 1.0 s. | `kit plan` |
| Sound | No stretch > 0.3 s under -45 dBFS except the close silence. | auto, FAIL |

| Series | Length incl. end card | First payoff | Shot length | Pots / reveals on | End card share |
|---|---|---|---|---|---|
| Trick-shot runout | 10-18 s | pot <= 1.6 s | 3-4.5 beats; the hero (last) 4-5 beats and the longest | beat or half-beat; the hero and at least half on full beats | <= 25% (brand cap) |
| CALL IT / WHAT SPIN | 20-26 s | answer strike 8.5-11.5 s, answer pot <= 13.0 s | the answer take runs from f0 to its cut | answer pot and trap flip on a beat | <= 15% |
| Tip / how-to | 16-22 s | first strike <= 3.5 s, the fix shown <= 12 s | <= 5.0 s | fix pot on a beat | <= 13% |
| Trial hook | as its base template | as base | as base | as base | as base |

### 3.5 Text read time

| Rule | Value |
|---|---|
| Read time | `max(0.8, 0.3 + 0.25 * words)` s at rest and full opacity. Numbers count as one word per group ("2,485" = 1). A sub-line swap keeps the tag and headline up: the swapped face needs its read time over all its words from the flip. Each sub-line next to a swap also needs its own read time from its own frame: the sub-line before the swap up to the swap, the swapped-in sub-line (the count) from the swap (Q6-Q7: trap flip b20, count swap b21). |
| Slab face | >= max(1.6 s, read time of tag + headline + sub-line). Headline <= 22 characters per line, <= 2 lines; a 2-line headline has no sub-line. Sub-line <= 759 px. |
| One thing at a time | New slab text and new felt text never start within 6 f of each other, except on a pot frame. |
| VO | Written for 2.6 words/s; heard pace <= 4.5 words/s per line; one line per slab face, < 9 words. |
| Banned strings | a price, "download", "Chinese Masters", "IPHONE", any online-play claim. Allowed claims live in `reels/kit/claims.txt`; anything else on screen or in VO fails `kit plan`. |

### 3.6 Safe zones

| Rule | Value |
|---|---|
| Needed text and marks | inside y 270-1500, and left of x 940 below y 1000, on every frame they are up |
| Active ball, target pocket, contact | inside BOX from 12 f before the strike to P + 9, except during a camera move (start..start + 17) |
| Slab band | nothing needed under the slab slot; framing obeys the slab-band rule (P1) |
| Type | >= 42 px after any scale |
| Edges | no HUD or power-bar px when s > 1.00 (P1 masks) |

## 4. Sound layer

### 4.1 SFX bank

Real game sounds first. App samples are the repo's own `assets/sfx/*.wav` (KVV_Audio, CC BY 4.0: credit in the caption notes file, as `assets/sfx/CREDITS.md`). Synths are ported functions.

| Sound | Source | Take and gain | Bus trim |
|---|---|---|---|
| Strike (cue tip) | app `cue-1..3.wav` | the app's own choice: `strikeHit(speed)` from `src/sound/mix.ts` | 0.75 |
| Ball-ball click | app `clack-1..5.wav` | the app's `hit('clack', strength)` | 0.85 |
| Break | app `cluster-1..5.wav` | the app's `mixFrame` (>= 4 clacks in a frame) | 0.85 |
| Pocket drop | app `pocket-1..5.wav` | the app's `hit('pocket', strength)` | 1.00 (reference) |
| Rail | synth `sfx.rail` (the app is silent on cushions) | `0.5 * min(1, 0.3 + v / 2)` | - |
| Slab slam | synth `audio.slam` (thud + knock, 0.3 s) | 0.8 | - |
| Flip tick | synth `audio.flip` (90 ms) | 0.45, lowered to >= 12 dB under the drop of the pot it marks; a flip on no pot (a tease or trap flip), >= 12 dB under the loudest pocket | - |
| Whoosh | synth `sfx.whoosh(d)`: 0.30 s whip, 0.36 s dive | 0.55 whip, 0.8 dive | - |
| Chalk scratch | synth: band-passed noise 1.5-6 kHz, env attack 10 ms, decay 60 ms; length = the draw-on, min 0.12 s | 0.35 peak, and >= 6 dB under the loudest pocket drop; pan -0.3, 0, +0.3 across a set of 3 | - |
| Countdown tick | app `tick-firm.wav` | 0.5 | - |
| Text pop | none | captions and chalk words are silent | - |
| Close thud | app `pocket-5.wav`, lead-in trimmed, cut to 0.25 s, 30 ms fade-out | 0.9 | - |
| Sound logo | `reels/kit/assets/audio/runout-dot-win.wav` (copy of `brand/audio/`; 48 kHz mono, 0.96 s) | peak 0.7 | - |

- App samples: resample to 48 kHz; trim the lead-in to 2 ms before the first sample over 10% of the file's peak (pocket files carry about 33 ms).
- Take and gain from the app: capture logs every sound the app plays (new hook, section 7.4) as `snd` events `{k, take, gain, frame}`. The kit plays exactly those. For old takes with no `snd` events, a Python port of `strength()` and `hit()` (same RANGE and SPAN constants) picks them from the sidecar `v`; pockets then use strength 0.8 (old sidecars log pocket speed 0).
- Close thud and countdown tick are changes from the launch mix (synths there). They follow the brand kit ("the engine's real pocket thud") and are unheard: flag both for Jack's first listen.

### 4.2 Event to sound

| Picture event | Sound | Onset at reel frame | Tolerance |
|---|---|---|---|
| Cue ball first moves | strike | `strike` stamp + 1 f, through the timeline | +-1 f |
| Ball-ball contact | click | `bb` + 3 f | +-1 f |
| Rail contact | rail | `rail` + 3 f | +-1 f |
| Ball on the lip (P) | pocket | P | -0.5..+0.5 f |
| Slab lands | slam | slam t0 + 3 | +-1 f |
| Slab flip | flip tick | t0 - 3 | +-1 f |
| Whip | whoosh | whip start | +-1 f |
| Dive | whoosh | dive start | +-1 f |
| Strike mark / line draw-on | scratch | its t0 | +-1 f |
| Countdown caption | tick | its t0 + 1 | +-1 f |
| END | music out (30 ms fade), close thud | END | +-0.5 f |
| END + 0.25 s | silence starts | | exact |
| END + 0.55 s | sound logo | | +-1 f |

- Thin bursts: drop a click within 25 ms of the previous click, any other repeat within 60 ms.
- Only events inside a shown take window sound. Events mapped through a tail ramp or a hit-stop use the timeline's frame.
- No whoosh on a match cut (launch r2 fix 5).

### 4.3 Music and beat grid

| Template | Default track | BPM (to confirm with `kit beats`) | In-point |
|---|---|---|---|
| Trick-shot runout | `tips-bounce_4.mp3` | 112.345 measured (beat 0.53407 s) | 8.591 s (bar start, launch) |
| Trick-shot, second look | `break-jersey_2.mp3` | 140 (label) | first bar start |
| Quiz | `quiz-tick_4.mp3` | 100 (label) | first bar start after the intro |
| Tip / how-to | `tips-lofi_2.mp3` | 85 (label) | first bar start |
| Reveal option | `ai-suspense-drop_4.mp3`, drop near 14 s | 140 (label) | drop on the answer pot |

- Library: `/mnt/project-files/reels/music/` (owned ElevenLabs instrumentals, `NOTES.md`). Path from env `RUNOUT_MUSIC`. Not in git.
- Only the tips-bounce_4 grid is measured. Run `kit beats` on a track before its first use and store `bpm` and `in` in the spec.
- One continuous segment from the in-point is the rule. If a second segment is needed, join on a beat with a 40 ms equal-power overlap. No butt joins.
- Music out: 30 ms fade ending on END. No music under the close.

### 4.4 VO and ducking

| Rule | Value |
|---|---|
| Voice | Jack's ElevenLabs clone. No AI label when posting (Jack 2026-12-15). Trick-shot has no VO. |
| Takes | Trimmed on the waveform, not on transcript times: in and out points where the 10 ms RMS is 40 dB under the take's peak, 5 ms fades. First and last sample < -40 dB re peak. Word spans = union of the JSON and Scribe spans, trimmed to the 10 ms frames within 40 dB of the take's loudest frame. |
| Level | `vo_level: staged` (one common gain; peak of the loudest line 0.7). A line's `gain_db` trims it alone, to narrow the spread between lines (Pilot 1 d6: the hook line sat 4.3 dB under the verdict). The voice's 7-16 kHz band is first held to 4 dB under its RMS in the 5 ms frames where that band holds over half the energy (`DEESS_DB` -4, `DEESS_SHARE` 0.5: a de-esser for a hot /s/ only; hiss under a vowel and quieter sibilants keep their band), its peaks are then limited to 12 dB over its RMS (`VO_CREST_DB`, one pass of the 1 ms lookahead limiter; real takes peak 17-20 dB over their body, and the master then limited them 7 dB, QA 33), then the loudest line is set back to 0.7. |
| Duck | `span_duck`: the bed is held at -26 dB across each line's speech span, 80 ms ramps outside it, `span_pad` 0.05 s, `span_bridge` 0.5 s. `dips` for a lift under a soft word. |
| Last line | `hold_tail`: the duck holds from the last line's end to END, so the bed does not swell before the thud. If the last line ends more than 1.5 s before END, skip `hold_tail`: from the end of its duck the bed rises over 1.0 s (`TAIL_RISE`) to the no-VO bed (below: crest-limited, ducked and leveled under the pots) and stays there to END (Pilot 1 d7: a -23 dBFS bed under the voice-free trap half, LRA 8.8 LU). |
| Bed level | VO reels: -23 dBFS RMS in the final file where no voice plays, up to the last line (after it, see Last line). No-VO reels: the music's peaks are first limited to 12 dB over its RMS (`BED_CREST_DB`, one pass of a 1 ms lookahead limiter; a sparse track's ticks sat ~19 dB over its body); it is stepped to 0.4x from 0.05 s before each pocket (`POCKET_DUCK_PRE`) and recovers linearly over 0.35 s after it (10 ms smoothing); then it is leveled so that it peaks >= 4.5 dB under the loudest pocket from 0.05 s before to 0.1 s after each pot (`POCKET_CLEAR`) and nowhere over the pocket. A quieter app pocket is raised to the loudest one's peak, and every pocket to at least -9 dB, the level of the launch and Pilot 2 pots (a slow drop's sample peaks near -23 dB); this floor holds in VO reels too (Pilot 1 d6: the pot sat 5 dB under the cue hit). Every other one-shot (slam, close thud, countdown tick, whoosh, cue, click, rail) peaks >= 2 dB under the loudest pocket (`ONE_SHOT_UNDER_POCKET_DB`): the pot is the payoff, and the master limits <= 3 dB (QA 33). In a VO reel the same cap is set from the voice's peak, and the logo peaks at most at it. The logo sting, alone after the close, peaks at the loudest pocket, its peaks first limited to 12 dB over its RMS (`LOGO_CREST_DB`, one pass: crest 18.5 -> 15.8 dB), so it keeps most of the loudness the old master's limiting gave it. |
| Sound and words | Each line ends >= 0.1 s before a strike it precedes. Pocket, flip, slam and thud fall in gaps between lines. A click, rail or tick whose onset falls inside a word plays at -20 dB (`sfx_word_db`) and the voice must be >= 12 dB over it across the word; one that starts before or after a word plays at full level (Pilot 1 d6: a 0.05 s pad caught the kiss clack by its tail). |
| First line | Starts at 0.00 s (no slam on f0 any more). |
| Stub VO | Allowed while building, with `"vo_stub": true` in the spec. `kit qa --final` fails on that flag and on the buzz detector. |
| Room tone | VO reels: -44 dBFS RMS under everything except the close silence. |

### 4.5 Mix spec and loudness

| Item | Value |
|---|---|
| Format | 48 kHz stereo, AAC 320 kb/s (ffmpeg's aac at 192k overshoots sharp app transients by up to 4 dB true peak, and the master then limits that much more) |
| Integrated | -14.0 LUFS, pass +-1.0 |
| True peak | target -1.2 dBTP, pass <= -1.0, read unrounded from the final AAC file (ffmpeg `ebur128=peak=true`) |
| Limiter | `alimiter` attack 1 ms, release 40 ms; ceiling from -1.5 dBFS, moved down on a true-peak overshoot and back up when the true peak is more than 0.6 dB under the -1.2 dBTP target; its largest gain reduction goes in `.sound.json` (`gr_db`, QA 33) |
| Close | thud END..END + 0.25 s; END + 0.25..+0.55 s zeroed in the mix (final file under -70 dBFS); logo at END + 0.55 s; file ends 0.50-0.60 s after the logo's last sound |
| Stems | render writes `out/<stem>.voice.wav`, `.sfx.wav`, `.bed.wav` at final-file gain, so the gate measures what ships |
| No-music file | VO reels also render `<stem>-nomusic.mp4` |

Port: `kit/audio.py` `load`, `vo_lines`, `music_track`, `music_env`, `mix`, `measure`, `master`, `flip`, `slam`; `lm/audio_mix.py` `app()` (lead-in trim), pocket duck, pans; `ed/sfx.py` `env`, `bp`, `noise`, `box`, `rail`, `whoosh`, `speech_span`. Drop from `ed/sfx.py`: `bed`, `mix`, `loudnorm_mux` and every synth not in 4.1.

## 5. Templates

A template is a function in `templates.py` that turns a short parameter block into a full spec (plain data), using only the primitives. `kit new <template> <stem>` writes the parameter block; `kit plan` prints the resolved timeline and fails on any rule above. Frame numbers below are nominal; slots move by whole beats to fit the takes.

### 5.1 Trick-shot runout (`runout`)

Launch style. No VO. Music `tips-bounce_4` at 112.345 BPM (16.02 f/beat). Nominal 5 shots = 479 f (15.97 s), the launch reel's final timeline.

| Slot | Frames | Cause | Picture and camera | Slab and text | Sound |
|---|---|---|---|---|---|
| R0 Hook, shot 1 | 0-40 | f0 | Wide. Aim sweeps f1-22. Strike f23. Pot P1 = b2.5 (f40). | Hook chalk, 2 lines ("5 balls." / "1 turn.") | music from the in-point; strike, click, pocket |
| R1 First pot | 40 | pot | Gulp + ring. Whip to shot 2 after rest. | Slab slam (face = ball 1 colour): tag "1 OF N", headline = shot 1's name. Hook exits. | pocket, slam at f43, whoosh |
| R2 Shots 2..N-1 | P at b6.5, b11, b14 | pots | Per shot: aim hold >= 12 f, strike, creep 2%, pot, gulp + ring, tail ramp, whip. Trail per shot type (table below). | Flip on each pot to that ball's colour: "k OF N" + the name of the shot just made | strike, click, rail, pocket, flip tick, whoosh |
| R3 Hero shot N | to P = b18 (f288) | pot | 4-5 beats. Follow from strike + 3 if the object ball starts outside the aim framing. One hit-stop (2 f) on the cue-object contact. | as R2 | as R2 |
| R4 Cleared | b18-b21 | pot | Gulp + chalk ring. Pull-out to wide from P + 5. Same take's tail. | Flip to cue-ball white, 8-ball disc: "N OF N" / "That's a runout." | pocket |
| R5 Deal (optional) | b21-b25 | beats | Wide, empty table. | Flip on b21: "NO CATCH" / "Free to play." Three chalk words pop (S-pop, 2 f stagger), struck on b22, b23, b24. | tap on b21, scratch x3 |
| R6 Dive | b25 - 1 f to b26 | beat | Slab out at b25 - 1 f. Dive from END - 10 into the last pot's pocket. | none | whoosh |
| R7 End card | END = b26 (f417) to N = END + 62 | beat | P13 | end card | thud, silence, logo |

| Shot type | Framing pts beyond the default | Trail | Label examples |
|---|---|---|---|
| Stop | - | none | "Stop shot." |
| Draw / position | cue-ball rest | cue ball from `bb` to rest, `hold` | "Draw." only if the cue ball comes back >= 2 ball widths; otherwise "Position." |
| Follow | cue-ball rest | cue ball from `bb` to rest, `hold` | "Follow." |
| Bank / kick | every 5th path sample of the banked ball | object ball from `bb` to its pot, `hold` | "Bank.", "Kick." |
| Jump | the blocker | cue ball from `strike` to `bb`, `tail`, `gap_over` the blocker | "Jump shot." only if it reads at phone size |
| Two rails / massé | cue path samples | cue ball from `bb` to rest, `tail` | "Two rails.", "Massé." |

| Parameter | Default | Limits |
|---|---|---|
| `shots` | 5 | 3-5. The chain is real: take k+1's layout = take k's `final`. Never present unconnected takes as one turn. |
| `pots` (beats) | [2.5, 6.5, 11, 14, 18] | gaps 3-4.5 beats, hero 4-5; each within 1 f of its beat |
| `deal` | on | off = R5 removed, END 4 beats earlier (about 13.8 s) |
| `hook` | "N balls." / "1 turn." | section 3.1 |
| `end_lines` | "Play free: runout.win/play", "Also on the App Store" | fixed |

Without the deal this is the everyday trick-shot reel: 3 shots (pots b2.5, b6.5, b11; END b15) = 302 f, 10.1 s; 4 shots (pots b2.5, b6.5, b11, b15; END b19) = 366 f, 12.2 s.

### 5.2 Quiz (`quiz`): CALL IT, WHAT SPIN

**Timing changed (2026-12-22).** The answer strike is 8.5 to 11.5 s and the reel 20 to 26 s: the posted quizzes at 26% skip or less answer after 8 s. The defaults now pot on b19, so everything from the countdown on is 9 beats later than in the table below (`answer_beat` moves it: countdown, count, letters and END follow). In the added beats the aim visits each option in turn, the same time on each, with its letter lit.

VO on (3-4 lines). Music `quiz-tick_4`, nominal 100 BPM (18 f/beat). Takes: A (the answer, with a long pre-roll: `pre` 4.3 s, `aims` sweeping the options) and T (the tempting wrong answer, same layout, with a live pre-roll of about 4 s: T is on screen from b12, its trouble on b20). Nominal 494 f (16.5 s). Bars start on b0, b4, b8...

| Slot | Frames | Cause | Picture and camera | Slab and text | VO and sound |
|---|---|---|---|---|---|
| Q1 Hook | 0-72 | f0 | Take A pre-roll, wide. Aim line sweeps option 1, 2, 3 (12 f dwell each, +-3, a hover of <= 1 deg) and keeps moving: every frame f1-72 changes. | Chalk question (<= 2 lines, >= 96 px, e.g. "Which" / "pocket?"). Option marks up at f0: CALL IT = pocket letters A/B/C, 129 px; WHAT SPIN = three `spin` marks + the target `zone`. | VO1 = the question, 0.00 to <= 2.2 s. Bed ducked. |
| Q2 Slam | 72 (b4) | bar start | Whip (no cut) to the shot framing, at rest by f89. | Slab slam: series face, tag "CALL IT #N", headline = the task (<= 22 chars), sub "A, B or C?". Hook chalk exits; option marks stay. | slam at f75. No word within f66-84. |
| Q3 Lock-in | 72-144 | beats | Creep 3% from f90 to Pa (one creep through the lock-in and the shot). Aim still moving; it settles on the answer line only at the pull-back (f129). | Captions "3", "2", "1" pop on b5, b6, b7 (the "1" leaves 6 f before the strike beat), in clear felt away from any numbered ball (`countdown_at`, `countdown_size`; the default slot sits by the balls on some layouts). | tick on each. Optional VO2 (dare, <= 1.6 s) inside f78-126, e.g. "Most players pick A."; a tick inside a word follows the sound-in-words rule (-20 dB). |
| Q4 Answer | 144 to Pa | strike on b8 | Strike f144. Hit-stop 2 f on the contact. Pot Pa on b10 (f180), +-1 beat by the shot. WHAT SPIN: cue-ball trail, `tail`. | - | cue, click, pocket. No word from f141 to Pa + 7. |
| Q5 Verdict | Pa to b16 (f288) | pot | Gulp + blue ring. Answer mark turns blue, the others dim to 55% (5 f). Blue answer line draws from Pa + 5 (0.5 s) showing why (the next ball, or the zone); the template draws the answer ball's path into its pocket up to the cut. A plays to rest, then a beat cut (`answer_cut`, default b12, the first beat after A's rest) to take T's live pre-roll; camera identical. | Flip to the answer face (white): "B. The side." + one reason. It stays up over the cut. | VO3 from the cut + 4 f, <= 2.2 s (no word across the cut). Pending Jack OK: when the tease flips on the cut, VO3 sits before the cut over the answer face, from the end of the pocket sound to before the tease flip tick (callit-1 d5-d7). |
| Q6 Trap | b16-b21 (f288-378) | bar start | T plays on: aim, strike, and its trouble on a beat (nominal b20, f360). On the trouble frame: `blocked` mark (0.2 s) or the miss itself. | Flip on b16: series face "Picked A?" / "It goes in…" (up 72 f, its read time is 69 f). Flip on the trouble frame: trap face (red; `dark` for maroon series). | VO4 after the trap flip + 8. |
| Q7 Count | b21-b24 (f378-432) | beat | T plays to rest; the count is the change. | Sub-line swap to the engine count ("2,485 of 2,546: no pot on the 8"), count style. | none: the count is on screen only |
| Q8 Close | END = b24 (f432), a bar start; N = 494 | beat | Hard cut to the end card. | end card | thud, silence, logo |

| Parameter | Notes |
|---|---|
| `series` | `call` (1-ball yellow) or `spin` (2-ball blue); others from `SERIES` work unchanged |
| `options` | 3, all plausible; the right letter rotates across episodes; one tempting wrong answer with a filmed, typical failure |
| `answer`, `trap` | take names + the events that carry Pa and the trouble frame; `trap.option` = the trap's option: its letter stays up to END and turns red at full opacity on the trouble frame (`trap_at` on a letter mark) |
| `count` | the engine count line and its `CHECKS.md` source |
| `countdown` | on (3 beats). Off = Q3 shrinks to 1 beat. |
| `tease_at` | the tease flip, default b16; on the beat cut (`answer_cut`) when the answer face has been up its read time by then |
| `aids` | extra felt marks on top of the options and the answer line: the target pocket ring from f0, the trap's `blocked` mark |
| `badge` | the series faces' disc: default `?` on a cue disc, since the series ball (the 1 for CALL IT) can be the answer ball; `null` = the series ball. The answer face shows the answer option's letter on its disc. |
| Layout rule | everything the question needs sits in world y 600-1470 at wide and inside BOX after Q2, met by choosing the engine layout |

### 5.3 Tip / how-to (`tip`)

VO on (4-6 lines). Music `tips-lofi_2` (nominal 85 BPM, 21.2 f/beat) or `tips-bounce_4`. Takes: B (the common mistake) and A (the fix), same layout. 16-22 s.

| Slot | Time | Cause | Picture and camera | Slab and text | VO and sound |
|---|---|---|---|---|---|
| H1 Hook | 0 to about 2.6 s | f0 | Take B pre-roll, wide, aim moving. | Chalk hook, the spoken words, <= 12 words, auto-fit, <= 4 lines, floor 72 px. | VO1 = the hook from 0.00 |
| H2 Slam | first bar start >= VO1 end + 0.1 s, <= 3.0 s | beat | Whip to the shot framing. | Slab slam: "HOW TO #N" + short title (<= 22 chars x 2). Hook exits. | slam |
| H3 Mistake | strike <= 3.5 s | strike | Take B plays. Trail on the ball that goes wrong, `hold`. | On the miss frame (rail contact or rest): flip to the trap face, <= 3 words ("Too full."). | VO2 over the replay it describes; cue, click, rail |
| H4 Reset | bar start | beat | Beat cut to take A pre-roll; camera identical. | Flip to the series face: the fix in <= 4 words. Chalk aid draws on (ghost-ball ring, aim line, spin mark): one mark at a time, each finished before the next starts. | VO3-4; scratch per draw-on |
| H5 Fix | strike, pot on a beat | strike, pot | Take A plays. Creep. Gulp + ring. | Flip to the answer face on the pot; sub-line swap to the count if there is one. | cue, click, pocket; VO5 after the pot + 8 f |
| H6 Close | END on a bar start | beat | Hard cut. | end card | thud, silence, logo |

Parameters: `series` (`how`, 15-ball maroon stripe), `title`, `mistake` and `fix` takes with their events, `aids` (the chalk marks), `count` (optional).

### 5.4 Trial hook format (`hook`)

A hook variant is a base template (`quiz`, `tip` or `runout`) with a different first 3 seconds. Every frame after the base's slam + 17 f is identical across variants (test: frame hashes equal). Each idea ships as 3 variants; each variant is a new render, never a re-upload.

| Parameter | Values |
|---|---|
| `base` | the base spec |
| `hook.kind` | `question`, `dare` ("Most players pick B. They're wrong."), `tempting` (the wrong answer shown first), `pov`, `day_n`, `how_to`, `if_you`, `nobody`, `why`, `ranked` |
| `hook.text` | chalk lines, section 3.1 sizes |
| `hook.vo` | the same words spoken from 0.00 s (none for `runout`) |
| `hook.open` | `wide` (default), or `close_pull`: f0 is framed on the decisive balls (s <= 1.42) and the camera springs out to wide from f0 (S-cam, at rest by f17) |
| `hook.slam_tag` | the slab tag for the format ("DAY 3", "IF YOU", "NOBODY TELLS YOU") with its stripe-ball face from `SERIES` |

Rules: one variable per variant; the hook still obeys every frame-0 rule; the viewer's call has an object on the felt ("Where on the white?"), never a bare "Call it."; no slab on f0.

### 5.5 Story (`story`): narrated micro-fiction, no end card

`reels/kit/story.py`. A story reel is a narrated scene over AI stills and game clips: the reel tells a whole story and ends on a would-you question, never a promo (grammar: `reels/story/research/ref-analysis.md`). Every plan/stills/sheet/render/cover/qa/export-edit command routes a spec with `"template": "story"` here. Files (`vo`, `words`, scene `src`) are relative to the work folder.

| Key | Meaning |
|---|---|
| `lines` | the narration, one sentence or fragment each, exactly as spoken |
| `vo`, `words` | the VO (default `vo.mp3`) and its word timings (default `words.json`, from `kit words <vo>` or whisper-cli `-ojf -ml 1 -sow`). Missing: words are estimated at 165 wpm, so `plan` works on a script alone |
| `scenes` | hard cuts `{id, at, move, src, in, focus}`: `src` a still or a clip (`in` = clip start s); `move` push, pull, pan_l, pan_r, up, down, still, shake; `focus` [x, y] 0..1 for push/pull. `zoom` (default 1) scales the whole move, to crop into a clip. `rate` plays a clip slower (0.5) or faster; `grade: "mono"` desaturates (a flashback). `prompt` / `game` describe a scene before it has `src` (drawn as a placeholder) |
| `hud` | the counter top-left: `{label, steps: [[t, value]], freeze, second: {label, steps, color}}` |
| `hl` | words drawn in ball yellow in the captions |
| `question` | the closing card, from the last line's first word when the last line is the question, else the last 1.5 s; dims the plate |
| `music` | `{file, in, gain_db, out: [[t0, t1]]}`: the bed 14 dB under the voice, +5 dB in gaps of 0.6 s or more, out (-40 dB) in each `out` span |
| `sfx` | `[[t, kind, gain_db]]`: an app sample (`pocket-2`, `clack-1`, `cue-1`...) or a synth (thud, whoosh, knock, tap, rail, slam, flip) |
| `tail`, `cover`, `ig_caption`, `notes` | seconds after the last word (default 1.5); cover `{at, text}` (" / " splits rows); the post caption (last line = the question) |
| `open` | cold open (test arm A): `{text, hold, cy, size, maxw}`, all optional: line 0 as a card from frame 0 (S-pop in) to line 0's voiced end + 0.3 s (the hook chalk's exit); the first scene must be a game clip; no captions under it |
| `quiz` | mid-story stop (arm B): `{at, gap, src, in, rate, zoom, focus, question, pockets, answer, count_at, count_xy, count_size, cy}`. `at` sits on a scene cut; `gap` s (default 6) are inserted into the VO clock. A live clip plays (never a held frame), letters A-C at `pockets` (clip px at 1080 x 1920 cover-fit), the question card, 3-2-1 with the app tick from `count_at`, the reveal 3 s later (answer blue, others dim to 55%: the quiz template's letters) |
| `dilemma` | end card (arm C): `{question, options: [a, b], send, at, send_at}`: replaces the question card; option boxes pop STAGGER_LINES apart; the send line from `send_at` (default the last word's end); holds to the end |
| `close` | close card: `{text, dur, cy, size, maxw}` (`text`, `dur` required): after everything else the last frame holds `dur` s (the last scene's move ends on it), dims as for the question card, and `text` S-pops in at `cy` 960; no voice, the bed tails out under it; not read by check 9 |

Times: a number (s), `lN` (line N's first word), `lN.wM` (word M), `lN.end`, each with an optional `+s` / `-s`.
Captions: 3 words or 22 characters at most, never across a line, broken after punctuation, display caps at (480, 1180) so they stay left of the action column.
QA (`kit qa`, 14 checks, up to 26 with the test arms and `close`): scene media, whisper match >= 90%, 15-90 s, first word <= 0.35 s, hook line done by 2.2 s, scenes mean <= 3 s / max 5 s / min 0.5 s, caption chunks, text clear of `ZONES`, no CTA / app / price text anywhere (lines, counter, question, caption, cover; with `dilemma` the caption may carry one play-link line, `runout.win/play`), dead air over 1.2 s (not counting a quiz stop), caption ends on the question; with `open`: first scene a game clip with no still run of 15 f under the hook, hook on screen by 0.5 s, VO by 0.5 s, hook <= 12 words in the safe zones (15-18); with `quiz`: answer A, B or C, a tick on each count number, letters and count in the safe zones, the clip runs through the stop with no still run of 15 f before the reveal (a game take holds its aim 23 f or more before the strike: pick a take with a short hold, such as H4-bank-hero, 8 f) (19-22); with `dilemma`: two options of <= 3 words, a send line, all in the safe zones (23-25); with `close`: the close card in the safe zones (26); after a render: format and frame count, loudness, VO over music >= 8 dB.
export-edit: V1 one plate per scene (move baked), V2 the text layer (ProRes 4444 alpha), A1 music, A2 sfx, A3 voice, with the ffmpeg rebuild check in `check.json`.

## 6. QA gate

`kit qa <spec>` runs every check on the rendered files, the timeline and the manifest, writes `qa.json` and `qa.md`, exits 1 on any FAIL. `--final` adds the ship-only checks. A reel goes to review only with zero FAILs.

### 6.1 Automated checks

| # | Check | Threshold | Reads |
|---|---|---|---|
| 1 | Format | 1080x1920, 30 fps, h264 yuv420p, AAC 48 kHz, faststart | file |
| 2 | Length | per series (3.4); N == END + 62 | file, timeline |
| 3 | Loudness | -14 +-1.0 LUFS; true peak <= -1.0 dBTP unrounded (WARN above -1.2) | file |
| 4 | A/V sync, sound | every placed SFX onset (2 ms envelope, first sample over 10% of its peak, in the SFX stem) within the 4.2 tolerance of its timeline frame | stems, timeline |
| 5 | A/V sync, picture | `kit lag` per take: measured strike and pocket lags equal the lags the timeline used | takes |
| 6 | Pots on beats | each pot within 1 f of its `bf`; music onset within 20 ms of the grid at each pot beat | timeline, music |
| 7 | Beat grid | in-point on an onset within 15 ms and on a bar start; drift <= 20 ms | music |
| 8 | VO over music | >= 8 dB in every 100 ms window (10 ms hop) across word bodies, and per word | stems, word spans |
| 9 | Sound in words | click, rail or tick starting inside a word: voice >= 12 dB over it across the word; no pocket, flip, slam or thud inside any line; each line ends >= 0.1 s before the next strike | stems, timeline |
| 10 | VO edges and pace | first and last sample of each take < -40 dB re its peak; heard pace <= 4.5 w/s | VO files |
| 11 | No stub VO | buzz frames == 0 (80 ms frames, >= 95% of energy on the 120 / 135 / 150 Hz combs, harmonics 1-5, +-15 Hz); `--final`: `vo_stub` absent | voice stem, spec |
| 12 | Close | thud onset at END +-0.5 f; END + 0.25..+0.55 s under -70 dBFS; logo onset END + 0.55 s +-1 f; file ends 0.50-0.60 s after the logo's last sound; no music after END | file |
| 13 | Dropouts | no 0.3 s under -45 dBFS other than the close silence | file |
| 14 | Music joins | every join overlaps >= 40 ms; none is a butt join | spec |
| 15 | Frame 0 | all of 3.1's checks | file, manifest, takes |
| 16 | Dead air | still run <= 15 f before END, by content change (camera taken out, 3.4) | file, timeline |
| 17 | Duplicate frame in motion | wherever the timeline advances the take and a ball moves > 1 px/f, consecutive output frames differ (>= 20 px changed); no take frame index repeats outside declared hit-stops; `kit check-take`: no duplicated frame inside motion in the take itself | file, timeline, takes |
| 18 | Capture judder | per take, each frame's cue-ball displacement (the white disc nearest its path position) is within 15% of the engine path's for that frame, on frames where it moves > 4 px (not on the frame of a cue-ball contact or the frame after: the ball turns inside the frame) | takes, paths |
| 19 | Ball jump across cuts | whip <= 2.0 px, match <= 0.5 px, every ball, world px; diff spike <= 2.0x (px outside both frames' masks) | takes, file |
| 20 | Cut causes | every cut is whip, match, beat or end and meets 3.2; no cut while a ball moves > 0.5 px/f | timeline |
| 21 | Camera | overshoot <= max(1 px, 0.2%); within 2 px by start + 17; moves >= 17 f apart; framing limits; slab-band rule | timeline |
| 22 | Safe zones | 3.6, from the manifest boxes and the paths through the camera | manifest, timeline |
| 23 | Type and read time | every text >= 42 px; rest time >= read time; slab limits; banned strings | manifest, spec |
| 24 | Mask slivers, HUD leaks | on frames whose blur samples all have s >= 1.08, dive frames included: zero non-Ground px (+-6 levels) in the world regions every sample masks, 8 px past their ramps; slab, hook chalk, the pot ring band and the dive disc excluded | file, timeline |
| 25 | App UI leaks | no `ui` event inside a shown take window after f0; red px near a pocket <= 120 on f0 and on any frame held >= 15 f; dive red <= 0.5% | takes, file |
| 26 | Slab motion | slam and flip values per P6, P7 on their frames; each face up >= its minimum | timeline |
| 27 | End card | visible on END; identical frames from END + 26; text matches `end_lines` | file |
| 28 | Flashing | <= 2 big luma swings (> 10% of full scale) in any 1 s | file |
| 29 | Black or blank | no frame with mean luma < 16 before END; no blank Ground frame at or after END | file |
| 30 | Cover | 1080x1440, band and hook per the brand kit; hook <= 900 px wide | cover.png |
| 31 | First payoff | 3.4's row per series: runout first pot <= 1.6 s; quiz answer pot <= 13.0 s; tip first strike <= 3.5 s and fix (last shot) pot <= 12 s | timeline |
| 32 | Cut frames | no blur sub-frame of the frames either side of a cut crosses it; each cut frame keeps >= 0.8 of the next frame's detail (Laplacian energy at 540x960, screen y 560-1500), so it is no double exposure; a camera change at a cut is reported | timeline, file |
| 33 | Limiter | the master limiter's largest gain reduction (the mix peak at the final gain over the limiter's ceiling, from `.sound.json`) <= 4 dB; WARN above 3 dB | sound log |

Port: `kit/qa_reel.py` (1-3, 13, 16, 28, 29), `trial/*/design/mixgate.py` (`wins`, per-word loop: 8, 9), `words.py` (word spans), `gate.py` `buzz_frames` (11), `framelag.py` (5), `kit/kit.py` `check_frame0`, `check_ig_line`, `check_caps` (15, 22, 25). True peak comes from ffmpeg, not scipy.

### 6.2 Review rubric

Reviewer: a separate reviewer agent, fresh context, did not build the reel. Reads `qa.md` first, then looks. Method: extract every frame; phone-size contact sheet; zone overlays on f0, each slab face and the end card; frame-step every cut, whip, flip, gulp, dive and the end card; re-measure loudness, true peak, sync and VO windows from the files (do not trust `qa.md` alone). State plainly what was not checked (listening, always).

Pass: all four scores >= 9.0 and no auto-fail. Max 3 rounds. After round 3 without a pass: stop, send Jack the remaining gap list, do not ship and do not start round 4.

Auto-fails (every score capped at 6.0 until fixed):

| # | Auto-fail |
|---|---|
| 1 | Any FAIL from `kit qa`, or the gate was not run on the file reviewed |
| 2 | f0 not readable muted, nothing moves in f0-f15, or the series' first-payoff time is missed |
| 3 | A crossfade, or a transition with no ball, cue, slab, pocket or beat causing it |
| 4 | A visible take cut (ball jump > 2 px across a whip) or a duplicated or frozen frame inside motion |
| 5 | A pot more than 2 f off its beat; a strike SFX more than 1 f off the cue-contact frame |
| 6 | Needed text, the active ball or its pocket outside the safe zones; type under 42 px; a HUD or mask sliver |
| 7 | A banned string or a claim outside `claims.txt`; a number not backed by `CHECKS.md`; shots shown as one turn that are not one chained turn |
| 8 | Stub VO or buzz; a clipped word; a VO word under 8 dB over music |
| 9 | Sound logo missing, clipped or under music; end card not at rest by END + 0.85 s |

| Axis | 9 looks like | 10 looks like |
|---|---|---|
| Transitions | Every cut, move and flip has a game cause and uses the tokens. Whips hide their cuts on frame-step. The camera never overshoots. Gulp, slab and icon bounce once and settle in time. The dive ends on Ground with no flash. No small camera reset at any cut. | Also: every transition's first frame is its cause frame (pot = gulp = ring = flip midpoint). Blur length matches camera travel on every blurred frame. Nothing could be removed without losing a cause. |
| Pacing | First action and first payoff inside the series' times. Pots and reveals within 1 f of their beats. No stretch over 1.0 s where nothing new happens. The hero shot is the longest. Ends within 0.6 s of the logo. | Also: contacts on half-beats for most shots. Aim holds differ enough that it is not metronomic. A first-time viewer cannot say where a second could be cut. |
| Clarity | Muted, after one watch, a non-player can say what the question or feat was, what happened, and the game's name. Every text is readable in its time. Each named shot visibly does what its label says, with its chalk evidence. Options are all plausible; nothing spoils the answer. | Also: the spectacle shots read at phone size without their labels. The trap reads from the picture alone. The CTA reads in under 1 s. Nothing competes with the ball in motion. |
| Polish | Brand colours, fonts, slab geometry, lip, grain and stroke weights exact. No soft upscale on zoomed shots. SFX on their frames. -14 LUFS, true peak in range. No aliasing or text shimmer through springs. No mask sliver, rail nub or app banner. Cover to spec. | Also: trails and rings sit under the slab and under the balls. Slab squash and jolt match the numbers on frame-step. No 1 px text jitter at rest. The close silence is true silence. No capture judder. |

Each round the reviewer also reports: the pot table (target beat frame, ball on lip, ring frame), strike frames against SFX onsets, max ball jump per cut, worst VO window and word, and what changed since the last round.

## 7. Package layout: `reels/kit/`

Branch off `dev`, PR into `dev`. Python 3, `numpy`, `Pillow`, `opencv-python-headless`, `pytest`, system `ffmpeg`. No scipy, no librosa. Node 22 + Playwright for the tools.

### 7.1 Files

| Path | Contents | Ported from |
|---|---|---|
| `reels/__init__.py`, `reels/kit/__init__.py` | empty; run as `python3 -m reels.kit` from the repo root | - |
| `reels/kit/tokens.py` | every constant in sections 0, 1, 3, 4: canvas, zones, BOX, colours, springs, easings, durations, lags, levels | CONCEPTS, brand kit, `lm/render.py`, `kit/kit.py` heads |
| `reels/kit/motion.py` | `spring`, `bump`, `bez`, `E_OUT`, `E_INOUT`, `clamp01`, `read_time`, `bf` | `lm/render.py` |
| `reels/kit/take.py` | `Take` (sidecar, mapping, lag-corrected events, `snd` events, paths, `ball_at`), `Reader`, `lag()`, `check_take()` | `kit/kit.py` `Take`, `parse_mapping`, `Reader`; `lm/render.py` `Take`, `path_at`; `framelag.py` |
| `reels/kit/timeline.py` | time expressions, shots to (take, take frame) per reel frame and back, sync, tail ramp, hit-stop, cuts, beat grid, `plan()` | `lm/render.py` `take_at`, `reel_of`, `P`/`OFF`/`REST`/`CUT`; `kit/kit.py` `tval` |
| `reels/kit/camera.py` | P1-P5, P12 camera maths, blur sampling, world masks | `lm/render.py` |
| `reels/kit/draw.py` | slab (P6, P7), chalk (P8), captions (P9), end card (P13), grain, fonts, the manifest | `kit/kit.py`, `lm/render.py` |
| `reels/kit/render.py` | `frame(f)` in the 2.0 layer order, encode (libx264 crf 15, yuv420p), stills, sheet | `lm/render.py` `frame`, `main`; `kit/kit.py` `render_video`, `zones` |
| `reels/kit/sound.py` | bank, app-sound port, event mapping, VO, duck, music, mix, master, stems, `beats()` | section 4.5 list |
| `reels/kit/qa.py` | section 6.1 | section 6.1 list |
| `reels/kit/cover.py` | cover per the brand kit | `kit/cover.py` |
| `reels/kit/edit.py` | `export-edit`: the reel as an editor timeline (plates, overlay layers with alpha, audio clips; OTIO + FCPXML) and its ffmpeg rebuild check | new |
| `reels/kit/templates.py` | `runout`, `quiz`, `tip`, `hook` | new; patterns from `lm/render.py` and the trial `reel.py` files |
| `reels/kit/__main__.py` | CLI | - |
| `reels/kit/assets/` | 4 fonts (all OFL; add their licence files), `icon-8.png`, `audio/runout-dot-win.wav` | `kit/fonts/`, `kit/icon-8.png`, `brand/audio/` |
| `reels/kit/claims.txt` | allowed on-screen and spoken claims; banned strings | briefs |
| `reels/kit/tests/` | pytest, section 7.5 | - |
| `reels/kit/README.md`, `CHANGES.md`, `MOTION-SYSTEM.md` | agent README, change log, this file | `kit/README.md`, `kit/CHANGES.md` |
| `reels/tools/capture.mjs`, `sweep.mjs`, `chain.mjs`, `build-web.sh` | capture, engine sweep, chain finder, capture build | launch tgz `tools/capture.mjs` (the hires one), `tools/sweep.mjs`, `lm/chain.mjs` + `lm/lib.mjs`, `tools/build-web-v4.sh` |
| `reels/specs/<stem>/` | `reel.json`, take specs `takes/*.spec.json`, `vo.json`, `CHECKS.md`, `post.json` | per reel |
| `reels/work/` (git-ignored) | takes (mp4, sidecars, paths), VO wavs, renders, QA output | - |

### 7.2 CLI

| Command | Does |
|---|---|
| `python3 -m reels.kit new <template> <stem>` | writes `reels/specs/<stem>/reel.json` with the template's parameter block |
| `... plan <spec>` | resolves the timeline; prints shots, cuts with types, pot frames against beat frames, camera framings, text read times, VO slots, the SFX list; exit 1 on any rule in sections 1-4 |
| `... stills <spec> f0,f48,P1 [--zones]` | PNG stills; time expressions allowed |
| `... sheet <spec>` | contact sheet: f0, each cut +-1, each pot, each flip + 4, END, END + 26 |
| `... render <spec>` | `out/<stem>.mp4` (+ `-nomusic.mp4` with VO), `.timeline.json`, `.manifest.json`, stems |
| `... cover <spec>` | `cover.png`, `cover-bg.png` |
| `... export-edit <spec>` | after `render`: `<work>/edit/` for a real editor (FilmCraft): V1 per-shot camera plates (masks, no overlays, 15 f handles at inner cuts) and the end card; V2+ one ProRes 4444 clip per run of each overlay layer (chalk, dive, hook, caps, slab, fade); A1 music, A2 one clip per SFX, A3 voice and logo, at final-file gain; `timeline.otio`, `timeline.fcpxml`, `README.txt`; `check.json`: the timeline rebuilt by ffmpeg against `out/<stem>.mp4` (PSNR, LUFS). The kit render stays the reference |
| `... qa <spec> [--final]` | the gate; `qa.json`, `qa.md` |
| `... beats <music>` | BPM, phase, bar starts, in-point candidates |
| `... lag <take>` | measures strike and pocket lag on the picture; writes `lag` into the sidecar |
| `... check-take <take>` | duplicate frames, judder, `ui` events, `engineCheck.ok` |
| `node reels/tools/capture.mjs <take spec> <out>` | films one take |
| `node reels/tools/sweep.mjs grid|noise|paths|order ...` | engine search, counts, paths |
| `node reels/tools/chain.mjs <recipe.json> <seed>` | finds a real chained turn |

### 7.3 Reel spec schema (`reel.json`, `"kit": 1`)

A template writes this; a builder may edit it. Plain JSON, no code.

```jsonc
{
  "kit": 1, "stem": "runout-2", "template": "runout", "series": "runout", "episode": 2,
  "app_commit": "8e65d72",                       // the engine and capture build the takes came from
  "takes": {"t1": "takes/t1", "t2": "takes/t2"}, // under reels/work/<stem>/: <p>.mp4, <p>.json, <p>.paths.json
  "music": {"file": "tips-bounce_4.mp3", "bpm": 112.345, "in": 8.591, "gain_db": 0,
            "span_duck": true, "duck_db": -26, "span_pad": 0.05, "span_bridge": 0.5, "bed_db": -23, "dips": []},
  "hook": {"lines": ["3 balls.", "1 turn."], "at": [300, 540], "open": "wide"},
  "shots": [
    {"id": "s1", "take": "t1", "sync": ["pocket:1", "b2.5"], "frame": "wide",
     "cut": {"type": "whip", "at": "rest+1f"}},
    {"id": "s2", "take": "t2", "sync": ["pocket:2", "b6.5"], "frame": "auto", "creep": 0.02,
     "ramp": {"from": "pocket:2+8f", "rate": 3},
     "trail": {"ball": 0, "from": "bb:0", "to": "rest", "fade": "hold"},
     "cut": {"type": "whip", "at": "rest+1f"}},
    {"id": "s3", "take": "t3", "sync": ["pocket:8", "b11"],
     "frame": {"pts": [{"ball": "0"}, {"ball": "8"}], "smin": 1.12, "smax": 1.42, "shift": [0, 0]},
     "follow": {"at": "strike+3f", "pts": [{"ball": "8"}, {"pocket": 2}, {"ev": "bb:0"}]},
     "hit_stop": {"at": "bb:0", "frames": 2},
     "pull_out": "pocket:8+5f",
     "cut": {"type": "end", "at": "b15", "dive": {"pocket": 2}}}
  ],
  "slab": [
    {"at": "s1.pocket:1", "in": "slam", "face": {"ball": 1, "tag": "1 OF 3", "h": "Stop shot."}},
    {"at": "s2.pocket:2", "in": "flip", "face": {"ball": 2, "tag": "2 OF 3", "h": "Draw."}},
    {"at": "s3.pocket:8", "in": "flip", "face": {"kind": "eight", "tag": "3 OF 3", "h": "That's a runout."}},
    {"at": "b14-1f", "in": "out"}
  ],
  "marks": [                                      // felt chalk; types and keys as the v4 kit's marks table
    {"type": "ring", "at": {"ball": "8"}, "t0": "s3.strike-12f", "t1": "s3.strike"}
  ],
  "caps": [],                                     // [t0, t1, [[text, "w" | "b"]], {"at": [x, y], "size": 63}]
  "vo": null,                                     // "vo.json": [{n, text, start, max_dur, wav, hold_tail, gain_db}]
  "sfx": [],                                      // extra: [time, kind, gain]
  "end": {"lines": ["Play free: runout.win/play", "Also on the App Store"]},
  "cover": {"shot": "s3", "at": "pocket:8-1f", "hook": "Run all 3?"}
}
```

| Key | Rule |
|---|---|
| `shots[].sync` | `[take event, reel time]`. Required. Sets the take's offset. |
| `shots[].frame` | `"wide"`, `"auto"` (P1 on the default pts for the shot), or explicit pts with limits and a world-px `shift` |
| `shots[].cut` | how the shot ends: `whip`, `match`, `beat`, `end`. `at` = a time expression. The last shot's is `end`, with or without `dive`. |
| `shots[].ramp`, `hit_stop`, `follow`, `pull_out`, `creep`, `trail`, `rate` | optional; sections 2 and 3.3. `follow` may be a list (moves >= 17 f apart): a second follow after the pot keeps a cue ball that rolls on out from under the slab (`pts`, `smin`, `smax`, `shift`) |
| `slab[]` | `in`: `slam` (first), `flip`, `swap` (sub-line only), `out`. `face`: `{"ball": n}` for a ball-colour face, or `kind`: `series`, `answer`, `trap`, `eight`, with `tag`, `h`, `sub`, `sub_style`, `dark`, `badge` (text on a cue disc in place of the face's ball; the cover band takes `cover.badge` or the first face's). |
| Points | `[x, y]` world px, `{"m": [x, y]}` metres, `{"ball": id}`, `{"ball": id, "take": t}` (rest position), `{"pocket": k}`, `{"ev": "bb:0"}`; optional `off` |
| Validation | `plan` rejects unknown keys, an unresolvable time expression, a move with no cause, and any limit in this file. |

The v4 kit's `segs` (absolute seconds, rate 0 freezes) and `plate` are not carried over: a freeze is no longer a legal state (3.4).

### 7.4 Takes, capture and sweep

| Step | Tool | Output | In git |
|---|---|---|---|
| Find the shot or chain | `sweep.mjs`, `chain.mjs` on `src/physics/engine.ts` | take specs, counts for `CHECKS.md` | specs and logs yes |
| Build the capture app | `build-web.sh <scratch> <repo>`, served on localhost | `dist/` | no |
| Film | `capture.mjs`, `"hires": true` (1620x2880), `guide` on, match mode, `pre` >= 1.0 s with `aims` keys; `pull_s` (default 0.5 s) sets the pull on the rail, and the app's guide drops out for ~2 frames as a pull starts, so a first shot needs that before its in-point | mp4 + sidecar | no |
| Paths | `sweep.mjs paths --take` | `paths.json` | no |
| Verify | `kit lag`, `kit check-take` | `lag` in the sidecar; pass or fail | no |

Changes to make in the tools during Phase B:

| # | Change | Why |
|---|---|---|
| 1 | `capture.mjs`: advance the clock 32 ms per output frame, not 1000/30. Confirm the cause first. | Measured: every launch take steps the app clock 34 ms a frame (sidecar `times`), not 33.33. Likely cause of the judder reviews r2-r4 kept flagging ("half and 1.5 steps"): Playwright's fake clock fires animation frames on a 16 ms grid, so at 34 ms 1 frame in 8 gets 3 ticks instead of 2. Not yet proven. Test: capture one take at 32 ms and run QA check 18. If the judder is gone, keep 32 ms (the app then plays at 0.96x, inside the 0.95-1.05 limit) and re-measure lag. If not, log the cue-ball position per frame from the app and find the uneven step. |
| 2 | Capture hooks: log each sound the app plays. Tap `sound.table(mixFrame(hits), ...)` and `sound.one(strikeHit(...))` in `src/game/useGameLoop.ts`; write `{t: "snd", k, take, gain, frame}` into the sidecar. | Reels then use the app's own sample and level for every contact (4.1). |
| 3 | `chain.mjs`: read the shot list from a recipe JSON (`stop`, `draw`, `follow`, `bank`, `jump`, `two_rail`) in place of the hard-coded five. Keep the generators as they are. | Reuse for every runout reel. |
| 4 | `build-web.sh`: keep the anchor asserts; add the two taps of change 2. | The patch fails loudly when the app's code moves. |

If the app later exposes these hooks behind `EXPO_PUBLIC_QA`, the patch script can go. Not part of this build.

### 7.5 Tests (`pytest reels/kit/tests`)

| File | Covers | Needs |
|---|---|---|
| `test_motion.py` | spring tables in 1.1 (+-0.001), closed form against 120 Hz sim, bezier end points and monotonicity, `bump` peak 1.0 at 0.069 s, `bf` table, `read_time` | nothing |
| `test_timeline.py` | time expressions, sync, tail ramp and its inverse, hit-stop shift, cut rules, beat cut on `bf`, overlap rule | fake sidecars (JSON fixtures, a few KB) |
| `test_camera.py` | P1-P5, P12 numeric tests | fake sidecars |
| `test_draw.py` | P6-P9, P13 values; slab render pixel checks (lip colour, text colour by the luminance rule); manifest boxes | fonts |
| `test_sound.py` | app-sound port equals `src/sound/mix.ts` for 20 speeds (values generated once with node and stored); lead-in trim; duck envelope on synthetic VO; close silence zeroed; `beats` on a synthetic click track; master hits -14 +-0.5 LUFS and <= -1.0 dBTP on pink noise | ffmpeg |
| `test_qa.py` | every check in 6.1 has one passing and one failing synthetic case (for example a clip with a duplicated moving frame; a 7 dB VO window; a 3 px ball jump) | ffmpeg |
| `test_render.py` | end to end on a synthetic take (felt-colour clip with a moving disc made by ffmpeg lavfi in `conftest.py` + a fake sidecar): `render` then `qa` pass; a `hook` variant's body frames equal the base's | ffmpeg |
| `test_edit.py` | the overlay layers over the plate equal `frame(f)` (<= 2 levels); the exported timeline rebuilt by ffmpeg matches the kit render (PSNR, loudness) | ffmpeg |
| `test_launch.py` (skipped without `RUNOUT_TAKES`) | the launch reel as a `runout` spec on the 5 launch takes: pot frames 40, 104, 176, 224, 288; cuts 50, 123, 189, 234; END 417; N 479; `qa` checks 19-21 and 24 pass (check 18 fails on these takes: they carry the judder) | launch takes |

No take, music or render enters git. Fixtures stay under 200 KB in total.

### 7.6 README for agents (outline)

1. What the kit is, in 5 lines; the rule "do not fork: add backward-compatibly, log in `CHANGES.md`".
2. Make a reel: `new`, search the shot, capture, `lag`, `check-take`, `plan`, `stills --zones`, `render`, `qa`, `cover`, review. One command per line with a real example.
3. The spec, with the 7.3 example and the time-expression table.
4. The 4 templates: parameters and what each must not change.
5. Rules that fail a reel most often (frame 0, cuts, VO windows, masks), each with its `qa` check number.
6. Where things live: music (`RUNOUT_MUSIC`), work folder, capture build, the shared mount rules (trailing slash, no recursive search, re-read 10 s after writing).
7. Honesty: every table moment is the real engine; every number has a command in `CHECKS.md`; a chain is one real turn.

### 7.7 Moved, changed, dropped

| From | Kept | Dropped |
|---|---|---|
| `lm/` | `render.py` maths (camera, springs, blur, trails, dive, end card), `audio_mix.py` app-sample handling, `chain.mjs`, `lib.mjs` | `render-r1..r4.py`, `audio_mix-r2.py`, probes (`t.mjs`, `jt.mjs`, `s1.mjs`, `probe.mjs`), plots, chain run logs, hard-coded launch constants (`T`, `FACES`, `DEAL`, `FR[4][2] -= 115`: now spec data) |
| `kit/` | `Face`, `place_slab`, chalk marks, captions, grain, fonts, `Take`, `Reader`, checks, `audio.py` mix and master, `cover.py`, `qa_reel.py` | `segs` with `rate 0`, `plate` / `at2` / `ball_pad` (freeze-frame repair), `set_table_scale` / `table_cx` (the camera frames now), `flip_at: start`, the music `hit_db` logic (beats place the hits now), `stubvo.py` stays a tool but its output cannot pass `--final` |
| `tools/` | `capture.mjs` (hires version), `sweep.mjs`, `build-web-v4.sh` | `build-web.sh` (old), `capture.patch`, `prep.py`, `capcheck.py`, `serve.sh`, `proof/` |
| `ed/` | 7 functions of `sfx.py` (4.5) | `ed.py`, `refine.py`, `take.py`, the 90 BPM synth bed, unused synths |
| `trial/` | the gate scripts (`mixgate.py`, `words.py`, `gate.py`, `framelag.py`) as `qa.py` checks | per-reel `reel.py` files (reference only), `dips.py`, `joins.py` (VO prep is upstream) |

## 8. Pilot plan (Phase C)

Both reels are built from `reels/kit/` only: a spec, take specs and VO. Any missing feature goes into the kit with a test, not into the reel folder.

| | Pilot 1: quiz | Pilot 2: trick-shot |
|---|---|---|
| Reel | CALL IT, next episode number, new layout | "The Runout II": a new real 4-shot chain |
| Template | `quiz`, `hook.open` wide | `runout`, deal off |
| Why this one | CALL IT is the only series with breakouts (71.7k, 8.7k, 8.5k); it tests the new frame 0 against the v4 one | proves the launch look comes out of the kit on different shots, not out of launch-only code |
| Length | 16-17 s | 12-13 s |
| Music | `quiz-tick_4` after `kit beats` | `tips-bounce_4`, 112.345 BPM, in 8.591 |
| VO | 3-4 lines, Jack's clone, built on stub then real takes | none |
| Takes | A (4.3 s live pre-roll, aim sweeping 3 pockets), T (trap); captured with tool changes 1-2 | 4 chained takes: a follow or draw, a bank or kick, a jump or two-rail, the 8 |

Each must show:

| Pilot 1 | Pilot 2 |
|---|---|
| f0: full-bleed table, chalk question, 3 letters, aim moving from f1, no slab | f0: hook chalk, strike <= f24, pot <= f48 |
| Slab slam on a bar start after VO1; whip with no cut | Slam on the first pot; 3 whips with hidden cuts (jump <= 0.5 px) |
| Countdown captions on beats; no still run over 15 f | Every pot within 1 f of its beat, the hero on a full beat |
| Hit-stop on the answer contact; blue ring and gulp on the pot frame | Gulp + ring on every pot; one hit-stop on the hero contact |
| Answer flip, blue answer line draw-on, beat cut to the trap, trap flip, `blocked` mark, count swap | One trail with `hold`, one with `tail`; a `gap_over` arc if a jump is in the chain |
| VO >= 8 dB over music in every window; no sound inside a word | Follow or pull-out on the 8; the dive ends on Ground with no red frame |
| Hard cut to the end card on a bar start; close per 4.5 | End card at rest by END + 0.85 s |
| `qa --final` clean; review >= 9.0 on all four in <= 3 rounds | same, plus zero judder on check 18 |

Order: Pilot 2 first (no VO, closest to proven code), then Pilot 1. After both pass, 3 hook variants of Pilot 1 through the `hook` template are the first trial batch on the kit.

## 9. Open questions for Jack

| # | Question | Recommended default (used unless Jack says otherwise) |
|---|---|---|
| 1 | Frame 0 for quizzes and tips: full-bleed game screen with the question in big chalk, and the slab arriving at about 2.4 s; or the brand kit's slab on frame 0? | Full-bleed, no slab on frame 0. Every v4 slab-first reel sat over the 35% skip line; the breakouts opened full-bleed. The slab stays the hero from its slam to the end. |
| 2 | Music: only the owned ElevenLabs library, or trending IG audio as the trial reels used? | Owned library on every kit reel. The beat grid needs a track we can measure and cut on, and it carries no rights or vocal risk. Trending audio stays possible later as a per-reel swap, with pots no longer beat-locked. |
| 3 | Two sounds change and nobody has heard them: the close thud becomes the app's real pocket sample (the brand kit asked for it), and the quiz countdown uses the app's own tick. Keep, or go back to the launch synths? | Keep the real samples. Jack listens to Pilot 2's close and Pilot 1's countdown once; one word from him switches either back (a one-line change in `tokens.py`). |
