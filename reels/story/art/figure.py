"""The figure rig (art-direction.md 3-4): one rig, one config per character. Faceless silhouettes built from capsules and
round-cornered trapezoids; emotion is posture: lean, head, shoulders, hands (IK targets), feet, facing (back, tq, side).
figure() returns (svg, joints) so a scene can hang a cue, a wallet or a pint on a hand."""
from .core import *

# heads tall, torso length, shoulder and hip width (back view), shoulder and hip depth (side view), all in head units
BUILDS = {'avg': dict(heads=7.0, torso=2.35, sw=2.05, hw=1.5, sd=1.15, hd=1.1),
          'tall': dict(heads=7.6, torso=2.6, sw=1.8, hw=1.3, sd=1.0, hd=0.95),
          'wide': dict(heads=6.4, torso=2.15, sw=2.55, hw=2.05, sd=1.45, hd=1.6),
          # batch (dad-412, winner-stays-on): arm scales the arm segments (children), default 1
          'big': dict(heads=7.0, torso=2.4, sw=2.45, hw=1.85, sd=1.45, hd=1.45),
          'thin': dict(heads=6.5, torso=2.2, sw=1.7, hw=1.25, sd=0.95, hd=0.9),
          'lean': dict(heads=7.2, torso=2.45, sw=1.95, hw=1.3, sd=1.0, hd=0.95),
          'boy': dict(heads=4.5, torso=1.5, sw=1.75, hw=1.35, sd=1.05, hd=1.0, arm=0.6),
          'girl': dict(heads=5.5, torso=1.85, sw=1.75, hw=1.35, sd=1.0, hd=0.95, arm=0.78)}
# one config per character; sig = the parts that keep their colour out of the light
LEGS = mix(GREY, INK, 0.7)    # rev 3 value separation: a lit figure has no Ink or Night part
FLANNEL, CARDIGAN, OVERALLS = '#A8323F', '#2A8C5A', '#2F7D64'    # art-direction 4: dad's red flannel, the old man's cardigan, the girl's overalls
CAST = {'hero': dict(build='avg', top=GREY, legs=LEGS, hair=mix(WOOD, INK, 0.6), head='short', hood=True, sig={'top', 'hood'}),
        'buddy': dict(build='wide', top=DENIM, legs=LEGS, hair=LEGS, hat=ORANGE, head='beanie', collar=True, hem=-0.12, sig={'hat'}),
        'extra_avg': dict(build='avg', head='short', extra=True), 'extra_tall': dict(build='tall', head='bald', extra=True),
        'extra_wide': dict(build='wide', head='cap', extra=True),
        'bride': dict(build='avg', head='short', extra=True, top=CREAM, sig={'top'}),   # rule 10.3: Cream torso, Ink head
        # batch: dad-412 (dad young and old, the hero as a boy, his daughter), winner-stays-on (old man, ponytail)
        'dad': dict(build='big', top=FLANNEL, legs=LEGS, hair=mix(WOOD, INK, 0.6), head='short', mustache=True, sig={'top'}),
        'dad_old': dict(build='big', top=FLANNEL, legs=LEGS, hair=mix(GREY, CREAM, 0.35), head='short', mustache=True, sig={'top'}),
        'boy': dict(build='boy', top=GREY, legs=LEGS, hair=mix(WOOD, INK, 0.6), head='short', hood=True, sig={'top', 'hood'}),
        'girl': dict(build='girl', top=OVERALLS, legs=OVERALLS, hair=mix(WOOD, INK, 0.45), head='short', sig={'top', 'legs'}),
        'oldman': dict(build='thin', top=CARDIGAN, legs=LEGS, hair=mix(GREY, CREAM, 0.35), hat=mix(WOOD, AMBER, 0.2), head='flatcap', sig={'top', 'hat'}),
        'ponytail': dict(build='lean', top=mix(WOOD, INK, 0.72), legs=LEGS, hair=mix(WOOD, INK, 0.55), head='ponytail', bare=True, sig={'top'})}
VIEW = {'back': 1.0, 'front': 1.0, 'tq': 0.72, 'side': 0.0}       # back-width share of the projected torso


