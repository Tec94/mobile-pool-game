"""Parts for story-never-missed (and the-line, which imports person() and the shared props): new cast configs on the one
rig (ponytail, bartender, boy, her), person() = figure() plus each config's add-on shapes (ponytail, beard, apron, bob,
scarf) and bare arms, and the small props this reel adds (quarters, keys, cue case, stool, triangle rack, headset)."""
from .core import *
from .figure import rig, parts, colours, CAST, BUILDS, LEGS, figure

BLUE = '#4B98EE'                       # the boy's cap (art-direction.md 4)
VEST = mix(INK, GREY, 0.22)            # "Ink leather vest", one step off Ink so a lit figure keeps value separation (rule 9.4)
BOB = mix(INK, GREY, 0.16)             # her black bob, lit
BUILDS.setdefault('lean', dict(heads=7.2, torso=2.45, sw=1.85, hw=1.3, sd=1.0, hd=0.95))
BUILDS.setdefault('slim', dict(heads=7.0, torso=2.3, sw=1.62, hw=1.45, sd=0.95, hd=1.05))
BUILDS.setdefault('child', dict(heads=4.6, torso=1.55, sw=1.8, hw=1.4, sd=1.05, hd=1.0))
BUILDS.setdefault('wide_tall', dict(heads=7.0, torso=2.45, sw=2.5, hw=2.1, sd=1.5, hd=1.65))
CAST.update({
    'nm_ponytail': dict(build='lean', top=VEST, legs=LEGS, hair=mix(WOOD, INK, 0.7), head='short', bare=True, add='ponytail', sig={'top'}),
    'nm_barman': dict(build='wide_tall', top=mix(GREY, INK, 0.45), legs=LEGS, head='bald', add='beard', sig={'beard'}),
    'nm_boy': dict(build='child', top=mix(BLUE, INK, 0.62), legs=LEGS, hair=BLUE, head='cap', sig={'hair'}),
    'tl_her': dict(build='slim', top=mix(GREY, INK, 0.45), legs=mix(GREY, INK, 0.62), hair=BOB, head='short', add='bob scarf', sig={'scarf'}),
})
CHILD_ARMS = 0.72     # a child's arm is shorter: the rig's arm drawn at 0.72 (reach), so a hanging hand stays at the hip


