"""story-on-the-eight: scene id -> drawing (art-direction.md 8, rev 2). Undrawn scenes keep their old still until added here."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, LEGS, says, crowd_row, crowd_check
from reels.story.art.props import cue, ball, chalk, wallet, pint, neon
from reels.story.art.insert import hand, plate, to_world

BULB_MID, BULB_OTS = to_frame(MID, BULB), to_frame(OTS, BULB)     # the bulb in mid / OTS frame coords (off the top)
CB, EIGHT, POCKET = (668, 903), (843, 807), (1010, 715)   # OTS frame coords on one line, clear of the hero's head (rev 3, lifted 60)


def placed(name, x, top, u, pose):
    """feet y that puts the head's top on frame y top (head unit u)"""
    cfg = CAST[name]; h = BUILDS_H[cfg['build']] * u
    J = rig(cfg, x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


BUILDS_H = {'avg': 7.0, 'tall': 7.6, 'wide': 6.4}
JOINTS = {}  # scene id -> the hero's joints, for the rig checks in test_art.py (rule 10.4)
CROWDS = {}  # scene id -> [(row [(x, name, head top)], step scale, raised-arm count)], checked by rule 10.2 in test_art.py
KEEP = {}    # scene id -> frame boxes (named heads, lettering) that must stay 60 px inside through the camera move (rule 10)


def head_box(f, J):
    """a figure's head as a frame box (framing f, or None for frame coords)"""
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def s16():
    """wide, nobody watching: the hero alone, braced on the near rail, head hung, his cue left on the felt; one back at the bar"""
    s = WIDE[2]; u = 100.0; h = 7 * u; feet = 1336; x = 500     # against the table, so 2.3-unit arms reach the rail top
    # rev 4 rule 10.4: a brace, not a scarecrow. Hands 1.5 head-widths from the spine on the near rail's body, upper arms
    # near vertical with the elbows 0.2 units out; effort from the lean, raised shoulders and a dropped head
    pose = dict(facing='back', head=-60, shoulders=0.9, bend=0.25, feet=(-0.32, 0.36), mitten=(60 / s / u, 34 / s / u, 0))
    J0 = rig(CAST['hero'], x, feet, h, pose); hx = 1.5 * 0.84 * u
    for side, sg in (('L', -1), ('R', 1)):
        S = J0['S' + side]; dx = abs(x + sg * hx - S[0]); dy = math.sqrt((2.67 * u) ** 2 - dx ** 2)   # 2.67 units: elbow 0.2 off the line
        pose['arm' + side] = ('at', x + sg * hx, max(1000, S[1] + math.sqrt((2.32 * u) ** 2 - dx ** 2))); pose['elbow' + side] = -sg   # on the rail top (frame y 1175), elbows out
    J0 = rig(CAST['hero'], x, feet, h, pose); JOINTS['s16'] = J0
    nk = J0['neck']   # lit, no rim (rev 2); the lamp is above and behind him, so everything below his neck is in his own shade
    hero, J = figure('hero', x, feet, h, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.68))   # deep: s17 sets its captions on his back
    bb = figure('extra_avg', 875, 1250, 560, dict(facing='back', seat=1062, feet=(-0.55, 0.5), armL=(-0.6, 1.1), armR=(-0.6, 1.1), head=-8),
                lit=False, bulb=BULB, rim=4 / s)
    lit = cue((330, 842), (830, 828), w=10 / s)          # the cue lies on the felt in the pool, far half (above s17's caption band)
    fx = J['hip'][0]
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))   # light spilling under the table
    # rule 9: his shadow toward us starts as wide as he is (+-90) and is Ink 55%
    floor += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    # foreground, bottom right: an Ink stool and table edge, one abandoned pint (frame coords)
    fg = (rect(820, 1546, 1120, 1584, INK, r=8) + rect(1000, 1584, 1040, 1920, INK) + cap((830, 1543), (1120, 1543), 6, AMBER) +
          rect(850, 1700, 990, 1730, INK, r=8) + rect(866, 1730, 882, 1920, INK) + rect(958, 1730, 974, 1920, INK) + pint(930, 1540, 110))
    nb = neon.__defaults__[:4]     # the RUNOUT lettering is drawn in the wide: it stays 60 px inside too (rule 10)
    KEEP['s16'] = [head_box(WIDE, J), (*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))]
    return doc(stage(WIDE, lit=lit, dark=crowd([bb]) + hero, floor=floor, door=False) + fg)


