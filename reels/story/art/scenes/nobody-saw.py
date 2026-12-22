"""story-nobody-saw (hybrid test, arm C): scene id -> drawing (art-direction.md rev 5: every cue, chalk cube and glass takes
its size from the ball radius of its plane). Cast: the hero (back views, his grey sleeve), the Opponent (named: maroon polo),
the Captain and the two teams (extras, Ink and rim, cue cases). Places: the Runout (wide, mid), its front in the rain, and
two insert sets (the tip on the cue ball, the beer on the bar)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, says, crowd_check
from reels.story.art.props import cue, ball, neon, ball_r
from reels.story.art.insert import hand, plate
from reels.story.art.parts_hasnt_played import exterior, EXT_NEON, case
from reels.story.art.parts_one_shot_back import placed, head_box, mid_shade, near_rail, glass, sedan, MAROON

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
O = 'ns_opp'
BULB_MID = to_frame(MID, BULB)
MIDF = (MID[0], MID[1] - 47, MID[2])     # the set 144 px lower: the far rail crosses a chest, not a face (rule 9.8)


def low_shade(op=0.4, y0=1020, y1=1050):
    return poly([(-20, y0), (W + 20, y1), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def under_ui(y=1530, op=0.72):
    """y 1600-1920 sits under the platform UI: one Ink shape so nothing there stays bright"""
    return poly([(-20, y), (W + 20, y + 30), (W + 20, H + 20), (-20, H + 20)], INK, opacity=op)


def floor_spill(fx=None, feet=1470, col=None):
    out = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col or mix(NIGHT, WOOD, 0.5))
    if fx is not None: out += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    return out


def pictures():
    """two plain framed pictures on the back wall, left and right of the lamp (frame coords, below the HUD box): they break
    the lit wall slab (rule 9.6)"""
    fr = lambda x0, y0, x1, y1, c: rect(x0, y0, x1, y1, mix(WOOD, INK, 0.35)) + rect(x0 + 14, y0 + 14, x1 - 14, y1 - 14, c)
    return fr(40, 520, 300, 800, mix(FELT_D, INK, 0.4)) + fr(790, 540, 1040, 800, mix(NIGHT, WOOD, 0.3))


def mid(**kw):
    return stage(MIDF, deco=unframe(MIDF, pictures()), **kw)


def wall_shadow(J, dx=250):
    hc = J['head']
    return g(g(J['sil'].replace('#000', INK), transform=f'translate({n(hc[0] + dx)},{n(hc[1] + 20)}) scale(1.5) translate({n(-hc[0])},{n(-hc[1])})', opacity=0.45), clip_path='url(#farrail)')


def planted(u, x, floor, tilt=0.0):
    """a cue planted on the floor beside a figure of head unit u: 4.4 units long, so it ends at his lower chest"""
    r = ball_r(u=u); L = 38.5 * r; tip = (x + tilt * L, floor - L)
    return cue((x, floor), tip, r=r), tip


# ---------------------------------------------------------------- the tip on the cue ball (s02, s03; s15 shows s03 again)
R_TIP = 230.0                                   # the cue ball of the insert: its plane sizes the cue (tip 105 px)
CB0 = (640, 800); DIR = (-0.906, 0.423)         # the ball, and the cue's line away from it (down and left)


def tip_set(cb, back=0.0, smudge=None, dot=False, ghost=False):
    """the insert: the cue ball on the felt, the cue coming in from the lower left with its tip `back` px off the ball, a
    chalk-blue smudge on the ball (at `smudge`, a point on it), the near rail below"""
    base, dark = plate('felt', pool=(600, 780, 500, 360))
    hit = add(CB0, DIR, R_TIP)                                       # where the tip met the ball
    tip = add(hit, DIR, back)
    nrm = (-DIR[1], DIR[0]); hw = 0.455 * R_TIP / 2; far = add(tip, DIR, 21)
    face = poly([add(tip, nrm, hw), add(far, nrm, hw), add(far, nrm, -hw), add(tip, nrm, -hw)], CHALK)    # the chalked face: flat, the full tip width, on the Ink tip
    c = cue(add(tip, DIR, 2000), tip, r=R_TIP, butt_k=1.3) + face
    old = ell(*CB0, R_TIP, R_TIP, 'none', stroke=CREAM, stroke_width=6, opacity=0.22) if ghost else ''
    sm = smudge or add(hit, DIR, -26)
    mark = ell(*sm, 40, 24, CHALK, rot=65) + ell(sm[0] + 30, sm[1] - 34, 9, 7, CHALK)
    spot = ell(hit[0] + 60, CB0[1] + R_TIP * 0.92, 20, 9, CHALK) + ell(hit[0] + 20, CB0[1] + R_TIP * 0.98, 8, 5, CHALK) if dot else ''
    low = near_rail(1400, 150)
    return doc(base + old + spot + ball(*cb, R_TIP) + mark + dark + c + low)


def s02():
    """a practice stroke, your tip grazes the cue ball: the chalked tip on the ball, a blue smudge where it touched"""
    return tip_set(CB0)


def s03():
    """it rolls the width of a dime: the ball a hair further on, the smudge turned up with it, a blue dot left on the felt,
    the tip drawn back"""
    cb = add(CB0, DIR, -144)     # a dime is 17.9 mm: 0.63 r
    return tip_set(cb, back=70, smudge=add(cb, (-0.62 * R_TIP, -0.3 * R_TIP)), dot=True, ghost=True)


# ---------------------------------------------------------------- the two teams (s05, s11)
def teams(sid, mood):
    """two teams in front of the table, backs to us, one each side, the lit table empty between them. mood 'wait': every
    head on the table. mood 'over': the left team's heads dropped, one of the right team with both arms up"""
    s = WIDE[2]; figs = []; cases = ''
    left = [(150, 'extra_tall', 800), (275, 'extra_wide', 845)]; right = [(735, 'extra_avg', 815), (845, 'extra_tall', 775)]
    CROWDS[sid] = [(left, 1 / s, 0), (right, 1 / s, 1 if mood == 'over' else 0)]
    for i, (x, b, t) in enumerate(left + right):
        lft = i < 2; t_ = (560 - x) / 400
        pose = dict(facing='back', head=-8, shoulders=0.25, roll=10 * t_, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
        if mood == 'over' and lft: pose.update(head=-34, shoulders=0.05, roll=0)
        if mood == 'over' and i == 2: pose.update(up=True, head=14, shoulders=0.7, armL=(0.9, -2.3), armR=(0.9, -2.3), straight='LR')
        hh = BUILDS[CAST[b]['build']]['heads'] * 98; J0 = rig(CAST[b], x, 0, hh, pose); y = t + 0.52 * 98 - J0['head'][1]
        f_ = figure(b, x, y, hh, pose, lit=False, bulb=BULB, rim=4 / s); figs.append(f_)
        if not (mood == 'over' and i == 2):
            H_ = f_[1]['HR' if lft else 'HL']; cases += case((H_[0] + 4, H_[1] + 150), (H_[0] + (16 if lft else -16), H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
    return figs, cases


def s05():
    """league final, no referee: the two teams either side, every head on the table, nobody at the rail"""
    figs, cases = teams('s05', 'wait')
    nb = neon.__defaults__[:4]; KEEP['s05'] = [(*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))]
    balls = ball(470, 900, 13) + ball(640, 880, 13, eight=True)
    return doc(stage(WIDE, lit=balls, dark=crowd(figs) + cases, floor=floor_spill(), door=False, stools=False))


def s11():
    """eleven years becomes twelve: the same room; his team with their arms up, yours with their heads down"""
    figs, cases = teams('s11', 'over')
    nb = neon.__defaults__[:4]; KEEP['s11'] = [(*to_frame(WIDE, nb[:2]), *to_frame(WIDE, nb[2:]))]
    return doc(stage(WIDE, dark=crowd(figs) + cases, floor=floor_spill(), door=False, stools=False))


# ---------------------------------------------------------------- the mids (s06, s07, s08, s14)
def s06():
    """your team hasn't won in eleven years: the captain in profile, out of the light, head down, a flat hand on top of his
    skull; his cue case leaning on the rail beside him"""
    u = 236.0; x = 560; b = 'extra_avg'
    pose = dict(facing='side', dir=-1, head=-14, lean=6, shoulders=0.4, feet=(-0.3, 0.35), armR=(0.1, 2.5))
    h, y = placed(b, x, 640, u, pose); hc = rig(CAST[b], x, y, h, pose)['head']
    pose.update(up=True, elbowL=1, armL=('at', hc[0] - 0.02 * u, hc[1] - 0.5 * u), flat={'L': (0.62, 0.34)})
    cap_, J = figure(b, x, y, h, pose, lit=False, bulb=BULB_MID, rim=5); KEEP['s06'] = [head_box(J)]
    cs = case((930, 1700), (890, 900), 62, col=mix(WOOD, INK, 0.25))
    return doc(mid() + cs + crowd([(cap_, J)], clip='calm') + under_ui())


def s07():
    """then you stand up: the hero from behind, straightening off the shot, one open hand raised, his cue in the other"""
    u = 240.0; x = 600
    pose = dict(facing='tq', dir=-1, head=6, lean=5, shoulders=0.3, feet=(-0.35, 0.35), elbowL='down', elbowR='down', up=True)
    h, y = placed('hero', x, 600, u, pose); J0 = rig(CAST['hero'], x, y, h, pose)
    c, tip = planted(u, 205, y)
    pose.update(armL=('at', tip[0] + 6, tip[1] + 90), armR=('at', J0['SR'][0] + 1.25 * u, J0['SR'][1] - 0.55 * u), flat={'R': (0.4, 0.66)})
    hero, J = figure('hero', x, y, h, pose, shade=mid_shade(J0, 1), over='LR'); JOINTS['s07'] = J; KEEP['s07'] = [head_box(J)]
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, -250))) + c + hero + low_shade(0.6, 1030, 1050))


