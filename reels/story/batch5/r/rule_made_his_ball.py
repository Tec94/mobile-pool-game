"""You miss with the 3 and it makes his 12 in the far side: no foul, it stays down, and it is his turn."""
B = {0: [1.2769, 0.3377], 3: [1.2961, 0.7963], 6: [1.5043, 0.0663], 7: [1.9588, 0.7288], 8: [0.1282, 0.7488], 9: [1.0362, 1.0321], 10: [2.1577, 0.5964], 12: [1.0912, 0.0831], 14: [0.1356, 0.464]}
S = dict(mode='pass', balls=B, aim=85.4409, power=0.75, rules={'solids': 0})
R = dict(takes={'turn': dict(S, pre=0.3, pull_s=0.3, post=1.6), 'slow': dict(S, pre=0.3, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=7)},
    film=[
        dict(t='slow', T=[(0, 'strike'), (0.25, 'strike'), (1.1, 'hit12-1.0'), (2.0, 'pot12'), (2.6, 'pot12+0.3')], loose=True, cam=[(0, 540, 960, 1.0), (0.5, 540, 960, 1.0), (1.2, 490, 910, 1.5), (1.9, 580, 945, 1.9)], beat='tick', trails=[(3, 'b3')], rings=[(12, 'yellow', 0, '@pot12')], say=[(0, 1.6, 'You sank *his* ball.\n*Foul?*', 'hook', dict(at=(444, 1175), size=76))]),
        dict(t='slow', T=[(0, 'pot12+0.3'), (0.45, 'strike+0.04')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(444, 1175), size=150))]),
        dict(t='slow', T=[(0, 'strike+0.04'), (1.5, 'hit3'), (2.5, 'hit3+0.25')], cam=(330, 880, 1.9), beat='low', trails=[(0, 'white'), (3, 'b3')], rings=[(3, 'yellow', 0, None)], say=[(0.1, None, 'US league rules: *no foul.*\nYou hit yours first.', 'mid', dict(at=(530, 1290), size=70))]),
        dict(t='turn', T=[(0, 'pot12+0.35'), (6.3, 'rest-0.05')], loose=True, cam=[(0, 690, 924, 2.3), (1.7, 697, 924, 2.4), (2.3, 540, 960, 1.0), (6.3, 540, 960, 1.01)], beat='full', rack='0', rings=[('P4', 'yellow', 0, 1.8), ((2.48, -0.06), 'yellow', 2.3, None)], say=[(0, 3.4, 'It *stays down.*\nHis turn.', 'mid', dict(at=(385, 720), size=84)), (3.4, None, 'Does your bar\n*spot it back up?*', 'hook', dict(at=(400, 720), size=72))])],
    bed=dict(db=-9),      # the opening bass note hid the cue strike
    line=(10.0, 1400), cover=dict(shot=0, at=1.2, text='You sank\nhis ball', xy=(444, 1175)),
    caption='You hit your own ball first and his dropped.\nUS league rules: no foul, it stays down, and your turn is over.\nSome bars spot it back up.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='How does your bar play it?')
