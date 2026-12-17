# Story reels QA b5: fix-check of b4 (renders 23:45)

Checked: the b4 fixes and their surroundings only (the-line 6-14 s, never-missed opening, s07 and the bed after the music offset). 2-3.4 fps tiles, spec + sound.json, ebur128, 50 ms RMS in the VO gaps of the b4 and b5 renders.

| Reel | Script | Truth | Editing | Result | LUFS / dBTP |
|---|---|---|---|---|---|
| the-line | 9.6 | 9.5 | 9.5 | PASS | -14.0 / -1.3 |
| never-missed | 9.6 | 9.5 | 9.4 | FAIL as rendered; PASS with `music.in` back to 0 | -14.2 / -1.4 |

## the-line: PASS
- s04 starts at 7.20 with "A TWO-RAIL KICK."; rails 7.26 / 7.61 and contact 7.77 play under it, the red drops at 9.2 as "SHE BUYS." appears; sfx match (7.22-9.23).
- s04b holds to 10.00, s04c (her, push) carries "SHE STAYS." to 11.13; s03 and s05 untouched, HUD 1 > 2 > 400 in step.

## never-missed
- s07 fixed: "THE BUS HOME." at y 1400, below the figure.
- `music.in: 3` landed but did not do what I asked it to, and it cost something. My error in b3/b4:
  - Hook: levels are identical in both renders (0-0.1 s -42 dBFS, gap at 1.8 s -39). The -42 I reported is the bed's fade-in, not a missing bed; the bed is 4 dB over room tone by 1.8 s either way. I withdraw that finding.
  - Regression: the offset moved the track's silent bars into VO pauses outside the spec's out windows. Gap floor now -41 to -43 dBFS (room tone) at 24.75-25.05, 25.7-26.0, 35.05-35.35 and 51.2-51.5 s; at `in: 0` those gaps were -27 to -33.
- Fix: `"music": {"in": 0}` (keep s07 `cap_y`). That render is b4 plus the s07 fix, which scores 9.5 on Editing with the hook finding withdrawn.
