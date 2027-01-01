"""A dry break leaves solids with three easy balls and one that has no open pocket; every stripe has one. Then all seven stripes and the 8 go down in a row, real strokes."""
import json, os
from ..film import FULL, TABLE
J = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'quiz-solids-or-stripes.json'))); run = J['run']; I = lambda b: {int(k): v for k, v in b.items()}
def p(n):
    s = run[f'p{n}']; return dict(balls=I(s['balls']), aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.1, pull_s=0.2, post=3.6 if n == 8 else 0.2, rules={} if n == 1 else {'solids': 1, **({'call': s['pocket']} if n == 8 else {})})
Q = I(run['p1']['balls']); F = Q[4]; H = {0: (0, 0), 1: (2.2352, 0), 2: (0, 1.1176), 3: (2.2352, 1.1176), 4: (1.1176, 0), 5: (1.1176, 1.1176)}
STOP = [(1.8623, 0.651), (2.0549, 0.2617), (1.3663, 0.9727), (1.2992, 0.1063), (0.7152, 0.9239), (0.7679, 0.2395)]     # where each straight road of the 4 meets a ball: 14, 5, 1, 15, 2, 3
ROAD = [(14, 3), (12, 2), (11, 1), (10, 1), (13, 4), (9, 5), (15, 0)]
def drop(n):
    b = run[f'p{n}']['ball']; d = 0.95 if n == 1 else 0.66
    return dict(t=f'p{n}', T=[(0, 'strike-0.05'), (d - 0.12, f'pot{b}'), (d, f'pot{b}+0.12')], beat='full', trails=[(b, 'yellow')], count=dict(at=(300, 720), name='Stripes', keys=[(0, str(n - 1)), (f'@pot{b}', str(n))] if n > 1 else [(f'@pot{b}', '1')]))
R = dict(takes={'brk': dict(balls=I(J['brk']['balls']), aim=J['brk']['aim'], speed=J['brk']['speed'], tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'turn': 1, 'phase': 'break'}, pull=0.9, pre=0.3, pull_s=0.3, post=3.0, max=16), **{f'p{n}': p(n) for n in range(1, 9)}},
    film=[
        dict(t='brk', T=[(0, 'strike-0.4'), (0.45, 'strike'), (0.85, 'strike+0.4'), (2.5, 'rest'), (3.5, 'rest+0.4')], loose=True, cam=[(0, 540, 960, 1.0), (2.3, 540, 960, 1.0), (3.5, 520, 930, 1.04)], beat='tick', say=[(0, None, 'Open table.\n*Solids or*\n*stripes?*', 'hook', dict(at=(262, 1010), size=68))]),
        dict(t='brk', T=[(0, 'rest+0.4'), (1.6, 'rest+1.0')], cam=TABLE, beat='tick', rings=[(1, 'yellow', 0, None), (5, 'yellow', 0.2, None), (6, 'yellow', 0.4, None)], say=[(0, None, 'Solids:\n*three easy*\n*ones.*', 'mid', dict(at=(340, 1060), size=88))]),
        dict(t='brk', T=[(0, 'rest+1.0'), (2.1, 'rest+2.0')], cam=TABLE, beat='low', rings=[(4, 'red', 0, None)], dashes=[(F, q, 'red', 0.15 + 0.15 * i) for i, q in enumerate(STOP)], say=[(0, None, 'The 4 has\n*no open*\n*pocket.*', 'mid', dict(at=(551, 1215), size=80))]),
        dict(t='brk', T=[(0, 'rest+2.0'), (2.0, 'rest+2.9')], cam=TABLE, beat='full', dashes=[(Q[b], H[k], 'yellow', 0.05 + 0.14 * i) for i, (b, k) in enumerate(ROAD)], say=[(0, None, 'Every\nstripe\n*has one.*', 'mid', dict(at=(575, 1295), size=80))]),
        *[drop(n) for n in range(1, 8)],
        dict(t='p8', T=[(0, 'strike-0.1'), (0.8, 'pot8'), (4.1, 'pot8+2.3')], loose=True, cam=[(0, 540, 960, 1.0), (4.1, 515, 930, 1.05)], beat='full', trails=[(8, 'yellow')], say=[('@pot8~+0.15', 1.95, '8 ball.\n*Game.*', 'mid', dict(at=(300, 750), size=110)), (2.0, None, 'Who always picks\n*the easy ones?*', 'hook', dict(at=(300, 750), size=54))])],
    line=(16.1, 1400), cover=dict(shot=1, at=1, text='Solids or\nstripes?', xy=(290, 1010), size=84),
    caption='Dry break, open table.\nSolids have three easy balls and a 4 with no open pocket.\nEvery stripe has one, so the stripes run out.\nCount the problem balls first. Who do you know that never does?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Solids or stripes: what did you pick?')
