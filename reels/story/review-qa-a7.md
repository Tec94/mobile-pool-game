# Story reels QA, pass A7 (final fix-check of A6, 12-17)

Checked only the changed scenes on the re-rendered mp4s, same scale as A5 and A6. All four reels now pass; no digital silence, no regressions.

| Reel | Script | Truth | Editing | Result | LUFS / peak | Length |
|---|---|---|---|---|---|---|
| on-the-eight | 9.5 | 9.6 | 9.5 | **PASS** | -14.0 / -1.5 | 40.1 s |
| dad-412 | 9.6 | 9.6 | 9.5 | **PASS** | -14.0 / -1.4 | 52.5 s |
| winner-stays-on | 9.6 | 9.6 | 9.5 | **PASS** | -14.2 / -1.2 | 45.3 s |
| slop | 9.5 | 9.5 | 9.5 | PASS (A6, not re-checked) | -14.1 / -1.3 | 49.9 s |

## on-the-eight
- Result screen: gone. All 60 frames from 17.0 to 19.0 s were viewed; none shows the game's end screen.
- The cut lands at 17.70 s. The cue ball is in the pocket from 17.60 s and HUD 1 shows from 17.63 s, so the scratch and its tick are both on the flashback table for 2-3 frames before the cut. Tight, but it reads.
- s17 now starts at 35.80 s. The question card appears at 34.44 s over the dimmed wide and the punch-in lands between "Don't scratch." and "Fair play, or dirty pool?". It reads as emphasis, not a glitch.
- Still there, not a fail: the s01 back is one flat slab over the bottom half of the hook frame.
## dad-412
- s12: at zoom 1.15 the child, the bike wheel and dad's arm to the seat are readable. The HUD sits on dark sky and covers nothing.
- s21: the rack is whole and inside the frame next to the hero's hand, through "now you rack" and "for your daughter".
## winner-stays-on
- s17: profile with a flat skin tone and the cap brim; it reads as a man looking away. The two-tone mask is gone.
- s11: the hand sits beside the chin on the hero's side and reads as a whisper. One small cost: the hand is at y 1100-1260, so the 3-word caption "IN AND WHISPERS," overlaps it for about 1.1 s. It is clear under "HE LEANS" and "MISS IT." If it gets another pass, set `cap_y` 1400 on s11.
**Not checked.** Audio measured, not listened to. Unchanged scenes were not re-reviewed.