def watchers():
    """the crowd behind the far rail (OTS frame coords): five backs-to-us silhouettes shoulder to shoulder, heads 140 tall,
    every head bent toward the cue ball"""
    u = 140 / 1.04; figs = []
    row = crowd_row((140, 330, 540, 740, 940), 530, seed=0); CROWDS['s01'] = [(row, 1, 0)]   # rev 4: not clones; tops 530 and below
    for x, b, top in row:
        t = (CB[0] - x) / 480
        pose = dict(facing='back', head=-22, shoulders=0.35, lean=5 * t, roll=16 * t, armL=(-0.1, 2.4), armR=(-0.1, 2.4))
        h, y = placed(b, x, top, u, pose)      # rims stay under the HUD box through the push (it reaches y 506 at 1.08)
        figs.append(figure(b, x, y, h, pose, lit=False, bulb=BULB_OTS))
    return crowd(figs, clip='calm')


def table_top():
    """OTS felt props (frame coords, under the light): corner pocket, the 8, the cue ball (rule 5: the 8 is 120 px)"""
    return ell(*POCKET, 78, 36, INK) + ball(*EIGHT, 60, eight=True) + ball(*CB, 62)


def s01():
    """OTS, on the eight: the shot lined up, the watchers a dark wall behind the far rail, the hero hunched over it from behind
    (rule 1: the rig's hunched-from-behind pose; his reaching arm foreshortened, the bridge an insert hand)"""
    u = 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]   # head centre on (250, 940)
    nk = add(J0['neck'], (dx, dy))   # the lamp is in front of him: his back is in his own shade (0.6, so the caption band stays dark)
    hero, J = figure('hero', dx, dy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6))
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)   # rule 6: breaks the back below the band
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)                 # cue 20 px wide, about 250 px visible
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82          # bridge: 150 px wrist to fingertip, the cue in the V
    w = sub((562, 962), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))   # the palm on his right of the cue
    bridge_l = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=mid, layer=layer), clip_path='url(#abv)')   # lit above the band only
    # the forearm joins the bridge to his shoulder: lit Grey on the felt side, in his own shade below the caption band's top
    mid = mix(GREY, INK, 0.35)    # the reaching arm, a step lighter than his back so it reads as a limb in the band
    sh = add(J['SL'], (40, -30))     # rev 4: from his near (left) shoulder, along the lit strip: one foreshortened capsule (rule 3)
    fore = cap(sh, w, 72, mid)     # rev 4: one capsule, one tone
    # the cue rests in the bridge and runs back over his sleeve to the caption band's top (about 300 px from the tip, 180 of
    # them behind the bridge hand); below that it passes behind his back, masked by his silhouette
    cb = cue(add(tip, cdir, 1300), tip, w=20); c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    KEEP['s01'] = [head_box(None, J)]
    top = 960 + (BAND[0] - 960) / 1.08 - 2     # the push ends at 1.08: layout y 1071 lands on the band's top
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    return doc(stage(OTS, lit=unframe(OTS, table_top()), behind_dark=unframe(OTS, watchers())) + hero + back + fore +
               bridge_l('back') + c + bridge_l('front'), defs=defs)


