"""Parts for story-hasnt-played and story-slop (slop imports this): the quiet man, the stranger and the barman as configs
on the one rig, person() = figure() plus wire glasses, beard and apron, and the places and props both reels share (the bar
counter view, the Runout exterior, cue case, bills, envelope, triangle rack)."""
from .core import *
from .insert import hand, to_world
from .figure import rig, CAST, BUILDS, LEGS, figure, crowd, crowd_row
from .props import neon, pint, cue, DRAWN

NAVY, TAN = '#1B3542', '#A08560'       # wardrobe (art-direction.md 4): the quiet man's windbreaker, the stranger's coat
SHIRT = mix(GREY, INK, 0.45)            # the barman's shirt (lit); his apron one step off Ink (rule 9.4)
CAST.update({
    'hp_quiet': dict(build='avg', top=NAVY, legs=LEGS, hair=mix(GREY, INK, 0.4), head='short', collar=True, sig={'top'}, add='glasses'),
    'sl_stranger': dict(build='tall', top=TAN, legs=LEGS, hair=mix(GREY, CREAM, 0.2), head='flatcap', hat=mix(WOOD, INK, 0.4), hem=-1.6, sig={'top', 'hat'}),
    'hp_barman': dict(build='wide', top=SHIRT, legs=LEGS, head='bald', sig=set(), add='beard apron'),
})


