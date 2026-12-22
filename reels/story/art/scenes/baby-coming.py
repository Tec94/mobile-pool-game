"""story-baby-coming (batch 3, arm A): scene id -> drawing (art-direction.md rev 5: every cue and chalk cube takes its size
from the ball radius of its plane). Cast: the hero (back views, grey sleeve), the Wife (named: green team jacket), the two
teams and the captains (extras, Ink and rim). Places: the Runout (wide, the wide moved to the door, mid), the hospital room
(elsewhere), and four inserts (the jacket on the bar, the phone on the rail, the cue handed over, the car seat on the bar)."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, frame, WIDE, MID, BULB
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS
from reels.story.art.props import cue, ball, chalk, ball_r, CUE_LEN
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_hasnt_played import case
from reels.story.art.parts_b3 import (who, placed, head_box, mid_shade, near_rail, glass, low_shade, under_ui, floor_spill, house_light, down_on_shot, wide_shooter, door_light, back_view, extra,
                                      mid, wall_shadow, planted, neon_box, doorway, phone, phone_flat, car_seat, hospital, bassinet,
                                      GREEN, MIDF, LEAVE, R_INS, HAND_S)

JOINTS, CROWDS, KEEP = {}, {}, {}   # read by the art checks: hero joints, crowd rows (rule 10.2), boxes kept 60 px inside (rule 10)
WF = 'b3_wife'


# ---------------------------------------------------------------- the Runout, league final (s02, s07, s09)
def teams(sid, look, mood='watch'):
    """the two teams in front of the table, backs to us, two each side, heads rolled toward stage x look; cue cases and a
    pint. mood 'send': the far-right figure (their captain) turned to the door, a flat hand out toward it (rule 10.2: the one
    raised arm)"""
    s = WIDE[2]; figs = []; props_ = ''
    left = [(130, 'extra_tall', 790), (250, 'extra_wide', 835)]; right = [(820, 'extra_avg', 805), (935, 'extra_tall', 765)]
    if mood == 'send': right = [(985, 'extra_avg', 805), (850, 'extra_tall', 765)]   # their captain inside the frame, his hand out over the felt
    CROWDS[sid] = [(left, 1 / s, 0), (right, 1 / s, 1 if mood == 'send' else 0)]
    for i, (x, b, t) in enumerate(left + right):
        lft = i < 2; roll = max(-16, min(16, (look - x) / 22))
        pose = dict(facing='back', head=-6, shoulders=0.25, roll=roll, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
        if mood == 'send' and i == 3:
            pose = dict(facing='tq', dir=-1, head=4, lean=8, shoulders=0.3, feet=(-0.35, 0.35), armR=(-0.02, 2.5), up=True,
                        armL=('at', 690, 900), elbowL='down', flat={'L': (0.62, 0.34)})
        f_ = extra(b, x, t, 98, pose); figs.append(f_)
        H_ = f_[1]['HR' if lft else 'HL']
        if i in (0, 2): props_ += case((H_[0] + 4, H_[1] + 150), (H_[0] + (16 if lft else -16), H_[1] - 170), 24, col=mix(INK, WOOD, 0.3))
        if i == 1: props_ += glass(H_[0] + 6, H_[1] + 22, r=ball_r(u=98))
    return crowd(figs) + props_


def runout(sid, fig, J, extra_=''):
    JOINTS[sid] = J; KEEP[sid] = [head_box(J, WIDE), neon_box()]
    balls = ball(705, 880, 13) + ball(735, 980, 13, eight=True) if sid != 's02' else ball(302, 866, 13) + ball(420, 840, 13, eight=True)      # s02: the balls in front of his cue
    return doc(stage(WIDE, lit=balls, dark=extra_ + fig, floor=floor_spill() + house_light(), door=False, stools=False) + low_shade(0.3, 1060, 1070))


def s02():
    """league final: the two teams either side of the table, every head on the hero, down on the shot, from behind"""
    hero, J = wide_shooter('hero')
    return runout('s02', hero, J, teams('s02', 560))


def phone_up(**kw):
    """the hero upright, a step nearer than the shot, half turned: his phone held up in front of his chest, its lit screen clear of
    his body (above the caption band)"""
    pose = dict(facing='tq', dir=1, head=-20, shoulders=0.25, feet=(-0.34, 0.34), armL=(-0.02, 2.5), elbowR='down', armR=('at', 690, 892)); pose.update(kw)
    hero, J = back_view('hero', 540, 1530, 116, sh=0.5, **pose)
    glow = ell(690, 850, 120, 110, CREAM, opacity=0.12) + ell(690, 850, 74, 74, CREAM, opacity=0.2)
    return glow + hero + phone(J, 'R', glow=False), J


def s07():
    """"It's time.": the hero upright off the shot, reading the phone in his hand, the screen lit; every head turned to him"""
    hero, J = phone_up()
    return runout('s07', hero, J, teams('s07', 560))


def s09():
    """"Go.": their captain at the far right turns to the door, a flat hand out toward it; the hero upright, phone in hand"""
    pose = dict(head=-6, roll=10, shoulders=0.2, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    hero, J = back_view('hero', 560, 1478, 100, **pose)
    return runout('s09', hero, J, teams('s09', 940, mood='send'))


# ---------------------------------------------------------------- the door (s11, s17)
def s11():
    """you run: the front door open on the rain, the hero flat out toward it in profile, leaning into the stride, one foot in the
    doorway and the other kicked up behind; the table lit and abandoned, his team turned to the door"""
    f = LEAVE; s = f[2]; deco, fl = doorway()
    u = 104; x, fy = 332, 1440; hip = fy - 4.4 * u      # hip a little low: both knees bent in the stride
    pose = dict(facing='side', dir=-1, lean=24, head=6, shoulders=0.1, seat=hip, feet=(1.75, -1.7), liftR=1.75, knee=1,
                armR=(1.55, 0.35), elbowR='down', armL=(-1.0, 1.35), elbowL=-1)
    hero, J = back_view('hero', x, fy, u, sh=0.12, **pose)
    JOINTS['s11'] = J; KEEP['s11'] = [head_box(J, f)]
    wind = ''.join(cap((x + 150 + a, y), (x + 150 + a + l, y), 5, mix(GREY, CREAM, 0.3), opacity=0.5) for a, y, l in ((0, 850, 150), (40, 905, 110), (70, 1150, 150), (50, 1240, 100)))    # the air he leaves behind
    figs = [extra('extra_wide', 620, 800, 98, dict(facing='back', head=-6, roll=-16, armL=(-0.02, 2.55), armR=(-0.02, 2.55))),
            extra('extra_tall', 745, 755, 98, dict(facing='back', head=-4, roll=-14, armL=(-0.02, 2.55), armR=(-0.02, 2.55)))]
    CROWDS['s11'] = [([(620, 'extra_wide', 800), (745, 'extra_tall', 755)], 1 / s, 0)]
    r = ball_r(u=98); H_ = figs[1][1]['HR']; c = cue((H_[0] + 4, H_[1] + 250), (H_[0] + 4, H_[1] + 250 - 38.5 * r), r=r)   # his cue, in his captain's fist
    return doc(stage(f, lit=ball(705, 880, 13) + ball(735, 980, 13, eight=True), dark=wind + crowd(figs) + g(c, opacity=0.45) + hero, floor=floor_spill() + house_light() + unframe(f, door_light() + fl), door=True, neon_on=None,
                     deco=unframe(f, deco), stools=False) + low_shade(0.3, 1060, 1070))


def s17():
    """a month later, the afternoon: the door open on daylight, the Wife in the doorway carrying the car seat in by its
    handle; chairs down, the table under its lamp"""
    f = LEAVE; s = f[2]; deco, fl = doorway(rain=False, lit=True)
    u = 86.0; pose = dict(facing='tq', dir=1, head=-8, lean=4, shoulders=0.25, feet=(-0.4, 0.3), armL=(-0.05, 2.4), elbowR='down')
    h = BUILDS[CAST[WF]['build']]['heads'] * u; x, y = 104, 1352
    J0 = rig(CAST[WF], x, y, h, pose); hd = (J0['SR'][0] + 0.75 * u, J0['SR'][1] + 2.1 * u); pose['armR'] = ('at', *hd)
    J0 = rig(CAST[WF], x, y, h, pose)
    wife, J = who(WF, x, y, h, pose, shade=((x - 1000, J0['neck'][1] - 300), J0['neck'], 0.3), over='R')
    KEEP['s17'] = [head_box(J, f)]
    cs = 170.0; seat = car_seat(J['HR'][0] + 4, J['HR'][1] + 0.76 * cs, cs)
    sun = poly([(14, 1340), (156, 1340), (420, 1640), (60, 1640)], mix(NIGHT, AMBER, 0.22))
    return doc(stage(f, lit=ball(705, 880, 13), dark=wife + seat, floor=floor_spill() + house_light() + unframe(f, sun + fl), door=True, neon_on=None, deco=unframe(f, deco), stools=True) + low_shade(0.3, 1060, 1070))


# ---------------------------------------------------------------- the Wife at the table (s04)
def s04():
    """your wife is the team's best shooter: side-on, down on the shot, chin over the cue"""
    out, J = down_on_shot(WF); KEEP['s04'] = [head_box(J)]
    return out


