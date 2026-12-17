"""story-the-line parts (rev 4): the glowing line, the street front of the Runout, cars, flowers, the beach, and the
helpers the scenes share. Her figure ('tl_her') and the shared cast parts live in parts_never_missed."""
from reels.story.art.core import *
from reels.story.art.stage import to_frame, WIDE, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, crowd_row
from reels.story.art.props import neon
from reels.story.art.parts_never_missed import person, placed, head_box

HER = 'tl_her'
HALL_WALL = mix(NIGHT, INK, 0.2)


def calm_col(cid):
    """a clipPath (frame coords) that keeps out the HUD box and the caption band's text column only, 48 px round each
    (core.calm_clip takes the band's full width: a floor line may run beside the text)"""
    m = 48; zs = [(HUD_BOX[0] - m, HUD_BOX[1] - m, HUD_BOX[2] + m, HUD_BOX[3] + m), (BAND_X[0] - m, BAND[0] - m, BAND_X[1] + m, BAND[1] + m)]
    holes = ''.join(f'M{a},{b} H{c} V{d} H{a} Z' for a, b, c, d in zs)
    return f'<defs><clipPath id="{cid}"><path clip-rule="evenodd" d="M-9000,-9000 H9000 V9000 H-9000 Z {holes}"/></clipPath></defs>'


def glow(ps, w=6.0, op=1.0, clip=True, smooth=True, halo=0.3):
    """the line (art-direction.md: 6 px Cream over a 24 px copy at 30%, or halo) through frame points ps; smooth: a quadratic
    spline through the midpoints. clip keeps it out of the HUD box and the caption text column"""
    if smooth and len(ps) > 2:
        d = f'M{n(ps[0][0])},{n(ps[0][1])}'
        for i in range(1, len(ps) - 1):
            m = lerp(ps[i], ps[i + 1], 0.5) if i < len(ps) - 2 else ps[i + 1]
            d += f' Q{n(ps[i][0])},{n(ps[i][1])} {n(m[0])},{n(m[1])}'
    else:
        d = 'M' + ' L'.join(f'{n(x)},{n(y)}' for x, y in ps)
    st = lambda ww, o: path(d, stroke=CREAM, stroke_width=n(ww), stroke_linecap='round', stroke_linejoin='round', opacity=n(o))
    cid = uid('calmx')
    return (calm_col(cid) if clip else '') + g(st(4 * w, halo * op) + st(w, op), clip_path=f'url(#{cid})' if clip else None)


def seated(b, x, top, u, pose, floor):
    """pose with the seat (hip y) that puts the head top on y top, for a figure whose feet are on floor"""
    h = BUILDS[CAST[b]['build']]['heads'] * u; J = rig(CAST[b], x, floor, h, dict(pose, seat=0.0))
    return h, dict(pose, seat=top + 0.52 * u - J['head'][1])


