"""story-lend-your-cue: scene id -> drawing (art-direction.md, rev 5 prop scale). Cast: the hero (back, grey sleeves) and
the Rival (tall, green league shirt). The reel is about a cue, so every cue here takes its size from the ball radius of
its plane (props-scale.md): cue(..., r=), fine_cue(..., r=) or cue_part() below, which draws the same taper and bands for a
piece of a cue (two halves in a case, a joint apart) or a bowed house cue."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, LEGS, says, crowd_row, crowd_check, BUILDS
from reels.story.art.props import cue, ball, chalk, pint, ball_r, neon, TIP, BUTT, CUE_LEN, DRAWN
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_never_missed import placed, head_box, cue_case
from reels.story.art.parts_hasnt_played import fine_cue, insert_hand, near_rail
from reels.story.art.parts_the_line import trophy

GREEN = '#2A8C5A'     # the Rival's league shirt: the 6 ball's green
CAST['lc_rival'] = dict(build='tall', top=GREEN, legs=LEGS, hair=mix(WOOD, INK, 0.75), head='short', collar=True, sig={'top'})
R = 'lc_rival'
JOINTS, CROWDS, KEEP = {}, {}, {}
F = (MID[0], MID[1] + 20, MID[2])     # the mid: the felt above the caption band (as never-missed s05)


def cue_part(tip, d, r, t0=0.0, t1=1.0, bow=0.0, ring=False):
    """the in-game cue of plane r from tip along unit d, drawn only from t0 to t1 of its length (a piece of a two-piece cue),
    its centre line bowed bow px at the middle (a bent house cue); ring = the hero's Amber joint ring at 0.66. Same widths,
    length and bands as props.cue(r=)."""
    tw = max(6.0, TIP * r); bw = tw * BUTT / TIP; L = CUE_LEN * r; k = math.hypot(*d); d = (d[0] / k, d[1] / k); q = (-d[1], d[0])
    DRAWN.append(dict(kind='cue', r=r, tip=tw, butt=bw, length=L))
    c = lambda t: add(add(tip, d, t * L), q, bow * 4 * t * (1 - t))
    def band(a, b, col):
        a, b = max(a, t0), min(b, t1)
        if b <= a: return ''
        ts = [a + (b - a) * i / 10 for i in range(11)]
        return poly([add(c(t), q, (tw + (bw - tw) * t) / 2) for t in ts] + [add(c(t), q, -(tw + (bw - tw) * t) / 2) for t in ts[::-1]], col)
    i0 = 0.008 if r >= 20 else 0.0
    out = band(0, i0, INK) + band(i0, 0.66, CREAM) + band(0.66, 0.88, WOOD) + band(0.88, 1, mix(WOOD, AMBER, 0.5))
    return out + (band(0.66, 0.672, AMBER) if ring else '')


def low_shade(op=0.4, y0=1020, y1=1050):
    """the light falling off below the lamp: one Ink shape over everything under a slanted line just above the caption band"""
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def pictures():
    """two plain framed pictures on the back wall (frame coords, below the HUD rows): they break the lit wall slab"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return rect(-10, 596, W + 10, 608, mix(WOOD, INK, 0.5)) + fr(40, 640, 250, 850, mix(FELT_D, INK, 0.4)) + fr(790, 560, 1040, 700, mix(NIGHT, WOOD, 0.3))


def floor_spill(fx, feet):
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    return out + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def hero_back(x, feet, u=100.0, **kw):
    """the hero from behind in a wide, lit, in his own shade below the neck"""
    pose = dict(facing='back', head=-12, shoulders=0.2, feet=(-0.32, 0.34)); pose.update(kw)
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    return figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.62))


def listener(x=150, top=1360, u=260.0):
    """the hero from behind in a bottom corner: hood and shoulder in the foreground shade (rule 10.1)"""
    lpose = dict(facing='back', head=-10, shoulders=0.2, arms='')
    lh, ly = placed('hero', x, top, u, lpose)
    return figure('hero', x, ly, lh, lpose, shade=((x, -5000), (x, -4000), 0.6))[0]


# ---------------------------------------------------------------- the Rival, mid
U = 236.0; RM = ball_r(u=U)      # his head unit and the ball radius of his plane (a cue he holds)


def shelf_trophy():
    """the league trophy on a wall shelf right of him: the place prop, above every shade, whole in frame"""
    return rect(800, 930, 1010, 948, WOOD) + rect(800, 930, 1010, 936, mix(WOOD, AMBER, 0.4)) + trophy(905, 930, 1.0)