def rig(cfg, x, y, h, pose):
    """joints of a figure standing on (x, y), h tall. pose: facing back|tq|side, dir +1 (right) / -1, lean (deg toward dir),
    head (deg: + thrown back, - dropped), shoulders (0-1 raised), hip (shift, head units), bend (0-1 torso folded away from us),
    armL / armR = (dx, dy) hand target from the shoulder in head units (dx toward dir; outward in back view) or ('at', x, y),
    elbowL / elbowR = +1/-1, feet = (dxL, dxR) from the hip centre. Rev 3 extras: broad (shoulder and hip width x, a near camera),
    torso (torso length x, to push the hips off a close frame), head_dx (head shift, head units), reach {side: k} (an arm
    pointing into the picture drawn at k of its length: the one foreshortening allowed), arms ('L', 'R' or 'LR' drawn),
    armw (one capsule per arm of this width, units), mitten (w, h, deg: a flat hand in units), nohand (sides whose hand
    another drawing replaces, such as an insert hand). Rev 4: up (the posture table's arms up: elbows may rise), flat
    {side: (w, h)} (an open flat mitten, long axis vertical, thumb up: a hand beside a head, rule 10.1)"""
    b = BUILDS[cfg['build']]; u = h / b['heads']; T = b['torso'] * (1 - 0.55 * pose.get('bend', 0)) * pose.get('torso', 1); L = b['heads'] - 1.25 - b['torso']
    face, d = pose.get('facing', 'back'), pose.get('dir', 1); k = VIEW[face]; back = face in ('back', 'front')
    lean = math.radians(pose.get('lean', 0)); v = (math.sin(lean) * d, -math.cos(lean)); r = (math.cos(lean), math.sin(lean) * d)
    hip = (x + pose.get('hip', 0) * u * (d if not back else 1), pose.get('seat', y - L * u * 0.985))   # seat: hip on a stool, feet on y
    neck = add(hip, v, T * u)
    sw = (b['sw'] * k + b['sd'] * (1 - k)) * u * pose.get('broad', 1); hw = (b['hw'] * k + b['hd'] * (1 - k)) * u * pose.get('broad', 1)
    base = add(neck, v, -(0.18 - 0.3 * pose.get('shoulders', 0)) * u)
    # anatomical left/right on screen: back view left = screen left; side view facing right shows the right side
    side = {'L': -1, 'R': 1} if face != 'side' else {'L': -0.25 * d, 'R': 0.25 * d}
    J = dict(u=u, hip=hip, neck=neck, v=v, r=r, d=d, face=face, sw=sw, hw=hw, k=k, pose=pose)
    near = 'R' if d > 0 else 'L'
    J['near'] = near if face == 'side' else ('L' if d > 0 else 'R')   # tq: the arm away from the turn is the visible one
    for s in 'LR':
        S = add(add(base, r, side[s] * (sw / 2 - 0.3 * u)), v, -0.15 * u); J['S' + s] = S
        t = pose.get('arm' + s, (-0.05, 2.55))
        if t[0] == 'at': tgt = t[1:]
        else:
            ox = t[0] * u * (d if not back else side[s]); tgt = (S[0] + ox, S[1] + t[1] * u)
        bend = pose.get('elbow' + s, (d if not back else -side[s])); fk = pose.get('reach', {}).get(s, 1.0)
        k1, k2 = fk if isinstance(fk, tuple) else (fk, fk)     # (upper, fore): an arm toward the camera shortens unevenly
        k1, k2 = k1 * b.get('arm', 1), k2 * b.get('arm', 1)        # a child's shorter arms
        if bend == 'down': bend = max((1, -1), key=lambda e: ik(S, tgt, 1.45 * u * k1, 1.25 * u * k2, e)[0][1])   # the lower elbow
        J['E' + s], J['H' + s] = ik(S, tgt, 1.45 * u * k1, 1.25 * u * k2, bend)
        if s in pose.get('straight', ''):    # a straight arm foreshortened toward us: still never drawn under 2.3 units (rev 3)
            if dist(S, tgt) < 2.3 * u * b.get('arm', 1): raise ValueError(f'arm {s} draws {dist(S, tgt) / u:.2f} units: move the prop (rule 3)')
            J['E' + s], J['H' + s] = lerp(S, tgt, 0.5), tgt
        elif s in pose.get('arms', 'LR') and not pose.get('up') and J['E' + s][1] < S[1] - 0.05 * u:
            raise ValueError(f'elbow {s} above the shoulder line (rule 3)')
        fx = pose.get('feet', (-0.35, 0.35))[0 if s == 'L' else 1]
        Hs = add(hip, r, (side[s] if face != 'side' else side[s] * 0.6) * (hw / 2 - 0.32 * u))
        F = (hip[0] + fx * u * (d if face == 'side' else 1), y - pose.get('lift' + s, 0) * u)
        J['K' + s], J['F' + s] = ik(Hs, F, L / 2 * u, L / 2 * u, pose.get('knee', -d if face == 'side' else -side[s] * 0.2))
        J['P' + s] = Hs
    a = math.radians(pose.get('head', 0)); hd = 0.78 * u; J['drop'] = min(1.0, max(0.0, -pose.get('head', 0) / 60))
    if back:     # a dropped head sinks between the shoulders; a raised one shows more neck
        J['head'] = add(add(neck, v, hd * (1 + 0.6 * math.sin(a)) - 0.05 * u), r, pose.get('head_dx', 0) * u)
    else:
        rot = math.atan2(v[0], -v[1]) - a * d
        J['head'] = (neck[0] + math.sin(rot) * hd + (0.06 * u * d if face == 'tq' else 0), neck[1] - math.cos(rot) * hd)
    J['tilt'] = math.degrees(math.atan2(v[0], -v[1])) - pose.get('head', 0) * d * (0 if face in ('back', 'front') else 1) + pose.get('roll', 0)
    return J