def phone(J, s='L'):
    """a phone in a hand: a blank Cream rectangle (no screen detail), tilted with the forearm"""
    u = J['u']; H_ = J['H' + s]; a = math.degrees(math.atan2(H_[0] - J['E' + s][0], -(H_[1] - J['E' + s][1])))
    return g(rect(H_[0] - 0.24 * u, H_[1] - 0.72 * u, H_[0] + 0.24 * u, H_[1] + 0.12 * u, CREAM, r=10) + rect(H_[0] - 0.24 * u, H_[1] - 0.02 * u, H_[0] + 0.24 * u, H_[1] + 0.12 * u, mix(CREAM, INK, 0.25), r=10),
             transform=f'rotate({n(a * 0.5)} {n(H_[0])} {n(H_[1])})')


def s08():
    """he looks up from his phone: the Opponent introduced, maroon polo, the phone still in his hand at his chest"""
    u = 240.0; x = 520
    pose = dict(facing='tq', dir=-1, head=10, shoulders=0.15, hip=0.3, feet=(-0.35, 0.35), elbowL='down', elbowR='down', armR=(0.2, 2.45))
    h, y = placed(O, x, 590, u, pose); J0 = rig(CAST[O], x, y, h, pose)
    pose.update(armL=('at', J0['neck'][0] - 0.95 * u, J0['neck'][1] + 0.5 * u))
    opp, J = figure(O, x, y, h, pose, shade=mid_shade(J0, 1), over='L'); KEEP['s08'] = [head_box(J)]
    ph = phone(J, 'L'); thumb = ''.join(f(SKIN) for k, f in J['arm']['L'] if k == 'skin')
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, -250))) + opp + low_shade(0.5, 1040, 1060) + ph + thumb)