def rival_mid(sid, pose, x=570, top=640, over='', name=R):
    h, y = placed(name, x, top, U, pose); J0 = rig(CAST[name], x, y, h, pose); m = lerp(J0['hip'], J0['neck'], 0.5)
    svg, J = figure(name, x, y, h, pose, shade=((m[0] + 1000, m[1] - 350), m), over=over); KEEP[sid] = [head_box(J)]
    return svg, J


UNDER = rect(-10, 1580, W + 10, H + 10, INK, opacity=0.8)    # y 1600-1920 sits under the platform UI: the lowered cue's shaft goes dark there


def mid(body, extra=''):
    return doc(stage(F, chalkboard=False, deco=unframe(F, pictures())) + body + low_shade(0.45) + shelf_trophy() + extra)


def s04():
    """three straight finals: the Rival in front of the table, three-quarter back, weight on one hip, his own cue upright
    in one hand; the league trophy on the shelf beside him"""
    tip = (210, 950)      # review 1-b: the tip at the shoulder, the butt off the frame, the hand just under the tip (art-direction 11.4)
    pose = dict(facing='tq', dir=-1, hip=-0.4, head=14, shoulders=0.15, feet=(-0.35, 0.35), elbowL=-1, armL=('at', tip[0] + 4, 1010), reach={'L': 0.7})
    man, J = rival_mid('s04', pose, over='L')
    c = cue((tip[0] + 6, 2000), tip, r=RM)
    return mid(c + man, UNDER)


def s07():
    """he could finish with a house cue: the Rival tips his cue over to look at its bare end, his free hand open, head
    turned down to it"""
    end = (181, 968); hold = (190, 1040); d = sub(hold, end)      # review 1-b: 250 px down the same line, the bare end at the shoulder
    pose = dict(facing='tq', dir=-1, hip=-0.2, head=-10, roll=-16, shoulders=0.4, feet=(-0.35, 0.35), elbowL=-1, armL=('at', *hold), reach={'L': 0.7},
                armR=(0.9, 1.9), elbowR=1)
    man, J = rival_mid('s07', pose, over='L')
    c = cue(add(end, d, 3), end, r=RM); k = math.hypot(*d); e = (d[0] / k, d[1] / k)
    bare = cap(add(end, e, -3), add(end, e, 12), DRAWN[-1]['tip'], mix(CREAM, WOOD, 0.35))   # no leather on the end
    return mid(c + bare + man, UNDER)


def s09():
    """then he asks: the Rival leans to the hero (hood and shoulder, bottom left), an open hand by his chin"""
    x = 700; pose = dict(facing='tq', dir=-1, head=-6, shoulders=0.35, hip=0.2, feet=(-0.3, 0.4), elbowR=-1, armR=(0.1, 2.5))
    h, y = placed(R, x, 640, U, pose); pose = says(R, x, y, h, pose)
    man, J = rival_mid('s09', pose, x=x, over='L')
    return mid(man, extra=listener())


def s17():
    """he wipes it down: the Rival holds your cue level in front of him and runs a cloth along the shaft"""
    a, b = (1010, 1030), (130, 990)     # butt right, tip left: just above the caption band
    pose = dict(facing='front', head=-18, shoulders=0.2, feet=(-0.35, 0.35), elbowL='down', elbowR='down',
                armL=('at', *lerp(a, b, 0.68)), armR=('at', *lerp(a, b, 0.22)))
    man, J = rival_mid('s17', pose, x=560, over='LR')
    c = fine_cue(a, add(b, (-200, -9)), r=RM)
    hl = J['HL']; cloth = rpoly([(hl[0] - 50, hl[1] - 66), (hl[0] + 44, hl[1] - 58), (hl[0] + 40, hl[1] + 6), (hl[0] - 46, hl[1] + 10)], 8, mix(CREAM, GREY, 0.35))
    hands = ''.join(f(SKIN) for kk, f in J['arm']['R'] if kk == 'skin')
    return mid(man, extra=c + cloth + hands)


# ---------------------------------------------------------------- inserts
HS = 260; RH = ball_r(hand=HS)      # the insert hands of the level-cue inserts and the ball radius of their plane
CY = 800                            # the level cue's centre line
POOL = (540, 840, 480, 205)         # lit y 635-1045: under the two HUD rows, above the caption band


def grip_at(x, rot, sleeve, flip=False, pose='grip', s=HS, k=1.08, y=CY, cuff=2.6):
    """an insert hand whose grip (hand x = k) holds the level cue at frame x; returns layer -> svg"""
    w = sub((x, y), to_world(0, 0, s, rot, flip, (k, 0)))
    return lambda layer='all': hand(pose, *w, s, rot=rot, flip=flip, sleeve=sleeve, cuff=cuff, layer=layer)


