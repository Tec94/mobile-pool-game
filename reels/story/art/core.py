"""Palette, SVG helpers, lighting by construction (art-direction.md 2) and the PNG renderer.
Every drawing is laid out at 1080x1920 (the doc's numbers) and rendered at 1296x2304 so a 1.2 zoom never upscales."""
import math

W, H = 1080, 1920
OUT = (1296, 2304)
# world colours (art-direction.md 2)
INK, NIGHT, FELT_D, FELT, WOOD = '#08100E', '#101F1C', '#16302B', '#27504A', '#5A2E22'
AMBER, SKIN, CREAM, RED, YELLOW = '#D9A866', '#C9966B', '#EFE6D2', '#E0483C', '#F2C230'
# wardrobe: ball colours owned by one character each (art-direction.md 4)
GREY, ORANGE, DENIM = '#8A918D', '#EC7428', '#25485A'
CHALK = '#5B93F0'   # Chalk blue (rev 2): cube, dust, smudges only, drawn above the light overlay
# the two calm overlay zones (art-direction.md 5, rev 2), frame coords: HUD box and caption band (text column x 240-840)
HUD_BOX, BAND, BAND_X = (48, 284, 620, 470), (1080, 1290), (240, 840)
_ids = iter(range(10 ** 9))
def uid(p): return f'{p}{next(_ids)}'


def n(v): return f'{v:.3f}'.rstrip('0').rstrip('.')   # 3 places: a scale of 1.25 or 1/3.07 must survive
def attrs(a): return ''.join(f' {k.rstrip("_").replace("_", "-")}="{n(v) if isinstance(v, float) else v}"' for k, v in a.items() if v is not None)
def tag(t, body='', **a): return f'<{t}{attrs(a)}>{body}</{t}>' if body else f'<{t}{attrs(a)}/>'
def g(*kids, **a): return tag('g', ''.join(kids), **a) if any(kids) else ''
def pts(ps): return ' '.join(f'{n(x)},{n(y)}' for x, y in ps)
def poly(ps, fill, **a): return tag('polygon', points=pts(ps), fill=fill, **a)
def rpoly(ps, r, fill, **a):
    """a polygon with round corners of radius r, grown by r (filled and stroked in one colour: no visible outline)"""
    return tag('polygon', points=pts(ps), fill=fill, stroke=fill, stroke_width=2 * r, stroke_linejoin='round', **a)
def rect(x0, y0, x1, y1, fill, r=0, **a): return tag('rect', x=n(x0), y=n(y0), width=n(x1 - x0), height=n(y1 - y0), rx=n(r) if r else None, fill=fill, **a)
def ell(cx, cy, rx, ry, fill, rot=0, **a):
    return tag('ellipse', cx=n(cx), cy=n(cy), rx=n(rx), ry=n(ry), fill=fill, transform=f'rotate({n(rot)} {n(cx)} {n(cy)})' if rot else None, **a)
def cap(p, q, w, col, **a):
    """a capsule (limb, cue, cord): a round-capped stroke"""
    return tag('line', x1=n(p[0]), y1=n(p[1]), x2=n(q[0]), y2=n(q[1]), stroke=col, stroke_width=n(w), stroke_linecap='round', **a)
def path(d, fill='none', **a): return tag('path', d=d, fill=fill, **a)


def mix(a, b, t):
    """a shade between two palette colours (shadow as a shape), not a new hue"""
    x, y = [tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) for c in (a, b)]
    return '#' + ''.join(f'{round(p + (q - p) * t):02X}' for p, q in zip(x, y))


def add(p, q, k=1.0): return (p[0] + q[0] * k, p[1] + q[1] * k)
def sub(p, q): return (p[0] - q[0], p[1] - q[1])
def dist(p, q): return math.hypot(p[0] - q[0], p[1] - q[1])
def lerp(p, q, t): return (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t)
def polar(a_deg, r):
    """offset at angle a (degrees, 0 = straight down, positive = toward +x)"""
    a = math.radians(a_deg); return (math.sin(a) * r, math.cos(a) * r)


def ik(a, t, l1, l2, bend):
    """2-bone IK: the middle joint of a limb from a to t (lengths l1, l2), bent to side bend (+1/-1); a target out of reach straightens the limb"""
    d = max(1e-6, dist(a, t)); u = ((t[0] - a[0]) / d, (t[1] - a[1]) / d)
    if d >= l1 + l2: return add(a, u, l1), add(a, u, l1 + l2)
    x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); h = math.sqrt(max(0.0, l1 * l1 - x * x))
    return (a[0] + u[0] * x - u[1] * h * bend, a[1] + u[1] * x + u[0] * h * bend), t


POOL = ('<radialGradient id="pool"><stop offset="0" stop-color="%s" stop-opacity="0.2"/>'
        '<stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>') % (AMBER, AMBER)


def light(cone, pool=None, cut=(), box=(-4000, -4000, 8000, 8000), col=AMBER):
    """Ink at 62% over everything but the cone (and any extra cut-out shapes, as point lists), the cone in Amber at 12%,
    and the one radial Amber ellipse at 20% where it lands (cx, cy, rx, ry)"""
    x0, y0, x1, y1 = box
    holes = ''.join('M' + ' L'.join(f'{n(x)},{n(y)}' for x, y in c) + ' Z' for c in (cone, *cut))
    out = path(f'M{x0},{y0} H{x1} V{y1} H{x0} Z {holes}', INK, fill_rule='evenodd', opacity=0.62)
    out += poly(cone, col, opacity=0.12)
    if pool: out += ell(*pool, 'url(#pool)')
    return out


def calm_clip(cid='calm', f=(0, 0, 1.0)):
    """a clipPath that keeps everything but the HUD box and the full-width caption band (for rim light), in the coords of framing f"""
    x0, y0, s = f; S = lambda x, y: (x / s + x0, y / s + y0)
    m = 48       # rev 3: a 1.1 move carries layout points up to 45 px into the zones (HUD bottom 470 -> 515 at 1.1)
    zones = [(*S(HUD_BOX[0] - m, HUD_BOX[1] - m), *S(HUD_BOX[2] + m, HUD_BOX[3] + m)), (*S(-4000, BAND[0] - m), *S(4000, BAND[1] + m))]
    holes = ''.join(f'M{n(a)},{n(b)} H{n(c)} V{n(d)} H{n(a)} Z' for a, b, c, d in zones)
    return f'<clipPath id="{cid}"><path clip-rule="evenodd" d="M-9000,-9000 H9000 V9000 H-9000 Z {holes}"/></clipPath>'


def doc(body, defs=''):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{OUT[0]}" height="{OUT[1]}" viewBox="0 0 {W} {H}">'
            f'<defs>{POOL}{calm_clip()}{defs}</defs>{rect(0, 0, W, H, INK)}{body}</svg>')


def render(svg, out):
    """SVG -> anti-aliased PNG (resvg, a pure wheel: pip install --user resvg-py)"""
    import resvg_py
    png = resvg_py.svg_to_bytes(svg_string=svg, width=OUT[0], height=OUT[1], skip_system_fonts=True)
    with open(out, 'wb') as f: f.write(bytes(png))
    return out
