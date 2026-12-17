"""story-the-machine: scene id -> drawing (art-direction.md, rev 4). The machine, the memory duotone and the reel's cast
configs live in parts_the_machine."""
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, BULB, wall
from reels.story.art.figure import figure, crowd, rig, CAST, LEGS, BUILDS
from reels.story.art.props import cue, ball, chalk, pint, neon
from reels.story.art.insert import hand, plate, to_world
from reels.story.art.parts_the_machine import machine, lens, memory_filter, suspenders, CX, FLOOR, LENS_Y, LENS_R, PED, TRIM

# the machine's corner, a mid from the same stage: the machine at the left with its lens below the HUD plate's two counters
# (y 284-620) through the move, the lamp right of the HUD box, the caption band on the near rail and table body
CORNER = (150, 265, 1.6)
BULB_C = to_frame(CORNER, BULB)
JOINTS = {}  # scene id -> the hero's joints (rule 10.4 checks)
CROWDS = {}  # no crowd in this reel; rule 10.2 runs on whatever lands here
KEEP = {}    # scene id -> frame boxes (named heads, the lens, lettering) that stay 60 px inside through the camera move
NEON_BOX = (*to_frame(WIDE, neon.__defaults__[:2]), *to_frame(WIDE, neon.__defaults__[2:4]))


def head_box(f, J):
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def lens_box(f):
    r = LENS_R * 1.32; a, b = to_frame(f, (CX - r, LENS_Y - r)), to_frame(f, (CX + r, LENS_Y + r)); return (*a, *b)


def placed(name, x, top, u, pose):
    """height and feet y that put the head's top on y top (head unit u)"""
    cfg = CAST[name]; h = BUILDS[cfg['build']]['heads'] * u
    J = rig(cfg, x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


def mem(body, defs=''):
    """a memory scene: everything drawn in Amber and Ink only (art-direction.md 2)"""
    return doc(g(body, filter='url(#mem)'), defs=memory_filter() + defs)


def shade_of(J, k=1000):
    """the lit subject's one shade shape: the half away from a lamp above and to the right"""
    m = lerp(J['hip'], J['neck'], 0.5); return ((m[0] + k, m[1] - 1.2 * k), m)


def amber(fig, J, dim=0.0):
    """the builder lit in memory: a flat Amber figure with Ink suspenders, drawn above the shade layer (Ink on Ink is lost at phone size)"""
    return fig.replace(INK, mix(AMBER, INK, dim)) + suspenders(J, INK)


def corner(pose='fold', lens_on=True, lit='', behind_dark='', dark='', **kw):
    """the corner mid: the machine lit behind the far rail (its arm over the table), the rest of the stage as the mid"""
    cab, arm = machine(lens_on, pose, s=CORNER[2])
    return stage(CORNER, lit=lit, behind_dark=cab + behind_dark, dark=arm + dark, door=False, chalkboard=False, **kw)


# ---------------------------------------------------------------- the corner: s01, s04, s07, s16
def s01():
    """mid, the hook: the machine in its corner, lens lit, its cue arm drawn back mid-stroke at the cue ball; a beaten
    challenger in front of the table at the right, head dropped, arms hanging, a pint in his hand (Ink with rim)"""
    u = 132.0; pose = dict(facing='tq', dir=-1, head=-55, shoulders=0.0, armL=(-0.05, 2.55), armR=(0.1, 2.55), feet=(-0.3, 0.3))
    h, y = placed('extra_avg', 965, 990, u, pose)     # right of the stroke: the cue tip and the cue ball stay clear of his head
    ex = figure('extra_avg', 965, y, h, pose, lit=False, bulb=BULB_C, rim=4)
    H = ex[1]['HR'] if ex[1]['HR'][0] > ex[1]['HL'][0] else ex[1]['HL']
    KEEP['s01'] = [lens_box(CORNER)]
    return doc(corner('stroke', lit=ball(642, 901, 15)) + crowd([ex], clip='calm') + pint(H[0] + 6, H[1] + 70, 120) +
               ell(H[0], H[1] + 10, 0.13 * u, 0.24 * u, INK))


def ponytail(x, top, u, pose):
    """Ponytail (the library's cast: leather vest, bare arms, the ponytail head), lit, his far half in his own shade"""
    h, y = placed('ponytail', x, top, u, pose); J0 = rig(CAST['ponytail'], x, y, h, pose)
    return figure('ponytail', x, y, h, pose, shade=shade_of(J0), over='L')


def s04():
    """mid: Ponytail, the town hustler, cocky in front of the table, weight on one hip, leaning on his planted cue, head
    back; the machine at the left, lens lit, its arm folded with the cue upright: waiting"""
    u = 200.0; x = 790; tip = (1010, 560); cd = polar(6, 1)
    pose = dict(facing='tq', dir=-1, hip=0.5, head=18, shoulders=0.15, feet=(-0.35, 0.35), elbowR=1, elbowL=1)
    h, y = placed('ponytail', x, 610, u, pose)
    J0 = rig(CAST['ponytail'], x, y, h, pose)
    # the near arm on the cue above the band; the far hand on his hip, in his own shade (rule 9: the band stays dark)
    pose.update(armL=('at', *add(tip, cd, 200 / cd[1])), armR=('at', J0['hip'][0] + 0.7 * u, J0['hip'][1] + 0.05 * u))
    pt, J = ponytail(x, 610, u, pose)
    c = cue(add(tip, cd, 1500), tip, w=14)
    KEEP['s04'] = [lens_box(CORNER), head_box(None, J)]
    return doc(corner('fold', lit=ball(560, 905, 15)) + c + pt)


def s07():
    """OTS: your back, large in the foreground, head dropped, leaning on your cue; beyond the table the machine, lens lit,
    its cue arm resting on the far rail"""
    u = 280.0; x = 540
    pose = dict(facing='back', head=-40, shoulders=-0.1, feet=(-0.3, 0.3), elbowL='down')
    h, y = placed('hero', x, 880, u, pose)
    J0 = rig(CAST['hero'], x, y, h, pose); pose['armL'] = ('at', J0['SL'][0] - 0.7 * u, J0['SL'][1] + 1.1 * u)
    nk = J0['neck']
    hero, J = figure('hero', x, y, h, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6)); JOINTS['s07'] = J
    H = J['HL']; c = cue((H[0] + 8, 2100), (H[0] + 8, 600), w=20)       # upright, the tip above his shoulder
    hand_ = ell(H[0] + 8, H[1], 0.2 * u, 0.26 * u, SKIN)                 # the mitten round the shaft
    back = poly([(-60, 1330), (1140, 1450), (1140, 1940), (-60, 1940)], INK, opacity=0.45)   # rule 6: breaks the back below the band
    KEEP['s07'] = [lens_box(CORNER), head_box(None, J)]
    return doc(corner('rest', lit=ball(560, 905, 15)) + hero + c + hand_ + back)