def bar_edge(y=1400):
    """the bar top's front edge across an insert's lower half: the second element (rule 10.5)"""
    return rect(-10, y, W + 10, y + 46, WOOD) + rect(-10, y, W + 10, y + 6, mix(WOOD, AMBER, 0.45)) + rect(-10, y + 46, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))


def s02():
    """two summers of overtime: the hero's hands screw the cue's two halves together, the brass pin between them, the Amber
    ring on the butt"""
    base, dark = plate('felt', pool=POOL)
    L = CUE_LEN * RH; tip = (540 - 0.66 * L, CY); gap = 64
    shaft = cue_part((tip[0] - gap, CY), (1, 0), RH, 0.0, 0.66); butt = cue_part(tip, (1, 0), RH, 0.66, 1.0, ring=True)
    pin = rect(540 - gap - 2, CY - 11, 542, CY + 11, mix(AMBER, CREAM, 0.25), r=4) + ''.join(rect(x, CY - 13, x + 6, CY + 13, mix(AMBER, INK, 0.3)) for x in range(540 - gap + 8, 536, 14))
    lf = grip_at(270, -78, GREY); rt = grip_at(800, -102, GREY, flip=True)
    cs = cue_case((90, 1396), (700, 1396), 86, mix(WOOD, INK, 0.45)) + chalk(880, 1450 - 0.385 * RH, r=RH)
    return doc(base + lf('back') + rt('back') + pin + shaft + butt + lf('front') + rt('front') + dark + near_rail(1450) + cs)


def s03():
    """nobody touches it: the cue case on the bar; a hand reaching for it, the hero's open hand pushing it down and away"""
    base, dark = plate('wood', pool=(540, 830, 490, 225))
    cs = cue_case((110, 735), (970, 735), 120, mix(WOOD, AMBER, 0.3)) + rect(250, 729, 820, 739, mix(WOOD, AMBER, 0.6))
    bro = insert_hand('flat', (585, 845), 250, -86, sleeve=mix(INK, GREY, 0.3), cuff=2.6)
    you = insert_hand('flat', (730, 895), 270, 6, sleeve=GREY, cuff=2.6)
    return doc(base + cs + bro() + you() + dark + bar_edge() + ball(930, 1340, 60) + chalk(300, 1400 - 23, r=60))


def s06():
    """his tip flew off on the break: the leather tip lying on the felt by the cue ball; the bare end of his shaft comes in"""
    base, dark = plate('felt', pool=(540, 800, 480, 270))
    r = 140; cb = (720, 790); end = (400, 1010); d = (-0.62, 0.78)
    c = cue(add(end, d, 100), end, r=r); tw = DRAWN[-1]['tip']
    bare = cap(add(end, d, 4), add(end, d, 34), tw, mix(CREAM, WOOD, 0.3)) + ell(*add(end, d, 2), tw * 0.5, tw * 0.5, mix(CREAM, WOOD, 0.55))   # no Ink tip: raw ferrule
    tx, ty = 330, 800; lt = (ell(tx + 6, ty + 14, tw * 0.56, tw * 0.3, INK, opacity=0.55) + ell(tx, ty + 8, tw * 0.5, tw * 0.34, mix(WOOD, INK, 0.45)) +
                             rect(tx - tw * 0.5, ty, tx + tw * 0.5, ty + 8, mix(WOOD, INK, 0.45)) + ell(tx, ty, tw * 0.5, tw * 0.34, CHALK))
    return doc(base + ball(*cb, r) + c + bare + lt + dark + near_rail(1450) + chalk(820, 1450 - 0.385 * r, r=r))