def addons(cfg, J, col):
    """[(key, svg)] drawn over the figure: col(key) gives the colour (lit or Ink)"""
    u, d, face, hc = J['u'], J['d'], J['face'], J['head']; tilt = J['tilt']; out = []
    tf = lambda body: g(body, transform=f'rotate({n(tilt)} {n(hc[0])} {n(hc[1])})')
    for a in cfg.get('add', '').split():
        if a == 'ponytail' and face != 'front':     # a tie at the back of the head and a tail down the nape
            back = -d if face in ('side', 'tq') else 0
            top = (hc[0] + back * 0.3 * u, hc[1] - 0.1 * u)
            out.append(('hair', tf(cap(top, (top[0] + back * 0.22 * u, top[1] + 0.75 * u), 0.3 * u, col('hair')) + ell(*top, 0.16 * u, 0.12 * u, col('hair')))))
        elif a == 'beard':     # grey beard on the jaw; from behind its edges show past the head
            if face != 'back':
                bx = hc[0] + (0.1 * u * d if face != 'front' else 0)
                out.append(('beard', tf(path(f'M{n(bx - 0.4 * u)},{n(hc[1] + 0.05 * u)} Q{n(bx - 0.42 * u)},{n(hc[1] + 0.78 * u)} {n(bx)},{n(hc[1] + 0.82 * u)} '
                                         f'Q{n(bx + 0.42 * u)},{n(hc[1] + 0.78 * u)} {n(bx + 0.4 * u)},{n(hc[1] + 0.05 * u)} Q{n(bx)},{n(hc[1] + 0.32 * u)} {n(bx - 0.4 * u)},{n(hc[1] + 0.05 * u)} Z', col('beard')))))
        elif a == 'bob':       # a black bob: crown to the jaw, a straight cut, a fringe from the front
            w, cut = 0.5 * u, hc[1] + 0.42 * u
            if face == 'back': body = path(f'M{n(hc[0] - w)},{n(cut)} V{n(hc[1] - 0.05 * u)} A{n(w)},{n(0.6 * u)} 0 0,1 {n(hc[0] + w)},{n(hc[1] - 0.05 * u)} V{n(cut)} Z', col('hair'))
            elif face == 'front': body = (path(f'M{n(hc[0] - w)},{n(cut)} V{n(hc[1] - 0.05 * u)} A{n(w)},{n(0.6 * u)} 0 0,1 {n(hc[0] + w)},{n(hc[1] - 0.05 * u)} V{n(cut)} '
                                               f'H{n(hc[0] + 0.32 * u)} V{n(hc[1] - 0.15 * u)} H{n(hc[0] - 0.32 * u)} V{n(cut)} Z', col('hair')))
            else:      # tq / side: the hair sweeps back from a fringe over the brow to a cut at the jaw behind
                fx = hc[0] + 0.34 * u * d
                body = path(f'M{n(fx)},{n(hc[1] - 0.12 * u)} Q{n(hc[0] + 0.2 * u * d)},{n(hc[1] - 0.66 * u)} {n(hc[0] - 0.3 * u * d)},{n(hc[1] - 0.5 * u)} '
                            f'Q{n(hc[0] - 0.6 * u * d)},{n(hc[1] - 0.2 * u)} {n(hc[0] - 0.52 * u * d)},{n(cut)} H{n(hc[0] - 0.05 * u * d)} '
                            f'Q{n(hc[0] - 0.1 * u * d)},{n(hc[1])} {n(fx)},{n(hc[1] - 0.12 * u)} Z', col('hair'))
            out.append(('hair', tf(body)))
        elif a == 'scarf':     # a red loop at the neck and its tail hanging down her chest (or back)
            nk = J['neck']; v, r = J['v'], J['r']; side = 0.25 * (1 if face in ('back', 'front') else d)
            loop = ell(*add(nk, v, -0.15 * u), 0.62 * u if face in ('back', 'front') else 0.46 * u, 0.26 * u, col('scarf'), rot=J['tilt'])
            a0 = add(add(nk, v, -0.25 * u), r, side * u); a1 = add(add(a0, v, -1.7 * u), r, 0.08 * u)
            out.append(('scarf', loop + cap(a0, a1, 0.34 * u, col('scarf')) + rect(a1[0] - 0.19 * u, a1[1] - 0.05 * u, a1[0] + 0.19 * u, a1[1] + 0.2 * u, col('scarf'), r=3)))
    return out


def apron(J, col):
    """the barman's Ink apron over the front of his torso (front and tq views)"""
    u, hip, v, r = J['u'], J['hip'], J['v'], J['r']; w = 0.95 * u
    p = [add(add(hip, v, 2.0 * u), r, -0.55 * u), add(add(hip, v, 2.0 * u), r, 0.55 * u), add(add(hip, v, -0.9 * u), r, w), add(add(hip, v, -0.9 * u), r, -w)]
    return rpoly(p, 6, col)


