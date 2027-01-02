"""A dry break: the 2 is easy for solids, but the 4 is tied up by four stripes, no road to any of the six pockets. Every stripe has one: all seven and the 8 go down in a row, real strokes."""
import json, os
from ..film import TABLE
J = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'quiz-solids-or-stripes.json'))); run = J['run']; I = lambda b: {int(k): v for k, v in b.items()}
def p(n):
    s = run[f'p{n}']; return dict(balls=I(s['balls']), aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.1, pull_s=0.3, post=3.0 if n == 8 else 0.2, rules={} if n == 1 else {'solids': 1, **({'call': s['pocket']} if n == 8 else {})})
Q = I(run['p1']['balls']); H = {0: (0, 0), 1: (2.2352, 0), 2: (0, 1.1176), 3: (2.2352, 1.1176), 4: (1.1176, 0), 5: (1.1176, 1.1176)}
def drop(n):
    b = run[f'p{n}']['ball']; K = {1: [(0, 'strike-0.1'), (2.05, f'pot{b}'), (2.5, 'rest')], 7: [(0, 'strike-0.2'), (0.2, 'strike'), (0.85, f'pot{b}'), (1.2, f'pot{b}+0.35'), (1.5, 'rest')]}.get(n, [(0, 'strike-0.05'), (0.38, f'pot{b}'), (0.6, 'rest')])     # the first and the last at real speed; every roll to its end: the next stroke starts where this cue ball stopped
    return dict(t=f'p{n}', T=K, beat='full', trails=[(b, 'yellow')], **({'rack': f'@pot{b}~+0.2'} if n == 7 else {}), say=[(0, f'@pot{b}', 'Pick by\n*the problem*\n*ball.*', 'mid', dict(at=(285, 1245), size=80))] if n == 1 else [], count=dict(at=(330, 1400), name='Stripes', keys=([(0, str(n - 1))] if n > 1 else []) + [(f'@pot{b}', str(n))]))
R = dict(takes={'brk': dict(balls=I(J['brk']['balls']), aim=J['brk']['aim'], speed=J['brk']['speed'], tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'turn': 1, 'phase': 'break'}, pull=0.99, pre=0.3, pull_s=0.3, post=0.5, max=16), **{f'p{n}': p(n) for n in range(1, 9)}},
    film=[
        dict(t='brk', T=[(0, 'strike-0.2'), (0.2, 'strike'), (0.5, 'strike+0.4'), (1.4, 'rest-1.5'), (3.2, 'rest-1.1')], beat='tick', say=[(0, None, 'Open table.\n*Solids or*\n*stripes?*', 'hook', dict(at=(620, 1225), size=68))]),
        dict(t='brk', T=[(0, 'rest-1.1'), (1.25, 'rest-0.7')], cam=TABLE, beat='tick', rings=[(2, 'yellow', 0, None)], say=[(0, None, 'The 2\n*looks easy.*', 'mid', dict(at=(560, 1310), size=96))]),
        dict(t='brk', T=[(0, 'rest-0.7'), (1.45, 'rest-0.3')], cam=TABLE, beat='low', rings=[(4, 'red', 0, None)], dashes=[(Q[4], H[k], 'red', 0.05 + 0.08 * k) for k in range(6)], say=[(0, None, 'The 4\n*is tied up.*', 'mid', dict(at=(539, 1375), size=68))]),
        dict(t='brk', T=[(0, 'rest-0.3'), (1.25, 'rest-0.03')], cam=TABLE, beat='full', dashes=[(Q[run[f'p{n}']['ball']], H[run[f'p{n}']['pocket']], 'yellow', 0.04 * n) for n in range(1, 8)], say=[(0, None, 'Every\nstripe\n*has one.*', 'mid', dict(at=(290, 1330), size=72))]),
        *[drop(n) for n in range(1, 8)],
        dict(t='p8', T=[(0, 'strike-0.2'), (0.2, 'strike'), (1.7, 'pot8'), (4.6, 'pot8+2.1')], loose=True, cam=[(0, 540, 960, 1.0), (4.6, 515, 930, 1.05)], beat='full', trails=[(8, 'yellow')], say=[('@pot8~+0.15', 2.85, '8 ball.\n*Game.*', 'mid', dict(at=(250, 1220), size=110)), (2.85, None, 'Who always\npicks *the*\n*easy one?*', 'hook', dict(at=(300, 1200), size=68))])],
    line=(17.0, 1385), cover=dict(shot=1, at=1, text='Solids or\nstripes?', xy=(560, 1310), size=96),
    caption='Dry break, open table. The 2 looks easy, so you take solids.\nBut the 4 is tied up: no open pocket, all stripes around it.\nEvery stripe has a pocket, so the stripes run out.\nFind the problem ball first. Who do you know that never does?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Solids or stripes: what did you pick?')