def s08():
    """bent like bananas: the wall rack, four house cues, each bowed its own way"""
    wall = rect(0, 0, W, H, mix(WOOD, INK, 0.3)) + ell(540, 840, 470, 220, mix(WOOD, INK, 0.12))
    r = 26.0; L = CUE_LEN * r; top = 650
    cues = ''.join(cue_part((x + dx, top + dy), (0, 1), r, bow=bow) for x, dx, dy, bow in ((250, 0, 10, 62), (440, 10, -10, -74), (640, -8, 16, 56), (830, 0, 0, -66)))
    bars = rect(130, 800, 950, 836, WOOD) + rect(130, 800, 950, 806, mix(WOOD, AMBER, 0.4)); low = rect(130, 1480, 950, 1560, WOOD) + rect(130, 1480, 950, 1486, mix(WOOD, AMBER, 0.3))
    clips = ''.join(rect(x - 26, 792, x + 26, 844, mix(WOOD, INK, 0.45), r=8) for x in (262, 428, 650, 814))
    hole = f'M70,{POOL[1]} A470,205 0 1,0 1010,{POOL[1]} A470,205 0 1,0 70,{POOL[1]} Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62) + ell(540, 840, 420, 185, 'url(#pool)')
    return doc(wall + bars + cues + clips + dark + low + rect(-10, 1640, W + 10, H + 10, INK, opacity=0.5))


def level(ring=True):
    L = CUE_LEN * RH; return fine_cue((540 + 0.34 * L, CY), (540 - 0.66 * L, CY), r=RH)


def s11():
    """you hand it over: the cue level, passing from a grey sleeve (below) to a green sleeve (above)"""
    base, dark = plate('felt', pool=POOL)
    you = grip_at(300, -78, GREY); him = grip_at(800, 102, GREEN, cuff=1.9)
    return doc(base + you('back') + him('back') + level() + you('front') + him('front') + dark + ball(250, 1350, 60) + near_rail(1450))


def s18():
    """he hands it back with both hands: the cue lying level on two open green-sleeved palms"""
    base, dark = plate('felt', pool=POOL)
    a = grip_at(290, -82, GREEN, pose='flat', k=1.25); b = grip_at(800, -98, GREEN, flip=True, pose='flat', k=1.25)
    return doc(base + a() + b() + level() + dark + ball(830, 1350, 60) + near_rail(1450))      # review 1-b: the cue ball (the 8 has dropped)


def s12():
    """he chalks it like it's made of glass: the tip held upright, a green-sleeved hand turning the small blue cube on it"""
    base, dark = plate('felt', pool=(540, 830, 470, 235))
    s = 400; r = ball_r(hand=s); cc = (540, 790); side = 0.77 * r
    tip = (cc[0], cc[1] + side * 0.3); c = fine_cue((tip[0] + 30, 2600), tip, r=r)
    fs = 330; fy = 1420; fx = tip[0] + 30 * (fy - tip[1]) / (2600 - tip[1])
    fist = lambda layer: hand('grip', fx + 1.08 * fs, fy, fs, rot=180, flip=True, sleeve=GREEN, cuff=1.2, layer=layer)
    w = sub(cc, to_world(0, 0, s, 180, True, (1.32, 0)))
    ch = lambda layer: hand('chalk', *w, s, rot=180, flip=True, sleeve=GREEN, cuff=0.9, layer=layer)
    dust = ''.join(ell(px, py, rr, rr, mix(CHALK, CREAM, 0.5), opacity=0.8) for px, py, rr in ((478, 880, 6), (604, 906, 6), (452, 820, 5), (640, 868, 5)))
    return doc(base + fist('back') + c + fist('front') + dark + ch('back') + chalk(*cc, r=r) + ch('front') + dust)


def s19():
    """your cue has its first title: the cue in two pieces in its open case on the bar, the Amber ring on the butt"""
    base, dark = plate('wood', pool=(540, 830, 500, 230))
    r = 31.0; L = CUE_LEN * r; col = mix(WOOD, INK, 0.45); lining = mix(FELT_D, INK, 0.35)
    box = lambda y0, y1, c, rr=30: rect(110, y0, 970, y1, c, r=rr)
    lid = box(640, 760, mix(col, INK, 0.25)) + rect(140, 664, 940, 748, mix(lining, INK, 0.3), r=18)
    tray = box(770, 1010, col) + rect(140, 796, 940, 986, lining, r=18) + rect(110, 760, 970, 774, mix(col, AMBER, 0.3))
    shaft = cue_part((150, 850), (1, 0), r, 0.0, 0.66); tw = TIP * r; bw = tw * BUTT / TIP; wj = tw + (bw - tw) * 0.66; B = 0.66 * L     # review 1-b: a two-piece cue breaks in the middle: the butt half as long as the shaft half
    seg = lambda a, b, c: poly([(150 + a * B, 935 - (wj + (bw - wj) * a) / 2), (150 + b * B, 935 - (wj + (bw - wj) * b) / 2), (150 + b * B, 935 + (wj + (bw - wj) * b) / 2), (150 + a * B, 935 + (wj + (bw - wj) * a) / 2)], c)
    butt = seg(0, 0.76, WOOD) + seg(0.76, 1, mix(WOOD, AMBER, 0.38)) + seg(0, 0.02, AMBER)
    return doc(base + lid + tray + shaft + butt + dark + bar_edge() + pint(940, 1400, 150))


# ---------------------------------------------------------------- the Runout, wide
def bar_crowd(sid, up=None):
    """the bar behind the far rail (stage coords): five regulars facing us, every head turned the same way to the hero"""
    s = WIDE[2]; row = crowd_row((300, 420, 700, 800, 905), 640, seed=2, k=1 / s); CROWDS[sid] = [(row, 1 / s, 1 if up is not None else 0)]
    figs = []
    for i, (x, b, t) in enumerate(row):
        pose = dict(facing='front', head=-10, roll=(14 if x < 560 else -14), shoulders=0.3, armL=(-0.1, 2.45), armR=(-0.1, 2.45))
        if i == up: pose.update(up=True, head=14, straight='LR', armL=(1.3, -2.0), armR=(1.3, -2.0))
        hh = BUILDS[CAST[b]['build']]['heads'] * 92; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * 92 - J0['head'][1]
        figs.append(figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s))
    return figs


