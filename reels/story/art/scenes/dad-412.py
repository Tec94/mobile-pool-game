"""story-dad-412: scene id -> drawing (art-direction.md 4-5: dad's basement is the Runout stage with a wood-panel wall, stairs for
the door, the slate for the neon, no bar; the street memory is Amber and Ink only; the hallway is the same wall with frames)."""
import re
from reels.story.art.core import *
from reels.story.art.stage import stage, unframe, to_frame, WIDE, MID, OTS, BULB, TABLE
from reels.story.art.figure import figure, crowd, rig, CAST, BUILDS, LEGS, FLANNEL, OVERALLS, says
from reels.story.art.props import cue, ball, chalk
from reels.story.art.insert import hand, plate, to_world

PANEL = mix(WOOD, INK, 0.2)       # wood-panel wall: under the room's shade it stays as dark as the Runout's brick
SEAM = mix(WOOD, INK, 0.55)
CRATE = '#B8322C'                 # the red milk crate (the planted object, s03 and s21)
JOINTS, CROWDS, KEEP = {}, {}, {}  # scene id -> joints / crowd rows / frame boxes that stay 60 px inside (rule 10)


def head_box(f, J):
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def tally(x, y, n_, h=60, w=6, gap=12, col=CREAM):
    """n_ tally marks from (x, y) top-left: groups of four uprights and a slash, the marks h tall"""
    out = ''; gx = x
    while n_ > 0:
        k = min(n_, 5)
        for i in range(min(k, 4)): out += cap((gx + i * gap, y), (gx + i * gap, y + h), w, col)
        if k == 5: out += cap((gx - gap * 0.6, y + h * 0.8), (gx + gap * 3.6, y + h * 0.2), w, col)
        gx += gap * 4 + gap * 2.2; n_ -= k
    return out


def panels():
    """the wood-panel wall: a seam every 80 stage px over the wall band"""
    return ''.join(rect(x, 280, x + 6, 894, SEAM) for x in range(-40, 1100, 80))


def stairs():
    """the basement stairs where the Runout has its door: treads climbing to the left, a dark side, a handrail"""
    out = poly([(232, 1340), (-200, 1340), (-200, 700), (-20, 700)], NIGHT)
    for i in range(9):
        x = 232 - 28 - i * 28 * 1.0; y = 1340 - 70 * (i + 1)
        out += rect(x - 26, y, x + 30, y + 12, mix(WOOD, INK, 0.25)) + rect(x - 26, y + 12, x + 30, y + 70, mix(WOOD, INK, 0.6))
    return out + cap((250, 1060), (-60, 440), 10, mix(WOOD, INK, 0.3)) + cap((250, 1060), (250, 1340), 10, mix(WOOD, INK, 0.3))


def slate(marks=0):
    """the slate where the Runout has its chalkboard: Wood frame, Ink face, a line down the middle (dad | you), Cream 60% tallies"""
    out = rect(700, 520, 900, 680, WOOD) + rect(712, 532, 888, 668, INK) + rect(797, 542, 803, 658, mix(CREAM, INK, 0.5))
    return out + (g(tally(722, 560, marks, h=40, w=5, gap=9), opacity=0.6) if marks else '')


def basement(f, marks=1, **kw):
    """the Runout stage with the params swapped (art-direction 5)"""
    return stage(f, door=False, chalkboard=False, bar_=False, neon_on=None, wall_col=PANEL, deco=panels() + stairs() + slate(marks), **kw)


def crate(x, y, w):
    """the upturned red milk crate, its top centre on (x, y), w wide: slots in Ink"""
    h = 0.62 * w; out = rect(x - w / 2, y, x + w / 2, y + h, CRATE, r=8)
    for i in range(4): out += rect(x - w / 2 + w * (0.1 + i * 0.215), y + h * 0.2, x - w / 2 + w * (0.25 + i * 0.215), y + h * 0.72, mix(CRATE, INK, 0.7), r=4)
    return out + rect(x - w / 2, y, x + w / 2, y + 0.06 * w, mix(CRATE, CREAM, 0.25), r=4)