def parts(cfg, J):
    """[(colour key, svg(colour) -> str)] in paint order"""
    u, d, face, v, r = J['u'], J['d'], J['face'], J['v'], J['r']; P = []
    far, near = ('L', 'R') if J['near'] == 'R' else ('R', 'L')
    rr = min(24.0, 0.28 * u)

    def leg(s, key):
        P.append((key, lambda c, s=s: cap(J['K' + s], J['F' + s], 0.46 * u, c) + cap(J['P' + s], J['K' + s], 0.54 * u, c)))
        P.append(('shoe', lambda c, s=s: ell(J['F' + s][0] + (0.18 * u * d if face == 'side' else 0), J['F' + s][1] - 0.08 * u, 0.3 * u, 0.13 * u, c)))

    pose = J['pose']; A = J.setdefault('arm', {})

    def arm(s, key):
        if s not in pose.get('arms', 'LR'): return
        if cfg.get('bare'): key = 'bare' if key == 'top' else 'bareshade'     # bare arms under a vest (ponytail)
        aw = pose.get('armw'); hx, ex = J['H' + s], J['E' + s]; mine = []
        if aw: mine.append((key, lambda c, s=s: cap(J['S' + s], J['H' + s], aw * u, c)))     # rev 3: one capsule, no joint bumps
        else: mine.append((key, lambda c, s=s: cap(J['S' + s], J['E' + s], 0.42 * u, c) + cap(J['E' + s], J['H' + s], 0.36 * u, c)))
        ang = math.degrees(math.atan2(hx[0] - ex[0], hx[1] - ex[1])); tip = add(hx, polar(ang, 0.12 * u))
        if s in pose.get('flat', {}):     # rev 4: open, long axis vertical, the thumb up on the side toward the face
            fw, fh = pose['flat'][s]; t = -d if face not in ('back', 'front') else (1 if s == 'L' else -1)    # toward the face
            mine.append(('skin', lambda c, hx=hx, fw=fw, fh=fh, t=t: ell(hx[0], hx[1], fw / 2 * u, fh / 2 * u, c) +
                         cap((hx[0] + t * 0.1 * u, hx[1] - 0.02 * u), (hx[0] + t * 0.2 * u, hx[1] - 0.26 * u), 0.1 * u, c)))
        elif pose.get('mitten'):
            mw, mh, mr = pose['mitten']; mine.append(('skin', lambda c, hx=hx: ell(hx[0], hx[1], mw / 2 * u, mh / 2 * u, c, rot=mr)))
        elif s not in pose.get('nohand', ''):
            mine.append(('skin', lambda c, tip=tip, ang=ang, hx=hx: ell(tip[0], tip[1], 0.17 * u, 0.24 * u, c, rot=-ang) +
                         cap(hx, add(hx, polar(ang - 50 * (1 if s == 'R' else -1) * (d if face not in ('back', 'front') else 1), 0.22 * u)), 0.12 * u, c)))
        P.extend(mine); A[s] = mine

    def torso(key):
        # 8 points [neckL, shoulderL, waistL, hemL, hemR, waistR, shoulderR, neckR] as (up from the hip, across): back-view
        # widths blended with side-view depths (back on the left, chest and belly toward dir)
        b = BUILDS[cfg['build']]; T = dist(J['hip'], J['neck']) / u; k = J['k']; hem = cfg.get('hem', -0.35)
        sw, hw, sd, hd = (b[q] / 2 * J['pose'].get('broad', 1) for q in ('sw', 'hw', 'sd', 'hd'))
        sl = J['pose'].get('slope', 0)    # extra shoulder drop in units (hunched)
        back = [(T - 0.02, -0.3), (T - 0.32 - sl, -sw), (0.95, -hw - 0.04), (hem, -hw), (hem, hw), (0.95, hw + 0.04), (T - 0.32 - sl, sw), (T - 0.02, 0.3)]
        prof = [(T - 0.02, -0.3), (T - 0.35, -sd * 0.95), (0.95, -hd * 0.8), (hem, -hd), (hem, hd * 0.95), (0.8, hd), (T - 0.62, sd), (T - 0.02, 0.16)]
        q = [((a1 * k + a2 * (1 - k)), (b1 * k + b2 * d * (1 - k))) for (a1, b1), (a2, b2) in zip(back, prof)]
        rs = rr / u; cen = sum(p[1] for p in q) / len(q)
        q = [(a - rs if i in (0, 7) else a + rs if i in (3, 4) else a, bb - rs * (1 if bb > cen else -1)) for i, (a, bb) in enumerate(q)]
        pts_ = [add(add(J['hip'], v, a * u), r, bb * u) for a, bb in q]
        P.append((key, lambda c: rpoly(pts_, rr, c)))
    if face == 'side':
        leg(far, 'legshade'); arm(far, 'topshade'); leg(near, 'legs'); torso('top')
    else:
        leg('L', 'legs'); leg('R', 'legs')
        if face == 'tq': arm('L' if d > 0 else 'R', 'topshade')
        torso('top')
    hc, hx, hy = J['head'], 0.42 * u, 0.52 * u        # rule 2: always upright 0.84 x 1.04 units
    P.append(('skin' if face != 'back' else 'nape', lambda c: cap(J['neck'], lerp(J['neck'], hc, 0.6), 0.44 * u, c)))
    if cfg.get('hood'):   # hood down, bunched at the neck
        hb = add(J['neck'], v, -0.08 * u)
        P.append(('hood', lambda c: ell(hb[0] - 0.1 * u * d * (face not in ('back', 'front')), hb[1], 0.62 * u if face != 'side' else 0.42 * u, 0.24 * u, c, rot=J['tilt'])))
    if cfg.get('collar'):
        cb = add(J['neck'], v, 0.02 * u)
        P.append(('topshade', lambda c: ell(cb[0] - 0.06 * u * d * (face == 'side'), cb[1], 0.5 * u if face != 'side' else 0.34 * u, 0.2 * u, c, rot=J['tilt'])))
    if cfg.get('head') == 'ponytail': ponytail(J, hc, P)      # behind the head
    head(cfg, J, hc, hx, hy, P)
    if cfg.get('mustache') and face != 'back':    # a shape on the head (art-direction 3), under the nose on the side he faces
        mx = hc[0] + (0.2 * u * d if face == 'side' else 0.1 * u * d if face == 'tq' else 0)
        P.append(('hair', lambda c: ell(mx, hc[1] + 0.2 * u, 0.2 * u if face != 'side' else 0.14 * u, 0.075 * u, c, rot=J['tilt'])))
    if face in ('back', 'front'): arm('L', 'top'); arm('R', 'top')
    elif face == 'tq': arm('R' if d > 0 else 'L', 'top')
    else: arm(near, 'top')
    return P