# ---------------------------------------------------------------- inserts
def bar_plate(pool=(540, 800, 500, 270)):
    """the bar top under its lamp (lit y 530-1070, above the caption band), the bar's front edge at y 1300, the dark below"""
    base, dark = plate('wood', pool=pool)
    edge = rect(-10, 1300, W + 10, 1346, WOOD) + rect(-10, 1300, W + 10, 1306, mix(WOOD, AMBER, 0.45)) + rect(-10, 1346, W + 10, H + 10, mix(WOOD, NIGHT, 0.7))
    return base, dark, edge


def s05():
    """tonight she's home, nine months pregnant: the Wife side-on by her living room lamp, a hand on her big belly, night in the
    window behind her, an armchair at the side"""
    wall_ = mix(WOOD, DENIM, 0.35)
    room_ = rect(-10, -10, W + 10, 1340, wall_) + rect(-10, 1340, W + 10, H + 10, mix(WOOD, NIGHT, 0.35)) + rect(-10, 1326, W + 10, 1344, mix(wall_, CREAM, 0.2))
    win = rect(132, 520, 428, 900, mix(CREAM, WOOD, 0.45)) + rect(150, 538, 410, 882, mix(DENIM, CHALK, 0.35)) + rect(274, 538, 286, 882, mix(CREAM, WOOD, 0.45)) + rect(150, 704, 410, 716, mix(CREAM, WOOD, 0.45))
    win += ''.join(ell(x, y, 5, 5, CREAM) for x, y in ((190, 590), (236, 650), (330, 585), (376, 640))) + rpoly([(96, 500), (464, 500), (470, 520), (90, 520)], 4, mix(AMBER, WOOD, 0.4))
    chair = rpoly([(-40, 1080), (150, 1080), (170, 1400), (-40, 1400)], 26, mix(FELT, WOOD, 0.3)) + rpoly([(100, 1220), (300, 1220), (306, 1420), (100, 1420)], 26, mix(FELT, WOOD, 0.15))
    lx = 960; lamp = rect(lx - 7, 600, lx + 7, 1470, mix(WOOD, AMBER, 0.3)) + ell(lx, 1476, 80, 14, mix(WOOD, INK, 0.3)) + poly([(lx - 60, 470), (lx + 60, 470), (lx + 112, 620), (lx - 112, 620)], mix(AMBER, CREAM, 0.45))
    lt = light([(lx - 112, 620), (lx + 112, 620), (1500, 1480), (240, 1480)], (680, 1440, 420, 60), cut=[[(lx - 60, 470), (lx + 60, 470), (lx + 112, 620), (lx - 112, 620)]])
    lt += ell(lx, 600, 520, 520, mix(AMBER, CREAM, 0.2), opacity=0.1) + ell(lx, 600, 300, 300, mix(AMBER, CREAM, 0.2), opacity=0.1)
    u = 142.0; x, y = 600, 1500; h = BUILDS[CAST[WF]['build']]['heads'] * u
    pose = dict(facing='side', dir=1, lean=-5, head=-16, shoulders=0.05, feet=(-0.3, 0.3))
    J0 = rig(CAST[WF], x, y, h, pose); b = (J0['hip'][0] + 0.7 * u, J0['hip'][1] - 0.62 * u)      # the belly, out in front
    pose.update(armR=('at', b[0] + 0.3 * u, b[1] - 0.12 * u), elbowR='down', armL=('at', b[0] + 0.3 * u, b[1] + 0.55 * u), elbowL='down')
    J0 = rig(CAST[WF], x, y, h, pose); wife, J = who(WF, x, y, h, pose); KEEP['s05'] = [head_box(J)]
    belly = ell(*b, 0.8 * u, 0.86 * u, GREEN)
    near = ''.join(f(mix(GREEN, INK, 0.28) if k.startswith('top') else SKIN) for k, f in J['arm'][J['near']])
    fold = path(f'M{n(b[0] - 0.55 * u)},{n(b[1] + 0.62 * u)} Q{n(b[0] + 0.1 * u)},{n(b[1] + 1.0 * u)} {n(b[0] + 0.66 * u)},{n(b[1] + 0.5 * u)}', stroke=mix(GREEN, INK, 0.3), stroke_width=9, stroke_linecap='round')
    return doc(room_ + win + chair + lamp + lt + wife + belly + fold + near + low_shade(0.35, 1060, 1066) + under_ui(1560, 0.4))


