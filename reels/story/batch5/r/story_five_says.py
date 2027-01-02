"""A five dollar bank: a hair off it misses, then double or nothing and it drops. Even, then the long bank for twenty rattles out too."""
from functools import lru_cache
import cv2, numpy as np
from PIL import Image
from ..film import TABLE, W, H, Reader, take


@lru_cache(1)
def table():
    """the start of the first try: [(the ball cut out, where it stopped, its spot, the bare cloth there)] for the 5 and the cue ball, full-screen px"""
    t = take(R, 'miss'); f = round(t.s('strike+0.03') * 30); rd = Reader(t, (W, H)); im = rd.get(f).copy(); rd.close(); r = t.ball_r; out = []; p = lambda b, f: np.array(t.ball_at(b, f))
    hole = np.zeros((H, W), np.uint8)
    for b in '50': cv2.circle(hole, tuple(int(v) for v in p(b, f) + 4), int(r * 1.9), 255, -1)
    bare = cv2.inpaint(im, hole, 5, cv2.INPAINT_TELEA)
    for b in '50':
        x, y = p(b, f); n = int(r + 2); m = Image.new('L', (8 * n, 8 * n)); from_ = np.array(m); cv2.circle(from_, (4 * n, 4 * n), int(4 * r), 255, -1); x0, y0 = round(x) - n, round(y) - n
        ball = Image.fromarray(im[y0:y0 + 2 * n, x0:x0 + 2 * n]).convert('RGBA'); ball.putalpha(Image.fromarray(from_).resize((2 * n, 2 * n), Image.LANCZOS)); q = int(r * 2) + 6; x0, y0 = round(x) - q + 4, round(y) - q + 4
        out.append((ball, p(b, t.n - 1), p(b, 0), (Image.fromarray(bare[y0:y0 + 2 * q, x0:x0 + 2 * q]).convert('RGBA'), (x0, y0))))
    return out