def over_felt(body, hip, cut=860):
    """a figure behind the table bent over it (hip on the far rail): drawn over the felt, its legs hidden below y cut left of the hip"""
    cid = uid('over')
    return (f'<defs><clipPath id="{cid}"><path clip-rule="evenodd" d="M-4000,-4000 H4000 V4000 H-4000 Z '
            f'M-4000,{n(cut)} H{n(hip[0] + 90)} V{n(cut + 45)} H4000 V4000 H-4000 Z"/></clipPath></defs>' + g(body, clip_path=f'url(#{cid})'))


def behind_table(name, x, h, d=1, hip_y=830, **kw):
    """the shooting stance for a figure behind the table: feet placed so the hip sits on the far rail. Returns (svg, joints, cue)"""
    p, J0 = shooter(name, x, 1330, h, d=d, **kw); feet = 1330 + hip_y - J0['hip'][1]
    p, J0 = shooter(name, x, feet, h, d=d, **kw); f, J = figure(name, x, feet, h, p)
    return f, J, cue(J['HR'], add(J['HL'], (14 * d, -4)), w=10)


def shooter(name, x, feet, h, d=1, lean=62, head=28, bridge_y=None, reach=2.4):
    """the side-on shooting stance: bent at the hip over the felt, the bridge arm out to the felt, the grip hand at the hip.
    Returns (pose, joints) for figure()"""
    u = h / BUILDS[CAST[name]['build']]['heads']
    p = dict(facing='side', dir=d, lean=lean, head=head, feet=(-0.7, 0.9), knee=-d)
    J = rig(CAST[name], x, feet, h, p); S = J['SL']
    by = bridge_y if bridge_y is not None else S[1] + 1.6 * u
    p.update(armL=('at', S[0] + d * reach * u, by), elbowL='down', armR=('at', J['hip'][0] + d * 0.15 * u, J['hip'][1] + 0.2 * u), elbowR='down')
    return p, rig(CAST[name], x, feet, h, p)


def s01():
    """hook, wide: dad (dark mustache) behind the table bent dead serious over a shot; the boy from behind at the table's
    right end, waiting with a cue taller than he is; the red crate on the floor beside him"""
    s = WIDE[2]
    dad, J, c = behind_table('dad', 380, 700, bridge_y=890)
    bp = dict(facing='back', head=-8, shoulders=0.1, armR=('at', 828, 1160), elbowR='down', armL=(-0.05, 2.5))
    boy, BJ = figure('boy', 790, 1336, 440, bp, shade=((790, 0), (790, 1010), 0.6))   # head 60 px inside at the push's end
    bc = cue((836, 1334), (836, 760), w=10 / s)
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    floor += poly([(730, 1332), (850, 1332), (938, 1640), (678, 1640)], INK, opacity=0.55) + crate(668, 1282, 96)
    KEEP['s01'] = [head_box(WIDE, J), head_box(WIDE, BJ)]
    return doc(basement(WIDE, lit=over_felt(dad + c, J['hip']), dark=boy + bc, floor=floor))


def s02():
    """insert: the slate on the panelled wall, a line down the middle and one group of tallies on dad's side, a stub of
    chalk on its ledge; the cue rack beside it, the table's far rail across the bottom"""
    out = rect(0, 0, W, H, PANEL) + ''.join(rect(x, 0, x + 8, 1300, SEAM) for x in range(60, 1080, 135))
    out += rect(130, 500, 930, 1050, WOOD) + rect(166, 536, 894, 1014, INK) + rect(526, 560, 534, 990, mix(CREAM, INK, 0.45))
    out += g(tally(214, 600, 5, h=110, w=12, gap=26) + tally(214, 760, 3, h=110, w=12, gap=26), opacity=0.65)
    out += rect(130, 1040, 930, 1066, mix(WOOD, AMBER, 0.25)) + rect(700, 1018, 790, 1042, CREAM, r=6)          # ledge and chalk
    out += ''.join(cue((x, 1290), (x, 330), w=14) for x in (990, 1040)) + rect(960, 1240, 1080, 1270, WOOD)       # the rack
    out += rect(-10, 1300, W + 10, 1940, NIGHT) + rect(-10, 1470, W + 10, 1940, FELT_D)
    rail = rect(-10, 1360, W + 10, 1470, mix(WOOD, INK, 0.2)) + rect(-10, 1360, W + 10, 1368, mix(WOOD, AMBER, 0.35))   # the table's own lamp lights the far rail
    hole = 'M190,780 A420,330 0 1,0 1030,780 A420,330 0 1,0 190,780 Z'
    dark = path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62) + ell(610, 780, 380, 300, 'url(#pool)')
    return doc(out + dark + rail)