def s16():
    """OTS, on the shot: your back hunched over the near rail, the cue level in the bridge at the cue ball; across the
    table the machine's arm folded up against its box, lens lit, waiting (the on-the-eight s01 build, from the rig)"""
    dy = 0; CB, u = (690, 903 + dy), 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035 + dy))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy2 = 250 - J0['head'][0], 940 + dy - J0['head'][1]
    nk = add(J0['neck'], (dx, dy2))
    hero, J = figure('hero', dx, dy2, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6)); JOINTS['s16'] = J
    back = poly([(-60, 1330), (1140, 1530), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    tip, cdir = (646, 927 + dy), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82
    w = sub((584, 962 + dy), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))
    mid = mix(GREY, INK, 0.35)
    bridge_l = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=mid, layer=layer), clip_path='url(#abv)')
    fore = cap(add(J['SL'], (40, -30)), w, 72, mid)
    cb = cue(add(tip, cdir, 1300), tip, w=20); c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    KEEP['s16'] = [lens_box(CORNER), head_box(None, J)]
    top = 960 + (BAND[0] - 960) / 1.1 - 2     # the pan holds 1.1: layout y 1069 lands on the band's top
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    return doc(corner('fold') + ball(*CB, 50) + hero + back + fore + bridge_l('back') + c + bridge_l('front'), defs=defs)


# ---------------------------------------------------------------- the close on the lens: s13, s25, s24
LC, LR = (720, 830), 215      # the lens in the close: 40% of the frame wide, its glow under the HUD plate's corner only