def set_up(lay, s):
    """the 5 and the cue ball are picked up where they stopped and put back on their spots, under the words"""
    im = Image.new('RGBA', lay.size)
    for *_, (cloth, at) in table(): im.alpha_composite(cloth, at)
    for i, (ball, a, b, _) in enumerate(table()):
        u = min(1, max(0, (s - 0.08 - 0.34 * i) / 0.34)); u = u * u * (3 - 2 * u); x, y = a + (b - a) * u; k = 1 + 1.2 * u * (1 - u); z = ball.resize((round(ball.width * k), round(ball.height * k)), Image.LANCZOS); sh = Image.new('RGBA', z.size, (0, 0, 0, 0)); sh.putalpha(z.getchannel('A').point(lambda v: v * 2 // 5))
        d = 4 + 40 * u * (1 - u); im.alpha_composite(sh, (round(x - z.width / 2 + d), round(y - z.height / 2 + d))); im.alpha_composite(z, (round(x - z.width / 2), round(y - z.height / 2)))
    im.alpha_composite(lay); lay.paste(im)


B = {0: [0.7602, 0.7045], 2: [1.97, 0.64], 5: [1.1635, 0.3697], 8: [1.55, 0.85], 10: [1.12, 0.93], 12: [1.8, 0.2], 13: [0.95, 0.17]}
S = dict(balls=B, power=0.5769, tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'solids': 0})
MISS, TRUE, TWENTY = -37.08, -37.3644, 28.68
DOUBLE, LONG = ('Double\n*or nothing.*', 'hook', dict(at=(755, 1415), size=80)), ('Long bank.\n*$20.*', 'hook', dict(at=(500, 1330), size=92))
R = dict(money=True, takes={'miss': dict(S, aim=MISS, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=1.5, max=27), 'true': dict(S, aim=TRUE, pre=1.4, pull_s=0.5, aims=[[0, -33.5], [1.0, TRUE]], post=3.5), 'drop': dict(S, aim=TRUE, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=15),
                'twenty': dict(S, balls={0: [1.7148, 0.5234], **{i: p for i, p in B.items() if i not in (0, 5)}}, aim=TWENTY, power=0.6, tip=[0, 0.3], pre=1.2, pull_s=0.3, dt=16, frameMs=16, aims=[[0, 24], [0.8, TWENTY]], post=0.5, max=14)},
    film=[
        dict(t='miss', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.55, 'hit5'), (1.0, 'rail5'), (1.9, 'rail5#2-0.5'), (2.6, 'rail5#2+1.6'), (3.6, 'rail5#2+6')], loose=True, cam=[(0, 540, 960, 1.0), (1.0, 540, 960, 1.0), (1.9, 240, 568, 2.35), (3.6, 230, 560, 2.5)], beat='tick', rings=[(5, 'yellow', 0, 1.0), ('P3', 'yellow', 0, 1.2)], trails=[(5, 'b5')], say=[(0, 2.2, 'Benji: *"$5 says*\n*you can\'t bank it."*', 'hook', dict(at=(500, 1365), size=82)), (2.35, None, '*Missed.*', 'mid', dict(at=(540, 1020), size=110))]),
        dict(t='miss', T=[(0, 'strike+0.03'), (0.98, 'strike+0.03')], beat='tick', draw=[set_up], sfx=[(0.42, 'tap-1', 2), (0.76, 'tap-2', 2)], say=[(0, None, '*Set it up.*', 'mid', dict(at=(430, 1380), size=104))]),
        dict(t='true', T=[(0, 0.9), (0.4, 1.4), (0.6, 'strike'), (1.9, 'pot5-0.9')], cam=[(0, 440, 815, 1.45), (1.9, 400, 800, 1.5)], beat='tick', rings=[('P3', 'yellow', 0, None)], trails=[(5, 'b5')], say=[(0, None, *DOUBLE)]),
        dict(t='drop', T=[(0, 'pot5-1.3'), (0.8, 'pot5'), (1.2, 'pot5+0.85'), (2.4, 'pot5+2.1')], cam=[(0, 240, 560, 2.35), (2.4, 225, 530, 2.6)], beat='full', trails=[(5, 'b5')], say=[('@pot5~+0.3', None, 'You\'re *even.*', 'mid', dict(at=(540, 1000), size=110))]),
        dict(t='twenty', T=[(0, 0.1), (0.5, 0.5)], beat='tick', rings=[(2, 'yellow', 0, None), ('P2', 'yellow', 0, None)], say=[(0, None, *LONG)]),
        dict(t='twenty', T=[(0, 0.5), (0.4, 1.2), (0.6, 'strike'), (1.5, 'rail2+0.6')], loose=True, hud=False, cam=[(0, *TABLE), (1.5, 425, 930, 1.24)], beat='tick', rings=[(2, 'yellow', 0, 0.6), ('P2', 'yellow', 0, None)], trails=[(2, 'b2')], say=[(0, None, *LONG)]),
        dict(t='twenty', T=[(0, 'rail2+0.6'), (1.8, 'rail2#2'), (2.4, 'rail2#2+1'), (5.8, 'rest-0.05')], loose=True, hud=False, cam=[(0, 425, 930, 1.24), (0.9, 360, 1080, 1.5), (1.8, 270, 1330, 2.2), (5.8, 265, 1340, 2.35)], beat='full', rings=[('P2', 'yellow', 0, None)], trails=[(2, 'b2')], say=[(0.1, 1.6, 'In or *out?*', 'mid', dict(at=(690, 1340), size=120)), (2.2, 3.0, '*Missed.*', 'mid', dict(at=(600, 560), size=120)), (3.0, 3.95, '*Down 20.*', 'hook', dict(at=(600, 560), size=120)), (3.95, None, 'Benji: *"Double*\n*or nothing?"*', 'hook', dict(at=(560, 560), size=100))])],
    line=(14.75, 860), cover=dict(shot=0, at=1.2, text='$5 says\n*you can\'t*', xy=(430, 1290)),
    caption='Five bucks says you can\'t bank it.\nThe first one missed, so you went double or nothing.\nYou were even, and you still said yes to twenty.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Even again: sit down, or play for twenty?')
