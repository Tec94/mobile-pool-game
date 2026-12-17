# Story QA a3 (independent): on-the-eight, dad-412, winner-stays-on, slop

Pass = 9.5+ on all three. **None of the four passes.** Method: 2 fps frames + 0.2 s for 0-3 s, ebur128, whisper small.en, raw VO silencedetect for the hook.
Measured, all four OK: loudness -14.0 / -14.0 / -14.2 / -14.2 LUFS, true peak -1.8 / -1.4 / -1.2 / -1.2; hook voice ends 1.08 / 1.79 / 1.67 / 2.07 s; whisper matches every script; captions max 3 words, in sync, y 620 or 1180; tails hold room tone (-43 dB mean), no digital silence.
Zones used: top 200 px, bottom y > 1536, right column x > 940 for y 900-1536. Pixel positions are read from 400 px frames (about +-15 px). Music/sfx masking judged from the 14.6-15.9 dB VO margin and whisper, not by ear.

| Reel | script | truth | editing |
|---|---|---|---|
| on-the-eight | 9.6 | 9.5 | 9.0 |
| dad-412 | 9.7 | 9.0 | 8.7 |
| winner-stays-on | 9.6 | 9.3 | 8.8 |
| slop | 9.7 | 9.2 | 8.9 |

## Shared faults (fix once, they recur)
- **A. Close-up pocket under the IG right column.** Every `zoom 1.95, focus [0.59, 0.9]` scene puts the corner pocket at about x 960, y 1490, so the drop is half hidden. Change focus to `[0.66, 0.9]` (pocket near x 820), check one frame. Scenes: eight s04 s05 s08 s13 s14; dad s17; winner s09. Slop s14: `[0.63, 0.917]` to `[0.70, 0.917]`.
- **B. Two-line HUD box reaches y 620**, past the calm box (y 284-470) the stills were drawn for. It sits on heads, hands and props (list per reel). Winner draws the tall box while it has one line (0-24.7 s): render a one-line box until `second` first shows.
- **C. Full-table clips (`zoom 1.24, focus [0, 0.4]`)** put the top pockets at y 95 and the bottom pockets at y 1840, both under IG UI. Any drop that the line is about must be re-framed to y 260-1450.

## on-the-eight (editing 9.0)
- Fault A at 17.3-17.9 (flashback scratch), 28.9 (8 drops), 30.5 (cue ball drops): the payoff of the reel.
- s05 (9.9-11.4): the spec asks for a tighter shot, the render repeats s04's frame, so 7.0-11.4 is one static aim. Set s05 `zoom` 2.6, focus on the 8 and pocket.
- s13 (26.0-28.4): 2.4 s of the same static aim before the stroke. Change `in` 1.55 to about 2.3 and move the sfx offsets with it, so the stroke lands on "higher".

## dad-412 (truth 9.0, editing 8.7)
Truth:
- s13 (28.9-31.5) "He misses a ball": the clip is a held aim line, no stroke, no miss. Use the jaw miss: `src` G10-jaw-then-bank.mp4, `in` 1.47, `rate` 0.9, `zoom` 1.9, pocket framed at y 1100-1300. Add `["l11+0.6", "clack-3", -10]`.
- s06 (9.1-11.7): your red stops in the jaw at y 1820, under the bottom UI, so it reads as potted and "one ball away" then "he banks the eight" contradict. `zoom` 1.9, focus on the bottom-left pocket at y 1100-1300, `cap_y` 620.
- s07 (11.7-14.3) "He banks the eight": at zoom 2.65 the rail contact is off frame and the frame is empty felt for 0.6 s (12.6-13.2). `zoom` 1.6 so the long rail and the 8's bounce are in frame; pocket centre at y 300 or lower.
- hud: step `["l3", 1]` ticks 0.5 s before the 8 drops: make it `"l3+0.58"`. Step 140 (`l5+2.19`) is never drawn because s07 has `hud: false`: remove `hud: false` from s07 or delete the step.
Editing:
- Fault B: s05 (7.7-9.1) box covers the ruffling fingers; s11 (24.0-25.7) box covers the shaking fingertips and cue tip, the subject of the line; s19 (41.0-43.9) box covers the slate's corner. Add `"hud": false` to s05, s11, s19.
- s17 (37.3-39.5): `cap_y` 620 lands on the HUD's YOU row ("1 SINK IT."). `cap_y` 780. Also fault A.
- s21, s22 (46.0-52.5): the milk crate, the callback object, sits at y 1550-1700 under the bottom UI in both. Re-frame both so the crate top is at y 1450 or higher at the last frame.
- s04 (6.6-7.7) and s09 (18.1-21.2): fault C, the 8 drops at y 95; in s09 the box also covers the last rack's aim (20.7-21.2). Re-frame; end s09 before the last rack starts.
- s01: dad is about 440 px tall in a dark wide; weak first frame. Start s01 at `zoom` 1.2 on dad.

## winner-stays-on (truth 9.3, editing 8.8)
Truth:
- s06 (10.4-11.9): the counter ticks to 13,849 on a solid dropping in the side with the 8 still on the table. Use an 8-drop: `src` G1M-eight-drops.mp4, one rack, keep the tick on the drop.
- s12 (22.6-24.7) "You laugh": the hero's back is still. Redraw with the head thrown back, or cut the scene to the old man only.
Editing:
- s05 (8.2-10.4): the bankroll, the prop of the line, is at x 905-1080, y 1000-1110: cut by the frame edge and under the like button, and the push moves it further out. Change `move` to `pan_l` or add focus so the roll sits at x 850 or less.
- Fault B: the empty half of the box covers the flat cap in s02 (2.2-4.8), the road player's head in s05, the cap in s17, the door window in s13 and s19.
- s14 (27.8-30.6): the caption sits on the cars and umbrellas, the only thing that says funeral. `cap_y` 1400, or shift the still so the street is at y 800-1050.
- s15 (30.6-32.3): the object under the hand (dark tray, cream dot, grey disc) cannot be named. Replace it with the quarters stack.
- s08 (13.7-15.3): fault C. s09 (15.3-17.6): fault A; `cap_y` 620 sits on the box edge, use 780.

## slop (truth 9.2, editing 8.9)
Truth:
- s07 to s08: the counter shows 3, 4, then jumps to 7 on the cut; three calls are never seen and the last aimed ball (18.4-19.1) is under the box. Step it 5 at `l8+2.5`, 6 at `l9-0.3`, 7 at `l9`, or cut to 3 visible pots and end on the last drop.
- s14 (30.9-32.6) "Not the corner": a red ball rolls toward the called corner the whole shot; the spec says balls at rest. Change `in` 7.9 to a frame after everything stops, `rate` 0.05.
- s17, s18 (38.0-41.1): the rent is an envelope on the rail (s06, s15) but you pay from a wallet, and s18 shows no money. Draw the envelope in both, or change l20 to "You slide the envelope over anyway."
Editing:
- Fault B: the box covers the stranger's crown in the hook (s01, 0.2-2.4), s03 (4.5-7.7) and s10 (22.7-25.3). Shift those stills down about 70 px.
- s09 (21.2-22.7): the called-pocket ring is at y 1820 under the bottom UI. Re-frame so the corner sits at y 1450 or higher.
- s03: the stranger has a bob and no brim; s01, s10, s16, s21 give him a brimmed cap. One head.
- s18: the two hands read as a handshake. Tilt the tan hand to an open palm on top, pushing down.
