"""story-put-up-earl (batch 3, arm A): scene id -> drawing (art-direction.md rev 5: every cue, ball and chalk cube takes its
size from the ball radius of its plane). Cast: the hero (captain, back views, grey sleeve), Earl (named: old, thin, stooped,
purple league shirt), Dez (named: tall, maroon shirt, his cue case), the two teams (extras). Places: the Runout
(wide, mid), its front at night (exterior), four inserts (Earl's bridge, the case on a moving box, the scoresheet, the 8 in
Earl's fingers)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS
from reels.story.art.props import cue, ball, chalk, ball_r
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_hasnt_played import case, exterior, EXT_NEON
from reels.story.art.parts_b3 import (who, head_box, mid_shade, near_rail, glass, low_shade, under_ui, floor_spill, house_light, back_view, extra,
                                      mid, wall_shadow, planted, neon_box, scoresheet, writing_hand, cue_case, moving_box, PURPLE, MIDF, R_INS)

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
EA = 'b3_earl'
BALLS = ball(705, 870, 13) + ball(640, 905, 13, eight=True)      # above the caption band's top (stage y 922)
SHEET = mix(CREAM, NIGHT, 0.56)                                  # a sheet in a wide, held under the band's ceiling


def wide(sid, dark, J, keep=(), lit=BALLS, behind_dark='', **kw):
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, WIDE), *keep, neon_box()]
    return doc(stage(WIDE, lit=lit, dark=dark, behind_dark=behind_dark, floor=floor_spill() + house_light(), door=False, stools=False, **kw) + low_shade(0.3, 1060, 1070))


def teams(sid, look, mood='watch', t=None):
    """the two teams in front of the table, backs to us, two each side; heads rolled toward stage x look. mood 'plead': the
    two nearest the hero leaning to him, flat hands out at chest height (no raised arms); 'stand': all on their feet heads
    up to the far end"""
    s = WIDE[2]; figs = []; props_ = ''
    left = [(130, 'extra_tall', 790), (250, 'extra_wide', 835)]; right = [(830, 'extra_avg', 805), (945, 'extra_tall', 765)]
    CROWDS[sid] = [(left, 1 / s, 0), (right, 1 / s, 0)]
    for i, (x, b, top) in enumerate(left + right):
        lft = i < 2; roll = max(-16, min(16, (look - x) / 22)) + sway(t, 3, 0.45, i * 1.7)
        pose = dict(facing='back', head=-6 if mood != 'stand' else 10, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
        if mood == 'plead' and i in (1, 2):
            d = 1 if lft else -1
            pose = dict(facing='tq', dir=d, lean=12, head=-2, shoulders=0.35, feet=(-0.35, 0.35), elbowL='down', elbowR='down',
                        **{'arm' + ('R' if lft else 'L'): (1.0 * d, 1.25)}, flat={'R' if lft else 'L': (0.62, 0.34)})
        f_ = extra(b, x + sway(t, 5, 0.3, i * 2.1), top, 98, pose); figs.append(f_)
        H_ = f_[1]['HR' if lft else 'HL']
        if i in (0, 3): props_ += case((H_[0] + 4, H_[1] + 150), (H_[0] + (16 if lft else -16), H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
    return crowd(figs) + props_


def captain(x=560, fy=1478, **kw):
    """the hero from behind, the scoresheet held out at his side (a dim Cream card)"""
    pose = dict(head=-10, shoulders=0.2, elbowR='down', armR=('at', x + 95, 1010), armL=(-0.02, 2.55)); pose.update(kw)
    hero, J = back_view('hero', x, fy, 100, **pose)
    H_ = J['HR']; sh = g(rect(H_[0] - 6, H_[1] - 70, H_[0] + 46, H_[1] + 4, SHEET, r=3), transform=f'rotate(8 {n(H_[0])} {n(H_[1])})')
    return hero + sh, J


def ease(t, a, b):
    """0 before a, 1 after b (seconds), smooth between: the timing of every moving scene (ANIM); t None = the still, already done"""
    if t is None: return 1.0
    k = max(0.0, min(1.0, (t - a) / (b - a))); return k * k * (3 - 2 * k)


def sway(t, amp, hz, ph=0.0): return 0.0 if t is None else amp * math.sin(2 * math.pi * hz * t + ph)


# ---------------------------------------------------------------- the Runout, wide (s02, s08, s16, s18)
def s02(t=None):
    """you're captain, two apiece: the two teams either side of the table, the hero at the near rail, the scoresheet in his hand.
    Moving: he looks to one team, then the other, and lifts the sheet to read it"""
    up = ease(t, 2.1, 2.7) if t is not None else 0.0
    look = -13 * (ease(t, 0.3, 0.7) - ease(t, 1.1, 1.6)) + 13 * (ease(t, 1.1, 1.6) - ease(t, 2.0, 2.5)) if t is not None else 0.0
    hero, J = captain(roll=look, head=-10 - 14 * up, armR=('at', 655 + 20 * up, 1010 - 125 * up))
    return wide('s02', teams('s02', 560, t=t) + hero, J)


def s08():
    """your whole team says Dez: s02 framing, the two nearest teammates leaning to the hero, flat hands out"""
    hero, J = captain(head=-4)
    return wide('s08', teams('s08', 560, 'plead') + hero, J)


def earl_far(x=655, pose=None, u=72, shake=(0.0, 0.0)):
    """Earl small at the head of the table (behind the far rail, lit by the lamp), cue upright"""
    p = dict(facing='front', head=-8, shoulders=0.15, feet=(-0.3, 0.3), elbowL='down', elbowR='down'); p.update(pose or {})
    h = BUILDS[CAST[EA]['build']]['heads'] * u; fy = 820 + 2.2 * u
    c, tip = planted(u, x + 0.5 * u + shake[0] * 0.5, fy, shake[0] / (4.4 * u)); tip = add(tip, shake); p.setdefault('armR', ('at', tip[0] - 2, tip[1] + 0.3 * u)); p.setdefault('armL', ('at', tip[0] - 6, tip[1] + 0.7 * u))
    fig, J = who(EA, x, fy, h, p, shade=mid_shade(rig(CAST[EA], x, fy, h, p), 1, op=0.3))
    return fig + c, J


def s16(t=None):
    """his hands shake, the bar stands: the crowd on its feet, backs to us, every head up toward Earl at the head of the table.
    Moving: his hands and the cue tremble, then the bar rises to its feet"""
    jit = (sway(t, 3.4, 7.1) + sway(t, 1.6, 11.3, 1.0), sway(t, 2.6, 8.7, 0.6))
    earl, EJ = earl_far(shake=jit)
    figs = []; s = WIDE[2]
    row = [(120, 'extra_wide', 800), (250, 'extra_tall', 760), (850, 'extra_avg', 790), (965, 'extra_wide', 830)]
    for i, (x, b, top) in enumerate(row):
        rise = ease(t, 1.15 + 0.12 * i, 1.65 + 0.12 * i)
        figs.append(extra(b, x, top + 150 * (1 - rise), 98, dict(facing='back', head=12 * rise, shoulders=0.3, roll=max(-14, min(14, (655 - x) / 22)), armL=(-0.02, 2.55), armR=(-0.02, 2.55))))
    CROWDS['s16'] = [(row[:2], 1 / s, 0), (row[2:], 1 / s, 0)]
    JOINTS['s16'] = EJ; KEEP['s16'] = [head_box(EJ, WIDE), neon_box()]
    return doc(stage(WIDE, lit=ball(705, 870, 13), behind=earl, dark=crowd(figs[:2]) + crowd(figs[2:]), floor=floor_spill() + house_light(), door=False, stools=False) + low_shade(0.3, 1060, 1070))


def s18():
    """that's the win: the team rushing in from both sides, one of them with both arms up; Earl still at the head of the
    table, cue upright"""
    earl, EJ = earl_far(615, pose=dict(head=4))
    s = WIDE[2]; figs = []
    row = [(200, 'extra_tall', 775), (330, 'extra_wide', 812), (815, 'extra_avg', 800), (935, 'extra_tall', 760)]
    for i, (x, b, t) in enumerate(row):
        d = 1 if x < 540 else -1
        pose = dict(facing='tq', dir=d, lean=16, head=4, shoulders=0.35, feet=(-0.45, 0.45), liftR=0.2 if d > 0 else 0, liftL=0.2 if d < 0 else 0,
                    armL=(-0.3, 2.3), armR=(0.3, 2.3))
        if i == 2: pose.update(up=True, armL=('at', x - 92, t - 128), armR=('at', x + 92, t - 140), elbowL=-1, elbowR=1)
        figs.append(extra(b, x, t, 98, pose))
    CROWDS['s18'] = [(row[:2], 1 / s, 0), (row[2:], 1 / s, 1)]
    JOINTS['s18'] = EJ; KEEP['s18'] = [head_box(EJ, WIDE), neon_box()]
    return doc(stage(WIDE, lit='', behind=earl, dark=crowd(figs[:2]) + crowd(figs[2:]), floor=floor_spill() + house_light(), door=False, stools=False) + low_shade(0.3, 1060, 1070))


# ---------------------------------------------------------------- mids: Dez (s03), Earl (s04, s12, s14, s20)
def s03(t=None):
    """Dez, your seven: tall, facing us, his league shirt in the 7 ball's maroon, his cue on his shoulder, his case at his feet.
    Moving: he stands with the cue planted, then swings it up onto his shoulder and lifts his chin"""
    u = 230.0; x = 620; b = 'b3_dez'; e = ease(t, 1.0, 1.75)
    pose = dict(facing='front', hip=0.2 + sway(t, 0.05, 0.35), head=-8 + 12 * e, roll=4 - 7 * e + sway(t, 1.5, 0.3), shoulders=0.12, feet=(-0.34, 0.36), elbowL='down', elbowR='down')
    h = BUILDS[CAST[b]['build']]['heads'] * u; J0 = rig(CAST[b], x, 0, h, dict(pose, hip=0.2, head=4)); y = 640 + 0.52 * u - J0['head'][1]
    r = ball_r(u=u); L = 38.5 * r; a = -0.03 + 0.3 * e      # the cue's lean from upright, rad
    foot = lerp((x + 0.95 * u, y), (x + 0.6 * u, y - 2.95 * u), e); v = (math.sin(a), -math.cos(a)); tip = add(foot, v, L); c = cue(foot, tip, r=r)
    pose.update(armR=('at', *add(foot, v, lerp((0.66 * L, 0), (0.3 * L, 0), e)[0])), armL=(-0.12, 2.5))
    fig, J = who(b, x, y, h, pose, shade=mid_shade(rig(CAST[b], x, y, h, pose), 1, op=0.35), over='R')
    hand_ = ''.join(f(SKIN) for k, f in J['arm']['R'] if k == 'skin')      # his fist closed over the cue
    cs = case((x - 1.3 * u, y + 10), (x - 1.2 * u, y - 4.0 * u), 0.42 * u, col=mix(INK, WOOD, 0.35))
    KEEP['s03'] = [head_box(J)]
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 240))) + cs + fig + c + hand_ + low_shade(0.62, 1040, 1060) + under_ui())


def stool(x, seat, floor, w=170):
    return (rect(x - w / 2, seat, x + w / 2, seat + 34, mix(WOOD, AMBER, 0.12), r=12) + rect(x - w / 2, seat + 26, x + w / 2, seat + 40, mix(WOOD, INK, 0.3), r=8) +
            poly([(x - 0.4 * w, seat + 40), (x - 0.3 * w, seat + 40), (x - 0.42 * w, floor), (x - 0.54 * w, floor)], mix(WOOD, INK, 0.35)) +
            poly([(x + 0.3 * w, seat + 40), (x + 0.4 * w, seat + 40), (x + 0.54 * w, floor), (x + 0.42 * w, floor)], mix(WOOD, INK, 0.35)) +
            rect(x - 0.48 * w, floor - 0.42 * (floor - seat), x + 0.48 * w, floor - 0.42 * (floor - seat) + 14, mix(WOOD, INK, 0.35)))


def earl_mid(sid, pose, seated=True, x=600, u=205.0, top=645, front=''):
    """Earl, mid: three-quarter to the camera (dir -1), on his stool (seated) or standing, the cue planted at his right"""
    p = dict(facing='front', head=-8, shoulders=0.28, lean=6, feet=(-0.36, 0.3), elbowL='down', elbowR='down'); p.update(pose)
    h = BUILDS[CAST[EA]['build']]['heads'] * u; floor = 1560
    if seated:
        p.setdefault('seat', top + 3.25 * u); p['feet'] = (-0.55, 0.5); y = floor
    else:
        J0 = rig(CAST[EA], x, 0, h, p); y = top + 0.52 * u - J0['head'][1]; floor = y
    c, tip = planted(u, x - 0.3 * u, floor, 0.0)
    sy = rig(CAST[EA], x, y, h, dict(p, armL=(0, 2.5), armR=(0, 2.5)))['SL'][1]      # hands stay under the shoulder line (rule 3)
    p.setdefault('armR', ('at', tip[0] - 4, max(tip[1] + 0.3 * u, sy + 1.15 * u))); p.setdefault('armL', ('at', tip[0] + 6, max(tip[1] + 0.75 * u, sy + 2.05 * u))); p.setdefault('reach', {'L': 0.8})   # the far arm drops near straight to the cue: no elbow out
    J0 = rig(CAST[EA], x, y, h, p)
    fig, J = who(EA, x, y, h, p, shade=mid_shade(J0, 1, op=0.38), over='LR'); KEEP[sid] = [head_box(J)]
    if sid == 's20':     # laughing: an open mouth under the thrown-back head
        hx, hy = J['head']
        fig += ell(hx, hy + 0.22 * u, 0.15 * u, 0.11 * u, mix(INK, RED, 0.3)) + rect(hx - 0.11 * u, hy + 0.12 * u, hx + 0.11 * u, hy + 0.16 * u, CREAM, r=4)
        fig += ''.join(path(f'M {n(hx + k * 0.2 * u - 0.08 * u)} {n(hy)} Q {n(hx + k * 0.2 * u)} {n(hy - 0.09 * u)} {n(hx + k * 0.2 * u + 0.08 * u)} {n(hy)}',
                            stroke=mix(INK, WOOD, 0.4), stroke_width=5, stroke_linecap='round') for k in (-1, 1))   # eyes squeezed shut, laughing
    st = stool(x, p['seat'] + 0.15 * u, floor, w=1.9 * u) if seated else ''
    return doc(mid(behind=unframe(MIDF, wall_shadow(J, 240))) + st + fig + c + front + low_shade(0.62, 1040, 1060) + under_ui())


def s04(t=None):
    """Earl: seventy-four, thin and stooped, purple league shirt, on a stool with his cue upright.
    Moving: he looks up as he's named, then holds up two fingers: a two (s07 keeps them up: he only needs two games)"""
    look, two = ease(t, 0.15, 0.7) , (ease(t, 2.3, 2.75) if t is not None else 0.0)
    x, u = 600, 205.0; hx, hy = 845, 838
    pose = dict(head=-8 - 30 * (1 - look) + sway(t, 1.2, 0.4), shoulders=0.28 + sway(t, 0.02, 0.3), roll=sway(t, 1.5, 0.23))
    extra_ = ''
    if two > 0:
        pose.update(up=True, armR=('at', *lerp((640, 1180), (hx, hy), two)), elbowR='down', over_cue=False)
        H_ = lerp((640, 1180), (hx, hy), two)
        extra_ = ''.join(cap(H_, add(H_, (d * 26 * two, -74 * two)), 25, mix(SKIN, GREY, 0.12)) for d in (-1, 1)) + ell(H_[0], H_[1] + 4, 33, 35, mix(SKIN, GREY, 0.12))
    pose.pop('over_cue', None)
    return earl_mid('s04', pose, front=extra_)


