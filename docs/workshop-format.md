# Runout table and replay format, version 1 (2026-12-25)

Status: version 1, in the app: `src/workshop/format.ts` writes and reads the text code, `src/workshop/level.ts` plays a table. Release 1 of the Workshop wrote codes with balls only; they still read.
The prototype it came from is not in the tree: see `prototypes/workshop/` at commit 756a14d (`spike/level.mjs`: lay, stepX, encode, decode, hash; `spike/patch.mjs`: the engine change; `proto/`: the demo).

## The one rule

A table and a replay hold **inputs only, as whole numbers**. Every platform plays them again on the same engine and must get the same result bit for bit. So a port (PC, web, Rust) is done when it passes the golden hashes, not before. A second physics engine would split tables and replays into two worlds.

## Units on the wire

| Thing | Unit | Range |
|---|---|---|
| Place (x, y) | 0.1 mm, from the head-left corner of the playing surface | 0..22352, 0..11176 (u16) |
| Aim | 1 / 2^24 of a turn | u24 |
| Speed | mm/s | u16 (cue limit 4500, break 12000) |
| Tip offset a, b | 1 / 1000 of the engine's `Shot.a` and `Shot.b` | i16 |
| Cue lift | 1 / 10000 rad | u16 |

The game must strike with the shot **after** it is rounded to these units (`roundShot(shot)` in the app, `src/workshop/format.ts`; `shotOf(wireShot(shot))` in the prototype), so that a replay is the stroke that was played.

## A table ("level")

```
{ table: 8,                       // table size id (8 = the app's 8 ft table)
  balls:  [[id, x, y], ...],      // id 0 = cue ball, first in the list; 1..15 as in the app
  pieces: [[kind, ...numbers]],   // see below
  goal:   { kind, ball, pocket, shots, zone:[x, y, r] },
  proof:  [[aim, speed, a, b, lift], ...] }   // the maker's own clearing strokes; its length is the par
```

The app holds the same table with names in place of letters and whole points: `Table` in `src/workshop/format.ts`.

Pieces:

| Kind | Numbers | What it does | Where it lives |
|---|---|---|---|
| `w` wall | x0 y0 x1 y1 | Cushion-like line, both faces. A ball in the air (above rail height 40 mm) passes over. | engine (segment list) |
| `g` gate | x0 y0 x1 y1 | Wall with one face: a ball passes from the left side of x0,y0 -> x1,y1 | engine |
| `p` post | x y r (always 220) | Round pin | engine |
| `b` bumper | x y r (always 300) | Post that adds 1.2 m/s outward | engine |
| `r` ramp | x0 y0 x1 y1 | Lip. A ball that crosses from the left side leaves at 25 degrees (vz = 0.42 v, flat speed x 0.9075), then the engine's own flight and landing | layer around step() |
| `t` track | x0 y0 x1 y1 ... (2 to 6 points) | A ball that rolls into the first point (within 50 mm, moving along the first stretch) leaves the cloth, rides the line at no less than 0.7 m/s, rolls off at the last point. One ball at a time; it waits at the end while a ball is within 2R of the last point | layer around step() |

"Engine" is the optional parameter `pc` of `step`, `quiet` and `predict` (`src/physics/engine.ts`); "layer" is `stepX` in `src/workshop/level.ts`.

Goal kinds: 0 pot ball `ball`, 1 pot every ball, 255 free table (no goal, cannot be posted). A scratch fails. A goal always holds all its bytes; those its kind does not use have one fixed value, and a reader refuses any other:

| Kind | ball | pocket | shots | zone |
|---|---|---|---|---|
| 0 | the ball's number, on the table | 255 (any) | 1 to 9 | 0 0 0 |
| 1 | 0 | 255 | 1 to 9 | 0 0 0 |
| 255 | 0 | 255 | 1 | 0 0 0 |

A table with a goal is played with the House Cue: a stroke is struck, and stored, as `houseStroke(shot)` gives it (rounded, and still inside the cue's top speed and tip ring). Kinds for "first contact", "kick", "zone" exist in the app's lessons (`src/learn/lessons.ts` Goal) and get numbers when they are needed.

## The text code

Bytes, then base64url without padding:

```
[1 format] [table] [n balls] n x [id u8, x u16, y u16]
[n pieces] n x [kind u8 = index in "wgpbrt", (track only: point count u8), numbers i16...]
[goal: kind u8, ball u8, pocket u8, shots u8, zone 3 x u16]
[n shots] n x [aim u24, speed u16, a i16, b i16, lift u16]
```

Little endian. Measured on 200 random tables (6 balls, 2 to 9 pieces, 2 strokes): 108 to 208 characters, middle 154.

## What a reader refuses

`readCode(text)` gives the table or null, and never throws. A good code is the very text the writer makes of its table. It refuses:

- more than 1,100 characters (the longest legal code has 1,091), anything that is not base64url, an unknown format number, a table size other than 8, bytes left over;
- no ball, more than 16, a first ball that is not the cue ball, a number outside 0 to 15 or used twice, a ball too near a cushion or in another ball (`maySit` in `src/rules/rules.ts`);
- more than 24 pieces, an unknown kind, a point off the cloth, a wall, gate or ramp shorter than 30 mm, a track with fewer than 2 or more than 6 points or a stretch shorter than 30 mm, a post or bumper of another radius;
- a goal outside the table above, "every ball" with no object ball;
- more than 9 strokes, a stroke on a free table, a stroke with no speed or one the House Cue cannot play (`fits` in `src/online/replay.ts`).

A table it accepts can still be a draft that nobody can play. `playable(table)` is false when a ball's centre is within R of a wall or gate, or within R plus the radius of a post or bumper; or when a track's last point is too near a cushion for a ball, within those same distances of a piece, or within 2R of another track's last point. The app saves such a table, but does not play or share it.

A **replay** is the same code: the table plus the strokes that were played. No video, no ball paths.

Not in version 1 (add as new format numbers, never by changing 1): maker name, table name (two indexes into word lists), cue id, rule set, engine version. The server record carries those today.

## The same result everywhere

`npm test` plays the prototype's checks on the app's engine (`src/workshop/level.test.mjs`, `src/physics/pieces.test.mjs`) and compares one hash over 64 seeded tables with every piece (`PIECES`, `src/physics/corpus.ts`). The iOS launch job plays the same tables on Hermes.

## What this format cannot hold

A ball that rolls **on** a sloped or moving surface (a funnel, a seesaw, a lift, a banked curve, a build past the table edge). That needs a new engine with a height field and a view that shows height. Tracks and ramps here are honest top-down stand-ins: a track is a rail with a fixed pace rule, a ramp is a launch.
