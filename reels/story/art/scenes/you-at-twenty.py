"""story-you-at-twenty: scene id -> drawing (art-direction.md, rev 5 prop scale). Cast: the hero (back views, stooped) and
young you: the same rig and grey hoodie, upright, with a purple cap worn backwards. Places: the Runout (wide, mid, OTS) and
one felt insert. Every cue takes its size from the ball radius of its plane (props-scale.md)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, OTS, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, says, crowd_row, BUILDS
from reels.story.art.props import cue, ball, chalk, neon, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import placed, head_box, cue_case

PURPLE = '#8448C8'                   # the 4 ball: young you's cap, and nothing else in the frame
BULB_MID, BULB_OTS = to_frame(MID, BULB), to_frame(OTS, BULB)
CB, EIGHT, POCKET = (668, 903), (843, 807), (1010, 715)     # OTS frame coords on one line (as on-the-eight s01)
JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
NEON = (*to_frame(WIDE, neon.__defaults__[:2]), *to_frame(WIDE, neon.__defaults__[2:4]))


def cap_on(J):
    """the purple cap worn backwards on a rig head: dome and band; the bill over the nape (back view) or behind the head"""
    u, d, face, (cx, cy) = J['u'], J['d'], J['face'], J['head']; by = cy - 0.06 * u; w = 0.42 * u * 1.1; dk = mix(PURPLE, INK, 0.25)
    out = path(f'M{n(cx - w)},{n(by)} C{n(cx - w)},{n(by - 0.75 * u)} {n(cx + w)},{n(by - 0.75 * u)} {n(cx + w)},{n(by)} Z', PURPLE)
    out += rect(cx - w * 1.03, by - 0.06 * u, cx + w * 1.03, by + 0.16 * u, dk, r=min(8, 0.08 * u))
    if face == 'back': out += rect(cx - 0.3 * u, by + 0.12 * u, cx + 0.3 * u, by + 0.36 * u, dk, r=min(12, 0.1 * u))
    elif face != 'front': out += rect(min(cx - d * 0.2 * u, cx - d * 0.8 * u), by + 0.02 * u, max(cx - d * 0.2 * u, cx - d * 0.8 * u), by + 0.15 * u, dk, r=4)
    return g(out, transform=f'rotate({n(J["tilt"])} {n(cx)} {n(cy)})')


def young(x, y, h, pose, **kw):
    """young you: the hero's rig and hoodie, the cap on top (above every shade: the signature colour at full strength)"""
    s, J = figure('hero', x, y, h, pose, **kw); return s + cap_on(J), J


def back(x, fy, u=100.0, capd=False, **kw):
    """a back view in a wide, lit, in his own shade below the neck (the lamp is above and behind him); capd = young you"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    nk = rig(CAST['hero'], x, fy, 7 * u, pose)['neck']
    return (young if capd else figure)(*(() if capd else ('hero',)), x, fy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62))


def floor_spill(fx, feet):
    """WIDE floor: light under the table and a figure's Ink 55% shadow from its feet (rule 9.9)"""
    return (poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5)) +
            poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55))


def watchers(sid, xs, top=540, seed=1, toward=640, bulb=BULB_MID):
    """the bar behind the far rail (frame coords): Ink with rim, every head turned to one point"""
    u = 140 / 1.04; figs = []; row = crowd_row(xs, top, seed=seed); CROWDS[sid] = [(row, 1, 0)]
    for x, b, t in row:
        k = max(-1, min(1, (toward - x) / 480))
        pose = dict(facing='back', head=-14, shoulders=0.4, lean=5 * k, roll=16 * k, armL=(-0.1, 2.4), armR=(-0.1, 2.4))
        h, y = placed(b, x, t, u, pose); figs.append(figure(b, x, y, h, pose, lit=False, bulb=bulb))
    return crowd(figs, clip='calm')


def shoulder():
    """the hero's hood and shoulder in the bottom left foreground: who young you is talking to"""
    lu = 260.0; lp = dict(facing='back', head=10, shoulders=0.2, arms=''); lh, ly = placed('hero', 150, 1360, lu, lp)
    return figure('hero', 150, ly, lh, lp, shade=((150, -5000), (150, -4000), 0.6))[0]