def s03():
    """mid: the buddy in front of the table, three-quarter back, leaning on his planted cue, head back, wallet half out of his back pocket"""
    u = 240.0; x = 655
    tip = (300, 560); cd = polar(-7.5, 1)        # his cue, planted and leaning 7.5 degrees, left of the caption column in the band
    pose = dict(facing='tq', dir=1, hip=-0.5, head=20, shoulders=0.1, feet=(-0.35, 0.35), elbowL=-1, elbowR=1)
    pose.update(armL=('at', *add(tip, cd, 420 / cd[1])), armR=(-0.95, 2.1))    # one hand on the cue, the other reaching back to his pocket
    h, y = placed('buddy', x, 570, u, pose)          # head top lower than the doc's 490: the beanie clears the HUD box to the end of the push
    x += 670 - rig(CAST['buddy'], x, y, h, pose)['head'][0]     # rev 3: head centre on x 670, his right elbow in frame
    pose['armR'] = ('at', 700, 1335)   # review A5: the hand (and wallet) on the hip pocket, under the caption band, the wallet above y 1500 (IG bottom zone)
    J = rig(CAST['buddy'], x, y, h, pose)
    m = lerp(J['hip'], J['neck'], 0.5)   # the lamp is up and to his left: the shadow is his right half
    # rule 5: the wallet, and the forearm and hand on it, sit above the shade shape
    bud, J = figure('buddy', x, y, h, pose, shade=((m[0] - 1000, m[1] - 350), m))
    c = cue(add(tip, cd, 1416), tip, w=14)
    H = J['HR']; wl = wallet(H[0] + 4, H[1] + 45, 130, 170, rot=8).replace(WOOD, mix(WOOD, AMBER, 0.5), 1)   # 60% out of the pocket
    pocket = rpoly([(H[0] - 62, H[1] + 120), (H[0] + 74, H[1] + 128), (H[0] + 66, H[1] + 220), (H[0] - 56, H[1] + 212)], 8, mix(LEGS, INK, 0.5))
    arm = ''.join(f(DENIM if k == 'top' else SKIN) for k, f in J['arm']['R'])
    table = ball(EIGHT[0], EIGHT[1] + 144, 46, eight=True) + ball(CB[0], CB[1] + 144, 46)
    KEEP['s03'] = [head_box(None, J)]
    # rule 6: his shadow on the lit wall (Ink 45%, cast down and right, away from the lamp) breaks the wall slab
    wall_sh = g(g(J['sil'].replace('#000', INK), transform=f'translate({n(J["head"][0] + 250)},{n(J["head"][1] + 20)}) scale(1.5) translate({n(-J["head"][0])},{n(-J["head"][1])})',
                  opacity=0.45), clip_path='url(#farrail)')
    f = (MID[0], MID[1] - 47, MID[2])     # rule 8: the set 144 px lower, so the far rail crosses his chest, not his face
    return doc(stage(f, behind=unframe(f, wall_sh), lit=unframe(f, table + c)) + bud + wl + pocket + arm)


def s11():
    """insert, chalk on the tip: the cue held upright in a fist below, the other hand twisting the blue cube onto the tip"""
    base, dark = plate('felt', pool=(560, 760, 470, 310))
    cc, side = (540, 760), 0.44 * 480
    dv = (-0.06, 1.0); dl = math.hypot(*dv); dv = (dv[0] / dl, dv[1] / dl)
    tip = add(cc, dv, side / 2 + 2); butt = add(tip, dv, 1750); c = cue(butt, tip, w=30, joint=0.5)
    fy = 1475; fx = tip[0] + dv[0] * (fy - tip[1]); fs = 270                                   # the fist on the shaft, in shade
    fist = lambda layer: hand('grip', fx + 1.08 * fs, fy, fs, rot=180, flip=True, layer=layer)
    w = sub(cc, sub(to_world(0, 0, 480, 180, True, (1.32, 0)), (0, 0)))
    ch = lambda layer: hand('chalk', *w, 480, rot=180, flip=True, sleeve=None, layer=layer)   # rev 3: no cuff fragment on the edge
    dust = ''.join(ell(px, py, r, r, mix(CHALK, CREAM, 0.5), opacity=0.8) for px, py, r in
                   ((468, 902, 7), (612, 930, 6), (436, 826, 5), (650, 884, 5), (498, 986, 4.5), (420, 948, 4)))
    return doc(base + fist('back') + c + fist('front') + dark + ch('back') + chalk(*cc, side) + ch('front') + dust)


CROWD = (330, 291.6, 2.76)   # s02 (rev 4): far rail on frame y 1458 (felt under 25%), shade bottom at 518, the lamp at x 745 (right of the panned HUD box)


