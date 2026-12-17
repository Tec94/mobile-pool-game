# Story reels QA b4: fix-check of b3 (renders 22:42-23:33)

Checked: each b3 finding, and the changed scenes for regressions (5 fps tiles, full-res crops, spec + sound.json, ebur128, hook-bed floor). Scores on the b3 scale. Not re-reviewed: unchanged scenes.

| Reel | Script | Truth | Editing | Result | LUFS / dBTP | Hook ends |
|---|---|---|---|---|---|---|
| the-machine | 9.6 | 9.5 | 9.5 | PASS | -14.2 / -1.3 | 2.2 s |
| never-missed | 9.6 | 9.5 | 9.4 | FAIL | -14.1 / -1.2 | 1.9 s |
| the-line | 9.6 | 9.5 | 9.3 | FAIL | -14.0 / -1.3 | 2.1 s |
| hasnt-played | 9.5 | 9.5 | 9.5 | PASS | -14.1 / -1.4 | 2.18 s |

No digital silence and captions <= 3 words on all four.

## the-machine: PASS
- s11 fixed: break starts 22.17, strikes under "AND IT BREAKS.", sfx at 22.17 / 22.30.
- s17 fixed: one visit, the ball dies at x 220, y 1060, 95 px short of the left side pocket; caption at y 1400, clear of it.
- s06 fixed: caption at y 1420, head, torso and cue case clear. No regression in s10/s13.

## never-missed: FAIL on Editing (two b3 findings not applied)
Fixed: s20b is now an 8-ball miss (top-left jaw, x 100, y 285, the 8 stays out; chip "On the 8"), clear of the IG column; s20 shows the 10 come off the jaw and roll away (1.2 s); s02 pockets at y 285; re-mapped sfx land on their strikes and rails (41.01-43.26).
Still open:
1. **Music, 0-1 s.** `music.in` is still 0; floor -42 dBFS in the first second, the same as the music-out windows. Spec: `"in": 3` (as the-line now does with 8).
2. **s07, 12.63-13.43.** No `cap_y`; "THE BUS HOME." still sits on the bench figure's torso. Spec: `"cap_y": 1400`.

## the-line: FAIL on Editing (s04 regressed)
Fixed: s16b shows her line to the door under "YOU SEE / HER LINE."; s18 jaw hit at 41.3, as "YOU MISS." appears; s09 the 8 drops at 21.76 on screen with its sfx; pockets at y 285; hook bed now audible (floor -41 / -36, was -43 / -40).
Regression:
1. **s04, 6.77-8.83.** The clip now starts 0.45 s before line 3, so both rails (6.82, 7.17) play under "SCARF A DRINK." and are over before "A TWO-RAIL KICK." is said (7.21); at 2.8x the kick is 0.55 s. Spec: `"at": "l3"` (rate stays 2.8): rails 7.26 / 7.61, contact 7.77, drop 9.23 as "Easy." ends. Shift the five sfx at 6.78-8.79 by +0.44, and s04b to `l3.w3+0.92`.
2. **s04b, 8.83-11.13.** A 2.3 s freeze frame of an empty table under "She buys. She stays." reads as a stall. Spec: keep s04b to 0.5 s after the drop, then `{"id": "s04c", "at": "l4.w2", "src": "stills/s03.png", "move": "push"}` (her, for "She stays.").

## hasnt-played: PASS
- HUD fixed: HIS BALLS LEFT 8 > 7 at `l20`, ends 7 / 0, matching six stripes plus the 8.
- s09 fixed: zoom 2.7 on the right side pocket, the 6 enters at x 740-890, y 890, visible; still sharp at full res.
- s04/s05/s10: pockets at y 285, both break drops (1 left side, 5 top right) under "TWO BALLS DROP.", caption at y 1400 clear of both.
- Hook: line 0 ends 2.18 s (was 2.28), whisper still matches 100% of the script.