def face(on=True, rim=True):
    """the machine's face panel on a plain Night wall: the cabinet edge, the top cap, four screws, the lens (no vents: beside
    the HUD's 9,999 they read as a glitch)"""
    out = rect(0, 0, W, H, NIGHT) + rect(330, 300, 1200, 1500, WOOD, r=8) + rect(316, 286, 1200, 352, TRIM, r=8)
    out += ''.join(ell(x, y, 13, 13, TRIM) for x, y in ((380, 400), (380, 1450), (1040, 400), (1040, 1450)))
    out += poly([(330, 300), (520, 300), (420, 1500), (330, 1500)], INK, opacity=0.45)      # the panel's shade, away from the lamp
    out += rect(330, 1176, 1200, 1188, mix(WOOD, INK, 0.5))                                 # the seam of the lower panel (rule 6)
    return out + lens(*LC, LR, on=on, rim_dir=135 if rim else None)


def s13():
    """close: the machine's lens finds the cue: the lens lit, your cue across the lower third with a thin Amber rim toward it"""
    a, b = (-20, 1560), (1100, 1330)
    c = g(cue(a, b, w=22), transform='translate(0 -4)').replace(CREAM, AMBER).replace(WOOD, AMBER).replace(INK, AMBER) + cue(a, b, w=22, joint=0.45)
    return doc(face(True) + c)


def s25():
    """close: the machine powers down: the lens Night, only a thin Amber rim on the lamp side; the cue gone"""
    return doc(face(False))


G24 = (1090, 1395)


def s24():
    """close, memory: the builder shows the new lens his brother's cue, held across the lower third in his hand (point pose)"""
    a, b = (-20, 1560), (1100, 1330); v = sub(b, a); rot = math.degrees(math.atan2(v[1], v[0]))
    hd = lambda layer: hand('grip', *G24, 200, rot=rot + 180, flip=True, sleeve=mix(CREAM, INK, 0.45), cuff=1.4, layer=layer)
    return mem(face(True) + hd('back') + cue(a, b, w=22, joint=0.45) + hd('front'))


# ---------------------------------------------------------------- inserts: the coin slot (s02, s10), the cue case (s09), the 8 (s19)
def slot_panel():
    """bar-wood plate as the machine's front: the coin panel with a horizontal slot, the lens's lower arc at the top, the
    return cup below the caption band with two quarters in it"""
    base, dark = plate('wood', pool=(540, 760, 470, 330))
    pan = rect(260, SY - 190, 820, 1060, TRIM, r=8) + rect(300, SY - 18, 780, SY + 18, NIGHT, r=8)
    arc = ell(540, -150, 330, 330, mix(WOOD, INK, 0.62)) + ell(540, -150, 250, 250, AMBER) + ell(540, -150, 155, 155, mix(AMBER, WOOD, 0.45))
    cup = rect(330, 1330, 750, 1500, TRIM, r=8) + rect(380, 1370, 700, 1470, NIGHT, r=8) + ell(470, 1440, 56, 22, mix(AMBER, INK, 0.3)) + ell(600, 1450, 56, 22, mix(AMBER, INK, 0.5))
    return base + pan, dark + arc + cup     # the cup over the plate's darkening: the insert's second element (rule 10.5)


SY = 910     # the slot's centre line: the coin and the pinching hand stay under the HUD plate


def coin(cx=600, cy=SY, r=118):
    """a quarter half into the slot: the disc above the slot's centre line, its milled edge a darker ring"""
    cid = uid('coin')
    return (f'<defs><clipPath id="{cid}"><rect x="0" y="0" width="{W}" height="{cy}"/></clipPath></defs>' +
            g(ell(cx, cy, r, r, mix(AMBER, WOOD, 0.35)) + ell(cx, cy, r * 0.86, r * 0.86, AMBER) + ell(cx - 20, cy - 40, r * 0.34, r * 0.34, mix(AMBER, CREAM, 0.3)), clip_path=f'url(#{cid})'))


def pinch_at(p, s, rot):
    """the wrist that puts the pinch point (between thumb and index tips) on p"""
    q = to_world(0, 0, s, rot, False, (1.38, -0.55)); return (p[0] - q[0], p[1] - q[1])


ROT = 172


def s02():
    """insert: a challenger's hand (Ink, Amber rim) pushes a quarter into the machine's slot, the lens's lower arc above"""
    base, top = slot_panel(); s = 230; rot = ROT; w = pinch_at((600, SY - 104), s, rot)
    hd = lambda layer: hand('pinch', *w, s, rot=rot, skin=INK, sleeve=INK, cuff=2.4, rim=(5, -4) if layer == 'back' else None, layer=layer)
    return doc(base + coin() + top + hd('back') + hd('front'))


