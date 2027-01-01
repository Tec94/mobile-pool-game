"""Maker reel 2, "Three tries": one jump at three powers. Takes: m2_takes.py; the white's height along the line: three.mjs -> arcs.json.
python -m reels.story.maker.m2 [shots [name ...]]"""
import json, os
from functools import partial
import numpy as np
from PIL import ImageDraw
from reels.kit.draw import font
from reels.kit.tokens import CHALK, GROUND
from .m1 import BALLS
from .m2_takes import B, C, u
from .reel import REPO, main, name
from .trail import COL

ARCS = os.path.join(REPO, 'reels', 'work', 'maker-m2', 'arcs.json'); R_M = 0.028575
END = {'soft': 0.11, 'hard': 0.29, 'mid': 0.24}                             # s of flight drawn: to the hit, or past both balls
HUE = {'soft': 'red', 'hard': 'sky', 'mid': 'yellow'}; POWER = {'soft': '65%', 'hard': '100%', 'mid': '85%'}
along = [(p[0] - C[0]) * u[0] + (p[1] - C[1]) * u[1] for p in (B[14], B[1])]


def side(im, s, now=(), old=(), T=None, box=(64, 1070, 930), k=960, label=None):
    """the jump seen from the side, to scale. now: the try on screen, drawn as far as the take has got; old: earlier tries. (key, from s)"""
    d = ImageDraw.Draw(im, 'RGBA'); x0, y0, w = box; h = round(k * 0.20); g = y0 + h - 22; A = json.load(open(ARCS)); X = lambda m: x0 + 70 + m * k; Y = lambda z: g - (z + R_M) * k
    d.rounded_rectangle((x0, y0, x0 + w, y0 + h), 26, fill=(*GROUND, 225)); d.text((x0 + 8, y0 - 26), 'FROM THE SIDE', font=font('display', 38), fill=CHALK, anchor='lm', stroke_width=5, stroke_fill=GROUND); d.line((x0 + 20, g, x0 + w - 20, g), fill=(120, 150, 140), width=5)
    ball = lambda m, z, c: d.ellipse((X(m) - R_M * k, Y(z) - R_M * k, X(m) + R_M * k, Y(z) + R_M * k), fill=c, outline=(*GROUND, 255), width=3)
    ph = (np.interp(s, [a for a, _ in T], [b for _, b in T]) * 30 - 33) * 4 if T else 0   # ms of flight on screen
    hit = now[0][0] == 'soft' and T; ball(np.interp(ph, *zip(*((r[0], r[3]) for r in A['soft']))) if hit else along[0], 0, COL['b14']); ball(along[1], 0, COL['b1'])
    for key, t0 in (*old, *now):
        if s < t0: continue
        live = (key, t0) in now; ms = 330 if live and hit else END[key] * 1000   # the soft try clips the 14 and hops on
        if live and T: ms = min(ms, max(0, ph))
        elif not T: ms *= min(1, (s - t0) / 0.5)
        p = [(X(m), Y(z)) for t, m, z, _ in A[key] if t <= ms] or [(X(0), Y(0))]
        if len(p) > 1: d.line(p, fill=(*COL[HUE[key]], 255 if live or not T else 120), width=9, joint='curve')
        if live and T: ball((p[-1][0] - X(0)) / k, (g - p[-1][1]) / k - R_M, CHALK)
        if label and ms >= END[key] * 990: d.text(label[key], POWER[key], font=font('display', 72), fill=COL[HUE[key]], anchor='mm', stroke_width=6, stroke_fill=GROUND)


LINES = ['The ball I need is right there.', "And I can't hit it.", 'So I raise the cue and jump it.', 'Too soft.', 'I hit the blocker.', 'Harder!', 'Now it clears the blocker.', 'And the ball I wanted.',
         'In between.', 'Over one ball,', 'into the other.', 'It drops!', 'Same cue angle all three times.', 'Only the speed changed.', "It's Runout.", 'Play it on iPhone.', 'Would you jump it, or kick it?']