def s02():
    """everyone's watching: five regulars behind the far rail facing us, no two alike, every head bowed toward the same spot
    on the felt below frame, three pints frozen at the chest (Ink with rim light; the pint is the place prop)"""
    bulb = to_frame(CROWD, BULB); aim = (540, 1750); u = 180 / 1.04; figs = []; pints = ''; hands = ''
    row = crowd_row((120, 330, 545, 760, 965), 600, seed=1); CROWDS['s02'] = [(row, 1, 0)]
    for i, (x, b, top) in enumerate(row):
        t = (aim[0] - x) / 540; hold = i in (0, 2, 3)
        side = ('R' if x < 540 else 'L') if hold else None
        pose = dict(facing='front', head=-22, shoulders=0.3, roll=-12 * t, lean=-3 * t, elbowL='down', elbowR='down', armL=(-0.05, 2.55), armR=(-0.05, 2.55))
        h, y = placed(b, x, top, u, pose)
        if hold:     # rule 10.3: the glass at the chest, 75 x 125, in a mitten on a forearm
            J0 = rig(CAST[b], x, y, h, pose); gx = x + (0.45 if side == 'R' else -0.45) * u; gy = J0['neck'][1] + 0.75 * u
            pose['arm' + side] = ('at', gx + (-0.24 if side == 'R' else 0.24) * u, gy)
        fig = figure(b, x, y, h, pose, lit=False, bulb=bulb); figs.append(fig)
        if hold:
            pints += pint(gx, gy + 62, 125)
            H = fig[1]['H' + side]; hands += ell(H[0], H[1], 0.13 * u, 0.24 * u, INK)    # the mitten on the glass's near side
    packed = rect(-20, 880, 1100, 1480, INK)      # more of the bar behind them: their legs vanish into the crowd
    return doc(stage(CROWD, behind_dark=unframe(CROWD, packed + crowd(figs, clip='calm') + pints + hands), chalkboard=False, rack_=False, bar_=False))


def s06():
    """insert, you've never missed it: the bridge hand steady on the felt, the cue in the V, the cue ball just past the tip.
    The spec holds this still at zoom 1.15 about (0.5, 0.4): hand, tip and ball sit above the caption band, the cue leaves
    the frame bottom left of the caption column"""
    base, dark = plate('felt', pool=(620, 610, 440, 340))
    s = 270; rot = -38; v = (math.cos(math.radians(rot)), math.sin(math.radians(rot)))
    w = (330, 960); tip = to_world(*w, s, rot, False, (2.05, -0.42)); b = add(tip, v, 50 + 98)
    c = cue(add(tip, v, -1500), tip, w=40)
    br = lambda layer: hand('bridge', *w, s, rot=rot, cuff=2.6, layer=layer)
    # rev 4: the near rail across the bottom (Wood, a 6 px lit top edge) with the chalk cube on it
    rail = rect(-10, 1400, W + 10, 1520, mix(WOOD, INK, 0.2)) + rect(-10, 1400, W + 10, 1406, mix(WOOD, AMBER, 0.45))
    return doc(base + ball(*b, 98) + br('back') + c + br('front') + dark + rail + chalk(800, 1345, 110))