def s06():
    """"It's time.": your phone face up on the rail, big and alone in the light, a message just in on its lit screen, the felt above"""
    base, dark = plate('wood', pool=(540, 790, 420, 400))
    felt = rect(-10, -10, W + 10, 300, FELT_D) + rect(-10, 300, W + 10, 312, mix(WOOD, AMBER, 0.45))
    x, y, w = 540, 792, 268; h = 2.05 * w
    glow = ell(x, y, 330, 400, CREAM, opacity=0.1) + ell(x, y, 250, 330, CREAM, opacity=0.12)
    msg = rect(x - 96, y - 150, x + 96, y - 40, mix(CHALK, CREAM, 0.1), r=26) + poly([(x - 70, y - 50), (x - 30, y - 44), (x - 84, y - 12)], mix(CHALK, CREAM, 0.1))      # the message: a bubble, two lines, no lettering
    msg += rect(x - 70, y - 122, x + 70, y - 108, CREAM, r=7) + rect(x - 70, y - 88, x + 30, y - 74, CREAM, r=7)
    buzz = ''.join(path(f'M{n(x + d * (w / 2 + 34 + k * 34))},{n(y - 70 - k * 26)} Q{n(x + d * (w / 2 + 62 + k * 44))},{n(y)} {n(x + d * (w / 2 + 34 + k * 34))},{n(y + 70 + k * 26)}', stroke=mix(AMBER, CREAM, 0.4), stroke_width=9, stroke_linecap='round')
                   for d in (-1, 1) for k in (0, 1))      # it buzzes
    return doc(base + felt + dark + glow + buzz + phone_flat(x, y, w) + msg + near_rail(1310, 200) + low_shade(0.25, 1090, 1096))