def s10():
    """insert, the s02 drawing with your hand: grey hoodie sleeve, the quarter going in, your grandfather's two-piece cue
    leaning on the panel at the right edge"""
    base, top = slot_panel(); s = 230; rot = ROT; w = pinch_at((600, SY - 104), s, rot)
    hd = lambda layer: hand('pinch', *w, s, rot=rot, sleeve=GREY, cuff=2.4, layer=layer)
    c = cue((960, 1700), (1000, 160), w=30, joint=0.5) + rect(966, 975, 1002, 993, CREAM)        # the joint ring of a two-piece cue
    return doc(base + coin() + top + c + hd('back') + hd('front'))


def s09():
    """insert: your grandfather's cue case open on the bar, the two-piece cue in its lining, your hand (grey sleeve) flat on
    the open lid; below, his chalk and a folded note"""
    base, dark = plate('wood', pool=(540, 800, 480, 340))
    lid = rect(216, 540, 864, 790, NIGHT, r=8) + rect(244, 566, 836, 770, mix(FELT_D, INK, 0.2), r=8)
    box = rect(216, 800, 864, 1062, NIGHT, r=8) + rect(244, 822, 836, 1040, FELT_D, r=8) + rect(216, 790, 864, 808, mix(NIGHT, WOOD, 0.4))
    pieces = cap((280, 888), (604, 888), 22, WOOD) + rect(600, 877, 616, 899, CREAM) + cap((280, 970), (800, 970), 18, CREAM) + cap((786, 970), (806, 970), 18, INK)
    hd = lambda layer: hand('flat', 1040, 650, 230, rot=192, sleeve=GREY, cuff=2.6, layer=layer)
    note = g(rect(620, 1350, 880, 1520, CREAM, r=6) + rect(620, 1428, 880, 1436, mix(CREAM, INK, 0.3)), transform='rotate(-8 750 1435)')
    return doc(base + lid + box + pieces + dark + chalk(330, 1440, 110, rot=6) + note + hd('all'))


def s19():
    """insert, memory: the 8 resting just short of the corner pocket (their last game), a cue laid down and the chalk left
    on the felt below; only the ball keeps its colours"""
    base, dark = plate('felt', pool=(640, 860, 520, 420))
    # the top rail above the HUD box, the corner pocket right of it, the 8 just short of the pocket; a chalk left on the felt
    rails = (rect(-10, 160, 880, 262, WOOD) + rect(-10, 256, 860, 268, mix(WOOD, AMBER, 0.4)) + rect(990, 420, 1090, 1930, WOOD) +
             rect(984, 440, 996, 1930, mix(WOOD, AMBER, 0.4)) + ell(955, 330, 96, 96, NIGHT))
    lee = poly([(-10, 268), (860, 268), (860, 300), (-10, 330)], INK, opacity=0.3) + poly([(984, 440), (984, 1930), (950, 1930), (950, 470)], INK, opacity=0.3)
    track = poly([(640, 760), (860, 700), (420, 1620), (140, 1620)], INK, opacity=0.35)       # the ball's cast shadow, away from the lamp
    return doc(g(base + rails + lee + track + dark + chalk(240, 1440, 120, rot=-8) + cue((1100, 1330), (300, 1560), w=26), filter='url(#mem)') + ball(760, 650, 180, eight=True, digit=True), defs=memory_filter())