def head(cfg, J, hc, hx, hy, P):
    u, d, face, tilt = J['u'], J['d'], J['face'], J['tilt']; kind = cfg.get('head', 'short')
    tf = lambda body: g(body, transform=f'rotate({n(tilt)} {n(hc[0])} {n(hc[1])})')
    cx, cy = hc
    jaw = (lambda c: ell(cx + 0.14 * u * d, cy + 0.2 * u, 0.3 * u, 0.28 * u, c)) if face == 'side' else (lambda c: '')
    if kind == 'short':
        if face in ('back', 'front'):
            ears = lambda c: ell(cx - hx, cy, 0.07 * u, 0.07 * u, c) + ell(cx + hx, cy, 0.07 * u, 0.07 * u, c)
            P.append(('nape' if face == 'back' else 'skin', lambda c: tf(ears(c) + ell(cx, cy, hx, hy, c))))
            # rule 2: from behind, hair over the top 65% (a front view shows a hairline over the top 30%)
            yh = cy + (0.3 if face == 'back' else -0.4) * hy; w = hx * math.sqrt(1 - ((yh - cy) / hy) ** 2)
            big = 1 if face == 'back' else 0     # a front hairline is the small cap: the large arc there drew a second dome above the head
            P.append(('hair', lambda c: tf(path(f'M{n(cx - w)},{n(yh)} A{n(hx * 1.03)},{n(hy * 1.03)} 0 {big},1 {n(cx + w)},{n(yh)} '
                                                 f'Q{n(cx)},{n(yh + 0.12 * hy)} {n(cx - w)},{n(yh)} Z', c))))
        else:
            P.append(('skin', lambda c: tf(ell(cx, cy, hx, hy, c) + jaw(c))))
            P.append(('hair', lambda c: tf(ell(cx - 0.12 * u * d, cy - 0.1 * u, hx * 0.95, hy * 0.85, c))))
    elif kind == 'bald':
        P.append(('skin', lambda c: tf(ell(cx, cy, hx * 1.02, hy, c) + jaw(c))))
    elif kind == 'flatcap':    # the old man (batch): a low crown and a short brim toward where he faces
        P.append(('skin', lambda c: tf(ell(cx, cy, hx, hy, c) + jaw(c))))
        if face == 'back': P.append(('hair', lambda c: tf(ell(cx, cy + 0.05 * u, hx * 0.98, hy * 0.7, c))))    # grey hair under the cap
        by = cy - 0.12 * u; w = hx * 1.12
        crown = f'M{n(cx - w)},{n(by)} C{n(cx - w)},{n(by - 0.5 * u)} {n(cx + w)},{n(by - 0.5 * u)} {n(cx + w)},{n(by)} Z'
        brim = ((lambda c: cap((cx, by + 0.02 * u), (cx + 0.62 * u * d, by + 0.08 * u), 0.14 * u, c)) if face not in ('back', 'front') else
                (lambda c: ell(cx, by + 0.02 * u, w * 1.08, 0.09 * u, c)))
        P.append(('hat', lambda c: tf(path(crown, c) + brim(c))))
    elif kind == 'ponytail':    # short hair; the tail itself is drawn behind the head (ponytail())
        P.append(('skin', lambda c: tf(ell(cx, cy, hx, hy, c) + jaw(c))))
        if face in ('back', 'front'):
            yh = cy + (0.3 if face == 'back' else -0.4) * hy; w = hx * math.sqrt(1 - ((yh - cy) / hy) ** 2); big = 1 if face == 'back' else 0
            P.append(('hair', lambda c: tf(path(f'M{n(cx - w)},{n(yh)} A{n(hx * 1.03)},{n(hy * 1.03)} 0 {big},1 {n(cx + w)},{n(yh)} '
                                                 f'Q{n(cx)},{n(yh + 0.12 * hy)} {n(cx - w)},{n(yh)} Z', c))))
        else: P.append(('hair', lambda c: tf(ell(cx - 0.12 * u * d, cy - 0.1 * u, hx * 0.95, hy * 0.85, c))))
    else:   # beanie (buddy) or cap (extra): a dome over the top half, a band at the brim
        slouch = 0.16 * u if kind == 'beanie' else 0.0
        P.append(('skin', lambda c: tf(ell(cx, cy, hx, hy, c) + jaw(c))))
        by = cy - 0.06 * u; w = hx * 1.1
        dome = (f'M{n(cx - w)},{n(by)} C{n(cx - w)},{n(by - 0.75 * u)} {n(cx + w)},{n(by - 0.75 * u)} {n(cx + w)},{n(by)} Z')
        if slouch: dome = (f'M{n(cx - w)},{n(by)} C{n(cx - w)},{n(by - 0.7 * u)} {n(cx - 0.1 * u * d)},{n(by - 0.88 * u)} '
                           f'{n(cx - 0.35 * u * d)},{n(by - 0.8 * u)} C{n(cx + w)},{n(by - 0.78 * u)} {n(cx + w)},{n(by - 0.3 * u)} {n(cx + w)},{n(by)} Z') if face not in ('back', 'front') else dome
        key = 'hat' if kind == 'beanie' else 'hair'
        P.append((key, lambda c: tf(path(dome, c))))
        P.append((key + 'band', lambda c: tf(rect(cx - w * 1.03, by - 0.06 * u, cx + w * 1.03, by + 0.16 * u, c, r=min(8, 0.08 * u)))))
        if kind == 'cap' and face not in ('back', 'front'):
            P.append(('hairband', lambda c: tf(rect(cx + (0.2 if d > 0 else -0.75) * u, by + 0.02 * u, cx + (0.75 if d > 0 else -0.2) * u, by + 0.14 * u, c, r=4))))