def low_shade(op=0.4, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line just above the caption band"""
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def edge_dark(op=0.7):
    """darkness closing in: Ink shapes over the four edges of the frame, leaving a lit oval in the middle"""
    hole = f'M{n(140)},{n(980)} A{n(400)},{n(560)} 0 1,0 {n(940)},{n(980)} A{n(400)},{n(560)} 0 1,0 {n(140)},{n(980)} Z'
    return path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=n(op))


def hero_back(x, feet, u=100.0, **kw):
    """the hero from behind in a wide, lit, in his own shade below the neck (the lamp is above and behind him)"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    return figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62))


def floor_spill(fx, feet, col=None):
    """WIDE floor: light spilling under the table, and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col or mix(NIGHT, WOOD, 0.5))
    return out + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def rain(box, seed=3, k=38, op=0.22):
    """rain strokes (Cream, 6 px, slanted) in a frame box, clipped out of the calm zones"""
    x0, y0, x1, y1 = box; out = ''; r = seed
    for _ in range(k):
        r = (r * 1103515245 + 12345) % 2 ** 31; x = x0 + (r % 1000) / 1000 * (x1 - x0)
        r = (r * 1103515245 + 12345) % 2 ** 31; y = y0 + (r % 1000) / 1000 * (y1 - y0)
        out += cap((x, y), (x - 14, y + 70), 6, CREAM)
    return g(out, opacity=op, clip_path='url(#calm)')


def audience(sid, crowds, rows=((170, 330, 520, 710), (250, 430, 640)), tops=(300, 470), u=70, up=None):
    """the hall's audience on two tiers of bleachers behind the table (stage coords), on their feet, Ink with rims, each
    tier's front hiding their legs (rule 10.2: at most 7, two rows, not clones); up: (row, i) of the one raised fist"""
    figs, fronts = [], []; crowds[sid] = []
    for i, (xs, top) in enumerate(zip(rows, tops)):
        row = crowd_row(xs, top, seed=i + 2, k=1 / WIDE[2]); crowds[sid].append((row, 1 / WIDE[2], int(bool(up and up[0] == i))))
        for j, (x, b, t) in enumerate(row):
            pose = dict(facing='front', head=-8, shoulders=0.3, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
            if up == (i, j): pose.update(up=True, armR=(0.2, -2.45), straight='R', head=6)
            hh = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * u - J0['head'][1]
            figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / WIDE[2]))
        ft = top + 2.5 * u
        fronts.append(rect(-600, ft, 1700, ft + 150, mix(NIGHT, GREY, 0.12)) + rect(-600, ft, 1700, ft + 5, mix(NIGHT, CREAM, 0.3)))
    k = len(rows[0])
    return crowd(figs[:k]) + fronts[0] + crowd(figs[k:]) + fronts[1]


def trophy(x, y, s=1.0):
    """a gold cup (Amber) with two handles on a Wood base, its foot at (x, y)"""
    cup = path(f'M{n(x - 70 * s)},{n(y - 230 * s)} H{n(x + 70 * s)} Q{n(x + 66 * s)},{n(y - 120 * s)} {n(x + 12 * s)},{n(y - 96 * s)} '
               f'V{n(y - 50 * s)} H{n(x - 12 * s)} V{n(y - 96 * s)} Q{n(x - 66 * s)},{n(y - 120 * s)} {n(x - 70 * s)},{n(y - 230 * s)} Z', AMBER)
    hd = ''.join(path(f'M{n(x + k * 66 * s)},{n(y - 214 * s)} q{n(k * 52 * s)},{n(4 * s)} {n(k * 30 * s)},{n(60 * s)} q{n(-k * 14 * s)},{n(26 * s)} {n(-k * 48 * s)},{n(30 * s)}',
                      stroke=AMBER, stroke_width=n(12 * s), stroke_linecap='round') for k in (-1, 1))
    base = rect(x - 50 * s, y - 52 * s, x + 50 * s, y, WOOD) + rect(x - 30 * s, y - 64 * s, x + 30 * s, y - 50 * s, mix(AMBER, INK, 0.3))
    return hd + cup + base + rect(x - 40 * s, y - 226 * s, x - 22 * s, y - 130 * s, mix(AMBER, CREAM, 0.45), r=8 * s)


def flowers(x, y, s=1.0, rot=0):
    """a bunch of flowers (Cream and Amber blooms, Felt stems) in Cream paper, its stems' end at (x, y)"""
    blooms = [(-60, -230, AMBER), (10, -270, CREAM), (70, -220, AMBER), (-20, -190, CREAM), (40, -170, mix(AMBER, CREAM, 0.5)), (-80, -160, CREAM)]
    out = ''.join(cap((x, y), (x + bx * s * 0.8, y + by * s * 0.9), 8 * s, FELT) for bx, by, _ in blooms)
    for bx, by, c in blooms:
        cx, cy = x + bx * s, y + by * s
        out += ''.join(ell(cx + 22 * s * math.cos(a), cy + 22 * s * math.sin(a), 18 * s, 18 * s, c) for a in (0, 1.257, 2.513, 3.77, 5.027))
        out += ell(cx, cy, 13 * s, 13 * s, mix(c, INK, 0.35))
    paper = poly([(x - 110 * s, y - 150 * s), (x + 110 * s, y - 150 * s), (x + 22 * s, y + 20 * s), (x - 22 * s, y + 20 * s)], mix(CREAM, WOOD, 0.2))
    return g(out + paper, transform=f'rotate({n(rot)} {n(x)} {n(y)})')