M1 = '../maker-m1/takes/'; ASK = 'Would you jump it, or kick it?'
TS = [(0, 0.85), (1.0, 1.95), (1.6, 2.6), (3.4, 4.2)]; TH = [(0, 0.75), (0.4, 1.1), (1.45, 1.9), (2.6, 3.05), (3.7, 4.3)]; TM = [(0, 0.75), (0.5, 1.1), (1.5, 1.85), (2.5, 3.1), (3.1, 4.0)]
NEAR = (482, 1212, 1.75)
text = lambda n, key: [(f'TRY {n} of 3', (640, 316), 'yellow', 0, 60, 2), (f'{POWER[key]} POWER', (820, 440), 'white', 0, 62, 1)]
two = lambda a, b, col, t: [(a, (850, 690), col, t, 72, 1), (b, (850, 775), col, t, 72, 1)]
S = {
    'open': ('l0', 'open', [(0, 0.05), (3.4, 3.3)], [(0, 540, 960, 0.97), (0.3, 540, 960, 0.97), (1.5, 480, 1090, 1.75)], dict(clean=False, marks=[(B[1], 'white', 0), (B[14], 'red', 2.1)], labels=[('THIS ONE', (B[1][0] + 0.12, B[1][1]), 'yellow', 0, 76, 0, 2.1), ('BLOCKED', (825, 890), 'red', 2.4, 84, 1)])),
    'lift': ('l2', 'soft', [(0, 0.0), (1.2, 0.5)], [(0, 660, 1290, 1.2), (1.2, 670, 1310, 1.3)], dict(clean=False, labels=[('CUE UP 40°', (540, 310), 'yellow', 0.2, 100, 1)])),
    'try1': ('l2+1.2', 'soft', TS, [(0, *NEAR)] * 2, dict(trails=[('0', 'white')], labels=[*text(1, 'soft'), *two('HIT THE', 'BLOCKER', 'red', 1.15)], after=partial(side, now=(('soft', 0),), T=TS))),
    'try2': ('l5', 'hard', TH, [(0, *NEAR)] * 2, dict(trails=[('0', 'white')], labels=[*text(2, 'hard'), *two('OVER', 'BOTH', 'red', 2.65)], after=partial(side, now=(('hard', 0),), old=(('soft', 0),), T=TH))),
    'try3': ('l8', 'mid', TM, [(0, *NEAR)] * 2, dict(trails=[('0', 'white'), ('1', 'yellow')], labels=text(3, 'mid'), after=partial(side, now=(('mid', 0),), old=(('soft', 0), ('hard', 0)), T=TM))),
    'drop': ('l11', 'mid', [(0, 4.2), (0.55, 8.05), (1.1, 8.6)], [(0, 386, 723, 1.4)] * 2, dict(trails=[('1', 'yellow')], labels=[*text(3, 'mid'), ('IT DROPS', (760, 760), 'yellow', 0.55, 104, 1)])),
    'all': ('l12', 'mid', [(0, 0.2), (3.8, 0.55)], [(0, 650, 640, 2.4)] * 2, dict(dim=0.5, labels=[('SAME CUE ANGLE: 40°', (540, 480), 'yellow', 0, 76, 1)], after=partial(side, now=(('soft', 0.3), ('mid', 0.85), ('hard', 1.4)), box=(50, 680, 980), label={'soft': (300, 1010), 'mid': (640, 1010), 'hard': (890, 1010)}))),
    'end': ('l14', M1 + 'brk', [(0, 1.0), (2.2, 3.1)], [(0, 480, 800, 1.5), (2.2, 480, 800, 1.6)], dict(trails=BALLS, dim=0.22, after=name)),
    'ask': ('l16', M1 + 'brk', [(0, 3.1), (3.6, 6.7)], [(0, 480, 800, 1.6), (3.5, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after=partial(name, ask=ASK)))}
R = dict(stem='maker-m2', vo='three', lines=LINES, hl=['there.', "can't", 'jump', 'soft.', 'blocker.', 'Harder!', 'clears', 'wanted.', 'between.', 'drops!', 'Same', 'speed', 'Runout.', 'iPhone.', 'jump', 'kick'], shots=S, brand=[], quiet=tuple(S), logo=23.35, sfx=[[4.77, 'cue-2', -9], [5.61, 'clack-4', -8], [8.3, 'cue-2', -8], [12.06, 'cue-2', -9], [14.1, 'clack-3', -8], [15.2, 'pocket-3', -5]], tail=1.3,
         cover={'at': 2.2, 'text': 'Would you / jump it?', 'y': 330},
         ig_caption='Three tries at one jump shot.\nToo soft hits the blocker. Too hard flies over both. In between, it drops.\nSame cue angle every time. Only the speed changed.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #jumpshot\nWould you jump it, or kick it?')

if __name__ == '__main__': main(R)