def ponytail(J, hc, P):
    """the ponytail (batch): a tapering tail from the back of the head; straight down in a back view"""
    u, d, face = J['u'], J['d'], J['face']
    a, b = ((hc[0], hc[1] + 0.1 * u), (hc[0], hc[1] + 1.05 * u)) if face in ('back', 'front') else ((hc[0] - 0.38 * u * d, hc[1] - 0.05 * u), (hc[0] - 0.62 * u * d, hc[1] + 0.85 * u))
    P.append(('hair', lambda c: cap(a, b, 0.22 * u, c)))


def colours(cfg):
    c = dict(skin=SKIN, nape=mix(SKIN, INK, 0.55), top=cfg.get('top', INK), legs=cfg.get('legs', INK), shoe=mix(GREY, INK, 0.8), hair=cfg.get('hair', INK), hat=cfg.get('hat', INK))
    c.update(topshade=mix(c['top'], INK, 0.3), legshade=mix(c['legs'], INK, 0.3), hood=mix(c['top'], INK, 0.22),
             hatband=mix(c['hat'], INK, 0.18), hairband=mix(c['hair'], INK, 0.2), bare=SKIN, bareshade=mix(SKIN, INK, 0.3))
    return c


def figure(name, x, y, h, pose, lit=True, rim=4.0, bulb=None, shade=None, over=''):
    """a cast member on (x, y), h tall; returns (svg, joints).
    lit: full colour, no rim (rev 2); shade=(bulb, split point) adds the one Ink 45% shape over the half away from the bulb.
    unlit: pure Ink, the signature item at 100%; J['rim'] = the shape in Amber shifted rim px toward bulb, above the hip only.
    shade may carry a third item, its opacity. over: arms ('L', 'R') painted again above the shade (rule 5: the action prop
    and the hand on it sit above every shade shape). Paint a group's rims first, then its bodies (crowd())."""
    cfg = CAST[name]; J = rig(cfg, x, y, h, pose); P = parts(cfg, J); C = colours(cfg); J['rim'] = ''
    arms = [e for v in J['arm'].values() for e in v]; J['sil'] = ''.join(f('#000') for e in P if e not in arms for f in e[1:])   # body without arms, for masks
    if lit and not cfg.get('extra'):
        out = ''.join(f(C[k]) for k, f in P)
        if shade:
            b, m = shade[:2]; op = shade[2] if len(shade) > 2 else 0.45; L = sub(b, m); d = math.hypot(*L); L = (L[0] / d, L[1] / d); q = (-L[1], L[0]); mid = uid('shade')
            half = [add(m, q, 9000), add(m, q, -9000), add(add(m, q, -9000), L, -9000), add(add(m, q, 9000), L, -9000)]
            mask = (f'<defs><mask id="{mid}" maskUnits="userSpaceOnUse" x="-9000" y="-9000" width="18000" height="18000">'
                    + ''.join(f('#FFFFFF') for _, f in P) + '</mask></defs>')
            out += mask + poly(half, INK, opacity=op, mask=f'url(#{mid})')
        out += ''.join(f(C[k]) for s in over for k, f in J['arm'].get(s, []))
        return out, J
    out = ''.join(f(INK) for _, f in P)
    sig = cfg.get('sig', set()); sig = sig | {s + 'band' for s in sig} | ({'topshade'} if 'top' in sig else set())
    out += ''.join(f(C[k]) for k, f in P if k in sig)
    if rim and bulb:
        v = sub(bulb, J['neck']); d = math.hypot(*v); cid = uid('hip')
        J['rim'] = (f'<defs><clipPath id="{cid}"><rect x="-9000" y="-9000" width="18000" height="{n(9000 + J["hip"][1])}"/></clipPath></defs>' +
                    g(g(''.join(f(AMBER) for _, f in P), transform=f'translate({n(v[0] / d * rim)} {n(v[1] / d * rim)})'), clip_path=f'url(#{cid})'))
    return out, J