# ---------------------------------------------------------------- elsewhere: the airport gate (s06)
def s06():
    """elsewhere: an airport gate at night. A window on the runway (a parked plane, runway lights), one pole lamp, a row of
    gate seats; the pro from Manila sits side-on with his cue case across his knees, head dropped; the right half empty"""
    lamp = (190, 640); cone = [(lamp[0] - 40, lamp[1]), (lamp[0] + 40, lamp[1]), (640, 1560), (-160, 1560)]
    sky = rect(0, 500, W, 900, mix(NIGHT, AMBER, 0.07)) + rect(0, 880, W, 900, mix(NIGHT, AMBER, 0.18)) + rect(0, 900, W, 1060, INK)
    plane = (cap((430, 838), (1040, 838), 74, INK) + poly([(940, 840), (1000, 690), (1050, 690), (1046, 840)], INK) +
             poly([(640, 848), (820, 848), (720, 900), (590, 900)], INK) + ell(1020, 700, 7, 7, AMBER))
    lights = ''.join(ell(x, 905, 6, 6, AMBER) for x in range(80, 1080, 70))
    win = sky + plane + lights + ''.join(rect(x, 500, x + 26, 1060, NIGHT) for x in (-10, 350, 710, 1064)) + rect(-10, 486, W + 10, 520, NIGHT) + rect(-10, 1040, W + 10, 1068, NIGHT)
    room = rect(0, 0, W, 486, mix(NIGHT, INK, 0.3)) + win + rect(0, 1068, W, H, mix(NIGHT, INK, 0.5)) + rect(0, 1068, W, 1080, NIGHT)
    seats = ''.join(rect(x, 1140, x + 150, 1300, mix(NIGHT, WOOD, 0.45), r=8) + rect(x - 6, 1300, x + 156, 1336, mix(NIGHT, WOOD, 0.45), r=8) for x in (40, 206, 372))
    seats += rect(30, 1336, 540, 1352, PED) + rect(70, 1352, 86, 1520, PED) + rect(480, 1352, 496, 1520, PED)
    pole = rect(lamp[0] - 7, 560, lamp[0] + 7, 1520, NIGHT) + rpoly([(lamp[0] - 22, 580), (lamp[0] + 22, 580), (lamp[0] + 44, 634), (lamp[0] - 44, 634)], 6, NIGHT) + ell(*add(lamp, (0, 2)), 26, 8, AMBER)
    u = 80.0; pose = dict(facing='side', dir=1, head=-50, seat=1290, feet=(1.0, 1.25), armL=(0.9, 1.9), armR=(0.9, 1.9), elbowL=1, elbowR=1)
    man = figure('extra_avg', 290, 1520, 7 * u, pose, lit=False, bulb=lamp, rim=4)
    J = man[1]; k = J['KR']; hp = J['hip']; a_ = math.degrees(math.atan2(k[1] - hp[1], k[0] - hp[0]))
    case = g(rect(hp[0] - 40, hp[1] - 0.62 * u, hp[0] + 340, hp[1] - 0.12 * u, mix(WOOD, INK, 0.2), r=8) + rect(hp[0] + 120, hp[1] - 0.66 * u, hp[0] + 170, hp[1] - 0.58 * u, PED, r=3),
             transform=f'rotate({n(a_)} {n(hp[0])} {n(hp[1])})')
    shadow = poly([(30, 1520), (560, 1520), (640, 1600), (-20, 1600)], INK, opacity=0.55)
    return doc(room + seats + light(cone, (lamp[0] + 60, 1500, 330, 70)) + shadow + crowd([man], clip='calm') + case + pole)


# ---------------------------------------------------------------- wides: s21 (now), s14 and s15 (memory)
def stool_fg():
    return (rect(820, 1546, 1120, 1584, INK, r=8) + rect(1000, 1584, 1040, 1920, INK) + cap((830, 1543), (1120, 1543), 6, AMBER) +
            rect(850, 1700, 990, 1730, INK, r=8) + rect(866, 1730, 882, 1920, INK) + rect(958, 1730, 974, 1920, INK))


def floor_of(J, feet, col=mix(NIGHT, WOOD, 0.5)):
    fx = J['hip'][0]
    return poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], col) + poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)


def s21():
    """wide, the last still: the machine dark in its corner, lens Night, its arm and cue laid flat on the felt; you alone at
    the table in the cone, back to us, his cue upright in one hand, head turned toward the machine; neon on, stools empty"""
    s = WIDE[2]; u = 100.0; feet = 1336; x = 640; cx_ = 752
    pose = dict(facing='back', head=-12, roll=-14, shoulders=0.1, feet=(-0.32, 0.34), elbowR='down', armR=('at', cx_ - 4, 1040))
    J0 = rig(CAST['hero'], x, feet, 7 * u, pose); nk = J0['neck']
    hero, J = figure('hero', x, feet, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.68)); JOINTS['s21'] = J
    c = cue((cx_, 1330), (cx_ - 4, 690), w=10 / s, joint=0.6)
    cab, arm = machine(False, 'flat', s=s)
    rim = g(rect(CX + 90, 520, CX + 90 + 4 / s, 1090, AMBER), clip_path='url(#calmS)')   # the lamp-side edge only
    KEEP['s21'] = [head_box(WIDE, J), NEON_BOX, lens_box(WIDE)]
    return doc(stage(WIDE, behind=cab, lit=ball(470, 905, 13) + c, behind_dark=rim, dark=arm + hero, floor=floor_of(J, feet), door=False) + stool_fg())


def blank_board():
    return rect(700, 520, 900, 680, WOOD) + rect(712, 532, 888, 668, INK)


