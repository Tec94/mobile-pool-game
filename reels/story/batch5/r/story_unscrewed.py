"""Hill-hill: Pete shoots the 8 for the match while you take your cue apart. He rattles it and leaves you the 2 and the 8, both easy, but the BCA rule gave him the match when you unscrewed. One stroke (hunt/story-unscrewed.mjs)."""
import numpy as np
from PIL import Image, ImageDraw
from ...maker.shots import keyed

TAN, BLACK, WHITE, TIP, PIN = (219, 166, 99), (36, 38, 43), (246, 244, 236), (91, 147, 240), (214, 176, 92)      # the cue of the app's power bar, and a brass pin


def half(L, h, turn, butt):
    """one half of a two-piece cue, L long and h thick at the butt: a picture with its joint in the middle, drawn at 2x. turn (radians) rolls the rings and the points of the butt"""
    L, h = 2 * L, 2 * h; w, t = int(2 * L + 8), int(2 * h + 8); im = Image.new('RGBA', (w, t)); d = ImageDraw.Draw(im); m = t / 2; X = lambda u: w / 2 + (u - 1 if butt else u) * L
    r = (lambda u: h * (0.5 - 0.09 * u)) if butt else (lambda u: h * (0.41 - 0.19 * u))      # half the thickness at u (0 to 1 along the piece, left to right)
    seg = lambda a, b, c, k=1.0, n=-1.0: d.polygon([(X(a), m + n * r(a)), (X(b), m + n * r(b)), (X(b), m + k * r(b)), (X(a), m + k * r(a))], fill=c)
    if butt:
        x = X(1); p = h * 0.16; d.rectangle((x, m - p, x + h * 1.15, m + p), fill=PIN)
        for i in range(-1, 9): u = x + (i + turn / (2 * np.pi) % 1) * h * 0.15; d.line((max(x, u), m + p, min(x + h * 1.15, max(x, u + h * 0.1)), m - p), fill=(120, 88, 30), width=5)
        seg(0, 0.05, TAN); seg(0.05, 0.58, BLACK); seg(0.58, 0.93, TAN); seg(0.93, 1, WHITE)
        for i in range(-1, 7):                                            # a stripe wound round the wrap: it runs along the cue as the cue turns
            a = 0.05 + (i + turn / (2 * np.pi) % 1) * 0.09; q = [(u, v) for u, v in ((a, 1), (a + 0.03, 1), (a + 0.075, -1), (a + 0.045, -1))]; d.polygon([(X(min(0.58, max(0.05, u))), m + v * r(u)) for u, v in q], fill=TAN)
        for k in range(4):                                                # four black points round the forearm
            a = turn + k * np.pi / 2; c = np.cos(a)
            if c > 0.05: y = m + np.sin(a) * r(0.75); g = 0.34 * c * r(0.75); d.polygon([(X(0.62), y), (X(0.75), y - g), (X(0.88), y), (X(0.75), y + g)], fill=BLACK)
    else: seg(0, 0.06, WHITE); seg(0.06, 0.9, TAN); seg(0.9, 0.965, WHITE); seg(0.965, 1, TIP)
    sh = Image.new('RGBA', im.size); d = ImageDraw.Draw(sh); seg(0, 1, (0, 0, 0, 70), 1, 0.35); seg(0, 1, (255, 255, 255, 60), -0.45, -0.8); im.alpha_composite(sh); return im


