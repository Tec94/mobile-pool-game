"""Frank's 11 drops in the far corner, so by his own rule the 8 goes there too, past the easy side pocket; it rattles out, runs along the rail and drops in the other corner. One chain of two strokes (hunt/story-last-pocket.mjs); the app rules it the same way: a pocket he did not call."""
UP = {2: [0.95, 0.15], 5: [1.45, 0.13], 7: [2.06, 0.2], 8: [1.2822, 0.8342]}
T0 = dict(balls={0: [0.7184, 0.3102], 11: [0.2977, 0.6269], **UP}, aim=145.4887, power=0.65, tip=[0, 0.3])
T1 = dict(balls={0: [1.6288, 0.614], **UP}, aim=143.7604, power=0.7, tip=[0, 0])
EASY = 152.3873
E8, SIDE, CORNER = (1.2822, 0.8342), (1.1176, 1.1176), (0.0, 1.1176)
S = dict(mode='pass', settings={'names': ['You', 'Frank']})
HOOK = dict(at=(500, 530), size=74); LOW = dict(at=(500, 600), size=114); RIGHT = dict(at=(680, 600), size=104)
R = dict(takes={'eleven': dict(S, **T0, rules={'turn': 1, 'solids': 0}, pre=0.5, pull_s=0.3, dt=16, frameMs=16, post=0.3, max=18),
                'eight': dict(S, **T1, rules={'turn': 1, 'solids': 0, 'call': 2}, pre=3.4, pull_s=0.5, dt=16, frameMs=16, aims=[[0, EASY], [1.5, EASY], [2.6, 143.2], [3.0, 143.7604]], post=5, max=20)},
    film=[
        dict(t='eleven', T=[(0, 'strike-0.3'), (0.3, 'strike'), (0.95, 'pot11'), (1.7, 'pot11+1.6')], beat='tick', rack='@pot11~+0.2', rings=[('P2', 'yellow', 0, None), (11, 'yellow', 0, 0.6)], trails=[(11, 'b11')],
             say=[(0, None, 'Frank\'s rule: 8 goes\n*where your last ball went.*', 'hook', HOOK)]),
        dict(t='eight', T=[(0, 0.05), (1.7, 1.5)], loose=True, cam=[(0, 360, 770, 1.6), (0.4, 292, 745, 2.0), (1.7, 290, 745, 2.1)], beat='low', rings=[(8, 'yellow', 0, None)], dashes=[(E8, SIDE, 'yellow', 0.3)], say=[(-1.7, 0.75, 'Frank\'s rule: 8 goes\n*where your last ball went.*', 'hook', HOOK), (0.15, None, 'Easy 8,\n*right here.*', 'mid', dict(at=(640, 1420), size=110))]),
        dict(t='eight', T=[(0, 1.5), (0.9, 2.6), (1.5, 'strike-0.1'), (1.6, 'strike')], loose=True, cam=[(0, 290, 745, 2.1), (0.9, 330, 1150, 1.5), (1.6, 330, 1150, 1.5)], beat='tick', rings=[('P2', 'yellow', 0.3, None)], dashes=[(E8, CORNER, 'yellow', 0.3)], say=[(0.15, None, 'His rule says\n*down there.*', 'mid', dict(at=(728, 1150), size=88))]),
        dict(t='eight', T=[(0, 'strike'), (0.1, 'hit8'), (0.9, 'hit8+1.6'), (4.2, 'pot8'), (5.2, 'pot8+1.1')], loose=True, cam=[(0, 330, 1150, 1.5), (0.8, 320, 1370, 1.9), (1.5, 320, 1380, 1.9), (3.8, 590, 1380, 1.9), (5.5, 600, 1385, 2.0)], beat='full', rings=[('P2', 'yellow', 0, 1.2)], trails=[(8, 'yellow')],
             say=[(1.05, 2.1, '*Rattles out.*', 'mid', RIGHT), (2.3, '@pot8', 'Still rolling...', 'mid', dict(at=(612, 600), size=96)), ('@pot8~+0.05', None, '*Wrong corner.*', 'mid', LOW)]),
        dict(t='eight', T=[(0, 'rest-0.1'), (1.4, 'rest')], beat='low', say=[(0, None, 'Frank:\n*"That counts!"*', 'hook', dict(at=(540, 560), size=96))]),
        dict(t='eight', T=[(0, 'rest+0.46'), (2.45, 'rest+0.53')], loose=True, cam=[(0, 540, 960, 1.0), (2.45, 540, 945, 1.03)], only=(540, -8200, 9000), beat='full', say=[(0, None, 'Not the corner\nhe called.\n*His rule, his loss.*', 'hook', dict(at=(540, 1010), size=100))]),
        dict(t='eight', T=[(0, 'rest+0.53'), (2.6, 'rest+0.58')], loose=True, cam=[(0, 540, 945, 1.03), (2.6, 540, 930, 1.08)], only=(540, -8200, 9000), beat='full', say=[(0, None, 'Which friend\nmakes up the\n*house rules?*', 'hook', dict(at=(540, 1040), size=124))])],
    line=(14.7, 1430), cover=dict(shot=1, at=1.4, text='Easy 8?\n*Not allowed*', xy=(590, 1420), size=120),
    caption='In his bar the 8 goes in the pocket your last ball went in.\nSo he passed up the easy one.\nIt did drop. Just not where he said.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #houserules', comment='Does your bar play last pocket?')
