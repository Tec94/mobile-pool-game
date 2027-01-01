"""Bank the 8: cross side comes straight back into the cue ball, cross corner gets by it and wins."""
B = {0: [0.7134, 0.5282], 8: [0.861, 0.1372], 9: [0.5, 0.1], 13: [0.5, 1.0], 11: [1.5, 0.9]}
R = dict(takes={'a': dict(balls=B, aim=-67.754, power=0.45, rules={'solids': 0, 'call': 5}, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=5.6), 'miss': dict(balls=B, aim=-67.754, power=0.45, rules={'solids': 0, 'call': 5}, pre=0.3, pull_s=0.3, post=1.6),
                'b': dict(balls=B, aim=-73.723, power=0.65, rules={'solids': 0, 'call': 3}, pre=0.6, pull_s=0.4, post=3.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.15, 'strike'), (1.9, 'hit8'), (2.3, 'hit8+0.3')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 535, 955, 1.03), (2.3, 540, 960, 1.05)], beat='tick', rings=[(8, 'yellow', -1, 1.9), ((1.1176, 1.184), 'yellow', -1, None), ((2.269, 1.15), 'yellow', -1, None)],
             dashes=[((0.861, 0.1372), (0.9, 0.03), 'yellow'), ((0.9, 0.03), (1.1176, 1.1), 'yellow'), ((0.861, 0.1372), (0.98, 0.03), 'white'), ((0.98, 0.03), (2.2, 1.09), 'white')], chips=[('A', 5, [], (0, -116)), ('B', 3, [], (122, 4))], say=[(0, None, 'Cross side or\n*cross corner?*', 'hook', dict(at=(590, 470), size=62))]),
        dict(t='a', T=[(0, 'hit8+0.3'), (1.3, 'hit8#2'), (3.6, 'hit8#2+1.9')], loose=True, cam=[(0, 560, 1040, 1.9), (1.3, 575, 1060, 2.3), (3.6, 575, 1050, 2.35)], beat='tick', trails=[(8, 'yellow')],
             say=[(0, 1.2, 'Cross side...', 'mid', dict(at=(430, 560), size=84)), ('@hit8#2', None, 'Straight back into\n*the cue ball.*', 'mid', dict(at=(450, 560), size=84))]),
        dict(t='miss', T=[(0, 'hit8#2+0.5'), (1.9, 'rest-0.03')], beat='low', rings=[(8, 'yellow', 0, None)], say=[(0, None, 'Double kiss.\n*His table.*', 'mid', dict(at=(450, 1410), size=76))]),
        dict(t='miss', T=[(0, 'rest-0.03'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(450, 1410), size=150))]),
        dict(t='b', T=[(0, 'strike-0.3'), (0.3, 'strike'), (2.8, 'pot8'), (6.0, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.6, 540, 960, 1.0), (6.0, 470, 925, 1.2)], beat='full', trails=[(8, 'yellow')], rings=[(8, 'yellow', -1, 0.6)], chips=[('A', 5, [], (0, -116)), ('B', 3, [('@pot8', None)], (122, 4))],
             say=[(0, '@pot8~+0.2', 'Cross corner.\n*More angle.*', 'mid', dict(at=(615, 410), size=66)), ('@pot8~+0.3', None, 'Who banks\n*everything?*', 'hook', dict(at=(630, 420), size=66))])],
    line=(12.1, 1400), cover=dict(shot=0, at=0.3, text='Which\nbank?', xy=(590, 480), size=96),
    caption='The 8, two banks.\nCross side is shorter. Cross corner is longer.\nWhich one do you call?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Cross side or cross corner?')