def s07():
    """mid, then he says "Don't scratch": the buddy leans in toward the hero (bottom left, his hood and shoulder in the
    foreground), his open hand beside his chin (the rig's says pose, rule 10.1)"""
    u = 290.0; x = 790
    pose = dict(facing='tq', dir=-1, head=-10, shoulders=0.25, hip=0.2, feet=(-0.3, 0.4), elbowR=-1, armR=(0.1, 2.5))
    h, y = placed('buddy', x, 628, u, pose)       # the beanie's dome stays under the HUD box to the end of the push
    h, y = placed('buddy', x, 628, u, says('buddy', x, y, h, pose))     # placed again with the lean and tilt says adds
    pose = says('buddy', x, y, h, pose)
    J0 = rig(CAST['buddy'], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    bud, J = figure('buddy', x, y, h, pose, shade=((m[0] - 1000, m[1] - 420), m), over='L'); hc = J['head']
    KEEP['s07'] = [head_box(None, J)]
    # the listener: the hero from behind, bottom left, hood and shoulder only, in the foreground shade (rule 10.1)
    lu = 260.0; lpose = dict(facing='back', head=-10, shoulders=0.2, arms='')
    lh, ly = placed('hero', 150, 1360, lu, lpose)
    hero, LJ = figure('hero', 150, ly, lh, lpose, shade=((150, -5000), (150, -4000), 0.6))
    wall_sh = g(g(J['sil'].replace('#000', INK), transform=f'translate({n(hc[0] + 250)},{n(hc[1] + 10)}) scale(1.3) translate({n(-hc[0])},{n(-hc[1])})', opacity=0.45), clip_path='url(#farrail)')   # rule 6
    return doc(stage(MID, chalkboard=False, behind=unframe(MID, wall_sh)) + bud + hero)


def s09():
    """league night (memory 2): the Runout packed with league players holding their cues, every head on the hero, who stands
    in front of the table from behind with his head in his hands"""
    s = WIDE[2]; figs = []
    row = crowd_row((300, 430, 690, 810), 620, seed=2, k=1 / s); CROWDS['s09'] = [(row, 1 / s, 0)]   # stage coords: 30-60 frame px
    for x, b, top in row:
        u = 92; t = (470 - x) / 400
        pose = dict(facing='back', head=-10, roll=14 * t, armL=(-0.1, 2.45), armR=(-0.2, 2.4))
        h = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, 0, h, pose); y = top + 0.52 * u - J0['head'][1]
        figs.append(figure(b, x, y, h, pose, lit=False, bulb=BULB, rim=4 / s))
    side = []
    for x, b, d in ((150, 'extra_avg', 1), (905, 'extra_tall', -1)):     # two more at the table's ends, full length, cues planted
        pose = dict(facing='tq', dir=d, head=-6, armL=(0.6, 1.9), armR=(0.5, 2.0))
        fig = figure(b, x, 1350, BUILDS_H[CAST[b]['build']] * 96, pose, lit=False, bulb=BULB, rim=4 / s); side.append(fig)
    cues = ''.join(cue((J['H' + ('R' if J['d'] > 0 else 'L')][0] + 6, 1345), (J['H' + ('R' if J['d'] > 0 else 'L')][0] + 6, 640), w=9 / s, joint=0.72) for _, J in side)   # the Cream shaft starts above the caption band
    u = 100.0; feet = 1478; x = 470
    # his elbows point into the picture (on the rail edge): both arms foreshortened, elbows below the shoulders (rule 3)
    pose = dict(facing='back', head=-60, shoulders=0.5, feet=(-0.3, 0.32), elbowL='down', elbowR='down', reach={'L': (0.3, 0.75), 'R': (0.3, 0.75)})
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); hc = J0['head']
    pose.update(armL=('at', hc[0] - 0.44 * u, hc[1] + 0.2 * u), armR=('at', hc[0] + 0.44 * u, hc[1] + 0.2 * u))
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    hero, J = figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk))
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    fx = J['hip'][0]; floor += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    KEEP['s09'] = [head_box(WIDE, J)]
    return doc(stage(WIDE, behind_dark=crowd(figs), dark=crowd(side) + cues + hero, floor=floor, neon_on=None, door=False))