def person(name, x, y, h, pose, lit=True, rim=4.0, bulb=None, shade=None, over='', apron_=False):
    """figure() for any cast member, plus the add-ons and bare arms of the new configs; returns (svg, joints).
    The add-ons sit above the body; a lit add-on is not shaded (a signature colour at full strength)."""
    cfg = CAST[name]
    if name == 'nm_boy': pose = dict(pose, reach={s: CHILD_ARMS for s in 'LR'} | pose.get('reach', {}))
    if not (cfg.get('add') or cfg.get('bare')):
        return figure(name, x, y, h, pose, lit=lit, rim=rim, bulb=bulb, shade=shade, over=over)
    J = rig(cfg, x, y, h, pose); P = parts(cfg, J); C = colours(cfg); J['rim'] = ''
    C.update(beard=GREY, scarf=RED); arms = [e for v in J['arm'].values() for e in v]
    if cfg.get('bare'):   # the arms in Skin (the vest has no sleeves)
        P = [(('skin' if k == 'top' else 'skinshade') if e in arms and k in ('top', 'topshade') else k, f) for e in P for k, f in [e]]
        arms = [(('skin' if k == 'top' else 'skinshade') if k in ('top', 'topshade') else k, f) for k, f in arms]
        J['arm'] = {s: [(('skin' if k == 'top' else 'skinshade') if k in ('top', 'topshade') else k, f) for k, f in v] for s, v in J['arm'].items()}
        C['skinshade'] = mix(SKIN, INK, 0.3)
    J['sil'] = ''.join(f('#000') for e in P if e not in arms for f in e[1:])
    if lit and not cfg.get('extra'):
        out = ''.join(f(C[k]) for k, f in P)
        if apron_: out += apron(J, mix(INK, WOOD, 0.3))
        add_ = ''.join(s for _, s in addons(cfg, J, lambda k: C.get(k, C['hair'])))
        if shade:
            b, m = shade[:2]; op = shade[2] if len(shade) > 2 else 0.45; L = sub(b, m); d = math.hypot(*L); L = (L[0] / d, L[1] / d); q = (-L[1], L[0]); mid = uid('shade')
            half = [add(m, q, 9000), add(m, q, -9000), add(add(m, q, -9000), L, -9000), add(add(m, q, 9000), L, -9000)]
            mask = (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-9000" y="-9000" width="18000" height="18000">'
                    + ''.join(f('#FFFFFF') for _, f in P) + '</mask></defs>')
            out += mask + poly(half, INK, opacity=op, mask=f'url(#{mid})')
        out += add_ + ''.join(f(C[k]) for s in over for k, f in J['arm'].get(s, []))
        return out, J
    sig = cfg.get('sig', set()); sig = sig | {s + 'band' for s in sig} | ({'topshade'} if 'top' in sig else set())
    out = ''.join(f(C[k] if k in sig else INK) for k, f in P)
    if apron_: out += apron(J, INK)
    out += ''.join(s for _, s in addons(cfg, J, lambda k: C[k] if k in sig else INK))
    if rim and bulb:
        v = sub(bulb, J['neck']); d = math.hypot(*v); cid = uid('hip')
        J['rim'] = (f'<defs><clipPath id="{cid}"><rect x="-9000" y="-9000" width="18000" height="{n(9000 + J["hip"][1])}"/></clipPath></defs>' +
                    g(g(''.join(f(AMBER) for _, f in P), transform=f'translate({n(v[0] / d * rim)} {n(v[1] / d * rim)})'), clip_path=f'url(#{cid})'))
    return out, J


def placed(name, x, top, u, pose):
    """(height, feet y) that put the head's top on frame y top, head unit u"""
    cfg = CAST[name]; h = BUILDS[cfg['build']]['heads'] * u
    if name == 'nm_boy': pose = dict(pose, reach={s: CHILD_ARMS for s in 'LR'} | pose.get('reach', {}))
    J = rig(cfg, x, 0, h, pose); return h, top + 0.52 * u - J['head'][1]


def head_box(J, f=None):
    from .stage import to_frame
    (cx, cy), hx, hy = J['head'], 0.42 * J['u'], 0.52 * J['u']; box = (cx - hx, cy - hy, cx + hx, cy + hy)
    if not f: return box
    a, b = to_frame(f, box[:2]), to_frame(f, box[2:]); return (*a, *b)


# ---------------------------------------------------------------- props
def quarters(x, y, r, k, tilt=0.38):
    """a stack of k quarters seen from the side, bottom centre (x, y), radius r: Amber discs with 3 px gaps"""
    t = max(6, r * 0.16); out = ''
    for i in range(k):
        cy = y - i * (t + 3)
        out += ell(x, cy, r, r * tilt, mix(AMBER, INK, 0.35)) + rect(x - r, cy - t, x + r, cy, mix(AMBER, INK, 0.35)) + ell(x, cy - t, r, r * tilt, AMBER)
    return out


