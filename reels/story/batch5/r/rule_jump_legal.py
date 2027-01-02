"""You jump his 10 and make the 3 in the bottom left corner: legal in BCA and world rules when the cue hits down on the cue ball, a foul when it scoops under it, banned in plenty of bars."""
B = {0: [1.1018, 0.7398], 2: [2.0167, 0.6014], 3: [0.1164, 1.0325], 6: [1.0566, 0.138], 8: [1.1102, 0.4901], 9: [0.7979, 0.2192], 10: [0.7946, 0.8239], 11: [1.0721, 0.984], 15: [0.5469, 0.2564]}   # hunt/easy.mjs: no plain shot on the 2, 3 or 6
S = dict(mode='pass', balls=B, aim=164.0947, power=0.9, elev=40, rules={'solids': 0}, pre=0.3, pull_s=0.3)
BCA, BA = 'BCA rules: legal\nif you *hit down.*', dict(at=(735, 1430), size=66)
R = dict(takes={'slow': dict(S, dt=8, frameMs=8, post=0.1, max=3.2), 'turn': dict(S, post=1.2)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.25'), (0.7, 'strike'), (1.9, 'strike+0.75'), (2.9, 'hit3-0.05'), (3.4, 'pot3'), (4.45, 'pot3+1.1')], loose=True, cam=[(0, 540, 960, 1.0), (1.9, 540, 960, 1.0), (3.0, 330, 1290, 1.8)], beat='tick', trails=[(0, 'white')], rings=[(3, 'yellow', 0, '@pot3'), ('P2', 'yellow', 0, 2.2)], say=[(0, 2.0, 'Jump shot. *Legal*\nin your bar?', 'hook', dict(at=(535, 1420), size=64)), ('@pot3', None, 'Over. *And in.*', 'mid', dict(at=(680, 1250), size=92))]),
        dict(t='slow', T=[(0, 'pot3+1.1'), (0.45, 'strike+0.03')], cam=(330, 1100, 2.1), beat='hold', say=[(0, None, '<<', 'big', dict(at=(640, 620), size=150)), (0, None, BCA, 'mid', BA)]),
        dict(t='slow', T=[(0, 'strike+0.03'), (2.6, 'strike+0.83')], cam=[(0, 330, 1100, 2.1), (2.6, 330, 1100, 2.2)], beat='low', say=[(-1, None, BCA, 'mid', BA)]),
        dict(t='turn', T=[(0, 'strike-0.1'), (0.3, 'strike'), (1.1, 'pot3+0.1'), (4.6, 'rest-0.05')], loose=True, rack='@pot3~+0.2', cam=[(0, 540, 960, 1.0), (4.6, 540, 932, 1.03)], beat='full', say=[(0, 2.2, 'Lots of bars:\n*not in here.*', 'mid', dict(at=(444, 610), size=84)), (2.3, None, 'Who gets *thrown\nout* for this?', 'hook', dict(at=(444, 610), size=76))])],
    line=(10.1, 1490), cover=dict(shot=0, at=0.9, text='Legal in\nyour bar?', xy=(530, 1430), size=86),
    caption='The cue ball went over his ball and made mine.\nBCA and world rules: legal if you hit down on it. Scoop it up from under and it is a foul.\nPlenty of bars ban both.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Are jump shots allowed where you play?')
