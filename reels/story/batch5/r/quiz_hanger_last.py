"""Duck first and the cue ball is left with no pocket for the 2; the 2 first, the duck is still there, and the 8 follows."""
P = {8: [1.25, 0.2], 12: [0.75, 0.12], 15: [0.55, 0.85]}
B = {0: [1.1379, 0.9842], 2: [1.9369, 0.0775], 5: [2.2063, 1.1026], **P}
S = dict(rules={'solids': 0})
R = dict(takes={'a': dict(S, balls=B, aim=6.324, power=0.35, pre=0.4, pull_s=0.3, dt=16, frameMs=16, post=0.2, max=9),
                'a2': dict(S, balls={0: [2.003, 0.9549], 2: B[2], **P}, aim=-97.8, power=0.4, pre=0.9, pull_s=0.4, aims=[[0, -92.5], [0.8, -97.8]], post=1.6),
                'b': dict(S, balls=B, aim=-50.392, power=0.3, pre=0.5, pull_s=0.3, post=0.3),
                'b2': dict(S, balls={0: [1.96, 0.4593], 5: B[5], **P}, aim=66.05, power=0.35, pre=0.5, pull_s=0.3, post=0.3),
                'b3': dict(balls={0: [1.5815, 0.8673], **P}, aim=-116.2, power=0.35, tip=[0, -0.3], rules={'solids': 0, 'call': 4}, pre=0.5, pull_s=0.4, post=3.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.1, 'strike'), (2.9, 'pot5'), (4.1, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (1.1, 535, 955, 1.03), (1.6, 530, 950, 1.04), (2.9, 330, 715, 1.7), (4.1, 325, 700, 1.75)], beat='tick', trails=[(0, 'white')], rings=[(5, 'yellow', -1, 2.6), (2, 'yellow', -1, 1.8)], chips=[('A', 3, [], (165, 2)), ('B', (1.9369, 0.0775), [], (-85, 20))],
             say=[(0, 2.6, 'Hanger first,\nor *save it?*', 'hook', dict(at=(470, 620), size=66)), ('@pot5~+0.2', None, 'Hanger is\n*gone.*', 'mid', dict(at=(640, 1000), size=96))]),
        dict(t='a2', T=[(0, 0.5), (0.7, 'strike'), (1.9, 'strike+1.6'), (3.3, 'rest-0.03')], loose=True, cam=[(0, 540, 960, 1.0), (0.7, 540, 960, 1.0), (1.8, 470, 925, 1.24), (3.3, 470, 925, 1.26)], beat='low', trails=[(0, 'white'), (2, 'b2')], say=[(0, 1.9, 'No angle\n*on the 2.*', 'mid', dict(at=(545, 1425), size=76)), (1.95, None, 'Miss.\n*His turn.*', 'mid', dict(at=(545, 1425), size=76))]),
        dict(t='a2', T=[(0, 'rest-0.03'), (0.3, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(470, 1390), size=150))]),
        dict(t='a', T=[(0, 'rest'), (0.3, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(470, 1390), size=150))]),
        dict(t='b', T=[(0, 'strike-0.4'), (0.4, 'strike'), (1.6, 'pot2'), (2.4, 'rest')], beat='low', trails=[(0, 'white'), (2, 'b2')], chips=[('A', 3, [], (165, 2))], say=[(0, None, 'Again.\n*The 2 first.*', 'mid', dict(at=(545, 1425), size=76))]),
        dict(t='b2', T=[(0, 'strike-0.75'), (0.75, 'strike'), (1.35, 'pot5'), (2.4, 'rest')], beat='low', trails=[(0, 'white'), (5, 'b5')], rings=[(5, 'yellow', -1, 1.1)], say=[(0, None, 'Now\n*the hanger.*', 'mid', dict(at=(470, 1000), size=84))]),
        dict(t='b3', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.5, 'pot8'), (4.6, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 540, 960, 1.0), (1.5, 520, 840, 1.6), (4.6, 520, 835, 1.68)], beat='full', jolt='@pot8', rings=[(8, 'yellow', -1, 1.0)], trails=[(0, 'white'), (8, 'yellow')], say=[(0, '@pot8', 'Then *the 8.*', 'mid', dict(at=(470, 1000), size=84)), ('@pot8~+0.2', '@pot8~+1.3', '8 ball.\n*Game.*', 'mid', dict(at=(440, 520), size=130)), ('@pot8~+1.35', None, 'Who shoots the\neasy one *first?*', 'hook', dict(at=(440, 560), size=70))])],
    line=(15.0, 1400), cover=dict(shot=0, at=0.3, text='Hanger\nfirst?', xy=(470, 660), size=100),
    caption='Two balls left before the 8. One is hanging.\nWhich do you shoot first?\nThe easy one is not always first.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Hanger first or hanger last?')