def car(x, y, s=1.0, d=1, lights=True):
    """a car from the side (frame coords), wheels on y, nose toward d: an Ink body, Night windows, Cream lamps"""
    k = lambda dx: x + d * dx * s
    body = rpoly([(k(-240), y - 40 * s), (k(240), y - 40 * s), (k(240), y - 120 * s), (k(-240), y - 120 * s)], 18 * s, INK)
    roof = poly([(k(-150), y - 118 * s), (k(130), y - 118 * s), (k(70), y - 200 * s), (k(-110), y - 200 * s)], INK)
    win = poly([(k(-128), y - 124 * s), (k(110), y - 124 * s), (k(60), y - 186 * s), (k(-100), y - 186 * s)], mix(NIGHT, CREAM, 0.08))
    wheels = ''.join(ell(k(dx), y - 34 * s, 40 * s, 40 * s, INK) + ell(k(dx), y - 34 * s, 16 * s, 16 * s, mix(NIGHT, GREY, 0.3)) for dx in (-150, 150))
    lamp = rect(min(k(226), k(244)), y - 104 * s, max(k(226), k(244)), y - 82 * s, CREAM) if lights else ''
    tail = rect(min(k(-246), k(-228)), y - 104 * s, max(k(-246), k(-228)), y - 84 * s, RED)
    rim = cap((k(-230), y - 121 * s), (k(230), y - 121 * s), 4 * s, mix(NIGHT, CREAM, 0.3))
    return body + roof + win + rim + wheels + lamp + tail


def bricks(x0, y0, x1, y1, col, row=46, brick=120, mortar=None):
    """a brick wall: the colour, then Ink 30% mortar lines in a running bond"""
    out = rect(x0, y0, x1, y1, col); mc = mortar or mix(col, INK, 0.35); y = y0; i = 0
    while y < y1:
        out += rect(x0, y, x1, y + 3, mc)
        off = (brick / 2) * (i % 2); x = x0 - off
        while x < x1:
            if x > x0: out += rect(x, y, x + 3, min(y + row, y1), mc)
            x += brick
        y += row; i += 1
    return out