def crowd(figs, clip='calmS'):
    """a group of unlit figures: all the Amber rims first (kept out of the calm zones), then all the Ink bodies"""
    return g(''.join(J['rim'] for _, J in figs), clip_path=f'url(#{clip})') + ''.join(s for s, _ in figs)


def says(name, x, y, h, pose):
    """rev 4 rule 10.1, the pose for a line of dialogue: the figure leans 12 degrees and tilts his head 8 toward the listener
    on his dir side; the hand on that side is an open flat mitten (thumb up) beside his chin, its centre 0.15 units in front
    of the face edge (it overlaps the head by under 20%), elbow forward and below the shoulder. Returns the pose."""
    d = pose.get('dir', 1); s = 'R' if d > 0 else 'L'
    # the hand is up by the face and the elbow below the shoulder: the upper arm comes toward the listener (foreshortened)
    p = dict(pose, lean=12, roll=8 * d, flat={s: (0.36, 0.62)}, reach=dict(pose.get('reach', {}), **{s: (0.35, 0.8)}), **{'elbow' + s: 'down'})
    hc = rig(CAST[name], x, y, h, p)['head']; u = h / BUILDS[CAST[name]['build']]['heads']
    p['arm' + s] = ('at', hc[0] + d * (0.42 + 0.15) * u, hc[1] + 0.5 * u)     # chin height
    return p