BOYF = (2, 460, 1.58)   # s03: the boy on his crate at the table's left end, head 150 px wide frame


def s03():
    """mid: the boy (8) from behind on the upturned red crate at the table's near-left corner, stretching across the felt
    with a cue far too long for him"""
    s = BOYF[2]; x, feet = 232, 1280
    p = dict(facing='tq', dir=1, lean=38, head=10, shoulders=0.2, feet=(-0.3, 0.3), elbowL='down', elbowR='down')
    J0 = rig(CAST['boy'], x, feet, 428, p)
    p.update(armL=('at', 410, 1000), armR=('at', J0['hip'][0] + 10, J0['hip'][1] + 10))
    J0 = rig(CAST['boy'], x, feet, 428, p); m = lerp(J0['hip'], J0['neck'], 0.4)
    boy, J = figure('boy', x, feet, 428, p, shade=((m[0] + 200, m[1] - 300), m, 0.55))
    c = cue(add(J['HR'], (-260, 28)), add(J['HL'], (26, -4)), w=14 / s)
    KEEP['s03'] = [head_box(BOYF, J)]
    return doc(basement(BOYF, rack_=False, dark=crate(x, 1280, 110) + boy + c))


def wall_plate(seams=True):
    """a frame-coord panelled wall (close, insert, hallway)"""
    return rect(0, 0, W, H, PANEL) + (''.join(rect(x, 0, x + 8, H, SEAM) for x in range(60, 1080, 135)) if seams else '')


def lamp_pool(cx, cy, rx, ry):
    """the room's shade over everything but one lit ellipse, and the one radial pool (rev 4: no other gradient)"""
    hole = f'M{n(cx - rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx + rx)},{n(cy)} A{n(rx)},{n(ry)} 0 1,0 {n(cx - rx)},{n(cy)} Z'
    return path(f'M-10,-10 H{W + 10} V{H + 10} H-10 Z {hole}', INK, fill_rule='evenodd', opacity=0.62) + ell(cx, cy, rx * 0.9, ry * 0.9, 'url(#pool)')


def s05():
    """insert: dad's big hand (red flannel cuff) flat on the boy's hair from behind, fingers spread over the crown; the
    boy's hood and shoulders across the bottom"""
    u = 560.0; x = 520; pose = dict(facing='back', head=-4, shoulders=0.1, arms='')
    J0 = rig(CAST['boy'], x, 0, 4.5 * u, pose); y = 880 - J0['head'][1]           # head centre on y 880
    boy, J = figure('boy', x, y, 4.5 * u, pose, shade=((x, -5000), (x, 1050), 0.7))
    hc = J['head']
    tufts = ''.join(cap((hc[0] + dx, hc[1] - 0.5 * u + 30), (hc[0] + dx + tx, hc[1] - 0.5 * u - 4), 20, CAST['boy']['hair'])
                    for dx, tx in ((-170, -26), (-110, -8), (-40, 14), (60, 30), (150, 34)))          # ruffled
    hd = hand('flat', hc[0] + 430, hc[1] - 140, 290, rot=190, sleeve=FLANNEL, cuff=2.2)
    out = wall_plate() + rect(0, 1300, W, H, INK) + rect(0, 1294, W, 1300, SEAM) + boy + tufts + hd + lamp_pool(560, 760, 470, 420)   # the dark dado: his shoulders read against it
    return doc(out)