def front(neon_box=(690, 330, 900, 400), window=True, figs=True, door_open=0.0):
    """the Runout from the street at night (frame coords): brick front, the door at the right, the RUNOUT neon over it, a
    warm window at the left with two small figures at a lit table inside; the sidewalk from y 1340. Returns (back, glow)"""
    out = rect(0, 0, W, H, NIGHT) + bricks(-10, 160, W + 10, 1340, mix(WOOD, NIGHT, 0.55))
    out += rect(-10, 120, W + 10, 170, mix(NIGHT, INK, 0.3))                          # the roof line
    dx0, dx1 = 640, 900
    out += rect(dx0 - 24, 560, dx1 + 24, 1340, mix(WOOD, INK, 0.5)) + rect(dx0, 584, dx1, 1340, mix(WOOD, INK, 0.25))
    if door_open: out += rect(dx0, 584, dx0 + door_open, 1340, AMBER, opacity=0.5)
    out += rect(dx0 + 40, 640, dx1 - 40, 860, mix(NIGHT, AMBER, 0.25)) + ell(dx1 - 34, 980, 10, 10, AMBER)
    if window:
        wx0, wy0, wx1, wy1 = 40, 600, 560, 1000
        inside = rect(wx0, wy0, wx1, wy1, mix(WOOD, AMBER, 0.35)) + rect(wx0, 860, wx1, wy1, mix(WOOD, NIGHT, 0.3))
        inside += poly([(290, wy0), (320, wy0), (420, 880), (190, 880)], CREAM, opacity=0.18)
        inside += rect(170, 860, 450, 890, WOOD) + rect(185, 852, 435, 866, FELT)
        if figs:
            for x, b, dd in ((210, 'hero', 1), (400, HER, -1)):
                hh = 7 * 26 if b == 'hero' else BUILDS[CAST[b]['build']]['heads'] * 26
                f, _ = (figure(b, x, 930, hh, dict(facing='tq', dir=dd, head=-10, lean=18, armL=(0.6, 1.2), armR=(0.7, 1.3)), lit=False, bulb=(300, 600), rim=2)
                        if b == 'hero' else person(b, x, 930, hh, dict(facing='tq', dir=dd, head=-10, lean=18, armL=(0.6, 1.2), armR=(0.7, 1.3)), lit=False, bulb=(300, 600), rim=2))
                inside += f
        out += g(inside, clip_path='url(#win)') + rect(wx0 - 20, wy0 - 20, wx1 + 20, wy0, mix(NIGHT, INK, 0.4))
        out += rect(wx0 - 20, wy1, wx1 + 20, wy1 + 26, mix(NIGHT, INK, 0.4)) + rect(296, wy0, 310, wy1, mix(NIGHT, INK, 0.4))
    out += rect(-10, 1340, W + 10, 1352, mix(NIGHT, CREAM, 0.15)) + rect(-10, 1352, W + 10, H + 10, mix(NIGHT, GREY, 0.12))   # the kerb and sidewalk
    x0, y0, x1, y1 = neon_box
    sign = rect(x0 - 30, y0 - 26, x1 + 30, y1 + 26, mix(NIGHT, INK, 0.5), r=10) + neon(x0, y0, x1, y1, s=1)
    defs = '<clipPath id="win"><rect x="40" y="600" width="520" height="400"/></clipPath>'
    return out, sign, defs


def pictures(boxes=((50, 540, 330, 830), (770, 570, 1030, 830))):
    """plain framed pictures on the back wall (frame coords; no lettering)"""
    cols = (mix(FELT_D, INK, 0.4), mix(NIGHT, WOOD, 0.3), mix(NIGHT, AMBER, 0.15))
    return ''.join(rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, cols[i % 3]) for i, (x0, y0, x1, y1) in enumerate(boxes))


def beach():
    """the coast at sunset (frame coords): flat sky bands, an Amber half sun on the sea line at y 900, the sea, the sand"""
    out = rect(0, 0, W, 300, NIGHT) + rect(0, 300, W, 560, mix(NIGHT, WOOD, 0.3)) + rect(0, 560, W, 760, mix(NIGHT, WOOD, 0.55))
    out += rect(0, 760, W, 900, mix(WOOD, AMBER, 0.3))
    out += path(f'M{n(620)},{n(900)} A150,150 0 0,1 {n(920)},{n(900)} Z', AMBER)
    out += rect(0, 900, W, 1100, FELT_D) + ''.join(rect(x, y, x + w, y + 8, mix(AMBER, FELT_D, 0.5)) for x, y, w in
                                                    ((640, 930, 260), (700, 966, 140), (590, 1010, 340), (690, 1058, 160)))
    out += path(f'M0,1100 Q540,1080 {W},1120 V{H} H0 Z', mix(WOOD, NIGHT, 0.55))
    out += path(f'M0,1100 Q540,1080 {W},1120 V1136 Q540,1096 0,1116 Z', mix(CREAM, FELT_D, 0.6), opacity=0.5)   # the wash
    out += path(f'M0,1180 Q540,1150 {W},1200 V1250 Q540,1200 0,1236 Z', mix(WOOD, NIGHT, 0.68))     # wet sand, then dry ripples
    out += ''.join(path(f'M{x0},{y} q{w / 2},-14 {w},0', stroke=mix(WOOD, NIGHT, 0.7), stroke_width=6, stroke_linecap='round')
                   for x0, y, w in ((60, 1500, 220), (380, 1560, 260), (700, 1520, 240), (160, 1700, 300), (560, 1760, 280), (820, 1660, 200)))
    out += rect(-10, 1600, W + 10, H + 10, mix(WOOD, NIGHT, 0.62))
    return out
