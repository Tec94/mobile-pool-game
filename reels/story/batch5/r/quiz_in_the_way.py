"""The 5 down the right rail: his 10 hangs in the side pocket, a hair into the line, and gets knocked in while the 5 misses. Across to the other corner nothing is in the way."""
P = {1: [1.28, 0.8], 3: [1.6, 0.62], 8: [1.75, 0.85], 10: [1.1456, 0.018], 13: [1.45, 0.98], 15: [1.9, 0.75]}
S = dict(balls={0: [2.0264, 0.0734], 5: [1.7382, 0.1036], **P}, power=0.4, rules={'solids': 0}); A, B = 171.396, 179.959
R = dict(takes={'slow': dict(S, aim=A, pre=1.5, pull_s=0.4, aims=[[0, B], [0.55, B], [1.35, A]], dt=8, frameMs=8, post=0.1, max=8), 'a': dict(S, aim=A, pre=0.3, pull_s=0.3, post=1.0), 'b': dict(S, aim=B, pre=0.5, pull_s=0.4, post=1.0)},
    film=[
        dict(t='slow', T=[(0, 0.0), (1.9, 'strike'), (2.05, 'strike+0.360')], beat='tick', rings=[(5, 'yellow', -1, None), (10, 'yellow', -1, None), ('P0', 'yellow', -1, None), ('P2', 'yellow', -1, 1.9)], chips=[('5', (1.7382, 0.1036), [], (-95, 0)), ('10', (1.1456, 0.018), [], (-110, 20))], trails=[(5, 'b5')],
             say=[(0, None, 'Does the 5 get\n*past the 10?*', 'hook', dict(at=(390, 1180), size=72))]),   # the number tags go with the stroke
        dict(t='slow', T=[(0, 'strike+0.360'), (1.05, 'hit10-0.75'), (2.05, 'hit10-0.1'), (2.55, 'hit10'), (3.05, 'pot10'), (4.45, 'pot10+1.6')], loose=True, cam=[(0, 540, 960, 1.0), (1.25, 640, 900, 1.9), (2.65, 650, 925, 2.6), (4.45, 600, 950, 2.3)], beat='tick', rings=[(5, 'yellow', -1, 0.35), (10, 'yellow', -1, 1.35), ('P0', 'yellow', -1, 0.85)], trails=[(5, 'b5')],
             say=[(-1, 0.85, 'Does the 5 get\n*past the 10?*', 'hook', dict(at=(390, 1180), size=72)), ('@hit10', None, 'It clipped\n*his 10 in.*', 'mid', dict(at=(380, 560), size=100))]),
        dict(t='a', T=[(0, 'pot10+0.2'), (1.9, 'rest-0.03')], rack='0', beat='low', trails=[(5, 'b5')], rings=[(5, 'yellow', 0.9, None)], say=[(0, None, 'His 10 drops.\n*His turn.*', 'mid', dict(at=(335, 1090), size=66))]),
        dict(t='a', T=[(0, 'rest-0.03'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(390, 1120), size=150))]),
        dict(t='b', T=[(0, 'strike-0.1'), (0.25, 'strike'), (2.5, 'pot5'), (5.8, 'rest-0.05')], rack='@pot5~+0.2', loose=True, cam=[(0, 540, 960, 1.0), (2.5, 540, 960, 1.0), (5.8, 540, 960, 1.0)], beat='full', trails=[(5, 'b5')], rings=[('P2', 'yellow', -1, 2.8)],
             say=[(0, '@pot5', 'Other corner.\nThinner cut,\n*but clear.*', 'mid', dict(at=(603, 1230), size=56)), ('@pot5~+0.1', 3.75, '*Clean.*', 'mid', dict(at=(585, 1230), size=92)), (3.75, None, 'Who always says\n*"it\'ll go?"*', 'hook', dict(at=(430, 322), size=58))])],
    line=(12.6, 1400), cover=dict(shot=0, at=1.45, text='Does it\nget past?', xy=(390, 1150), size=96),
    caption='Your 5 down the rail, his 10 hanging in the side.\nDoes it get past?\nIt looked like enough room.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Be honest: did it look open to you?')