def placed(name, x, top, u, pose):
    """(height, feet y) that put the head's top on frame y top, head unit u"""
    cfg = CAST[name]; h = BUILDS[cfg['build']]['heads'] * u
    J = rig(cfg, x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


def head_box(J, f=None):
    from .stage import to_frame
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


def glasses(J, col=CREAM, w=4.0):
    """wire glasses (art-direction.md 3): two 4 px Cream rings on the face; one ring and a temple in three-quarter view"""
    u, d, face, (cx, cy) = J['u'], J['d'], J['face'], J['head']; r = 0.13 * u; ring = lambda x: ell(x, cy - 0.02 * u, r, r * 0.9, 'none', stroke=col, stroke_width=n(w))
    if face == 'back': return ''
    if face == 'front': body = ring(cx - 0.17 * u) + ring(cx + 0.17 * u) + cap((cx - 0.05 * u, cy - 0.04 * u), (cx + 0.05 * u, cy - 0.04 * u), w, col)
    else: body = ring(cx + 0.24 * u * d) + cap((cx + 0.11 * u * d, cy - 0.04 * u), (cx - 0.2 * u * d, cy - 0.06 * u), w, col)
    return g(body, transform=f'rotate({n(J["tilt"])} {n(cx)} {n(cy)})')


def beard(J, col=GREY):
    u, d, face, (cx, cy) = J['u'], J['d'], J['face'], J['head']
    if face == 'back': return ''
    bx = cx + (0.1 * u * d if face != 'front' else 0)
    return g(path(f'M{n(bx - 0.4 * u)},{n(cy + 0.05 * u)} Q{n(bx - 0.42 * u)},{n(cy + 0.78 * u)} {n(bx)},{n(cy + 0.82 * u)} '
                  f'Q{n(bx + 0.42 * u)},{n(cy + 0.78 * u)} {n(bx + 0.4 * u)},{n(cy + 0.05 * u)} Q{n(bx)},{n(cy + 0.32 * u)} {n(bx - 0.4 * u)},{n(cy + 0.05 * u)} Z', col),
             transform=f'rotate({n(J["tilt"])} {n(cx)} {n(cy)})')


def apron(J, col):
    u, hip, v, r = J['u'], J['hip'], J['v'], J['r']; w = 0.95 * u
    return rpoly([add(add(hip, v, 2.0 * u), r, -0.55 * u), add(add(hip, v, 2.0 * u), r, 0.55 * u), add(add(hip, v, -0.9 * u), r, w), add(add(hip, v, -0.9 * u), r, -w)], 6, col)


def person(name, x, y, h, pose, lit=True, **kw):
    """figure() plus the config's add-ons (glasses, beard, apron), drawn above the shade (a signature at full strength);
    an unlit figure keeps its glasses and beard (signature items) and an Ink apron. Returns (svg, joints)."""
    w = kw.pop('glass_w', 4.0)
    svg, J = figure(name, x, y, h, pose, lit=lit, **kw); add_ = CAST[name].get('add', '').split()
    lit_ = lit and not CAST[name].get('extra')
    if 'apron' in add_ and J['face'] != 'back': svg = svg + apron(J, mix(INK, WOOD, 0.3) if lit_ else INK)
    if 'beard' in add_: svg += beard(J)
    if 'glasses' in add_ and w: svg += glasses(J, w=w)      # glass_w 0: the glasses are off his face (in his hands)
    return svg, J


# ---------------------------------------------------------------- props (frame coords unless said)
def bills(x, y, w, h, rot=0, k=3):
    """a fold of k bills: Cream paper with a Felt-tinted face and a darker fold line"""
    out = ''
    for i in range(k):
        dx, dy = (i - k + 1) * 0.06 * w, (i - k + 1) * 0.05 * h
        out += rect(x - w / 2 + dx, y - h / 2 + dy, x + w / 2 + dx, y + h / 2 + dy, mix(CREAM, FELT, 0.18 + 0.08 * (k - 1 - i)), r=6)
    out += rect(x - w * 0.36, y - h * 0.3, x + w * 0.36, y + h * 0.3, 'none', stroke=mix(CREAM, FELT, 0.5), stroke_width=6, r=4)
    out += ell(x, y, h * 0.18, h * 0.18, mix(CREAM, FELT, 0.5))
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def envelope(x, y, w, h, rot=0):
    """a thick white envelope of rent: Cream, its flap as two folds, a Felt-tinted bill edge peeking out"""
    out = (rect(x - w / 2 + 14, y - h / 2 - 16, x + w / 2 - 30, y - h / 2 + 30, mix(CREAM, FELT, 0.3), r=4) +
           rect(x - w / 2, y - h / 2, x + w / 2, y + h / 2, CREAM, r=8) + rect(x - w / 2, y + h / 2 - 16, x + w / 2, y + h / 2, mix(CREAM, INK, 0.2), r=8) +
           poly([(x - w / 2 + 6, y - h / 2 + 6), (x, y + h * 0.12), (x + w / 2 - 6, y - h / 2 + 6)], mix(CREAM, INK, 0.12)))
    return g(out, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def fine_cue(butt, tip, w=None, r=None, **k):
    """his own cue: the two-tone cue with an Amber joint ring and Cream inlay diamonds on the butt (mother-of-pearl)"""
    out = cue(butt, tip, w, r=r, **k)
    if r is not None:   # props-scale.md 4: the Amber ring at the joint, 0.66 from the tip; no inlay at this taper
        d = sub(butt, tip); L = DRAWN[-1]['length'] / (math.hypot(*d) or 1); a, b = add(tip, d, 0.655 * L), add(tip, d, 0.665 * L)
        return out + cap(a, b, DRAWN[-1]['tip'] + (DRAWN[-1]['butt'] - DRAWN[-1]['tip']) * 0.66, AMBER)
    out += cap(lerp(butt, tip, 0.53), lerp(butt, tip, 0.565), w * 1.12, AMBER)
    for t in (0.14, 0.26, 0.38):
        c = lerp(butt, tip, t); d = sub(tip, butt); l = math.hypot(*d); a = (d[0] / l * w * 0.9, d[1] / l * w * 0.9); q = (-a[1] * 0.45, a[0] * 0.45)
        if c[1] > 1580 - w or (BAND_X[0] - w < c[0] < BAND_X[1] + w and BAND[0] - w < c[1] < BAND[1] + w): continue   # calm zones (rule 5)
        out += poly([add(c, a), add(c, q), add(c, a, -1), add(c, q, -1)], CREAM)
    return out


def case(a, b, w, col=None, tape=False):
    """a cue case from a (butt end) to b: a leather tube, a strap of Amber stitches, Ink end caps; tape = battered corners"""
    col = col or mix(INK, WOOD, 0.45)
    out = cap(a, b, w, col) + cap(lerp(a, b, 0.03), lerp(a, b, 0.09), w * 1.04, mix(col, INK, 0.5)) + cap(lerp(a, b, 0.91), lerp(a, b, 0.97), w * 1.04, mix(col, INK, 0.5))
    out += cap(lerp(a, b, 0.25), lerp(a, b, 0.7), max(6, w * 0.08), mix(col, AMBER, 0.35))     # the zip seam
    if tape:     # strips of old tape across the tube near its top end
        d = sub(b, a); l = math.hypot(*d); e = (d[0] / l, d[1] / l); q = (-e[1] * w * 0.53, e[0] * w * 0.53)
        for t, k in ((0.86, 42), (0.93, 30)):
            c = lerp(a, b, t); out += poly([add(add(c, q), e, -k / 2), add(add(c, q), e, k / 2), add(add(c, q, -1), e, k / 2 + 14), add(add(c, q, -1), e, -k / 2 + 14)], mix(CREAM, INK, 0.3))
    return out


def triangle(cx, cy, s, col=WOOD):
    """a wooden triangle rack seen from above, apex away from us, centroid (cx, cy), side s"""
    tri = [(cx, cy - s * 0.58), (cx + s * 0.5, cy + s * 0.29), (cx - s * 0.5, cy + s * 0.29)]
    inner = [lerp(p, (cx, cy), 0.2) for p in tri]
    d = 'M' + ' L'.join(f'{n(px)},{n(py)}' for px, py in tri) + ' Z M' + ' L'.join(f'{n(px)},{n(py)}' for px, py in inner) + ' Z'
    return (path(d, mix(WOOD, INK, 0.5), fill_rule='evenodd', transform='translate(8 14)', opacity=0.7) +
            path(d, col, fill_rule='evenodd', stroke=col, stroke_width=12, stroke_linejoin='round') +
            path('M' + ' L'.join(f'{n(px)},{n(py)}' for px, py in tri[1:] + tri[:1]), stroke=mix(WOOD, AMBER, 0.45), stroke_width=6))


# ---------------------------------------------------------------- places
BAR_LAMP = (790, 300)      # the bar lamp's bulb (frame coords): right of the HUD box


def bar_view(regulars='', back='', front='', top='', deco='', lamp_=BAR_LAMP):
    """the bar counter seen straight on (frame coords, its own lamp): back wall with one shelf of bottles, the counter top
    at y 1000 and its front to the floor. Layers: back (behind the counter: the barman), regulars (in front of it, on
    stools), top (on the bar top), front (foreground). The lamp's cone lights the wall and counter top."""
    lx, ly = lamp_
    wall = rect(-10, -10, W + 10, 500, NIGHT) + rect(-10, 500, W + 10, 1000, mix(WOOD, INK, 0.3)) + deco
    shelf = rect(-10, 690, W + 10, 706, WOOD)
    for i, (x, bw, bh) in enumerate([(70, 40, 120), (130, 46, 96), (520, 38, 130), (590, 48, 100), (660, 40, 116), (930, 44, 124), (1000, 40, 100)]):
        col = [NIGHT, FELT_D, WOOD, FELT_D, NIGHT, WOOD, FELT_D][i]
        shelf += rect(x - bw / 2, 690 - bh, x + bw / 2, 690, col, r=8) + rect(x - 8, 690 - bh - 34, x + 8, 690 - bh + 6, col, r=4)
    counter = rect(-10, 1000, W + 10, 1036, WOOD) + rect(-10, 1036, W + 10, 1940, mix(WOOD, NIGHT, 0.6)) + rect(-10, 1036, W + 10, 1046, mix(WOOD, INK, 0.6))
    counter += rect(-10, 1560, W + 10, 1576, mix(WOOD, NIGHT, 0.3))     # the foot rail
    cone = [(lx - 60, ly), (lx + 60, ly), (W + 160, 1036), (220, 1036)]
    lamp = (cap((lx, -20), (lx, ly - 76), 4, INK) + rpoly([(lx - 18, ly - 72), (lx + 18, ly - 72), (lx + 62, ly - 8), (lx - 62, ly - 8)], 8, NIGHT) +
            ell(lx, ly + 2, 32, 9, AMBER))
    lip = g(rect(-10, 1000, W + 10, 1006, mix(WOOD, AMBER, 0.4)), clip_path='url(#barcone)')
    defs = f'<defs><clipPath id="barcone">{poly(cone, INK)}</clipPath></defs>'
    return (defs + wall + shelf + back + counter + lip + top + light(cone, (lx + 40, 1018, 380, 40)) + regulars + lamp + front)


EXT_NEON = (676, 300, 930, 368)     # RUNOUT on the front, right of the HUD box and 60 px inside through a 1.1 pan (rule 10)
DOOR = (34, 600, 214, 1330)         # left of the caption column through the camera moves


def exterior(figs='', fore='', door_open=True, rain=True):
    """the Runout from the street at night (frame coords): brick front, the door (open: lit Amber inside), one lit window,
    the RUNOUT neon, the sidewalk and the lot; figs between the front and the rain, fore over everything"""
    x0, y0, x1, y1 = DOOR
    front = rect(-10, 120, W + 10, 1330, mix(WOOD, INK, 0.45)) + rect(-10, 100, W + 10, 140, mix(WOOD, INK, 0.65))
    front += ''.join(rect(-10, y, W + 10, y + 4, mix(WOOD, INK, 0.6)) for y in range(220, 1330, 74))     # brick courses
    win = (300, 620, 600, 900)
    front += rect(win[0] - 16, win[1] - 16, win[2] + 16, win[3] + 16, NIGHT) + rect(*win, mix(AMBER, WOOD, 0.35))
    front += rect((win[0] + win[2]) / 2 - 6, win[1], (win[0] + win[2]) / 2 + 6, win[3], NIGHT) + rect(win[0], 750, win[2], 762, NIGHT)
    front += rect(x0 - 18, y0 - 18, x1 + 18, y1, NIGHT)
    front += rect(x0, y0, x1, y1, AMBER if door_open else mix(NIGHT, WOOD, 0.35))
    if door_open: front += poly([(x0, y0), (x0 + 70, y0 + 40), (x0 + 70, y1 + 30), (x0, y1)], mix(NIGHT, WOOD, 0.4))   # the door swung in
    walk = rect(-10, 1330, W + 10, 1380, mix(NIGHT, GREY, 0.18)) + rect(-10, 1380, W + 10, 1940, INK)
    spill = poly([(win[0], 1380), (win[2], 1380), (win[2] + 120, 1940), (win[0] - 80, 1940)], mix(INK, AMBER, 0.1))
    if door_open: spill += poly([(x0, 1330), (x1, 1330), (x1 + 70, 1380), (x0 - 20, 1380)], mix(NIGHT, AMBER, 0.35))
    dark = rect(-10, -10, W + 10, 1940, INK, opacity=0.25)
    sign = neon(*EXT_NEON, s=1.0)
    drops = ''
    if rain:
        import random
        rnd = random.Random(7)
        for _ in range(70):
            x, y = rnd.uniform(-20, W), rnd.uniform(0, 1600)
            if 284 - 60 < y < 470 + 60 and x < 680: continue          # none in the HUD box
            if 1030 < y < 1340 and 220 < x < 860: continue           # none in the caption band
            drops += cap((x, y), (x - 10, y + 46), 6, mix(NIGHT, CREAM, 0.3), opacity=0.55)
    return front + dark + spill + walk + sign + figs + drops + fore


# ---------------------------------------------------------------- scene helpers shared by both reels
def mid_shade(J, up=350):
    m = lerp(J['hip'], J['neck'], 0.5); return ((m[0] - 1000, m[1] - up), m)


def photo():
    """stage deco: an old framed team photo on the wall left of the lamp (frame x 25-270 in the mid): breaks up the
    lit wall (rule 6) and stays dark enough for the HUD box"""
    fr = rect(432, 630, 512, 745, mix(WOOD, INK, 0.25)) + rect(438, 636, 506, 739, mix(NIGHT, GREY, 0.12))
    ppl = ''.join(ell(x, 676, 6, 7, mix(NIGHT, GREY, 0.3)) + rect(x - 8, 684, x + 8, 712, mix(NIGHT, GREY, 0.3), r=4) for x in (454, 472, 490))
    return fr + ppl + rect(438, 712, 506, 739, mix(NIGHT, FELT_D, 0.6))


def insert_hand(pose, tip, s, rot, flip=False, sleeve=NAVY, **kw):
    """an insert hand placed by where a point of it lands: tip = frame point of hand coords (1.3, 0)"""
    w = sub(tip, sub(to_world(0, 0, s, rot, flip, (1.3, 0)), (0, 0)))
    return lambda layer='all': hand(pose, *w, s, rot=rot, flip=flip, sleeve=sleeve, layer=layer, **kw)


def near_rail(y=1400):
    """the near rail across an insert's lower half (Wood, a 6 px lit top edge): the second element (rule 10.5)"""
    return rect(-10, y, W + 10, y + 120, mix(WOOD, INK, 0.2)) + rect(-10, y, W + 10, y + 6, mix(WOOD, AMBER, 0.45))


def regulars(xs, top, seed, facing, bulb, u=100.0, seat=1190, feet=1560, roll=-14):
    """a row of seated regulars at the bar (frame coords), not clones (rule 10.2): returns (figures, row) for CROWDS"""
    row = crowd_row(xs, top, seed=seed); figs = []
    for x, b, t in row:
        pose = dict(facing=facing, head=-8, roll=roll + (x % 7), seat=seat, feet=(-0.5, 0.45), armL=(-0.3, 1.6), armR=(-0.3, 1.6), shoulders=0.25)
        h = BUILDS_H[CAST[b]['build']] * u; J0 = rig(CAST[b], x, feet, h, pose)
        dy = t + 0.52 * u - J0['head'][1]; pose['seat'] = seat + dy
        figs.append(figure(b, x, feet + dy, h, dict(pose), lit=False, bulb=bulb))
    return figs, row


BUILDS_H = {'avg': 7.0, 'tall': 7.6, 'wide': 6.4}


def barman(x, top, u, pose, lit=True):
    h, y = placed('hp_barman', x, top, u, pose); J0 = rig(CAST['hp_barman'], x, y, h, pose)
    return person('hp_barman', x, y, h, pose, lit=lit, shade=mid_shade(J0) if lit else None, bulb=BAR_LAMP)


def hero_shade(J, op=0.68):
    nk = J['neck']; return ((nk[0], nk[1] - 1000), (nk[0], nk[1] - 16), op)
