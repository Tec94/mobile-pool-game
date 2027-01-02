"""Table open after the break (5, 11 and 12 down), you to shoot. The 2 is a straight tap-in, but then the 4 has no road to any of the six pockets: the 8, 9, 10, 14 and 15 are in the way. Every stripe has one: all five and the 8 go down in a row, real strokes (hunt/quiz-solids-or-stripes-direct.mjs; the 2 then moved half an inch off the rail and the tap-in made a stop shot, the run unchanged)."""
import json, os
from ..film import TABLE
J = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'quiz-solids-or-stripes-direct.json'))); TAP, RUN = J['tap'], J['run']; I = lambda b: {int(k): v for k, v in b.items()}
Q = I(TAP['balls']); H = {0: (0, 0), 1: (2.2352, 0), 2: (0, 1.1176), 3: (2.2352, 1.1176), 4: (1.1176, 0), 5: (1.1176, 1.1176)}
def p(n):
    s = RUN[n - 1]; return dict(balls=I(s['balls']), aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.3, pull_s=0.3, post=3.0 if n == 6 else 0.3, rules={} if n == 1 else {'solids': 1, **({'call': s['k']} if n == 6 else {})})
def drop(n):
    b = RUN[n - 1]['id']; K = [(0, 'strike-0.2'), (0.2, 'strike'), (1.1, f'pot{b}'), (1.7, 'rest')] if n == 1 else [(0, 'strike-0.1'), (0.1, 'strike'), (0.55, f'pot{b}'), (1.05, 'rest')]     # time-lapse; every roll to its end: the next stroke starts where this cue ball stopped
    return dict(t=f'p{n}', T=K, cam=TABLE, beat='full', trails=[(b, 'yellow'), (0, 'white')], say=[(0, None, 'Pick by the\n*problem ball.*', 'mid', dict(at=(560, 1580), size=84))] if n == 1 else [], count=dict(at=(560, 1330), size=170, name='Stripes', keys=([(0, str(n - 1))] if n > 1 else []) + [(f'@pot{b}', str(n))]))
A2, A1 = TAP['aim'], RUN[0]['aim']     # the tap-in, the first stripe
R = dict(takes={'s2': dict(balls=Q, aim=A2, power=TAP['power'], tip=TAP['tip'], settings={'names': ['You', 'Benji']}, aims=[[0, A2], [0.7, A2], [1.05, A1], [1.7, A1], [2.05, A2]], pre=2.15, pull_s=0.3, post=1.0, max=14), **{f'p{n}': p(n) for n in range(1, 7)}},
    film=[
        dict(t='s2', T=[(0, 'strike+0.1'), (0.75, 'pot2'), (1.1, 'rest-0.03')], loose=True, beat='low', rack='@pot2~+0.05', trails=[(0, 'white'), (2, 'b2')], say=[(-1, None, 'Took *the hanger.*', 'hook', dict(at=(530, 1420), size=66))]),
        dict(t='s2', T=[(0, 'rest-0.03'), (1.7, 'rest-0.02')], hud=False, cam=[(0, *TABLE), (1.7, 431, 924, 1.16)], beat='low', rings=[(4, 'yellow', -1, None)] + [(b, 'red', 0.15 + 0.17 * k, None) for k, b in enumerate((14, 15, 10, 8, 9))], dashes=[(Q[4], H[k], 'red', 0.05 * k) for k in range(6)], say=[(-1, None, 'Now the 4\n*has no pocket.*', 'mid', dict(at=(540, 1500), size=92))]),     # the red rings: the ball that stops the 4 on each road
        dict(t='s2', T=[(0, 'rest-0.02'), (0.4, 'strike-0.05')], cam=TABLE, beat='hold', sfx=[(0, 'whoosh', -6)], say=[(0, None, '<<', 'big', dict(at=(560, 1400), size=150))]),
        dict(t='s2', T=[(0, 0.1), (1.8, 1.55)], beat='tick', say=[(0, None, 'Table\'s open.\n*Solids or stripes?*', 'hook', dict(at=(520, 1440), size=62))]),
        dict(t='s2', T=[(0, 1.2), (1.4, 1.6)], cam=TABLE, hud=False, beat='full', dashes=[(Q[s['id']], H[s['k']], 'yellow', 0.06 * n) for n, s in enumerate(RUN[:5])], say=[(0, None, 'Every stripe\n*has one.*', 'mid', dict(at=(540, 1450), size=92))]),
        *[drop(n) for n in range(1, 6)],
        dict(t='p6', T=[(0, 'strike-0.1'), (0.2, 'strike'), (0.95, 'pot8'), (1.5, 'rest-0.3'), (3.7, 'rest-0.03')], loose=True, cam=[(0, 540, 960, 1.0), (3.7, 520, 940, 1.04)], beat='full', jolt='@pot8', trails=[(8, 'yellow')], say=[('@pot8~+0.05', 1.95, '8 ball. *Game.*', 'mid', dict(at=(365, 1430), size=78)), (1.95, None, 'Who always picks\n*the hanger?*', 'hook', dict(at=(360, 1435), size=58))])],
    line=(14.2, 1400), cover=dict(shot=3, at=0.4, text='Solids or\nstripes?', xy=(520, 1430), size=100),
    caption='Open table. The 2 hangs in the corner, so you tap it in and take solids.\nBut now the 4 has no open pocket: the 8 and four stripes are in the way.\nEvery stripe has a pocket, so the stripes run out.\nFind the problem ball first. Who do you know that never does?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Solids or stripes: what did you pick?')
