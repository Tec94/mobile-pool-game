"""The machine (art-direction.md 4: a box on a pedestal, taller than a man, one round Amber lens, a coin slot) and the other
parts story-the-machine needs: the memory duotone, the builder and Ponytail configs. Stage coords: the corner, x 220-400, top y 500."""
from .core import *
from .props import cue
from .figure import CAST, LEGS

CX, FLOOR = 310, 1340                       # the corner machine stands on the floor at stage x 310 (cabinet x 220-400, top y 500)
PED, TRIM, STEEL = mix(WOOD, INK, 0.5), mix(WOOD, INK, 0.35), mix(CREAM, INK, 0.55)
LENS_Y, LENS_R = FLOOR - 640, 46            # the lens sits where an arcade screen would, above the far rail (stage y 806)
SHOULDER = (CX + 92, FLOOR - 560)

# the cue arm's poses: elbow, clamp and the cue it holds (butt, tip), stage coords
ARM = {'stroke': dict(e=(476, 700), c=(548, 790), cue=((454, 676), (628, 884))),        # drawn back mid-stroke at the cue ball
       'fold': dict(e=(446, 650), c=(450, 760), cue=((450, 1010), (450, 604))),         # folded against the box, the cue upright: waiting
       'rest': dict(e=(482, 742), c=(566, 800), cue=((470, 796), (660, 796))),          # resting on the far rail, the cue along it
       'flat': dict(e=(486, 826), c=(612, 856), cue=((540, 866), (700, 870)))}          # powered down: arm and cue laid flat on the felt

# cast added for this reel (art-direction.md 4); a lit figure has no Ink or Night part (rule 9.4)
CAST.setdefault('builder', dict(build='tall', top=CREAM, legs=mix(WOOD, INK, 0.55), hair=mix(CREAM, INK, 0.35), head='bald'))
CAST.setdefault('grandpa', dict(build='avg', top=mix(WOOD, INK, 0.45), legs=mix(WOOD, INK, 0.65), hair=mix(WOOD, INK, 0.6), head='short'))


def lens(x, y, r, on=True, rim_dir=None):
    """the round lens in its bezel: on = Amber with an iris ring and a Cream glint; off = Night with a thin Amber rim on the lamp side"""
    out = ell(x, y, r * 1.32, r * 1.32, mix(WOOD, INK, 0.62))
    if on:
        return (ell(x, y, r * 1.9, r * 1.9, AMBER, opacity=0.1) + out + ell(x, y, r, r, AMBER) + ell(x, y, r * 0.62, r * 0.62, mix(AMBER, WOOD, 0.45)) +
                ell(x, y, r * 0.3, r * 0.3, mix(AMBER, INK, 0.55)) + ell(x - r * 0.36, y - r * 0.36, r * 0.17, r * 0.17, CREAM))
    if rim_dir is not None:   # a crescent: the lens copy in Amber, shifted toward the lamp, under the Night disc
        dx, dy = polar(rim_dir, r * 0.08); out += ell(x + dx, y + dy, r * 1.04, r * 1.04, AMBER)
    return out + ell(x, y, r, r, NIGHT)


def body(lens_on=True, open_=False, socket=False):
    """the cabinet and pedestal (stage coords, full colour); open_: the front panel swung open, socket: the lens not fitted yet"""
    x0, x1, top, bot = CX - 90, CX + 90, FLOOR - 840, FLOOR - 250
    out = rect(CX - 75, FLOOR - 24, CX + 75, FLOOR, PED, r=8) + rect(CX - 30, bot - 10, CX + 30, FLOOR - 20, PED)    # pedestal
    # a dome on the box with one sensor stub: a robot, not a speaker cabinet
    out += rect(CX - 6, top - 96, CX + 6, top - 50, PED) + ell(CX, top - 98, 13, 13, NIGHT) + ell(CX, top + 4, 90, 56, TRIM)
    out += rect(x0, top, x1, bot, WOOD, r=8) + rect(x0 - 8, top - 8, x1 + 8, top + 22, TRIM, r=8) + rect(x0 - 4, bot - 26, x1 + 4, bot, TRIM, r=8)
    out += path(f'M{CX - 70},{LENS_Y - 44} A70,62 0 0,1 {CX + 70},{LENS_Y - 44} L{CX + 58},{LENS_Y - 34} A58,50 0 0,0 {CX - 58},{LENS_Y - 34} Z', TRIM)   # visor over the lens
    out += ''.join(rect(CX - 50 + i * 38, LENS_Y + 74, CX - 26 + i * 38, LENS_Y + 86, NIGHT, r=4) for i in range(3))     # vent slots, above the far rail
    out += ''.join(ell(x, top + 50, 6, 6, TRIM) for x in (x0 + 18, x1 - 18))
    if open_:   # the front panel hinged open to the right: the dark inside, a gear and a coil
        out += rect(x0 + 14, FLOOR - 470, x1 - 14, bot - 40, NIGHT, r=8) + ell(CX - 22, FLOOR - 400, 30, 30, PED) + ell(CX - 22, FLOOR - 400, 10, 10, NIGHT)
        out += rect(CX + 14, FLOOR - 440, CX + 54, FLOOR - 340, PED, r=8)
        out += poly([(x1, FLOOR - 470), (x1 + 70, FLOOR - 455), (x1 + 70, bot - 55), (x1, bot - 40)], TRIM)
    else:       # coin panel: the slot and the return cup
        out += rect(CX - 34, FLOOR - 440, CX + 34, FLOOR - 330, TRIM, r=8) + rect(CX - 5, FLOOR - 425, CX + 5, FLOOR - 375, NIGHT, r=3)
        out += rect(CX - 18, FLOOR - 362, CX + 18, FLOOR - 342, NIGHT, r=4)
    out += ell(*SHOULDER, 30, 30, PED) + ell(*SHOULDER, 10, 10, NIGHT)                                   # the arm's hub
    return out