def s14():
    """"I saw it," he says: the Opponent leaning in toward the hero (his hood and shoulder in the foreground), an open hand
    beside his chin"""
    u = 236.0; x = 640
    base = dict(facing='tq', dir=-1, head=-4, shoulders=0.2, feet=(-0.35, 0.35), armR=(0.2, 2.45), elbowR='down')
    h, y = placed(O, x, 600, u, base); pose = says(O, x, y, h, base); J0 = rig(CAST[O], x, y, h, pose)
    opp, J = figure(O, x, y, h, pose, shade=mid_shade(J0, 1), over='L'); KEEP['s14'] = [head_box(J)]
    lu = 260.0; lpose = dict(facing='back', head=8, shoulders=0.2, arms='')
    lh, ly = placed('hero', 130, 1340, lu, lpose)
    hero, LJ = figure('hero', 130, ly, lh, lpose, shade=((130, -5000), (130, -4000), 0.6))
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 250))) + opp + low_shade(0.5, 1040, 1060) + hero)


# ---------------------------------------------------------------- the parking lot (s12)
def s12():
    """your captain doesn't speak to you in the parking lot: the Runout's front in the rain; the captain's back, case on his
    shoulder, walking to his car; the hero left under the lit window, head down"""
    u = 118.0
    cp = dict(facing='back', head=-10, shoulders=0.3, feet=(-0.45, 0.3), liftR=0.12, armL=(-0.05, 2.5), armR=(0.3, 0.9), elbowR=1)
    ch, cy = placed('extra_wide', 900, 660, u, cp)
    capt, CJ = figure('extra_wide', 900, cy, ch, cp, lit=False, bulb=(450, 760), rim=5)
    cs = case((CJ['HR'][0] + 20, CJ['HR'][1] + 190), (CJ['HR'][0] - 4, CJ['HR'][1] - 250), 30, col=mix(INK, WOOD, 0.35))
    hp = dict(facing='back', head=-30, shoulders=0.05, armL=(-0.02, 2.6), armR=(-0.02, 2.6))
    hh, hy = placed('hero', 420, 660, 112, hp); nk = rig(CAST['hero'], 420, hy, hh, hp)['neck']
    hero, J = figure('hero', 420, hy, hh, hp, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.5)); JOINTS['s12'] = J
    KEEP['s12'] = [head_box(J), EXT_NEON]
    car = sedan(1010, 1440, 1.0, col=mix(INK, GREY, 0.13))
    pool_ = ell(430, hy - 6, 230, 30, mix(INK, AMBER, 0.25))
    return doc(exterior(figs=car + pool_ + hero + g(CJ['rim'], clip_path='url(#calm)') + capt + cs, door_open=False))