def s12():
    """their seven runs out: Earl on his stool, still, head down, cue upright"""
    return earl_mid('s12', dict(head=-45, shoulders=0.45))


def s14():
    """game, Earl: standing now, both hands on the cue"""
    return earl_mid('s14', dict(head=-2, lean=2, shoulders=0.15), seated=False, top=645)


def s20():
    """the best shot he ever made: Earl standing, head thrown back, laughing, the cue loose in one hand"""
    return earl_mid('s20', dict(head=-4, roll=-10, lean=-8, shoulders=0.3, armR=('at', 690, 1330)), seated=False, top=650)


# ---------------------------------------------------------------- the street (s10)
def s10():
    """Dez goes outside to smoke: the Runout from the street in the rain, door shut; Dez under the neon, back
    to the door, his cue case at his feet, a Cream cigarette dot at his hand"""
    u = 120.0; x = 735; b = 'b3_dez'   # clear of the HUD plate
    pose = dict(facing='front', head=-10, shoulders=0.2, feet=(-0.32, 0.32), elbowR='down', armR=('at', x + 0.3 * u, 760), armL=(-0.05, 2.5))
    h = BUILDS[CAST[b]['build']]['heads'] * u; fy = 1356
    fig, J = who(b, x, fy, h, pose, shade=mid_shade(rig(CAST[b], x, fy, h, pose), 1, op=0.5))
    H_ = J['HR']; cig = cap((H_[0] + 4, H_[1] - 6), (H_[0] + 26, H_[1] - 12), 4, CREAM) + ell(H_[0] + 28, H_[1] - 12, 6, 6, mix(CREAM, AMBER, 0.6))
    cs = case((x + 1.05 * u, fy), (x + 0.95 * u, fy - 4.1 * u), 0.42 * u, col=mix(INK, WOOD, 0.5))
    KEEP['s10'] = [EXT_NEON]
    spill = poly([(280, 1376), (520, 1376), (700, 1720), (100, 1720)], AMBER, opacity=0.2) + poly([(600, 1376), (940, 1376), (1080, 1720), (640, 1720)], RED, opacity=0.13)      # the window and the neon on the wet street
    return doc(exterior(figs=cs + fig + cig, door_open=False) + spill + under_ui(1560, 0.5))


