"""Scratch or not: the corner drops and the white drops with it; the side pocket keeps the white on the table, far from every hole."""
B = {0: [0.6626, 0.4176], 3: [1.0462, 0.2322], 8: [1.7049, 0.8758], 1: [2.03, 0.62], 5: [0.3, 0.17], 12: [0.7061, 0.9655], 10: [0.96, 1.02], 14: [0.22, 0.8]}
A, C = -28.35, -19.8                                                      # A top right (the trap), C the right side (the answer)
P = 0.37; L = (335, 765); G = {'solids': 0, 'note': ''}
ROUTE = [((1.0462, 0.2322), (2.19, 0.03), 'yellow'), ((1.0462, 0.2322), (1.11, 0.02), 'sky')]; NAME = [('Corner', (2.13, 0.25), 'yellow'), ('Side', (0.9, 0.11), 'sky')]
R = dict(takes={'open': dict(balls=B, aim=A, power=P, pre=1.9, pull_s=0.45, aims=[[0, A], [0.3, A], [0.9, C], [1.35, C], [1.8, A]], post=2.0, rules=G),
                'slow': dict(balls=B, aim=A, power=P, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=9, rules=G),
                'side': dict(balls=B, aim=C, power=P, pre=0.8, pull_s=0.45, post=1.2, rules=G)},
    film=[
        dict(t='open', T=[(0, 0.0), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.75, 'strike')], beat='tick', dashes=ROUTE, labels=[(*n, 0, None, 56) for n in NAME],
             say=[(0, 2.1, 'Corner or side:\n*which one\nscratches?*', 'hook', dict(at=(330, 765), size=72)), (2.1, None, 'Medium speed.\nNo spin.', 'mid', dict(at=(330, 765), size=72))]),
        dict(t='slow', T=[(0, 'strike+0.05'), (0.5, 'hit3-0.25'), (1.0, 'hit3'), (3.0, 'pot0'), (4.0, 'pot0+0.4')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 540, 960, 1.0), (1.6, 524, 960, 1.6), (4.0, 604, 945, 2.1)], beat='tick', trails=[(0, 'white'), (3, 'b3')],
             say=[(0, 0.6, 'Medium speed.\nNo spin.', 'mid', dict(at=(330, 765), size=72)), ('@hit3~+0.45', '@pot0~+0.1', 'Natural roll:\n*side pocket.*', 'mid', dict(at=(330, 470), size=84)), ('@pot0~+0.15', None, '*Scratch.*', 'mid', dict(at=(330, 470), size=104))]),
        dict(t='open', T=[(0, 'pot3-0.4'), (0.6, 'pot3+0.2'), (0.7, 'rest+0.6'), (2.1, 'rest+1.7')], beat='low', say=[(0.1, None, 'The 3 drops too.\n*Ball in hand.*', 'mid', dict(at=L, size=68))]),
        dict(t='open', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(444, 700), size=150))]),
        dict(t='side', T=[(0, 0.1), (0.9, 'strike-0.1'), (1.0, 'strike'), (1.3, 'strike'), (2.7, 'pot3+0.3'), (5.0, 'rest-0.3'), (7.0, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (4.9, 540, 960, 1.0), (7.0, 510, 900, 1.05)], beat='full', rack='@pot3~+0.2', labels=[(*NAME[1], 0, 1.2, 56)],
             trails=[(0, 'white'), (3, 'b3')], say=[(0, 2.2, '3 in the *side.*\nThinner cut.', 'mid', dict(at=L, size=72)), (3.9, 5.1, '*No scratch.*', 'mid', dict(at=(440, 1285), size=96)), (5.1, None, 'Which one\n*did you pick?*', 'hook', dict(at=(520, 1335), size=76))])],
    line=(13.2, 1560), cover=dict(shot=0, at=1.0, text='Scratch\nor not?', xy=L, size=92),
    caption='The corner looks like the easy one. At medium speed with no spin it costs you the cue ball.\nPlay the 3 in the side and the cue ball runs up the table and stays on it.\nWhich one do you shoot?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Corner or side: which did you see first?')