def string_lights():
    """two swags of Amber bulbs on the wall (stage coords), kept above the HUD box on the left (rev 3 wedding)"""
    out = ''
    for (a, m, b) in (((-80, 250), (250, 300), (560, 250)), ((560, 250), (800, 450), (1040, 290))):
        pts_ = [(lambda t: ((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * m[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * m[1] + t * t * b[1]))(i / 14) for i in range(15)]
        out += path('M' + ' L'.join(f'{n(x)},{n(y)}' for x, y in pts_), stroke=NIGHT, stroke_width=2)
        out += ''.join(ell(x, y + 6, 14, 14, AMBER, opacity=0.2) + ell(x, y + 6, 5, 5, AMBER) for x, y in pts_[1:-1])
    return out


def cake(x, y, w=260):
    """the wedding cake (rule 10.3, frame coords): three Cream tiers, base w wide, its bottom centre on (x, y)"""
    out = ''; b_ = y
    for k, hh in ((1.0, 0.32), (0.72, 0.28), (0.46, 0.26)):
        ww = w * k; out += rect(x - ww / 2, b_ - hh * w, x + ww / 2, b_, CREAM, r=6) + rect(x - ww / 2, b_ - hh * w * 0.55, x + ww / 2, b_ - hh * w * 0.42, mix(CREAM, AMBER, 0.45))
        b_ -= hh * w
    return out + cap((x, b_), (x, b_ - 0.1 * w), 6, AMBER)


def s10():
    """your cousin's wedding (memory 3): string lights, the cake on its clothed table, the guests behind the table under a
    Cream cone, the bride among them (Cream dress and veil), one guest with arms thrown up, the hero from behind with his cue"""
    s = WIDE[2]; figs = []
    row = crowd_row((300, 430, 560, 700, 830), 600, seed=5, k=1 / s)       # stage coords: steps of 30-60 frame px; avg in the cone
    row = [(x, 'bride' if x == 560 else nm, t) for x, nm, t in row]          # the bride in the cone (an avg build slot)
    CROWDS['s10'] = [(row, 1 / s, 1)]      # one figure with raised arms
    for i, (x, b, top) in enumerate(row):
        u = 92; t = (560 - x) / 400; up = i == 4
        pose = dict(facing='front', head=10, lean=-6 * t, roll=8 * t, shoulders=0.5 if up else 0.3, up=up)
        if up: pose.update(armL=(0.35, -2.35), armR=(0.35, -2.35), straight='LR')     # the one guest throwing his arms up, wide
        h = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, 0, h, pose); y = top + 0.52 * u - J0['head'][1]
        f = figure(b, x, y, h, pose, lit=False, bulb=BULB, rim=4 / s)
        if b == 'bride':    # a Cream veil from the top of her head to 1.3 shoulder-widths at mid-torso, behind her
            J = f[1]; hc = J['head']; mid = lerp(J['hip'], J['neck'], 0.5); vw = 1.3 * J['sw'] / 2
            f = (poly([(hc[0] - 0.2 * u, hc[1] - 0.45 * u), (hc[0] + 0.2 * u, hc[1] - 0.45 * u), (mid[0] + vw, mid[1]), (mid[0] - vw, mid[1])], CREAM) + f[0], J)
        figs.append(f)
    u = 100.0; feet = 1478; x = 640; cx_ = 762     # the cue right of the caption column, out of the cone
    pose = dict(facing='back', head=-22, shoulders=0.4, feet=(-0.32, 0.34), armR=('at', cx_ - 4, 1060), elbowR='down')
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    hero, J = figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk))
    c = cue((cx_, 1476), (cx_ - 6, 860), w=10 / s)
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, CREAM, 0.15))
    fx = J['hip'][0]; floor += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    KEEP['s10'] = [head_box(WIDE, J)]
    # the cake table: a Cream cloth to the floor (in the room's shade), the cake above the shade layer (frame coords)
    # a 40 px lip at full Cream under the cake; below it the cloth is in the room's shade (review-drawn-3 5: the band stays dark)
    # (the lip ends at y 1062, above the band's top at the end of the push, 1069)
    cloth = (poly([(30, 1062), (236, 1062), (236, 1596), (24, 1596)], mix(CREAM, INK, 0.55)) + poly([(236, 1062), (306, 1062), (316, 1596), (236, 1596)], mix(CREAM, INK, 0.75)) +
             rect(28, 1022, 308, 1062, CREAM) + cap((30, 1024), (306, 1024), 4, mix(CREAM, AMBER, 0.4)))
    return doc(stage(WIDE, lit=c, behind_dark=crowd(figs), dark=hero, floor=floor, neon_on=None, door=False, chalkboard=False,
                     bar_=False, rack_=False, wall_col=mix(WOOD, CREAM, 0.25), cone=CREAM, deco=string_lights()) + cloth + cake(168, 1022))