HS = 260.0; RH = ball_r(hand=HS)      # the cue handover: hand 260 px, its plane's ball radius 68


def grip_at(x, rot, sleeve, y=820, flip=False, k=1.08, cuff=2.6, **kw):
    """an insert hand whose grip holds the level cue at frame x"""
    w = sub((x, y), to_world(0, 0, HS, rot, flip, (k, 0)))
    return lambda layer='all': hand('grip', *w, HS, rot=rot, flip=flip, sleeve=sleeve, cuff=cuff, layer=layer, **kw)


def s10():
    """you hand your captain your cue: the cue level over the rail, passing from a grey sleeve (left) to an Ink hand (right)"""
    base, dark = plate('felt', pool=(540, 830, 480, 220))
    L = CUE_LEN * RH; c = cue((540 + 0.34 * L, 820), (540 - 0.66 * L, 820), r=RH)
    you = grip_at(300, -78, GREY, cuff=4.6)      # sleeves run off the frame over the rail: arms, not blobs
    ink = mix(INK, GREY, 0.14)
    def him(layer):
        return grip_at(790, -102, INK, flip=True, cuff=4.6, skin=ink, rim=(-5, -5))(layer).replace(mix(SKIN, WOOD, 0.3), INK).replace(mix(ink, INK, 0.22), INK)
    return doc(base + dark + near_rail(1310, 200) + you('back') + him('back') + c + you('front') + him('front') + low_shade(0.5, 1050, 1060))