def cue(lay, at, L, h, gap, turn=0.0, tilt=0.0):
    """a two-piece cue under the words on the layer, its joint at `at`, the halves `gap` px apart and bent by `tilt` degrees"""
    im = Image.new('RGBA', lay.size)
    for b in (True, False):
        p = half(L, h, turn, b).rotate(tilt if b else -tilt, Image.BICUBIC); p = p.resize((p.width // 2, p.height // 2), Image.LANCZOS)
        x, y = at[0] + (-gap / 2 if b else gap / 2) - p.width / 2, at[1] - p.height / 2; im.alpha_composite(p, (max(0, round(x)), max(0, round(y))), (max(0, -round(x)), max(0, -round(y))))
    im.alpha_composite(lay); lay.paste(im)


def unscrew(lay, s): g, a = keyed([(0.3, 0, 0), (1.25, 30, 16), (1.6, 84, 18), (9, 96, 18)], s); cue(lay, (462, 566), 300, 60, g, a)
def apart(lay, s): g, a, b = keyed([(0, 700, 0, 0), (0.28, 190, 0, 0), (1.7, 176, 0, 0), (2.35, 46, 0, 0), (2.7, 40, -7, 0), (2.87, 230, -7, 5), (4, 250, -7, 6)], s); cue(lay, (540, 480), 385, 84, g, a, b)
def still(lay, s): g, a, b = keyed([(0, 30, 0, 0), (0.45, 60, 12, 0), (0.7, 230, 14, 5), (4, 290, 14, 7)], s); cue(lay, (540, 480), 385, 84, g, a, b)
def packed(lay, s): g, b = keyed([(0, 190, 5), (3, 260, 7)], s); cue(lay, (540, 800), 370, 78, g, 0.5, b)


CUE, TWO, EIGHT = [0.906, 0.4919], [1.0607, 1.0411], [0.0149, 1.0977]      # where the balls stop
P = dict(mode='pass', settings={'names': ['You', 'Pete']}, rules={'turn': 1, 'solids': 0, 'call': 2}, balls={0: [1.3833, 0.2233], 2: TWO, 8: [0.9106, 0.8037]}, aim=126.668, power=0.42, tip=[0, -0.1], dt=8, frameMs=8)
R = dict(takes={'pete': dict(P, pre=0.9, pull_s=0.5, aims=[[0, 125.9], [0.5, 127.2], [0.8, 126.668]], post=0.3, max=26)},
    film=[
        dict(t='pete', T=[(0, 0.35), (0.9, 'strike'), (1.15, 'hit8'), (2.3, 'hit8+2.4')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 540, 960, 1.0), (2.3, 420, 1150, 1.3)], beat='tick', rings=[(8, 'yellow', 0, 1.1), ('P2', 'yellow', 0, None)], draw=[unscrew], sfx=[(0.3 + 0.16 * i, 'tick-2', -8) for i in range(6)] + [(1.3, 'tap-1', -4)],
             say=[(0, None, 'Hill-hill. Pete shoots.', 'mid', dict(at=(462, 290), size=68)), (0, None, 'You *unscrew*\n*your cue.*', 'mid', dict(at=(462, 420), size=98))]),
        dict(t='pete', T=[(0, 'hit8+2.4'), (0.7, 'rail8-0.5'), (1.1, 'rail8'), (1.8, 'rail8#3'), (2.5, 'rail8#3+2')], loose=True, cam=[(0, 420, 1150, 1.3), (0.7, 290, 1390, 2.6), (2.5, 250, 1430, 3.0)], beat='tick', rings=[('P2', 'yellow', 0, 0.7)], trails=[(8, 'yellow')], sfx=[('@rail8', 'rail', -8), ('@rail8#2', 'rail', -8), ('@rail8#3', 'rail', -10)],
             say=[(0, '@rail8', 'For the\nmatch...', 'mid', dict(at=(750, 900), size=100)), ('@rail8~+0.05', None, 'Pete\n*rattles it.*', 'mid', dict(at=(690, 820), size=116))]),
        dict(t='pete', T=[(0, 'rest-1.8'), (2.9, 'rest-0.1')], rack=0, loose=True, cam=[(0, 540, 960, 1.0), (0.7, 540, 960, 1.0), (1.9, 395, 1130, 1.5), (2.9, 395, 1130, 1.53)], beat='low', rings=[(2, 'yellow', 0, None), (8, 'yellow', 1.0, None)], dashes=[(CUE, TWO, 'white'), (TWO, (1.1176, 1.15), 'white')],
             say=[(0, 1.0, '*Your* shot.', 'mid', dict(at=(462, 480), size=110)), (1.0, None, 'Two easy balls.\n*For the match.*', 'mid', dict(at=(500, 480), size=96))]),
        dict(t='pete', T=[(0, 'rest-1.2'), (3.4, 'rest-0.1')], loose=True, cam=[(0, 395, 1130, 1.5), (3.4, 390, 1140, 1.58)], beat='low', dim=0.6, draw=[apart], sfx=[(0.26, 'tap-1', 0), (2.75, 'tap-2', 2), (2.85, 'rail', -8)],
             say=[(0, 1.7, 'But your cue is\n*in two pieces.*', 'mid', dict(at=(560, 1090), size=104)), (1.7, 2.7, 'Screw it back?', 'mid', dict(at=(560, 1090), size=104)), (2.7, None, '*Too late.*', 'mid', dict(at=(560, 1090), size=140))]),
        dict(t='pete', T=[(0, 'hit8+0.3'), (1.35, 'rail8-0.3')], loose=True, hud=False, cam=[(0, 395, 1130, 1.5), (1.35, 395, 1130, 1.53)], beat='low', trails=[(8, 'yellow')], draw=[still], sfx=[(0.1, 'tick-2', -6), (0.28, 'tick-2', -6), (0.46, 'tick-2', -6), (0.6, 'tap-1', 0)],
             say=[(0, None, 'REPLAY', 'small', dict(at=(620, 680), size=104)), (0, None, 'Pete was\n*still shooting.*', 'mid', dict(at=(660, 1130), size=94))]),
        dict(t='pete', T=[(0, 'rest-1.0'), (2.0, 'rest-0.1')], loose=True, cam=[(0, 378, 1150, 1.6), (2.0, 372, 1160, 1.66)], beat='full', dim=0.45, jolt=0.05, sfx=[(0.05, 'cluster-2', -6)], say=[(0, None, 'BCA rule (not APA):', 'mid', dict(at=(560, 950), size=80)), (0.1, None, '*You lose*\n*the match.*', 'mid', dict(at=(560, 1170), size=160, lit=(255, 84, 66)))]),
        dict(t='pete', T=[(0, 'rest-1.2'), (2.3, 'rest-0.1')], hud=False, loose=True, cam=[(0, 431, 924, 1.2), (2.3, 431, 924, 1.24)], beat='full', dim=0.6, draw=[packed], say=[(0, None, 'Who *packs*\n*up early?*', 'mid', dict(at=(540, 500), size=130))])],
    line=(14.6, 1350), cover=dict(shot=6, at=0.5, text='Packed up\n*too early*', xy=(540, 500), size=130),
    caption='Hill-hill. Pete was on the 8, so you took your cue apart.\nHe rattled it and left you two easy balls.\nBCA league rules: unscrew your playing cue while he is on the hill and shooting, and you lose the match.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolleague #bcapool', comment='Ever packed up one ball too early?')