def s14():
    """wide, memory: the Runout decades ago, Amber and Ink only. The corner is empty. Your grandfather's brother (thin,
    upright, suspenders) behind the far rail, watching; your grandfather down on a shot at the near rail with the two-piece
    cue, a silhouette against the lit felt (the caption band stays dark); the cue ball right of the text column. Neon off"""
    bp = dict(facing='front', head=4, shoulders=0.15, armL=(-0.1, 2.5), armR=(-0.1, 2.5))
    b_, J = figure('builder', 640, 1340, 7.6 * 92, bp); b_ += suspenders(J, mix(WOOD, INK, 0.6))
    u = 96.0; x = 330; tip = (628, 900)
    gp = dict(facing='side', dir=1, lean=68, head=30, feet=(-0.1, 0.45), knee=1, elbowL='down', elbowR='down')
    J0 = rig(CAST['grandpa'], x, 1340, 7 * u, gp)
    gp.update(armR=('at', tip[0] - 60, 906), armL=('at', J0['hip'][0] + 0.2 * u, J0['hip'][1] - 0.2 * u))
    g_, GJ = figure('grandpa', x, 1340, 7 * u, gp, lit=False, bulb=BULB, rim=0)
    hb = GJ['HL'] if GJ['HL'][0] < GJ['HR'][0] else GJ['HR']
    c = cap(add(hb, (-50, 4)), tip, 4.5, INK)
    KEEP['s14'] = [head_box(WIDE, J), head_box(WIDE, GJ), NEON_BOX]
    st = stage(WIDE, behind=b_ + blank_board(), lit=ball(652, 900, 13), dark=g_ + c, floor=floor_of(GJ, 1340), door=False, chalkboard=False, neon_on=False)
    return mem(st + stool_fg())


def s15():
    """wide, memory: the brother alone behind the table, head dropped, arms hanging; the door at the far left stands open
    on the Night street; your grandfather gone. Half the frame empty"""
    f = (-30, 58, 1.25)
    bp = dict(facing='front', head=-50, shoulders=-0.1, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
    b_, J = figure('builder', 640, 1340, 7.6 * 92, bp, lit=False, rim=0); b_ = amber(b_, J)
    street = (rect(14, 556, 156, 1340, mix(NIGHT, AMBER, 0.3)) + ''.join(cap((x, y), (x - 10, y + 60), 3, mix(NIGHT, AMBER, 0.7)) for x, y in
              ((40, 600), (90, 680), (130, 610), (60, 820), (120, 900), (30, 1000), (100, 1060), (70, 1180))) + rect(14, 1260, 156, 1340, INK))
    leaf = poly([(156, 556), (236, 590), (236, 1310), (156, 1340)], mix(NIGHT, WOOD, 0.35)) + rect(196, 680, 222, 800, INK)
    KEEP['s15'] = [head_box(f, J)]
    st = stage(f, behind=blank_board() + street + leaf, behind_dark=b_, lit=ball(520, 900, 13), door=False, chalkboard=False, floor=floor_of(J, 1340), neon_on=None)
    return mem(st + stool_fg())


def s23():
    """mid, memory: the brother, old and stooped (a silhouette), at the corner where the machine will stand, bent over its open box on the
    pedestal, both hands inside; the lens socket an empty Night ring; the table bare behind him"""
    cab, _ = machine(True, None, open_=True, socket=True, shade=0.45)
    u = 100.0; x = 520
    pose = dict(facing='tq', dir=-1, lean=24, head=-30, shoulders=0.3, feet=(-0.3, 0.35), elbowL='down', elbowR='down',
                armL=('at', 345, 965), armR=('at', 300, 990))
    b_, J = figure('builder', x, FLOOR, 6.5 * u, pose, lit=False, bulb=BULB, rim=0); b_ = amber(b_, J, 0.4)   # dim Amber above the shade: reads on Night, the caption band stays under luminance 120
    KEEP['s23'] = [head_box(CORNER, J), lens_box(CORNER)]
    return mem(stage(CORNER, dark=cab + b_, door=False, chalkboard=False))


INSERTS = ('s02', 's09', 's10', 's19')   # rule 10.5: a second element below layout y 1300
SCENES = {'s01': s01, 's02': s02, 's04': s04, 's06': s06, 's07': s07, 's09': s09, 's10': s10, 's13': s13, 's16': s16,
          's14': s14, 's19': s19, 's15': s15, 's23': s23, 's24': s24, 's25': s25, 's21': s21}