def s20():
    """"We'd have won," she says: the car seat on the bar, the Cream blanket, one small hand; a chalk cube on the bar wood below"""
    base, dark, edge = bar_plate((540, 760, 520, 300))
    seat = car_seat(560, 1050, 640, hand_=True)
    sh = ell(580, 1058, 340, 26, INK, opacity=0.5)
    ck = ell(800, 1462, 52, 14, INK, opacity=0.5) + chalk(790, 1430, r=R_INS)
    return doc(base + sh + seat + dark + edge + ck)


# ---------------------------------------------------------------- the hospital room (s13, s14, s16)
def room(sid, wife_pose=None, cot=False):
    rm, bed, side, lt, pole = hospital()
    hero, J = back_view('hero', 250, 1500, 120, sh=0.55, head=-6, roll=10, armL=(-0.02, 2.55), armR=(-0.02, 2.55))
    JOINTS[sid] = J; KEEP[sid] = [head_box(J)]
    w_ = ''
    if wife_pose is not None:
        u = 110.0; base = dict(facing='tq', dir=-1, head=-2, shoulders=0.2, seat=1030, feet=(-0.4, -0.3), armR=(0.2, 1.4), elbowR='down')
        base.update(wife_pose(u)); x = 860; h = BUILDS[CAST[WF]['build']]['heads'] * u
        if base.pop('say', False):
            from reels.story.art.figure import says
            base = says(WF, x, 1060, h, base)
        if callable(base.get('armL')): f_ = base.pop('armL'); base['armL'] = f_(rig(CAST[WF], x, 1060, h, base))
        J0 = rig(CAST[WF], x, 1060, h, base)
        wife, WJ = who(WF, x, 1060, h, base, shade=mid_shade(J0, 1, op=0.35))
        KEEP[sid].append(head_box(WJ))
        blanket = path('M440,1050 Q480,960 700,975 Q900,960 1000,1010 L1040,1110 L440,1110 Z', mix(CREAM, GREY, 0.5))
        pillow = rect(930, 900, 1060, 1050, mix(CREAM, GREY, 0.3), r=30)
        w_ = pillow + wife + blanket
    cot = bassinet(590, 950, 250) if cot else ''
    return doc(rm + pole + bed + w_ + side + cot + lt + hero + low_shade(0.42, 1060, 1070) + under_ui(1560, 0.4))


def s13():
    """at two in the morning your daughter is born: the room at night, the Wife sitting up in bed, head bowed to the bundle in
    its bassinet by the bed; the hero standing, from behind"""
    return room('s13', lambda u: dict(head=24, elbowL='down', armL=('at', 690, 925)), cot=True)


def s14():
    """her first words: the Wife sitting up in bed, her jacket over the rail, head turned to him, an open hand by her chin"""
    return room('s14', lambda u: dict(say=True), cot=True)


def s16():
    """"It was one shot.": the Wife sitting up, staring at him, a hand to her forehead"""
    def pose(u):
        return dict(head=-10, up=True, elbowL='down', armL=lambda J: ('at', J['head'][0] - 0.34 * u, J['head'][1] - 0.2 * u))
    return room('s16', pose, cot=True)


INSERTS = ('s06', 's10', 's20')
SCENES = {k: v for k, v in sorted(globals().items()) if len(k) == 3 and k[0] == 's' and k[1:].isdigit() and callable(v)}