def s12():
    """insert, mid-stroke you change your mind: low at the felt, the cue driving up from his grip hand at the bottom left, its
    tip an inch from the cue ball, two ghost copies behind it (the stroke speeding up), the bridge hand under it"""
    base, dark = plate('felt', pool=(600, 700, 560, 340))     # the bridge hand in the light
    rail = rect(-10, 300, 1090, 380, mix(WOOD, INK, 0.45)) + rect(-10, 380, 1090, 392, mix(WOOD, AMBER, 0.3))   # the far rail, low
    b = (840, 560); r = 100; gp = (150, 1450)                      # rev 4: the s11 grip hand on the butt, bottom left, unlit
    v = sub(b, gp); l = math.hypot(*v); v = (v[0] / l, v[1] / l); rot = math.degrees(math.atan2(v[1], v[0]))
    tip = add(b, v, -(r + 28)); butt = add(gp, v, -160)
    cu = cue(butt, tip, w=36, joint=0.68)                           # Wood through the caption band, the Cream shaft above it
    ghost = ''.join(g(cue(add(butt, v, -k), add(tip, v, -k), w=36, joint=0.68), opacity=op) for k, op in ((70, 0.14), (36, 0.28)))
    hr = rot + 45    # the bridge arm comes in from the left, across the cue, above the caption band
    s_ = 190; w = sub(add(tip, v, -250), sub(to_world(0, 0, s_, hr, False, (1.1, -0.42)), (0, 0)))
    br = lambda layer: hand('bridge', *w, s_, rot=hr, cuff=3.0, layer=layer)
    fs = 230; fist = lambda layer: hand('grip', gp[0] - 1.08 * fs * v[1], gp[1] + 1.08 * fs * v[0], fs, rot=rot - 90, flip=True, layer=layer)
    return doc(base + rail + ball(*b, r) + fist('back') + ghost + br('back') + cu + br('front') + fist('front') + dark)


def s15():
    """insert, your buddy puts his wallet away: his hand (denim sleeve) pushes the wallet down into his back pocket,
    the table's edge across the bottom"""
    cx, cy = 540, 860
    base = rect(0, 0, W, H, mix(LEGS, INK, 0.45)) + ell(cx, cy, 500, 420, LEGS)
    hole = f'M{cx - 470},{cy} A470,380 0 1,0 {cx + 470},{cy} A470,380 0 1,0 {cx - 470},{cy} Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.55) + ell(cx, cy, 420, 330, 'url(#pool)')
    seam = cap((-20, 560), (1100, 520), 10, mix(LEGS, INK, 0.4)) + cap((-20, 548), (1100, 508), 3, AMBER, opacity=0.35)
    pk = [(250, 930), (840, 905), (815, 1300), (560, 1390), (280, 1320)]
    pocket = rpoly(pk, 14, mix(GREY, INK, 0.75)) + path('M' + ' L'.join(f'{n(x)},{n(y)}' for x, y in [(264, 944), (292, 1306), (560, 1374), (800, 1288), (826, 918)]),
                                                      stroke=AMBER, stroke_width=6, stroke_dasharray='18 12', opacity=0.45)   # rev 4: 6 px
    wl = wallet(545, 870, 380, 460, rot=-6).replace(WOOD, mix(WOOD, AMBER, 0.5), 1)   # top 40% out of the pocket
    hd = lambda layer: hand('flat', 900, 420, 250, rot=122, sleeve=DENIM, cuff=2.4, layer=layer)   # fingers flat on the wallet's top
    edge = poly([(-10, 1530), (1090, 1490), (1090, 1930), (-10, 1930)], mix(WOOD, INK, 0.45)) + cap((-10, 1530), (1090, 1490), 8, mix(WOOD, AMBER, 0.45))
    return doc(base + seam + wl + pocket + dark + hd('all') + edge)



SCENES = {'s16': s16, 's01': s01, 's02': s02, 's03': s03, 's06': s06, 's07': s07, 's09': s09, 's10': s10, 's11': s11, 's12': s12, 's15': s15}