def arm(pose, s=1.0):
    """the jointed cue arm (steel capsules, Night hubs, a clamp) and the cue it holds; s = frame px per stage px"""
    if pose not in ARM: return ''
    a = ARM[pose]; e, c = a['e'], a['c']; butt, tip = a['cue']
    ang = math.degrees(math.atan2(tip[1] - butt[1], tip[0] - butt[0]))
    out = cap(SHOULDER, e, 30, STEEL) + cap(e, c, 24, STEEL) + ell(*e, 20, 20, NIGHT) + ell(*e, 7, 7, STEEL)
    out += cue(butt, tip, w=14 / s)     # 14 frame px (mid)
    claw = rect(-26, -20, 18, 20, PED, r=6) + cap((14, -16), (38, -10), 10, PED) + cap((14, 16), (38, 10), 10, PED)   # a two-prong claw round the cue
    out += g(claw, transform=f'translate({n(c[0])} {n(c[1])}) rotate({n(ang)})') + ell(*c, 6, 6, NIGHT)
    return out


def machine(lens_on=True, pose='fold', shade=0.45, open_=False, socket=False, s=1.0):
    """the machine, lit (drawn above the darkness), the half away from the lamp under one Ink shade shape; the lens drawn
    over the shade so it glows. Returns (cabinet svg, arm svg): a scene puts the cabinet behind the far rail and the arm on top"""
    cid = uid('mach')
    sil = rect(CX - 98, FLOOR - 848, CX + 98, FLOOR - 250, '#fff') + rect(CX - 75, FLOOR - 260, CX + 75, FLOOR, '#fff')
    sh = (f'<defs><clipPath id="{cid}">{sil}</clipPath></defs>' +
          g(poly([(CX - 200, FLOOR - 900), (CX + 4, FLOOR - 900), (CX - 40, FLOOR + 10), (CX - 200, FLOOR + 10)], INK, opacity=shade), clip_path=f'url(#{cid})')) if shade else ''
    ln = ell(CX, LENS_Y, LENS_R * 1.32, LENS_R * 1.32, mix(WOOD, INK, 0.62)) + ell(CX, LENS_Y, LENS_R * 0.95, LENS_R * 0.95, NIGHT) if socket else \
        lens(CX, LENS_Y, LENS_R, on=lens_on, rim_dir=135)
    return body(lens_on, open_, socket) + sh + ln, arm(pose, s)


def memory_filter(fid='mem', gain=1.35):
    """memory scenes (art-direction.md 2): Amber and Ink only. A duotone map: luminance onto the line Ink -> Amber"""
    a = [int(AMBER[i:i + 2], 16) for i in (1, 3, 5)]; k = [int(INK[i:i + 2], 16) for i in (1, 3, 5)]
    lo = 25 / 255     # the black point: Night (luminance 25) and darker map to Ink, so the dark stays negative space
    rows = ' '.join(f'{0.299 * gain * (A - K) / 255:.4f} {0.587 * gain * (A - K) / 255:.4f} {0.114 * gain * (A - K) / 255:.4f} 0 {K / 255 - gain * (A - K) / 255 * lo:.4f}' for A, K in zip(a, k))
    return (f'<filter id="{fid}" filterUnits="userSpaceOnUse" x="-100" y="-100" width="{W + 200}" height="{H + 200}" color-interpolation-filters="sRGB">'
            f'<feColorMatrix type="matrix" values="{rows} 0 0 0 1 0"/></filter>')


def suspenders(J, col):
    """the builder's suspenders: two strokes from the shoulders to the hips"""
    u = J['u']; return ''.join(cap(lerp(J['S' + s], J['neck'], 0.25), J['P' + s], 0.1 * u, col) for s in 'LR')