def keys(x, y, s, rot=0):
    """a truck key on its ring (the ring hangs from (x, y)), s = key length: Cream ring and blade, an Ink head"""
    ring = ell(x, y + 0.22 * s, 0.2 * s, 0.2 * s, 'none', stroke=CREAM, stroke_width=n(0.06 * s))
    head = rect(x - 0.2 * s, y + 0.4 * s, x + 0.2 * s, y + 0.75 * s, mix(INK, GREY, 0.3), r=8)
    blade = rect(x - 0.07 * s, y + 0.72 * s, x + 0.07 * s, y + 1.25 * s, CREAM, r=3) + rect(x + 0.04 * s, y + 0.92 * s, x + 0.13 * s, y + 1.0 * s, CREAM)
    tag_ = rect(x - 0.34 * s, y + 0.3 * s, x - 0.12 * s, y + 0.62 * s, AMBER, r=6, transform=f'rotate(-20 {n(x - 0.2 * s)} {n(y + 0.4 * s)})')
    return g(ring + tag_ + head + blade, transform=f'rotate({n(rot)} {n(x)} {n(y)})' if rot else None)


def cue_case(a, b, w, col=None):
    """a cue case from a to b, w wide: a Wood tube with an Ink cap band at each end"""
    col = col or mix(WOOD, INK, 0.2)
    return cap(a, b, w, col) + cap(lerp(a, b, 0.04), lerp(a, b, 0.1), w * 1.06, mix(col, INK, 0.5)) + cap(lerp(a, b, 0.9), lerp(a, b, 0.96), w * 1.06, mix(col, INK, 0.5))


def stool(x, seat_y, floor_y, w=70, col=WOOD, upside=False):
    """a bar stool: round seat, one post, a foot ring; upside down = legs up (closing time, on the bar top)"""
    if upside:
        return rect(x - w / 2, seat_y - 14, x + w / 2, seat_y + 4, col, r=8) + cap((x - w * 0.35, seat_y - 14), (x - w * 0.5, seat_y - 0.9 * (seat_y - floor_y)), 10, col) + \
            cap((x + w * 0.35, seat_y - 14), (x + w * 0.5, seat_y - 0.9 * (seat_y - floor_y)), 10, col)
    return (rect(x - w / 2, seat_y, x + w / 2, seat_y + 18, col, r=8) + rect(x - 6, seat_y + 18, x + 6, floor_y, col) +
            rect(x - w * 0.38, seat_y + 0.6 * (floor_y - seat_y), x + w * 0.38, seat_y + 0.6 * (floor_y - seat_y) + 8, col))


def triangle(cx, cy, s, rot=0, col=WOOD, balls=None):
    """a wooden triangle rack, centroid (cx, cy), side s, seen from above; balls = fill colour of the soft racked balls"""
    out = ''
    if balls:
        r = s * 0.095
        for row in range(5):
            for i in range(row + 1):
                bx = cx + (i - row / 2) * 2.05 * r; by = cy - s * 0.29 + row * 1.78 * r + r * 0.3
                out += ell(bx, by, r, r, balls)
    tri = [(cx, cy - s * 0.58), (cx + s * 0.5, cy + s * 0.29), (cx - s * 0.5, cy + s * 0.29)]
    inner = [lerp(p, (cx, cy), 0.16) for p in tri]
    frame_ = path('M' + ' L'.join(f'{n(px)},{n(py)}' for px, py in tri) + ' Z M' + ' L'.join(f'{n(px)},{n(py)}' for px, py in inner) + ' Z', col, fill_rule='evenodd',
                  stroke=col, stroke_width=8, stroke_linejoin='round')
    return g(out + frame_, transform=f'rotate({n(rot)} {n(cx)} {n(cy)})' if rot else None)


def headset(J, col=CREAM):
    """a headset on a head (back view): a band over the crown, two ear cups, a boom mic forward"""
    u, (cx, cy) = J['u'], J['head']
    band = path(f'M{n(cx - 0.47 * u)},{n(cy)} A{n(0.47 * u)},{n(0.58 * u)} 0 0,1 {n(cx + 0.47 * u)},{n(cy)}', stroke=col, stroke_width=n(0.09 * u))
    return band + ell(cx - 0.47 * u, cy + 0.05 * u, 0.13 * u, 0.2 * u, col) + ell(cx + 0.47 * u, cy + 0.05 * u, 0.13 * u, 0.2 * u, col)
