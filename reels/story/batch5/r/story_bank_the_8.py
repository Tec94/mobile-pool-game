"""The 8 goes straight in for fifty, and only then Benji says it has to bank. Back on its spot, off the top rail, down the whole table, a hang in the jaws, and it drops. One chain of two strokes (hunt/story-bank-the-8.mjs)."""
from functools import lru_cache
import numpy as np
from PIL import Image
from ..film import W, H, Reader, take


@lru_cache(1)
def eight():
    """the 8 as the second stroke shows it on its spot, cut out of that frame: (ball, its spot, the pocket it comes out of), full-screen px"""
    t = take(R, 'bank'); rd = Reader(t, (W, H)); im = rd.get(0).copy(); rd.close(); r = t.ball_r; x, y = t.ball_at('8', 0); n = int(r + 2); x0, y0 = round(x) - n, round(y) - n
    u, v = np.meshgrid(np.arange(2 * n) + 0.5 + x0, np.arange(2 * n) + 0.5 + y0); a = np.clip(r - np.hypot(u - x, v - y) + 0.5, 0, 1)
    ball = Image.fromarray(im[y0:y0 + 2 * n, x0:x0 + 2 * n]).convert('RGBA'); ball.putalpha(Image.fromarray((a * 255).astype('uint8')))
    return ball, np.array([x0 + n, y0 + n], float), np.array([78.0, 924.0])


def spot_it(lay, s):
    """the 8 is lifted out of the side pocket, held up while Benji talks and then put back on its spot, under the words"""
    if s < UPAT: return
    ball, b, a = eight(); ease = lambda a, b: (lambda v: v * v * (3 - 2 * v))(min(1, max(0, (s - a) / (b - a)))); u = 0.4 * ease(UPAT, 1.5) + 0.1 * ease(1.4, 2.3) + 0.5 * ease(DOWN, DOWN + 0.6); h = ease(UPAT, 1.5) - ease(DOWN, DOWN + 0.6); x, y = a + (b - a) * u; k = (1 + 0.35 * h) * min(1, 0.5 + 3 * u)
    im = Image.new('RGBA', lay.size); z = ball.resize((round(ball.width * k), round(ball.height * k)), Image.LANCZOS) if k != 1 else ball; sh = Image.new('RGBA', z.size, (0, 0, 0, 0)); sh.putalpha(z.getchannel('A').point(lambda v: v * 2 // 5)); d = 3 + 16 * h
    im.alpha_composite(sh, (round(x - z.width / 2 + d), round(y - z.height / 2 + d))); im.alpha_composite(z, (round(x - z.width / 2), round(y - z.height / 2))); im.alpha_composite(lay); lay.paste(im)


UPAT, DOWN = 0.8, 2.2
UP = {10: [1.75, 0.17], 12: [2.0, 0.35], 13: [1.0, 0.17], 15: [2.05, 1.0]}
T0 = dict(balls={0: [1.4687, 0.2321], 8: [1.3541, 0.5454], **UP}, aim=110.0357, power=0.5, tip=[0, -0.3])
T1 = dict(balls={0: [1.3775, 0.4853], 8: [1.6764, 0.5588], **UP}, aim=14.6756, power=0.6, tip=[0, 0])
SPOT, RAIL, CORNER = (1.6764, 0.5588), (2.2066, 0.6595), (0.0, 1.1176)
S = dict(mode='pass', settings={'names': ['You', 'Benji']}); LOW = dict(at=(560, 1230), size=98); NEXT = dict(at=(650, 1230), size=92)
PAY = 'Bank it, or\n*pay him $50.*'
R = dict(money=True, takes={'straight': dict(S, **T0, rules={'solids': 0, 'call': 5}, pre=0.5, pull_s=0.3, dt=16, frameMs=16, post=0.8, max=12),
                            'bank': dict(S, **T1, rules={'solids': 0, 'call': 2}, pre=2.6, pull_s=0.5, dt=16, frameMs=16, aims=[[0, 2], [0.4, 2], [1.8, 14.2], [2.3, 14.6756]], post=5, max=20)},
    film=[
        dict(t='straight', T=[(0, 'strike-0.3'), (0.3, 'strike'), (1.1, 'pot8'), (1.4, 'pot8+0.5'), (2.1, 'pot8+0.5')], beat='tick', rings=[('P5', 'yellow', 0, 1.1)], trails=[(8, 'yellow')], say=[(0, 1.1, '$50 on the 8.', 'hook', dict(LOW, at=(560, 1174))), (1.1, None, '$50 on the 8.\n*You made it.*', 'hook', LOW)]),
        dict(t='straight', T=[(0, 'pot8+0.5'), (3.2, 'pot8+0.5')], beat='low', draw=[spot_it], sfx=[(DOWN + 0.58, 'tap-1', 3)], say=[(0, 2.2, 'Benji: *"Doesn\'t count.*\n*The 8 has to bank."*', 'hook', dict(at=(540, 1230), size=82)), (2.2, None, 'He *spots it.*', 'hook', LOW)]),
        dict(t='bank', T=[(0, 0.3), (1.5, 2.3), (2.1, 'strike-0.1'), (2.2, 'strike')], beat='tick', rings=[('P2', 'yellow', 0.3, None)], dashes=[(SPOT, RAIL, 'yellow', 0.3), (RAIL, CORNER, 'yellow', 0.6)], say=[(0, None, PAY, 'hook', NEXT)]),
        dict(t='bank', T=[(0, 'strike'), (0.5, 'rail8'), (3.0, 'pot8-2.8'), (3.9, 'pot8-1'), (4.9, 'pot8'), (6.2, 'pot8+0.5')], loose=True, cam=[(0, 540, 960, 1.0), (0.9, 540, 960, 1.0), (2.7, 330, 1330, 1.7), (6.2, 320, 1345, 1.8)], beat='full', rings=[('P2', 'yellow', 0, None)], trails=[(8, 'yellow')],
             say=[(0, 0.7, PAY, 'hook', NEXT), (3.0, '@pot8', 'Fall in...', 'mid', dict(at=(640, 700), size=110)), ('@pot8~+0.05', None, 'Banked.\n*Pay up, Benji.*', 'mid', dict(at=(640, 700), size=96))]),
        dict(t='bank', T=[(0, 'rest+0.6'), (0.2, 'rest+0.9'), (2.9, 'rest+0.92')], loose=True, cam=[(0, 540, 960, 1.0), (2.9, 540, 930, 1.08)], beat='full', say=[(0.1, None, 'Who changes the rules\n*after you win?*', 'hook', dict(at=(540, 960), size=92))])],
    line=(14.0, 1250), cover=dict(shot=1, at=1.15, text='You made it.\n*"Doesn\'t count."*', xy=(540, 1240), size=100),
    caption='Fifty on the 8, and you made it.\nThen he told you about the house rule.\nSo you banked it the length of the table.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #houserules', comment='Is "bank the 8" a rule where you play?')
