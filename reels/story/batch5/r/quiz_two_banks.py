"""Bank the 8: cross side comes straight back into the cue ball, cross corner gets by it and wins."""
B = {0: [0.7134, 0.5282], 8: [0.861, 0.1372], 9: [1.35, 0.1], 13: [0.5, 1.0], 11: [1.5, 0.9]}
R = dict(takes={'a': dict(balls=B, aim=-67.754, power=0.45, rules={'solids': 0, 'call': 5}, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=5.6), 'miss': dict(balls=B, aim=-67.754, power=0.45, rules={'solids': 0, 'call': 5}, pre=0.3, pull_s=0.3, post=1.6),
                'b': dict(balls=B, aim=-73.65, power=0.65, tip=[0.25, -0.15], rules={'solids': 0, 'call': 3}, pre=0.5, pull_s=0.4, post=0.5)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.15, 'strike'), (1.9, 'hit8'), (2.3, 'hit8+0.3')], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 535, 955, 1.03), (2.3, 540, 960, 1.05)], beat='tick', rings=[(8, 'yellow', -1, 1.9), ((1.1176, 1.184), 'yellow', -1, None), ((2.269, 1.15), 'yellow', -1, None)],
             dashes=[((0.861, 0.1372), (0.9, 0.03), 'yellow'), ((0.9, 0.03), (1.1176, 1.1), 'yellow'), ((0.861, 0.1372), (0.98, 0.03), 'white'), ((0.98, 0.03), (2.2, 1.09), 'white')], say=[(0, None, 'Cross side or\n*cross corner?*', 'hook', dict(at=(590, 470), size=62))]),
        dict(t='a', T=[(0, 'hit8+0.3'), (1.2, 'hit8#2-0.07'), (1.7, 'hit8#2+0.03'), (4.0, 'hit8#2+1.9')], loose=True, cam=[(0, 560, 1040, 1.9), (1.2, 585, 1060, 2.6), (1.7, 585, 1060, 2.7), (4.0, 575, 1050, 2.35)], beat='tick', trails=[(0, 'white'), (8, 'yellow')], rings=[((0.9103, 0.1564), 'red', '@hit8#2', '@hit8#2~+0.9')],
             say=[(0, 1.2, 'Cross side...', 'mid', dict(at=(430, 560), size=84)), ('@hit8#2', None, 'Straight back into\n*the cue ball.*', 'mid', dict(at=(450, 560), size=84))]),
        dict(t='miss', T=[(0, 'hit8#2+0.5'), (1.8, 'rest-0.03')], beat='low', rings=[(8, 'yellow', 0, None)], say=[(0, None, 'Double kiss.\n*His table.*', 'mid', dict(at=(450, 1410), size=76))]),
        dict(t='miss', T=[(0, 'rest-0.03'), (0.45, 'strike-0.05')], beat='low', say=[(0, None, '<<', 'big', dict(at=(450, 1410), size=150))]),
        dict(t='b', T=[(0, 'strike-0.6'), (0.6, 'strike'), (2.9, 'pot8'), (6.1, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.8, 540, 960, 1.0), (6.1, 530, 945, 1.05)], beat='full', jolt='@pot8', trails=[(0, 'white'), (8, 'yellow')], rings=[(8, 'yellow', -1, 0.9)],
             say=[(0, '@pot8~+0.15', 'Cross corner.\n*It leaves at an angle.*', 'mid', dict(at=(470, 410), size=58)), ('@pot8~+0.2', '@pot8~+1.3', '8 ball.\n*Game.*', 'mid', dict(at=(595, 430), size=112)), ('@pot8~+1.35', None, 'Who banks\n*everything?*', 'hook', dict(at=(610, 420), size=66))])],
    line=(12.6, 1455), cover=dict(shot=0, at=0.3, text='Which\nbank?', xy=(590, 480), size=96),
    caption='The 8, two banks.\nCross side is shorter. Cross corner is longer.\nWhich one do you call?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Cross side or cross corner?')
