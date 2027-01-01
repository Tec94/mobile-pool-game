"""Ball in hand, the 1 then the 7. Dead straight on the 1 the cue ball stops behind his 11; a little angle, same speed and tip, and it rolls across to an open 7."""
P = {7: [0.4139, 0.5079], 8: [0.82, 0.17], 11: [0.8494, 0.6287], 13: [1.8, 0.22], 14: [1.35, 0.1]}
A0, B0 = [1.4789, 0.3272], [1.5039, 0.5493]; ONE = [1.2846, 0.7872]
S = dict(power=0.55, tip=[0, -0.24], rules={'solids': 0, 'hand': 'any'}); Q = dict(rules={'solids': 0})
CH = [('A', tuple(A0), [], (105, 0)), ('B', tuple(B0), [], (0, -100))]
R = dict(takes={'a': dict(S, balls={0: A0, 1: ONE, **P}, aim=112.897, pre=0.5, pull_s=0.5, dt=16, frameMs=16, post=2.2),
                'kick': dict(Q, balls={0: [1.299, 0.7534], **P}, aim=133.99, power=0.4, pre=0.5, pull_s=0.3, post=1.4),
                'b': dict(S, balls={0: B0, 1: ONE, **P}, aim=136.41, pre=0.7, pull_s=0.4, post=0.4),
                'seven': dict(Q, balls={0: [0.6681, 0.3341], **P}, aim=150.84, power=0.38, pre=0.5, pull_s=0.3, post=3.0)},
    film=[
        dict(t='a', T=[(0, 0.0), (1.1, 'strike'), (2.5, 'pot1'), (3.8, 'rest+0.1')], loose=True, cam=[(0, 540, 960, 1.0), (1.1, 535, 950, 1.03), (2.5, 420, 790, 1.5), (3.8, 400, 800, 1.6)], beat='tick', trails=[(0, 'white')], taps=[(tuple(A0), 0.36)], marks=[(tuple(B0), 'white', 0)], rings=[(1, 'yellow', -1, 2.2), (7, 'yellow', -1, 1.6)], chips=CH,
             say=[(0, 2.3, 'Ball in hand.\n*A or B?*', 'hook', dict(at=(325, 430), size=74)), (0, 1.5, 'The 1, then the 7', 'small', dict(at=(430, 1225), size=54)), ('@pot1~+0.05', None, 'Dead straight:\n*it stops.*', 'mid', dict(at=(640, 1190), size=84))]),
        dict(t='a', T=[(0, 'rest+0.2'), (1.6, 'rest+1.8')], loose=True, cam=[(0, 470, 960, 1.15), (1.6, 470, 970, 1.25)], beat='low', rings=[(7, 'yellow', 0, None)], dashes=[((1.299, 0.7534), (0.4139, 0.5079), 'yellow')], say=[(0, None, 'His 11 *blocks\nthe 7.*', 'mid', dict(at=(690, 1010), size=76))]),
        dict(t='kick', T=[(0, 'strike-0.1'), (0.25, 'strike'), (2.8, 'rest-0.05')], beat='low', trails=[(0, 'white')], rings=[(7, 'yellow', 0, None)], say=[(0, 1.05, 'So you *kick.*', 'mid', dict(at=(330, 450), size=76)), (1.1, None, 'Miss. *He* gets\nball in hand.', 'mid', dict(at=(330, 450), size=76))]),
        dict(t='a', T=[(0, 'rest'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(330, 440), size=150))]),
        dict(t='b', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.9, 'pot1'), (3.2, 'rest')], beat='low', trails=[(0, 'white')], chips=CH[1:], rings=[(7, 'yellow', 0, None)], say=[(0, None, 'Harder cut,\n*but it travels.*', 'mid', dict(at=(330, 440), size=70))]),
        dict(t='seven', T=[(0, 'strike-0.1'), (0.25, 'strike'), (1.4, 'pot7'), (4.2, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (1.4, 540, 960, 1.0), (4.2, 540, 960, 1.05)], beat='full', trails=[(7, 'b7')], rings=[(7, 'yellow', -1, 0.9)], say=[(0, '@pot7~+0.1', 'The 7 is *wide open.*', 'mid', dict(at=(330, 440), size=62)), ('@pot7~+0.3', None, 'Who sets up *dead\nstraight* every time?', 'hook', dict(at=(430, 335), size=62))])],
    line=(14.1, 1400), cover=dict(shot=0, at=0.3, text='Ball in hand.\nA or B?', xy=(330, 440), size=80),
    caption='Ball in hand. Put it anywhere.\nDead straight on the 1, or a little angle?\nOne of them leaves you stuck behind his ball.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Where do you put it with ball in hand?')