# ---------------------------------------------------------------- inserts (s05, s06, s09, s21)
def bar_plate(pool=(540, 800, 500, 260)):
    """the bar top under its lamp (lit above the caption band), the bar's front edge at y 1300, the dark below"""
    base, dark = plate('wood', pool=pool)
    edge = rect(-10, 1300, W + 10, 1346, WOOD) + rect(-10, 1300, W + 10, 1306, mix(WOOD, AMBER, 0.45)) + rect(-10, 1346, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return base, dark, edge


OLD = mix(SKIN, GREY, 0.22)        # Earl's skin, an old hand


def s05(t=None):
    """breaks like a truck: Earl's bridge hand (purple cuff), the cue through the V, the cue ball past the tip.
    Moving: three slow practice strokes, then on "truck" the cue slams through and the ball is gone"""
    base, dark = plate('felt', pool=(640, 620, 460, 330))
    s = 320; r = ball_r(hand=s); rot = -38; v = (math.cos(math.radians(rot)), math.sin(math.radians(rot))); hit = 3.62
    back = 0.0 if t is None else 75 * (1 - math.cos(2 * math.pi * t / 0.95)) if t < 2.85 else 210 * ease(t, 2.85, 3.5) * (1 - ease(t, hit - 0.1, hit)) - 150 * ease(t, hit - 0.02, hit + 0.12)
    w = (330, 1000); tip0 = to_world(*w, s, rot, False, (2.05, -0.42)); tip = add(tip0, v, -back); b = add(tip0, v, 0.7 * r + r)
    if t is not None and t > hit: b = add(b, v, 5200 * (t - hit))
    c = cue(add(tip, v, -38.5 * r * 0.6), tip, r=r, fore=0.6)
    speed = ''.join(cap(add(add(b, v, -1.4 * r), (-v[1], v[0]), k * 0.6 * r), add(add(b, v, -1.4 * r - 260), (-v[1], v[0]), k * 0.6 * r), 9, CREAM, opacity=0.35) for k in (-1, 0, 1)) if t is not None and t > hit else ''
    br = lambda layer: hand('bridge', *w, s, rot=rot, cuff=2.6, sleeve=PURPLE, skin=OLD, layer=layer)
    knuckles = ''.join(ell(*to_world(*w, s, rot, False, p), 0.09 * s, 0.07 * s, mix(OLD, WOOD, 0.3)) for p in ((0.86, -0.3), (0.88, -0.08), (0.86, 0.14)))
    return doc(base + speed + ball(*b, r) + br('back') + knuckles + c + br('front') + dark + near_rail(1310, 200) + chalk(840, 1450, r=R_INS))


def s06():
    """Friday he moves to Phoenix: his cue case lying on a taped moving box"""
    base, dark, edge = bar_plate((540, 820, 500, 250))
    bx = moving_box(540, 1060, 640, 330)
    cs = cue_case(290, 950, 684, 84, rot=-4)
    return doc(base + bx + cs + dark + edge)


def s09():
    """you write down Earl: the scoresheet, a grey-sleeved hand with a pencil drawing one scribble on the last row"""
    base, dark, edge = bar_plate((540, 850, 500, 270))
    sh = scoresheet(230, 622, 820, 1030, rows=6, names=[(0, 300, 1), (1, 260, 3), (2, 320, 4), (3, 240, 6), (5, 120, 2)], rot=-4)
    return doc(base + sh + writing_hand((380, 996), GREY) + dark + edge + chalk(820, 1440, r=R_INS))


def s21():
    """would you have put up Earl: his fingers (purple cuff) holding the 8 over the corner pocket"""
    base, dark = plate('felt', pool=(600, 600, 470, 260))
    s = 300; r = ball_r(hand=s); bc = (600, 565)   # above the question card, below the HUD plate
    pocket = ell(bc[0] + 0.3 * r, bc[1] - 0.2 * r, 1.7 * r, 1.5 * r, INK) + ell(bc[0] + 0.3 * r, bc[1] - 0.2 * r, 1.7 * r, 1.5 * r, 'none', stroke=mix(WOOD, AMBER, 0.3), stroke_width=12)    # the pocket under the ball, seen from above
    wv = sub((bc[0] + 0.2 * r, bc[1] - 0.6 * r), to_world(0, 0, s, -110, False, (1.25, 0)))
    fing = lambda layer: hand('pinch', *wv, s, rot=-110, sleeve=PURPLE, cuff=5.0, skin=OLD, layer=layer)
    return doc(base + near_rail(1310, 200) + pocket + fing('back') + ball(*bc, r, eight=True) + fing('front') + dark + low_shade(0.35, 1050, 1056))


ANIM = {'s02': 4.2, 's03': 4.4, 's04': 7.0, 's05': 4.5, 's16': 2.7}      # the longest holds, drawn as clips: scene id -> seconds (art/anim.py)
INSERTS = ('s05', 's06', 's09', 's21')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
