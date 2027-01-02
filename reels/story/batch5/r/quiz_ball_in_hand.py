"""Ball in hand, the 1 then the 7. Dead straight on the 1 the cue ball stops behind his 11; a little angle, same speed and tip, and it rolls across to an open 7."""
P = {7: [0.4139, 0.5079], 8: [0.82, 0.17], 11: [0.8494, 0.6287], 13: [1.8, 0.22], 14: [1.35, 0.1]}
A0, B0 = [1.4789, 0.3272], [1.5039, 0.5493]; ONE = [1.2846, 0.7872]
S = dict(power=0.55, tip=[0, -0.24], rules={'solids': 0}); Q = dict(rules={'solids': 0})
CH = [('A', tuple(A0), [], (105, 0)), ('B', tuple(B0), [], (0, -100))]
R = dict(takes={'a': dict(S, balls={0: A0, 1: ONE, **P}, aim=112.897, pre=1.3, pull_s=0.6, aimRules={'turn': 1}, dt=16, frameMs=16, post=2.2),
                'kick': dict(Q, balls={0: [1.299, 0.7534], **P}, aim=133.994, power=0.3, pre=0.5, pull_s=0.3, dt=16, frameMs=16, post=0.3, max=14),
                'b': dict(S, balls={0: B0, 1: ONE, **P}, aim=136.41, pre=0.7, pull_s=0.4, post=0.4),
                'seven': dict(Q, balls={0: [0.6681, 0.3341], **P}, aim=150.84, power=0.38, pre=0.5, pull_s=0.3, post=3.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.9, 'strike'), (3.1, 'pot1'), (4.5, 'rest+0.1')], dashes=[(tuple(A0), (1.2846, 0.7872), 'white', 0.5), (tuple(B0), (1.2846, 0.7872), 'white', 0.9), ((1.605, 0.0286), (1.15, 1.106), 'yellow', 2.75)], loose=True, cam=[(0, 540, 960, 1.0), (1.15, 540, 960, 1.0), (1.6, 440, 1000, 1.25), (4.5, 440, 1000, 1.25)], beat='tick', trails=[(0, 'white')], marks=[(tuple(B0), 'white', 0)], rings=[(1, 'yellow', -1, 2.0), (7, 'yellow', -1, None)], chips=CH,
             say=[(0, 2.7, 'Ball in hand: *A or B?*\nThe 1, then the 7.', 'hook', dict(at=(430, 335), size=62)), (2.75, None, 'Dead straight:\n*stuck on this line.*', 'mid', dict(at=(430, 270), size=64))]),
        dict(t='a', T=[(0, 'rest+0.2'), (1.95, 'rest+1.8')], loose=True, cam=(440, 1000, 1.25), beat='low', rings=[(7, 'yellow', -1, None)], dashes=[((1.299, 0.7534), (0.4139, 0.5079), 'yellow')], say=[(0, None, 'Stop here: his 11\n*blocks the 7.*', 'mid', dict(at=(430, 270), size=64))]),
        dict(t='kick', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.1, 'rail0+0.3')], beat='low', trails=[(0, 'white')], rings=[(7, 'yellow', -1, None)], say=[(0, None, 'So you *kick.*', 'mid', dict(at=(370, 410), size=84))]),
        dict(t='kick', T=[(0, 'strike+3.3'), (0.7, 'strike+4.6'), (1.6, 'strike+5.3'), (2.0, 'strike+6.2')], loose=True, cam=[(0, 430, 1330, 2.2), (2.0, 440, 1345, 2.5)], beat='low', trails=[(0, 'white')], say=[(0.7, None, '*Just past it.*', 'mid', dict(at=(540, 560), size=100))]),
        dict(t='kick', T=[(0, 'strike+6.2'), (1.6, 'rest-0.05')], rack='0', beat='low', trails=[(0, 'white')], say=[(0, None, '*He* gets\nball in hand.', 'mid', dict(at=(370, 400), size=78))]),
        dict(t='a', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(370, 410), size=150))]),
        dict(t='b', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.9, 'pot1'), (2.9, 'rest')], rack='@pot1~+0.2', beat='low', trails=[(0, 'white')], chips=CH[1:], rings=[(7, 'yellow', -1, None)], say=[(0, None, 'B: harder cut,\n*but it travels.*', 'mid', dict(at=(365, 410), size=68))]),
        dict(t='seven', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.4, 'pot7'), (4.3, 'rest-0.05')], rack='@pot7~+0.2', loose=True, cam=[(0, 540, 960, 1.0), (0.4, 540, 960, 1.0), (1.2, 380, 1330, 1.5), (1.8, 380, 1330, 1.5), (2.6, 540, 960, 1.0), (4.3, 540, 960, 1.0)], beat='full', trails=[(7, 'b7')], rings=[(7, 'yellow', -1, 0.9)], say=[(0, '@pot7~+0.5', 'The 7 is\n*wide open.*', 'mid', dict(at=(370, 400), size=78)), (2.1, None, 'Who sets up *dead\nstraight* every time?', 'hook', dict(at=(430, 335), size=62))])],
    line=(16.75, 1400), cover=dict(shot=0, at=0.3, text='Ball in hand.\nA or B?', xy=(350, 380), size=80),
    caption='Ball in hand. Put it anywhere.\nDead straight on the 1, or a little angle?\nOne of them leaves you stuck behind his ball.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Where do you put it with ball in hand?')