# ---------------------------------------------------------------- mid: young you in front of the table
X, TOP, U = 640, 640, 236.0
R_MID = ball_r(u=U)          # the plane of a cue he holds: 27 px, so a 12 px tip, a 28 px butt, 1036 px long


def young_mid(sid, pose):
    """young you lit in front of the table, his hoodie in shade from the chest down (the caption backdrop); (svg, joints, feet y)"""
    h, y = placed('hero', X, TOP, U, pose); J0 = rig(CAST['hero'], X, y, h, pose); m = (J0['neck'][0], 1036)      # the shade starts above the caption band
    s, J = young(X, y, h, pose, shade=((m[0], m[1] - 1000), m, 0.72)); KEEP[sid] = [head_box(J)]
    return s, J, y


def mid(sid, fig, front='', xs=(130, 330, 990), seed=1):
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    deco = unframe(MID, fr(40, 20, 330, 250, mix(FELT_D, INK, 0.4)) + fr(640, 30, 800, 230, mix(NIGHT, WOOD, 0.3)))   # two plain pictures break the wall (rule 9.6)
    return doc(stage(MID, deco=deco, behind_dark=unframe(MID, watchers(sid, xs, seed=seed))) + fig + front + rect(-10, 1570, W + 10, H + 10, INK, opacity=0.62))   # dark under the platform UI


def s04():
    """the whole bar is on his side: young you three-quarter back, weight on one hip, both hands on the top of his planted
    cue (it ends at his lower chest: 4.4 heads), head tilted back; the bar behind the rail, heads on him"""
    cx = 935
    pose = dict(facing='tq', dir=-1, hip=-0.35, lean=-5, head=16, shoulders=0.15, feet=(-0.35, 0.35), elbowR=1, elbowL=-1)
    _, y = placed('hero', X, TOP, U, pose); tip = (cx, y - 38.5 * R_MID)
    pose.update(armR=('at', cx - 4, tip[1] + 26), armL=('at', cx - 10, tip[1] + 70))
    fig, J, y = young_mid('s04', pose)
    c = cue((cx, y), tip, r=R_MID)
    return mid('s04', c + fig + ''.join(f(SKIN) for s in 'LR' for k, f in J['arm'].get(s, []) if k == 'skin'))


def s07():
    """"Boring," he says: the says pose toward the hero's shoulder in the foreground; the cue left leaning in his other hand"""
    base = dict(facing='tq', dir=-1, head=6, shoulders=0.3, feet=(-0.35, 0.35), elbowR=1)
    h, y = placed('hero', X, TOP, U, base); cx = 940; tip = (cx, y - 38.5 * R_MID)
    pose = says('hero', X, y, h, dict(base, armR=('at', cx - 4, tip[1] + 40)))
    J0 = rig(CAST['hero'], X, y, h, pose); m = (J0['neck'][0], 1036)
    fig, J = young(X, y, h, pose, shade=((m[0], m[1] - 1000), m, 0.72)); KEEP['s07'] = [head_box(J)]
    fig += ''.join(f(SKIN) for k, f in J['arm'].get('L', []) if k == 'skin')      # the speaking hand above the shade
    return mid('s07', cue((cx, y), tip, r=R_MID) + fig, shoulder(), xs=(880, 1010), seed=2)


def s13():
    """"Don't," you say. He grins: head thrown back, shoulders up, the cue off the floor and level in both hands, turning to the table"""
    pose = dict(facing='tq', dir=-1, head=26, shoulders=0.5, hip=0.1, feet=(-0.4, 0.4), elbowL='down', elbowR='down',
                armL=('at', 470, 1392), armR=('at', 800, 1400))
    fig, J, y = young_mid('s13', pose)
    c = cue((-1000, 1376), (1046, 1405), r=R_MID)
    hands = ''.join(f(SKIN) for s in 'LR' for k, f in J['arm'].get(s, []) if k == 'skin')
    return mid('s13', fig + c + hands, shoulder(), xs=(880, 1010), seed=2)


