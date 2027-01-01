# Devlog 1: build brief (2026-12-25)

> ON HOLD, coordinator 2026-12-25 15:13Z: measured old median 1.39 s (Legend) and 0.45 s (Master), so the "seconds" story does not hold. The devlog thread writes a new version. Do not film or voice.
New item for the end of your queue: Devlog 1. Jack picked it on cards at 2026-12-25 12:07Z. New order: line swaps, batch 4, M1, Devlog 1, then M2 to M4 (they post Jan 31 or later). Project files don't open on the PC, so the brief for this episode is below. Send me the cut when it exists; the thread "Start a devlog reel series" reviews it.

SLOT: Wed 2027-01-13 20:00Z, as the day's second reel, only if M1 posts Jan 10. If M1 slips or Devlog 1 is not at the bar: Sun Feb 7 20:00Z.
BAR: same as batch 4 (no visible fault, checks clean, beats our best posted reel of its type in a blind check, reviewers who did not make the cut). Compare with M1 if posted, else our best table-told story.

FORMAT
- "DEVLOG 1" is a small corner tag from frame 0, on the cover and first in the caption. Never a title card.
- First word by 0.1 s, live table at frame 0, something moving by 0.5 s. The brand slab lands on the first proof, not frame 0.
- Before and after: App Store build beside the new build, same table, same shot. One "how" beat, chalk on the felt, about 6 s.
- Status line spoken and on screen. Footage of an unreleased build carries the tag "Next update" the whole time it shows. Check the App Store version on the post day; "Live now" only if the change is in it.
- No "free" and no price, in voice, text, caption or first comment. No code terms.
- 31 s, about 3 words a second. Captions 2 or 3 words, low, key word in the brand accent. Jack's ElevenLabs voice, after he has heard M1's track. No AI label, no trial reel, alla_boutpool, real editor.
- Post caption: "Devlog 1: <the change in one line>", 2 or 3 lines of the claims, the status line, "Play it on iPhone. Link in bio.", then the question last.

SCRIPT (voice | picture)
0-5 "My pool game had a problem. The best opponent froze the screen while it thought." | App Store build. The player's ball drops at 0.5 s, the turn passes, the screen hangs. A stopwatch marked "thinking" runs.
5-7 "Almost five seconds, every turn." | Split screen: old left, new right, same table. The right side has already potted.
7-14 "It was thinking where the screen gets drawn, and checking the table a thousand times a second while the balls just rolled." | Chalk on the felt: one lane with two cars, then a ball path dotted every millimetre.
14-19 "Now it thinks off to the side and skips to the next hit. Same shots." | Chalk: two lanes, the path dotted only at the hits. Then the new build, a run-out with no pause.
19-24 "In my tests, almost five seconds of thinking became a third of a second." | Slab: 4.8 s, then 0.3 s.
24-26 "It's in the next update." | Tag "Next update".
26-31 "What annoys you most in pool games? That's devlog one. Runout. Play it on iPhone. Link in bio." | Table, sound logo.

TRUTH CHECKS, before voicing
- The freeze happened only on phones, in builds up to 1.5.0 (PR 479 fixed it). Film the old build on an iPhone or the simulator. If the capture shows a wait and no freeze, the line becomes "made you wait".
- 4.8 s to 0.3 s is Legend level with groups set, on the test machine (4,809 to 303 ms). If the capture device gives other numbers, say those.
- The new turn still pauses 0.8 s on purpose (THINK_MS in useAiTurn.ts). The stopwatch times thinking only; no line may call the turn instant.
- "Same shots": confirm the AI's pinned shot hashes (commit 9ac0086) did not change across PR 479, or drop the two words.
- "A thousand times a second" is the old 1 ms step.

Don't build Devlog 2 yet: it waits for Jack's verdict on the upright table on his phone. I'll send later episodes one at a time.

## Changes, 2026-12-25 14:48Z (these replace the same parts above)
- 5 to 7 s: "About [OLD] seconds, turn after turn." 19 to 24 s: "In my tests, [OLD] seconds of thinking became [NEW]." Slab: "[OLD] s", then "[NEW] s", small print "thinking time, Master". [OLD] = the old median to the nearest half second, in words. [NEW] = the new median as a plain fraction.
- Measure first: the Master (Legend is the fallback). Old = main 6f8d09a, new = dev, the app's time limit ON in both. Wall time of the whole think(), 8-ball, groups set, the same 10 saved mid-rack tables and seeds. Median and longest per level and build. Hermes only (the iOS workflow's SPEED lines or the Hermes harness), never Chromium, Node or web captures. Old median under 1.5 s, or old under 3 times new: stop and tell the coordinator.
- 0 to 5 s: a tap on Pause that opens only after the shot in the old build, at once in the new one. Don't voice the first line yet: Jack is asked what the freeze looked like on a phone. If it only waited: "My pool game had a problem. The best opponent made you wait while it thought.", and no Pause tap.
- "Same shots" is confirmed.