# ---------------------------------------------------------------- the beer (s13)
S_BEER = 260.0; R_BEER = ball_r(hand=S_BEER)      # this insert's hand and plane: ball radius 68, a pint 351 px tall


def s13():
    """the other guy slides you a beer: the pint on the bar top, pushed by a hand in a maroon sleeve; your open hand (grey
    sleeve) waiting below"""
    base, dark = plate('wood', pool=(560, 820, 500, 340))
    lip = rect(-10, 1290, W + 10, 1330, mix(WOOD, INK, 0.45)) + rect(-10, 1290, W + 10, 1297, mix(WOOD, AMBER, 0.4)) + rect(-10, 1330, W + 10, H + 10, mix(NIGHT, WOOD, 0.2))
    gx, gy = 480, 1030
    gl = ell(gx + 30, gy + 4, 150, 26, INK, opacity=0.45) + glass(gx, gy, r=R_BEER)
    push = lambda layer: hand('grip', 860, 880, S_BEER, rot=180, flip=True, sleeve=MAROON, cuff=2.4, layer=layer)
    slide = ''.join(cap((x, y), (x + 110, y), 8, CREAM, opacity=0.25) for x, y in ((700, 1010), (740, 960), (690, 1056)))
    yours = hand('grip', 250, 1458, S_BEER, rot=0, sleeve=GREY, cuff=2.2)
    return doc(base + lip + dark + slide + push('back') + gl + push('front') + yours)


# ---------------------------------------------------------------- somebody saw (s16)
LATE = (200, 58, 1.25)     # the wide moved right: the bar and its stools whole in frame (stage x 200-1064)


def s16():
    """somebody saw: closing time. Two backs at the bar, the maroon polo and the grey hoodie, two pints; the table lit and
    empty. The last still"""
    f = LATE; s = f[2]; figs = []
    op = dict(facing='back', head=-6, seat=1068, feet=(-0.5, 0.5), armL=(-0.45, 1.25), armR=(-0.45, 1.25), roll=8)
    opp, OJ = figure(O, 962, 1340, 7 * 92, op, shade=((962, -5000), (962, -4000), 0.25))
    hp = dict(facing='back', head=-10, seat=1068, feet=(-0.5, 0.5), armL=(-0.45, 1.25), armR=(-0.45, 1.25), roll=-6)
    hero, J = figure('hero', 820, 1340, 7 * 92, hp, shade=((820, -5000), (820, -4000), 0.25)); JOINTS['s16'] = J
    KEEP['s16'] = [head_box(J, f), head_box(OJ, f)]
    return doc(stage(f, lit=ball(520, 905, 13), dark=hero + opp, floor=floor_spill(), door=False, neon_on=None) + low_shade(0.3))


INSERTS = ('s02', 's03', 's13')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