def s19():
    """he taps his cue on the floor: upright, a nod toward the hero, the cue lifted straight up in his fist for the tap"""
    cx = 935
    pose = dict(facing='tq', dir=-1, head=-12, shoulders=0.1, feet=(-0.3, 0.3), elbowR=1, armR=('at', cx - 4, 1190))
    fig, J, y = young_mid('s19', pose)
    c = cue((cx, y), (cx, y - 38.5 * R_MID - 150), r=R_MID)       # lifted 150 px off the floor: the tap
    hands = ''.join(f(SKIN) for k, f in J['arm'].get('R', []) if k == 'skin')
    return mid('s19', c + fig + hands, shoulder(), xs=(130, 330), seed=3)


# ---------------------------------------------------------------- OTS
def s11():
    """he's looking at the bank: young you hunched over the shot from behind (the cap), a wall of watchers behind the far rail"""
    u = 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]
    nk = add(J0['neck'], (dx, dy))
    fig, J = young(dx, dy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6)); KEEP['s11'] = [head_box(J)]
    low = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 96; midc = mix(GREY, INK, 0.35)
    w = sub((556, 966), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))
    bridge = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=midc, layer=layer), clip_path='url(#abv)')
    fore = cap(add(J['SL'], (40, -30)), w, 76, midc)
    cb = cue(add(tip, cdir, 1300), tip, r=62, fore=0.6, butt_k=1.3)      # the ball's plane: a 28 px tip beside a 62 px ball
    c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    top = 960 + (BAND[0] - 960) / 1.08 - 2
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    felt = ell(*POCKET, 78, 36, INK) + ball(*EIGHT, 60, eight=True) + ball(*CB, 62)
    wt = watchers('s11', (140, 330, 540, 740, 940), top=530, seed=1, toward=CB[0], bulb=BULB_OTS)
    return doc(stage(OTS, lit=unframe(OTS, felt), behind_dark=unframe(OTS, wt)) + fig + low + bridge('back') + c + fore + bridge('front'), defs=defs)


# ---------------------------------------------------------------- wide
def s02():
    """he walks in with the cue you sold: the door open on the rain, young you in the doorway with a cue case; the hero at
    the table from behind, his head turned to the door"""
    f = (-30, 58, 1.25); s = f[2]; blue = mix(NIGHT, DENIM, 0.55)
    street = rect(14, 556, 156, 1340, blue) + rect(14, 1250, 156, 1340, mix(blue, INK, 0.5))
    street += ''.join(cap((x, y), (x - 10, y + 56), 5, mix(blue, CREAM, 0.45)) for x, y in ((40, 600), (96, 690), (136, 610), (60, 830), (124, 930), (34, 1010), (104, 1090), (70, 1190)))
    leaf = poly([(156, 556), (236, 590), (236, 1310), (156, 1340)], mix(NIGHT, WOOD, 0.45)) + rect(196, 680, 222, 800, INK)
    u = 96.0; x = 104
    yp = dict(facing='tq', dir=1, head=6, shoulders=0.15, feet=(-0.3, 0.3), armL=(0.15, 2.3), armR=(0.1, 2.45))
    nk = rig(CAST['hero'], x, 1350, 7 * u, yp)['neck']
    yo, YJ = young(x, 1350, 7 * u, yp, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] + 0.3 * u), 0.62))
    Hd = min(YJ['HL'], YJ['HR']); case = cue_case((Hd[0] - 2, Hd[1] - 24), (Hd[0] + 6, 1332), 34 / s, mix(WOOD, AMBER, 0.5))   # the sold case in his hand at his side, left of the caption column
    hero, J = back(600, 1478, 100, head=-10, roll=-20, head_dx=-0.08, armR=(-0.2, 2.2)); JOINTS['s02'] = J
    KEEP['s02'] = [head_box(YJ, f), head_box(J, f)]
    fl = floor_spill(J['hip'][0], 1478) + poly([(14, 1340), (156, 1340), (330, 1640), (60, 1640)], blue, opacity=0.5)
    return doc(stage(f, lit=ball(640, 900, 13), dark=street + leaf + yo + case + hero, floor=fl, door=False, neon_on=None))


