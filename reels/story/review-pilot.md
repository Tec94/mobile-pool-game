# Pilot review: story-on-the-eight (visuals)

Reviewed 12-16 from the 14 stills, the contact sheet and frames f0060/f1100. Game placeholders ignored.

## 1. Score: 4/10

Consistency 3, phone readability 6, mood 6, one world 3. Only s01, s03 and s16 share a look (dark PS2 bar, one cone lamp). The other 8 are four different games. Fix the stills before filming more.

| Still | Verdict | Why |
|---|---|---|
| s01 | Keep | Best frame; sets the look. Replace its AI sign with our composite |
| s03 | Keep = buddy canon | Realistic-proportion PS2 man, orange beanie, dark denim. Becomes the reference |
| s16 (+s17) | Keep = bar master plate | Right world. Paint out the neon glyph. s17 punch-in 1.3 is soft, see rule 2.6 |
| s10 | Keep, grade -10% exposure | Different room, so warmer light is fine; joke reads |
| s02 | Redo | Bright toy-cartoon render, crowd is grinning (line is tense), garbled second sign, smiley hat steals the eye |
| s06 | Redo | Shows the hero's face; cue lies across the knuckles (no bridge); 1.4x crop of a 768 px still is blurry |
| s07 | Redo | Different man from s03, smooth modern render, diner props (soda cups, table lamp, traffic light), garbled neon, HUD number sits on his forehead |
| s15 | Redo first | Buck-tooth cartoon, vending machine, red rail; holds the wallet up instead of pocketing it, so the callback fails |
| s09 | Redo | 20+ striped beach-ball balls and two shooters at once: pool players will comment on that, not the story |
| s11 | Redo | Green banker lamp, white sleeve (hero is grey), flat bright wall, chalk beside the tip not on it |
| s12 | Redo | Lamp shade sits on the felt; kelly-green felt (bar felt is dark teal) |

Delete s02-old, s06-alt, s07-letterbox (all off-model).

## 2. Visual rules for the remaining reels

1. **Model.** Scene images come from a reference-capable model (gemini-3-pro-image first, krea-3 if it drifts; try one scene on both, not tested here). Text-to-image only for the reference images themselves.
2. **Hero ("you"): never a face.** Back, over-shoulder below the eyes, hands, silhouette. Wardrobe locked: grey hoodie hood down, short brown hair. Feed the s16 hero as reference.
3. **Recurring faces (buddy, old man, stranger, girl, the machine): reference sheet first.** One sheet per character: front, 3/4, back, plain dark background, in the style lock. Every scene with that character is generated from sheet + bar plate. At most 2 such characters per reel, face in at most 3 shots, mid shot or wider (head under 30% of frame height). Other shots carry them by trait: beanie from behind, hand on wallet.
4. **One-shot people and crowds: no faces to keep.** Backs, silhouettes, rim-lit, mid-wide. No novelty props. Expression named in the prompt and matching the line.
5. **Places.** The Runout is always derived from the s16 plate (re-angle by reference, not a new prompt). Other rooms may change light but keep the style lock.
6. **Resolution.** Generate or upscale to 1080x1920 or more. No letterbox. Still zoom at most 1.15; for a close-up, generate the close-up.
7. **Style lock (paste first in every prompt, replaces the current line):**
   `2001 PlayStation 2 game screenshot, in-engine, vertical 9:16. Low-polygon characters with realistic adult proportions, faceted not blocky, low-res photographic textures (denim, brick, felt), hard vertex lighting. Night, dark dive bar, one warm cone lamp hanging over the table as the only key light, deep black shadows. Muted palette: dark teal-green felt, red-brown brick, amber light. Whole frame in focus, no depth-of-field blur, no bloom. Not a cartoon, not a toy or clay render, no exaggerated features, no smooth modern 3D. No text, letters, signs, neon, posters, logos or watermark.`
8. **Never show:** the hero's face; any AI lettering or neon; more than the cue ball and one object ball in focus (layouts are game capture only); a close-up bridge hand unless the cue runs through a real bridge; a lamp touching the table; bright green felt; daylight in the Runout; cups with straws, vending machines, diner furniture; smiling crowds on a tense line.
9. **Signs and text.** Never write "RUNOUT" (or any word) in a prompt. Ask for a blank wall or blank board. One RUNOUT neon PNG of ours is composited in the edit, same design every reel, only on wide bar shots, and never inside x 60-600, y 280-480 (HUD) or the caption band.
10. **Composition for overlays.** Subject and faces inside y 480-1040. Keep y 1080-1290 calm and dark for captions, and the top-left box x 60-600, y 280-480 free of faces and bright shapes.

## 3. Layout changes

- **Captions:** keep centre (480, 1180) and 760 px max width. Raise the type from about 56 px to 72 px with a 10 px dark stroke. Allow 2 lines (line height 82 px, at most 14 characters per line, still at most 3 words per chunk). Add a scrim on stills only: black gradient 0% at y 1000, 45% at y 1180, 0% at y 1360.
- **HUD:** keep top-left at y 300 and the 112 px number. Label 34 px to 40 px (34 is unreadable on a phone over brick). Add a 50% black soft box behind label + number, x 48-620, y 284-470, so it holds on bright stills like s02.
- **Question card:** keep y 860. Break by sense, never one orphan word: "Fair play," / "or dirty pool?" (rule: break after the comma or before "or"; shorter line at least 40% of the longer). Backdrop dim to 55% black. No caption on screen while the card is up (f1036 shows the last caption still fading under it): caption out before the card's first frame.