EXTRAS = ('extra_avg', 'extra_tall', 'extra_wide')
STAGGER = (45, -35, 55, -30, 40, -50, 35, -55)      # head-top steps between neighbours: 30-60 px, irregular (no mirror)


def crowd_row(xs, top, seed=0, k=1.0):
    """rev 4 rule 10.2, a row of extras that are not clones: neighbours never share a build, head tops step 30-60 px
    (k scales the steps for a small framing), never mirror-symmetric. Returns [(x, name, head top)], checked."""
    order = EXTRAS[seed % 3:] + EXTRAS[:seed % 3]; pat = (0, 1, 2, 0, 2, 1, 0, 1, 2)
    t = top; row = []
    for i, x in enumerate(xs):
        row.append((x, order[pat[(i + seed) % len(pat)]], t)); t += STAGGER[(i + seed) % len(STAGGER)] * k
    crowd_check(row, k); return row


def crowd_check(row, k=1.0, up=0):
    """raise if a row is a row of clones (rule 10.2): shared build between neighbours, a stagger outside 30-60 px (x k),
    mirror symmetry, two identical figures, or more than one figure with raised arms (up)"""
    sig = [(CAST[nm]['build'], round(t)) for _, nm, t in row]
    for (b0, t0), (b1, t1) in zip(sig, sig[1:]):
        if b0 == b1: raise ValueError(f'neighbours share the {b0} build (rule 10.2)')
        if not 30 * k - 1e-6 <= abs(t1 - t0) <= 60 * k + 1e-6: raise ValueError(f'head tops step {abs(t1 - t0):.0f} px (rule 10.2)')
    if len(sig) > 2 and [b for b, _ in sig] == [b for b, _ in sig[::-1]] and [t - sig[0][1] for _, t in sig] == [t - sig[-1][1] for _, t in sig[::-1]]:
        raise ValueError('mirror-symmetric crowd (rule 10.2)')
    if len(set(sig)) < len(sig): raise ValueError('two identical crowd figures (rule 10.2)')
    if up > 1: raise ValueError('more than one figure with raised arms (rule 10.2)')