def s15():
    """it drops; you lose to yourself: the bar behind the table, young you among them with both arms up under the lamp; the
    hero in front, from behind, head dropped"""
    s = WIDE[2]; figs = []
    row = crowd_row((320, 440, 770, 880), 660, seed=2, k=1 / s); CROWDS['s15'] = [(row, 1 / s, 1)]
    for x, b, t in row:
        k = (600 - x) / 400; pose = dict(facing='front', head=4, roll=14 * k, shoulders=0.3, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
        hh = BUILDS[CAST[b]['build']]['heads'] * 92; y = t + 0.52 * 92 - rig(CAST[b], x, 0, hh, pose)['head'][1]
        figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s))
    yp = dict(facing='front', head=14, shoulders=0.7, up=True, armL=('at', 492, 640), armR=('at', 708, 640), elbowL='down', elbowR='down')
    yo, YJ = young(600, 1340, 7 * 92, yp)
    hero, J = back(400, 1478, 100, head=-50, shoulders=-0.05); JOINTS['s15'] = J
    KEEP['s15'] = [head_box(J, WIDE), head_box(YJ, WIDE), NEON]
    return doc(stage(WIDE, behind=yo, lit=ball(700, 872, 13), behind_dark=crowd(figs), dark=hero, floor=floor_spill(J['hip'][0], 1478), door=False))


def s20():
    """he's twenty: two figures of one build at the two ends of the table, from behind: one upright with the cap and the
    cue you sold planted beside him, one stooped"""
    r = ball_r(u=100.0)
    yo, YJ = back(330, 1478, 100, capd=True, head=4, shoulders=0.1, armL=('at', 236, 1120), elbowL='down')
    c = cue((232, 1478), (232, 1478 - 38.5 * r), r=r)     # on his left: clear of the caption column
    hero, J = back(790, 1478, 100, head=-30, shoulders=0.4, bend=0.1, feet=(-0.3, 0.3)); JOINTS['s20'] = J
    KEEP['s20'] = [head_box(J, WIDE), head_box(YJ, WIDE), NEON]
    fl = floor_spill(J['hip'][0], 1478) + poly([(240, 1474), (420, 1474), (540, 1640), (120, 1640)], INK, opacity=0.55)
    return doc(stage(WIDE, lit=ball(600, 872, 13) + ball(690, 862, 13, eight=True), dark=yo + c + hero, floor=fl, door=False))


# ---------------------------------------------------------------- insert
def s16():
    """you haven't tried that bank in fifteen years: the hero's bridge hand (grey sleeve) on the felt, the cue in the V, the
    cue ball past the tip; the near rail and a chalk cube below. Ball r 76: hand 292, cue tip 35, chalk 76 on the near rail"""
    base, dark = plate('felt', pool=(620, 640, 440, 340))
    r = 76; s = r / 0.26; rot = -38; v = (math.cos(math.radians(rot)), math.sin(math.radians(rot)))
    w = (250, 1010); tip = to_world(*w, s, rot, False, (2.05, -0.42)); b = add(tip, v, 44 + r)
    c = cue(add(tip, v, -1500), tip, r=r, fore=0.6, butt_k=1.3)
    br = lambda layer: hand('bridge', *w, s, rot=rot, cuff=2.6, layer=layer)
    rail = rect(-10, 1400, W + 10, 1520, mix(WOOD, INK, 0.2)) + rect(-10, 1400, W + 10, 1406, mix(WOOD, AMBER, 0.45))
    return doc(base + ball(*b, r) + br('back') + c + br('front') + dark + rail + chalk(820, 1400 - 0.385 * r * 1.3, r=r, near=1.3))


INSERTS = ('s16',)
SCENES = {'s02': s02, 's04': s04, 's07': s07, 's11': s11, 's13': s13, 's15': s15, 's16': s16, 's19': s19, 's20': s20}
