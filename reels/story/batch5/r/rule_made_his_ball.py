"""You miss with the 3 and it makes his 12 in the far side: no foul, it stays down, and it is his turn."""
B = {0: [1.2769, 0.3377], 3: [1.2961, 0.7963], 6: [1.5043, 0.0663], 7: [1.9588, 0.7288], 8: [0.1282, 0.7488], 9: [1.0362, 1.0321], 10: [2.1577, 0.5964], 12: [1.0912, 0.0831], 14: [0.1356, 0.464]}
N = {0: [2.1078, 0.8738], 3: [0.7147, 0.2523], **{k: B[k] for k in (6, 7, 8, 9, 10, 14)}}
S = dict(mode='pass', balls=B, aim=85.4409, power=0.75, rules={'solids': 0})
R = dict(takes={'turn': dict(S, pre=0.3, pull_s=0.3, post=1.6), 'slow': dict(S, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=7), 'ten': dict(mode='pass', balls=N, aim=-79.486, power=0.4, rules={'solids': 0, 'turn': 1}, pre=0.5, pull_s=0.4, post=1.6)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (1.4, 'hit12-0.9'), (2.3, 'hit12-0.7'), (3.4, 'pot12'), (4.0, 'pot12+0.3')], loose=True, cam=[(0, 540, 960, 1.0), (1.9, 540, 955, 1.02), (3.2, 580, 945, 1.9)], beat='tick', trails=[(3, 'b3')], rings=[(12, 'yellow', 0, '@pot12')], say=[(0, 2.3, 'You made *his* ball.\nStill *your* turn?', 'hook', dict(at=(444, 1175), size=76))]),
        dict(t='slow', T=[(0, 'strike'), (1.3, 'hit3'), (2.2, 'hit3+0.25')], cam=(330, 880, 1.9), beat='low', trails=[(0, 'white'), (3, 'b3')], rings=[(3, 'yellow', 0, None)], say=[(0.2, None, 'You hit yours *first.*\nNo foul.', 'mid', dict(at=(540, 1290), size=84))]),
        dict(t='turn', T=[(0, 'rest-1.6'), (1.3, 'rest-0.05')], beat='low', say=[(0, None, 'It *stays down.*', 'mid', dict(at=(400, 590), size=84))]),
        dict(t='ten', T=[(0, 'strike-0.8'), (0.8, 'strike'), (2.1, 'pot10+0.2'), (4.9, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (2.1, 540, 960, 1.0), (4.9, 540, 960, 1.04)], beat='full', trails=[(10, 'b10')], say=[(0, 1.05, '*His turn.*', 'mid', dict(at=(400, 590), size=84)), (1.1, 2.5, 'You just\n*helped him.*', 'mid', dict(at=(400, 590), size=84)), (2.6, None, 'Does your bar\n*spot it back up?*', 'hook', dict(at=(495, 890), size=62))])],
    line=(10.4, 1400), cover=dict(shot=0, at=1.2, text='You made\nhis ball', xy=(444, 1175)),
    caption='You hit your own ball first and his dropped.\nLeague rules: no foul, it stays down, and your turn is over.\nSome bars spot it back up.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='How does your bar play it?')