def hero_cue(sid, x=560, feet=1520, u=108):
    """the hero from behind in the foreground, his cue upright at his side (planted: it ends at his lower chest)"""
    cx = x + 1.9 * u; r = ball_r(u=u)
    hero, J = hero_back(x, feet, u, head=-2, armR=('at', cx - 4, feet - 0.62 * CUE_LEN * r), elbowR='down'); JOINTS[sid] = J
    c = fine_cue((cx, feet), (cx, feet - CUE_LEN * r), r=r)
    KEEP[sid] = [head_box(J, WIDE)]; nb = neon.__defaults__[:4]; KEEP[sid].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    return hero + c + ''.join(f(SKIN) for k, f in J['arm']['R'] if k == 'skin'), floor_spill(J['hip'][0], feet)


def s10():
    """the whole bar looks at you: every head turned to the hero, who stands with his back to us, his cue upright at his side"""
    hero, floor = hero_cue('s10')
    return doc(stage(WIDE, behind_dark=crowd(bar_crowd('s10')), dark=hero, floor=floor, door=False) + rect(-10, 1590, W + 10, H + 10, INK, opacity=0.6))


def s16():
    """that's four finals: the same room, one pair of arms up; the hero has not moved, and his hand is empty"""
    x, feet, u = 560, 1520, 108
    hero, J = hero_back(x, feet, u, head=-10); JOINTS['s16'] = J
    KEEP['s16'] = [head_box(J, WIDE)]; nb = neon.__defaults__[:4]; KEEP['s16'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    return doc(stage(WIDE, behind_dark=crowd(bar_crowd('s16', up=1)), dark=hero, floor=floor_spill(J['hip'][0], feet), door=False))


def s20():
    """his name goes on the trophy: the Rival at the bar with the cup held up; the hero at the table, back to us, closing his case"""
    s = WIDE[2]
    hero, J = hero_back(330, 1470, 100, head=-14, armR=('at', 400, 1075), elbowR='down', armL=('at', 290, 1075), elbowL='down'); JOINTS['s20'] = J
    cs = cue_case((250, 1052), (560, 1052), 40 / s, mix(WOOD, AMBER, 0.2))
    rp = dict(facing='tq', dir=-1, head=12, shoulders=0.5, up=True, feet=(-0.3, 0.3), armR=('at', 800, 640), elbowR=1)
    J0 = rig(CAST[R], 760, 1340, 7.6 * 92, rp); m = lerp(J0['hip'], J0['neck'], 0.5)
    man, RJ = figure(R, 760, 1340, 7.6 * 92, rp, shade=((m[0] + 1000, m[1] - 300), m, 0.4), over='R')
    cup = trophy(RJ['HR'][0], RJ['HR'][1] + 20, 0.62)
    KEEP['s20'] = [head_box(J, WIDE), head_box(RJ, WIDE)]; nb = neon.__defaults__[:4]; KEEP['s20'].append((*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:])))
    return doc(stage(WIDE, lit=cs, dark=hero, floor=floor_spill(J['hip'][0], 1470), door=False, stools=False) + low_shade(0.3) + frame(WIDE, man + cup))


INSERTS = ('s02', 's03', 's06', 's08', 's11', 's12', 's18', 's19')
SCENES = {'s02': s02, 's03': s03, 's04': s04, 's06': s06, 's07': s07, 's08': s08, 's09': s09, 's10': s10, 's11': s11, 's12': s12,
          's16': s16, 's17': s17, 's18': s18, 's19': s19, 's20': s20}