def s08():
    """wide, nineteen, home from college: the duffel dropped at the foot of the stairs, the hero from behind at the table,
    dad behind it racking without looking up"""
    s = WIDE[2]
    p = dict(facing='side', dir=1, lean=48, head=40, feet=(-0.6, 0.7), knee=-1, elbowL='down', elbowR='down')
    J0 = rig(CAST['dad'], 430, 1330, 700, p); feet = 1330 + 830 - J0['hip'][1]
    p.update(armL=('at', 640, 880), armR=('at', 610, 900))
    dad, J = figure('dad', 430, feet, 700, p)
    tri = path('M560,905 L700,905 L630,862 Z M584,898 L676,898 L630,870 Z', WOOD, fill_rule='evenodd')
    x, feet_h = 470, 1478
    hp = dict(facing='back', head=-6, shoulders=0.15, feet=(-0.3, 0.32), armL=(-0.05, 2.5), armR=(-0.05, 2.5))
    J0 = rig(CAST['hero'], x, feet_h, 700, hp); nk = J0['neck']
    hero, HJ = figure('hero', x, feet_h, 700, hp, shade=((nk[0], nk[1] - 1000), nk))
    bag = rpoly([(132, 1236), (330, 1230), (342, 1334), (126, 1338)], 40, '#3F5E8C') + rect(132, 1270, 336, 1282, CREAM) + cap((170, 1240), (290, 1236), 8, mix('#3F5E8C', INK, 0.5))
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    fx = HJ['hip'][0]; floor += poly([(fx - 90, feet_h - 4), (fx + 90, feet_h - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    KEEP['s08'] = [head_box(WIDE, J), head_box(WIDE, HJ)]
    return doc(basement(WIDE, marks=0, lit=over_felt(dad + tri, J['hip']), dark=hero, floor=floor + bag))


DADF = (250, 405, 2.0)    # s10: dad shooting, his head right of the HUD box, the lamp above it


def s10():
    """mid, at thirty: dad, grey now, bent over a shot behind the table under the same lamp, the bridge hand on the felt"""
    dad, J, c = behind_table('dad_old', 380, 700, bridge_y=890, reach=1.0)   # review A5: a shorter reach puts the bridge hand in frame (it was off the right edge); x 380 keeps the head clear of the HUD box
    KEEP['s10'] = [head_box(DADF, J)]
    return doc(basement(DADF, lit=over_felt(dad + c, J['hip'])))


def s11():
    """insert, it's shaking: his bridge hand (red flannel cuff, an older hand) on the felt, the cue in the V, the cue ball
    past the tip; two faint copies of the fingers a few px off (the tremble); the near rail across the bottom"""
    base, dark = plate('felt', pool=(620, 610, 440, 340))
    sk = mix(SKIN, GREY, 0.25); s = 270; rot = -38; v = (math.cos(math.radians(rot)), math.sin(math.radians(rot)))
    w = (330, 960); tip = to_world(*w, s, rot, False, (2.05, -0.42)); b = add(tip, v, 50 + 98)
    c = cue(add(tip, v, -1500), tip, w=40, joint=0.75)
    br = lambda layer, dx=0, dy=0, r=0: hand('bridge', w[0] + dx, w[1] + dy, s, rot=rot + r, cuff=2.6, sleeve=FLANNEL, skin=sk, layer=layer)
    ghost = g(br('all', 9, -7, 2.5), opacity=0.22) + g(br('all', -8, 6, -2), opacity=0.22)
    rail = rect(-10, 1440, W + 10, 1560, mix(WOOD, INK, 0.2)) + rect(-10, 1440, W + 10, 1446, mix(WOOD, AMBER, 0.45))
    return doc(base + ball(*b, 98) + ghost + br('back') + c + br('front') + dark + rail + chalk(800, 1385, 110))


def ink_only(svg):
    """the memory (art-direction 2): every fill that is not Amber becomes Ink"""
    return re.sub(r'(fill|stroke)="(#[0-9A-Fa-f]{6})"', lambda m: m.group(0) if m.group(2).upper() == AMBER.upper() else f'{m.group(1)}="{INK}"', svg)


def s12():
    """the street memory, Amber and Ink only: evening, the sun a half-disc at the end of the street; dad running behind the
    boy's bike from behind, one hand steady on the seat"""
    sun = (760, 1000)
    sky = rect(0, 0, W, 560, INK) + rect(0, 560, W, 780, mix(AMBER, INK, 0.72)) + rect(0, 780, W, 1000, mix(AMBER, INK, 0.5))
    sky += ell(*sun, 210, 210, AMBER) + rect(0, 1000, W, H, INK)
    road = poly([(730, 1000), (790, 1000), (1300, 1920), (-200, 1920)], mix(AMBER, INK, 0.84))
    houses = ''
    for x0, x1, top in ((-20, 170, 800), (190, 400, 860), (420, 540, 900), (960, 1100, 820)):
        houses += rect(x0, top, x1, 1005, INK) + poly([(x0 - 14, top), (x1 + 14, top), ((x0 + x1) / 2, top - 70)], INK)
    bx = 700; seat = (bx, 1200)
    bp = dict(facing='back', seat=1206, head=6, feet=(-0.36, 0.36), liftL=0.6, armL=('at', bx - 85, 1075), armR=('at', bx + 85, 1075), elbowL=-1, elbowR=1)
    boy = figure('boy', bx, 1400, 450, bp, lit=False, bulb=sun)
    bike = cap((bx, 1230), (bx, 1420), 22, INK) + cap((bx - 90, 1072), (bx + 90, 1072), 12, INK) + cap((bx, 1080), (bx, 1210), 14, INK)
    dp = dict(facing='tq', dir=1, lean=8, head=-8, feet=(-0.7, 0.55), liftL=0.35, elbowR='down', armL=(-0.5, 2.0), elbowL=1)
    J0 = rig(CAST['dad'], 360, 1700, 980, dp); dp.update(armR=('at', seat[0] - 40, seat[1] + 6))
    dad = figure('dad', 360, 1700, 980, dp, lit=False, bulb=sun)
    figs = crowd([boy, dad], clip='calm')
    KEEP['s12'] = [head_box(None, dad[1])]
    return doc(sky + road + houses + ink_only(figs + bike))


DAD15 = (380, 509, 2.2)   # s15: dad against the wall left of the lamp, the lamp right of the HUD box


def s15():
    """mid: dad, grey, standing against the panelled wall behind the table, his cue upright in both hands, head down on
    the table, jaw set"""
    x = 760; pose = dict(facing='tq', dir=-1, head=-28, shoulders=0.25, feet=(-0.3, 0.3), elbowL='down', elbowR='down')
    J0 = rig(CAST['dad_old'], x, 1300, 700, pose); cx_ = J0['neck'][0] - 70
    pose.update(armL=('at', cx_ - 4, J0['neck'][1] + 230), armR=('at', cx_ + 4, J0['neck'][1] + 150))
    dad, J = figure('dad_old', x, 1300, 700, pose)
    c = cue((cx_, 1300), (cx_, J['head'][1] - 120), w=14 / DAD15[2])
    KEEP['s15'] = [head_box(DAD15, J)]
    return doc(basement(DAD15, behind=c + dad))


CB, POCKET = (668, 903), (1010, 715)     # OTS frame coords (the on-the-eight OTS): the cue ball, the corner pocket


def s16():
    """OTS: the hero down on the last shot, the cue tip at the cue ball; dad, grey, against the panelled wall behind the
    far rail, in the room's shade"""
    u = 250.0
    pose = dict(facing='back', broad=1.6, torso=1.7, slope=0.25, head=-35, head_dx=-0.36, shoulders=0.1, arms='', nohand='R',
                reach={'R': 0.42}, elbowR=-1, armR=('at', 497, 1035))
    J0 = rig(CAST['hero'], 0, 0, 7 * u, pose); dx, dy = 250 - J0['head'][0], 940 - J0['head'][1]
    nk = add(J0['neck'], (dx, dy))
    hero, J = figure('hero', dx, dy, 7 * u, pose, shade=((nk[0], nk[1] - 1000), nk, 0.6))
    back = poly([(-60, 1300), (1140, 1510), (1140, 1940), (-60, 1940)], INK, opacity=0.45)
    tip, cdir = (624, 927), (-160 / 182.6, 88 / 182.6)
    rot = math.degrees(math.atan2(-cdir[1], -cdir[0])); s = 82
    mid = mix(GREY, INK, 0.35)
    w = sub((562, 962), sub(to_world(0, 0, s, rot, False, (1.1, -0.42)), (0, 0)))
    bridge_l = lambda layer: g(hand('bridge', *w, s, rot=rot, cuff=0.6, sleeve=mid, layer=layer), clip_path='url(#abv)')
    fore = cap(add(J['SL'], (40, -30)), w, 72, mid)
    cb = cue(add(tip, cdir, 1300), tip, w=20); c = g(cb, mask='url(#cuem)') + g(cb, clip_path='url(#abv)')
    du = 200.0; dp = dict(facing='tq', dir=-1, head=-12, shoulders=0.2, armL=(-0.1, 2.45), armR=(-0.15, 2.4))
    J1 = rig(CAST['dad_old'], 870, 0, 7 * du, dp); dad, DJ = figure('dad_old', 860, 440 + 0.52 * du - J1['head'][1], 7 * du, dp)
    KEEP['s16'] = [head_box(None, J), head_box(None, DJ)]
    top = 960 + (BAND[0] - 960) / 1.08 - 2
    defs = (f'<clipPath id="abv"><rect x="-100" y="-100" width="1300" height="{n(100 + top)}"/></clipPath>'
            f'<mask id="cuem" maskUnits="userSpaceOnUse" x="-100" y="-100" width="1300" height="2200"><rect x="-100" y="-100" width="1300" height="2200" fill="#fff"/>{J["sil"]}</mask>')
    felt = ell(*POCKET, 78, 36, INK) + ball(*CB, 62)
    return doc(basement(OTS, marks=0, behind=unframe(OTS, dad), lit=unframe(OTS, felt)) + hero + back + fore + bridge_l('back') + c + bridge_l('front'), defs=defs)


def s18():
    """close: dad, grey, three-quarter back (art direction 3: no frontal faces), one small nod (head dipped), the lamp's pool
    beyond him on a plain dark wall"""
    u = 300.0; x = 640; pose = dict(facing='tq', dir=1, head=-12, shoulders=0.25, feet=(-0.3, 0.3), armL=(-0.1, 2.5), armR=(-0.1, 2.5))
    J0 = rig(CAST['dad_old'], x, 0, 7 * u, pose); y = 760 - J0['head'][1]
    m = lerp(J0['hip'], J0['neck'], 0.75); m = (m[0], m[1] + y)
    pose.update(armL=('at', x - 215, 1490), armR=('at', x + 175, 1490), elbowL=-1, elbowR=1)   # arms down at his sides, hands above the platform UI (y 1600) and left of the IG right column
    dad, J = figure('dad_old', x, y, 7 * u, pose, shade=((m[0] + 1000, m[1]), (m[0] - 100, m[1]), 0.55))   # the lamp is ahead of him, up right: his near (left) side in shade, a vertical split that misses the head
    KEEP['s18'] = [head_box(None, J)]
    return doc(rect(0, 0, W, H, NIGHT) + ell(760, 640, 380, 330, 'url(#pool)') + dad)


def framed_slate(x0, y0, x1, y1, n=412):
    """the slate in a Wood picture frame behind glass: dad's side exactly n tallies (groups of five on a grid sized to fit),
    one mark on yours, a glass glint"""
    w = x1 - x0; hgt = y1 - y0; b = 0.08 * w; out = rect(x0, y0, x1, y1, mix(WOOD, AMBER, 0.15)) + rect(x0 + b, y0 + b, x1 - b, y1 - b, INK)
    mx = x0 + w * 0.68; out += rect(mx - 0.006 * w, y0 + b + 0.04 * hgt, mx + 0.006 * w, y1 - b - 0.04 * hgt, mix(CREAM, INK, 0.45))
    sc = w / 860; L, R, T, B = x0 + b + 0.03 * w, mx - 0.03 * w, y0 + b + 0.04 * hgt, y1 - b - 0.03 * hgt
    groups = -(-n // 5); cols = min(range(1, groups + 1), key=lambda c: abs(math.log((R - L) / c / ((B - T) / -(-groups // c)) / 1.45)))
    # a mark never fills more than 60% of its spacing: in the hallway wide (s19) the 412 read as a fine field, not blobs
    px, py = (R - L) / cols, (B - T) / -(-groups // cols); gap = px / 6.2
    marks = ''.join(tally(L + 0.6 * gap, T + r * py, min(5 * cols, n - r * 5 * cols), h=0.7 * py, w=min(max(6, 0.55 * gap), 0.6 * gap), gap=gap) for r in range(-(-groups // cols)))
    out += g(marks, opacity=0.6) + g(cap((mx + 0.12 * w, y0 + b + 22 * sc), (mx + 0.12 * w, y0 + b + 60 * sc), max(6, 7 * sc), CREAM), opacity=0.8)
    glint = poly([(x0 + 0.55 * w, y0 + b), (x0 + 0.68 * w, y0 + b), (x0 + 0.42 * w, y1 - b), (x0 + 0.29 * w, y1 - b)], CREAM, opacity=0.07)
    return out + glint


def s19():
    """the hallway: the same panelled wall lined with photo frames under a ceiling light; in the middle, bigger, the slate
    framed behind glass"""
    out = wall_plate(seams=False) + rect(0, 0, W, 90, NIGHT) + rect(770, 80, 910, 100, mix(GREY, INK, 0.4)) + ell(840, 104, 60, 14, AMBER)
    for x0, y0, x1, y1 in ((60, 560, 250, 800), (120, 860, 260, 1020), (860, 520, 1040, 700), (820, 760, 1010, 1000), (60, 1110, 230, 1290), (880, 1100, 1040, 1300)):
        out += rect(x0, y0, x1, y1, WOOD) + rect(x0 + 16, y0 + 16, x1 - 16, y1 - 16, mix(CREAM, INK, 0.72)) + ell((x0 + x1) / 2, y1 - 30, (x1 - x0) * 0.22, (y1 - y0) * 0.3, mix(CREAM, INK, 0.86))
    out += framed_slate(330, 560, 750, 880)
    out += rect(0, 1480, W, 1520, mix(WOOD, INK, 0.3)) + rect(0, 1520, W, H, NIGHT)
    return doc(out + lamp_pool(540, 720, 420, 340))


def s20():
    """insert: the framed slate straight on behind glass, four hundred and twelve tallies on dad's side, one on yours; the
    hall table's edge below"""
    out = wall_plate() + framed_slate(120, 400, 960, 1080)
    out += rect(-10, 1360, W + 10, 1400, mix(WOOD, AMBER, 0.2)) + rect(-10, 1400, W + 10, 1460, mix(WOOD, INK, 0.3)) + rect(150, 1460, 190, 1940, mix(WOOD, INK, 0.45)) + rect(890, 1460, 930, 1940, mix(WOOD, INK, 0.45))
    return doc(out + lamp_pool(540, 740, 480, 420))


GIRLF = (180, 315, 1.6)   # s21: the hero lifting the rack, his daughter on the crate at the table's end


UP = 150   # s21/s22 drawn 150 px higher: the crate clears the IG bottom bar and the girl's head the counter box
up = lambda b: (b[0], b[1] - UP, b[2], b[3] - UP)


def s21():
    """mid: the hero, grown, three-quarter from behind, lifting the wooden triangle off the felt; his daughter in green
    overalls on the same red crate at the table's end, holding a cue taller than she is"""
    s = GIRLF[2]; x = 600
    hp = dict(facing='tq', dir=1, head=-20, shoulders=0.2, feet=(-0.32, 0.36), elbowL='down', elbowR='down')
    J0 = rig(CAST['hero'], x, 1340, 700, hp); hp.update(armL=('at', 650, 850), armR=('at', 770, 850))   # review A6: the rack 120 frame px left, clear of the right edge
    J0 = rig(CAST['hero'], x, 1340, 700, hp); nk = J0['neck']
    hero, J = figure('hero', x, 1340, 700, hp, shade=((nk[0] + 300, nk[1] - 1000), lerp(J0['hip'], nk, 0.3), 0.55))
    tri = path('M610,868 L820,868 L715,812 Z M636,860 L794,860 L715,826 Z', mix(WOOD, AMBER, 0.2), fill_rule='evenodd')
    gx = 290; gp = dict(facing='tq', dir=1, head=4, shoulders=0.1, feet=(-0.3, 0.3), elbowR='down', armL=(-0.05, 2.0))
    G0 = rig(CAST['girl'], gx, 1280, 440, gp); gp.update(armR=('at', gx + 52, G0['neck'][1] + 120))
    G0 = rig(CAST['girl'], gx, 1280, 440, gp)
    girl, GJ = figure('girl', gx, 1280, 440, gp, shade=((gx, 0), (gx, 1010), 0.55))
    gc = cue((gx + 56, 1278), (gx + 56, GJ['head'][1] - 150), w=14 / s)
    KEEP['s21'] = [up(head_box(GIRLF, J)), up(head_box(GIRLF, GJ))]
    return doc(g(basement(GIRLF, rack_=False, lit=tri, dark=crate(gx, 1280, 104) + girl + gc + hero), transform=f'translate(0,{-UP})'))


def s22():
    """wide, last: the hero from behind bent over a shot at the table, dead serious; his daughter on her crate at the
    table's end, chin on the rail; dad, grey, on the stairs, watching, head tilted (the smile is posture)"""
    s = WIDE[2]; x, feet = 470, 1350     # against the table, braced on the near rail like the on-the-eight s16, but on a shot
    pose = dict(facing='back', head=-40, bend=0.3, shoulders=0.5, feet=(-0.36, 0.42), elbowL=1, elbowR=-1)
    J0 = rig(CAST['hero'], x, feet, 700, pose); pose.update(armL=('at', x - 100, 1000), armR=('at', x + 110, 1004))
    J0 = rig(CAST['hero'], x, feet, 700, pose); nk = J0['neck']
    hero, J = figure('hero', x, feet, 700, pose, shade=((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), 0.68))
    c = cue((x + 160, 1300), (x - 30, 862), w=10 / s, joint=0.9)   # butt clear of the daughter
    gx = 660; gp = dict(facing='tq', dir=-1, head=-6, shoulders=0.4, feet=(-0.3, 0.3), lean=-10)   # frame x <= 840: clear of the IG right column
    G0 = rig(CAST['girl'], gx, 0, 400, gp); gy0 = 1004 - (G0['head'][1] + 0.52 * 400 / 5.5)     # her chin on the rail top
    girl, GJ = figure('girl', gx, gy0, 400, gp, shade=((gx, 0), (gx, 1030), 0.75))   # deeper, from just under her chin: her body sits in the caption band
    dp = dict(facing='tq', dir=1, head=10, roll=8, shoulders=0.1, feet=(-0.25, 0.3), armL=(-0.1, 2.5), armR=('at', 276, 1000), elbowR='down')
    dad, DJ = figure('dad_old', 190, 1270, 700, dp)
    floor = poly([(280, 1340), (840, 1340), (820, 1640), (180, 1640)], mix(NIGHT, WOOD, 0.5))
    fx = J['hip'][0]; floor += poly([(fx - 90, feet - 4), (fx + 90, feet - 4), (fx + 210, 1640), (fx - 210, 1640)], INK, opacity=0.55)
    KEEP['s22'] = [up(head_box(WIDE, J)), up(head_box(WIDE, GJ)), up(head_box(WIDE, DJ))]
    gy = GJ['F' + 'L'][1]
    return doc(g(basement(WIDE, marks=0, behind=dad, dark=crate(gx, gy, 92) + girl + hero + c, floor=floor), transform=f'translate(0,{-UP})'))


INSERTS = ('s02', 's05', 's11')   # the insert rules (one object, a second element below y 1300) apply to these
SCENES = {'s01': s01, 's02': s02, 's03': s03, 's05': s05, 's08': s08, 's10': s10, 's11': s11, 's12': s12, 's15': s15,
          's16': s16, 's18': s18, 's19': s19, 's20': s20, 's21': s21, 's22': s22}
