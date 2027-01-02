"""A dry break: the 2 is easy for solids (kicked in off one rail, since the 14 is in front of it: hunt/quiz-solids-first.mjs), but then the 4 has no road to any of the six pockets: the 8, 9, 10, 14 and 15 are in the way. Every stripe has one: all seven and the 8 go down in a row, real strokes."""
import json, os
m = lambda x, y: ((1595.6 - y) / 601, (779.9 - x) / 601)
from ..film import TABLE
J = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'quiz-solids-or-stripes.json'))); run = J['run']; I = lambda b: {int(k): v for k, v in b.items()}
def p(n):
    s = run[f'p{n}']; return dict(balls=I(s['balls']), aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.1, pull_s=0.3, post=3.0 if n == 8 else 0.2, rules={} if n == 1 else {'solids': 1, **({'call': s['pocket']} if n == 8 else {})})
Q = I(run['p1']['balls']); H = {0: (0, 0), 1: (2.2352, 0), 2: (0, 1.1176), 3: (2.2352, 1.1176), 4: (1.1176, 0), 5: (1.1176, 1.1176)}
KICK = [(Q[0], m(763, 822), 'yellow'), (m(763, 822), (0.1596, 1.0884), 'yellow')]
def drop(n):
    b = run[f'p{n}']['ball']; K = {1: [(0, 'strike-0.1'), (0.95, f'pot{b}'), (1.5, 'rest')], 7: [(0, 'strike-0.05'), (0.35, f'pot{b}'), (0.9, 'rest')]}.get(n, [(0, 'strike-0.05'), (0.2, f'pot{b}'), (0.32, 'rest')])     # time-lapse; every roll to its end: the next stroke starts where this cue ball stopped
    return dict(t=f'p{n}', T=K, beat='full', trails=[(b, 'yellow')], **({'rack': f'@pot{b}~+0.2'} if n == 7 else {}), say=[(0, None, 'Pick by the\n*problem ball.*', 'mid', dict(at=(300, 1240), size=58))] if n == 1 else [], count=dict(at=(708, 1215), size=130, name='Stripes', keys=([(0, str(n - 1))] if n > 1 else []) + [(f'@pot{b}', str(n))]))
R = dict(takes={'brk': dict(balls=I(J['brk']['balls']), aim=J['brk']['aim'], speed=J['brk']['speed'], tip=[0, 0], mode='pass', settings={'names': ['You', 'Benji']}, rules={'turn': 1, 'phase': 'break'}, pull=0.99, pre=0.3, pull_s=0.3, post=0.5, max=16), 's2': dict(balls=Q, aim=-134.35, power=0.45, tip=[-0.15, 0.25], pre=0.4, pull_s=0.3, post=2.0, max=12), **{f'p{n}': p(n) for n in range(1, 9)}},
    film=[
        dict(t='brk', T=[(0, 'strike-0.2'), (0.2, 'strike'), (0.5, 'strike+0.4'), (1.5, 'rest-1.5'), (3.2, 'rest-1.1')], rack='0', beat='tick', say=[(0, None, 'He broke dry.\n*Solids or stripes?*', 'hook', dict(at=(548, 1235), size=54))]),
        dict(t='brk', T=[(0, 'rest-1.1'), (1.25, 'rest-0.7')], cam=TABLE, beat='tick', rings=[(2, 'yellow', 0, None)], say=[(0, None, 'The 2\n*is hanging.*', 'mid', dict(at=(560, 1310), size=96))]),
        dict(t='s2', T=[(0, 'strike-0.1'), (0.1, 'strike'), (1.0, 'pot2'), (2.3, 'rest-0.3')], rack='@pot2~+0.1', beat='low', dashes=KICK, trails=[(0, 'white')], rings=[(2, 'yellow', -1, 1.0)], say=[(0, 0.98, '*Kick it in.*', 'mid', dict(at=(445, 325), size=72)), ('@pot2', None, '*Solids:* the 2 is in.', 'mid', dict(at=(445, 325), size=60))]),
        dict(t='s2', T=[(0, 'rest-0.3'), (1.75, 'rest-0.02')], loose=True, hud=False, cam=[(0, 431, 924, 1.2), (0.45, 400, 870, 1.75), (1.75, 400, 864, 1.85)], beat='low', rings=[(4, 'yellow', 0, None)] + [(b, 'red', 0.3 + 0.12 * k, None) for k, b in enumerate((14, 15, 10, 8, 9))], dashes=[(Q[4], H[k], 'red', 0.1 + 0.05 * k) for k in range(6)], say=[(0.1, None, 'Now the 4 has\n*no pocket.*', 'mid', dict(at=(585, 1615), size=70))]),     # the red rings: the ball that stops the 4 on each road (hunt/quiz-solids-first.mjs)
        dict(t='s2', T=[(0, 'rest-0.02'), (0.5, 'strike-0.05')], cam=TABLE, beat='hold', say=[(0, None, '<<', 'big', dict(at=(540, 1330), size=150))]),
        dict(t='brk', T=[(0, 'rest-0.3'), (1.45, 'rest-0.03')], cam=TABLE, beat='full', dashes=[(Q[run[f'p{n}']['ball']], H[run[f'p{n}']['pocket']], 'yellow', 0.04 * n) for n in range(1, 8)], say=[(0, None, 'Every stripe\n*has one.*', 'mid', dict(at=(335, 1390), size=66))]),
        *[drop(n) for n in range(1, 8)],
        dict(t='p8', T=[(0, 'strike-0.1'), (0.15, 'strike'), (1.4, 'pot8'), (4.3, 'pot8+2.1')], loose=True, cam=[(0, 540, 960, 1.0), (4.3, 515, 930, 1.05)], beat='full', trails=[(8, 'yellow')], say=[('@pot8~+0.15', 2.6, '8 ball. *Game.*', 'mid', dict(at=(330, 1220), size=70)), (2.6, None, 'Who always picks\n*the hanger?*', 'hook', dict(at=(360, 1210), size=54))])],
    line=(16.75, 1365), cover=dict(shot=1, at=1, text='Solids or\nstripes?', xy=(560, 1310), size=96),
    caption='Dry break, open table. The 2 hangs in the corner, so you kick it in and take solids.\nBut the 4 has no open pocket: the 8 and four stripes are in the way.\nEvery stripe has a pocket, so the stripes run out.\nFind the problem ball first. Who do you know that never does?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Solids or stripes: what did you pick?')
