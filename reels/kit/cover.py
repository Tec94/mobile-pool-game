"""Cover (profile grid) per the brand kit: 1080x1440 = reel y 240-1680 of one reel frame (footage + chalk + rings, no
hook, captions or slab), brightness 0.85, saturation 0.90, the app controls under y 1540 faded to Ground; band = the slab
at cover y 50-300 with a 156 px disc, the series name 75 px (<= 2 lines) and #N 150 px (runout: RUNOUT and "Play free");
hook = Shantell 700 108 px, chalk, 6 px Ground shadow at 80%, one line <= 900 px (a newline in it starts a second row, 119 px down), top at cover y 426.
Spec: "cover": {"shot": "s5", "at": "pocket:8-1f", "hook": "5 balls. 1 turn.", "hook_top": 426} (optional "tag": the band text, else params.tag)"""
import json, os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance
from .draw import font, spaced, spaced_len, line_box_baseline, ink_on, lip_of, SS
from .tokens import H, SERIES, hexrgb, CUE, INK, CHALK, GROUND

CY0, CW, CH = 240, 1080, 1440


def band(series, ep, badge=None, tag=None):
    """RGBA band (984 x 255) and its fill colour; badge: text on a cue disc in place of the series ball; tag: text in place
    of the series name and #N"""
    n, name, fill, style = SERIES[series]; fill = hexrgb(fill); txt = ink_on(fill)
    w, h = 984, 250; big = Image.new('RGBA', (w * SS, (h + 5) * SS), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    d.rounded_rectangle([0, 4.5 * SS, w * SS - 1, (h + 4.5) * SS - 1], 18 * SS, fill=lip_of(fill) + (255,))
    d.rounded_rectangle([0, 0, w * SS - 1, h * SS - 1], 18 * SS, fill=fill + (255,))
    cx, cy, r = (36 + 78) * SS, h / 2 * SS, 78 * SS
    d.ellipse([cx - r - 6 * SS, cy - r - 6 * SS, cx + r + 6 * SS, cy + r + 6 * SS], fill=INK + (217,))
    if badge:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=CUE + (255,))
        d.text((cx, cy + 2 * SS), str(badge), font=font('display', 96 * SS), fill=INK + (255,), anchor='mm')
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(CUE if style == 'stripe' else (INK if n == 8 else fill)) + (255,))
        if style == 'stripe': d.rectangle([cx - r * 0.83, cy - 0.55 * r, cx + r * 0.83, cy + 0.55 * r], fill=fill + (255,))
        ri = 43.5 * SS; d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=CUE + (255,))
        d.text((cx, cy + SS), str(n), font=font('display', (57 if n < 10 else 48) * SS), fill=INK + (255,), anchor='mm')
    img = big.resize((w, h + 5), Image.LANCZOS); a = np.asarray(img, np.float32).copy()
    lay = Image.new('L', img.size, 0); dr = ImageDraw.Draw(lay); x0 = 36 + 156 + 30
    if series == 'runout':
        fn = font('display', 75); bl = line_box_baseline((h - 75 * 0.98) / 2, 75 * 0.98, fn)
        spaced(dr, (x0, bl), 'RUNOUT', fn, -0.75); pw = spaced_len('Play free', fn, -0.75); spaced(dr, (w - 36 - pw, bl), 'Play free', fn, -0.75)
    else:
        if tag: x_ep = w - 6
        else:
            fe = font('display', 150); epw = spaced_len(f'#{ep}', fe, -0.03 * 150); x_ep = w - 36 - epw
            spaced(dr, (x_ep, line_box_baseline((h - 150) / 2, 150, fe)), f'#{ep}', fe, -0.03 * 150)
        fn = font('display', 75); maxw = x_ep - 30 - x0; lines = ['']
        for wd in (tag or name).upper().split():
            t = (lines[-1] + ' ' + wd).strip()
            if spaced_len(t, fn, -0.75) <= maxw or not lines[-1]: lines[-1] = t
            else: lines.append(wd)
        if len(lines) > 2: raise ValueError(f'series name {name} needs {len(lines)} lines')
        lh = 75 * 0.98; top = (h - lh * len(lines)) / 2
        for i, l in enumerate(lines): spaced(dr, (x0, line_box_baseline(top + i * lh, lh, fn)), l, fn, -0.75)
    m = np.asarray(lay, np.float32)[..., None] / 255; a[..., :3] = a[..., :3] * (1 - m) + np.array(txt, np.float32) * m
    return a, fill


def render(reel, od):
    c = reel.S['cover']; tl = reel.tl; f = round(tl.frame(f'{c["shot"]}.{c["at"]}') if 'shot' in c else tl.frame(c['at']))
    out = reel.frame(f, screen=False); reel.close()
    img = ImageEnhance.Color(ImageEnhance.Brightness(Image.fromarray(out.clip(0, 255).astype(np.uint8))).enhance(0.85)).enhance(0.90)
    full = np.asarray(img, np.float32).copy()
    g = np.clip((np.arange(H) - 1540) / 40.0, 0, 1)[:, None, None]; full = full * (1 - g) + np.array(GROUND, np.float32) * g
    bg = full[CY0:CY0 + CH].copy(); Image.fromarray(bg.clip(0, 255).astype(np.uint8)).save(os.path.join(od, 'cover-bg.png'))
    s0 = (reel.S.get('slab') or [{}])[0].get('face', {})
    b, fill = band(reel.S.get('series', 'runout'), reel.S.get('episode', 0), c.get('badge', s0.get('badge')), c.get('tag', (reel.S.get('params') or {}).get('tag'))); al = b[..., 3:] / 255   # cover tag: a template-less spec has no params
    reg = bg[50:50 + b.shape[0], 48:48 + b.shape[1]]; reg += (b[..., :3] - reg) * al
    hk = c['hook']; fh = font('hand', 108); rows = hk.split('\n'); tw = max(fh.getlength(r) for r in rows)   # a newline: one row a line
    if tw > 900: raise ValueError(f'cover hook {hk!r} is {tw:.0f} px (max 900)')
    m = Image.new('L', (CW, CH), 0); dm = ImageDraw.Draw(m)
    for i, r in enumerate(rows): dm.text(((CW - fh.getlength(r)) / 2, c.get('hook_top', 426) + i * 119), r, font=fh, fill=255, anchor='la')
    sh = Image.new('L', (CW, CH), 0); sh.paste(m, (6, 6))
    for lay, col, op in ((sh, GROUND, 0.8), (m, CHALK, 1.0)):
        a = np.asarray(lay, np.float32)[..., None] / 255 * op; bg = bg * (1 - a) + np.array(col, np.float32) * a
    p = os.path.join(od, 'cover.png'); Image.fromarray(bg.clip(0, 255).astype(np.uint8)).save(p)
    json.dump(dict(frame=f, hook=hk, hook_w=tw, band_fill=list(fill)), open(os.path.join(od, 'cover.json'), 'w'))
    return p
