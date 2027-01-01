"""The sandbagger: rated a 3, he makes three in a row, looks at the scoresheet and sends a straight 8 a foot wide. You clear up. One game, every stroke starts where the last one stopped."""
FOUR = dict(balls={0: [0.4882, 0.7755], 2: [2.1053, 0.1621], 8: [1.7008, 0.9958], 10: [0.1006, 0.993], 13: [0.3299, 0.5144], 15: [0.9779, 0.5822]}, aim=153.4841, power=0.43, tip=[0, -0.12])
FIVE = dict(balls={0: [0.3739, 0.862], 2: [2.1053, 0.1621], 8: [1.7008, 0.9958], 13: [0.3299, 0.5144], 15: [0.9779, 0.5822]}, aim=-92.4406, power=0.32, tip=[0, -0.1])
SIX = dict(balls={0: [0.8088, 0.1693], 2: [2.1053, 0.1621], 8: [1.7008, 0.9958], 15: [0.9779, 0.5822]}, aim=66.3877, power=0.32, tip=[0, 0.12])
MISS = dict(balls={0: [1.4081, 0.9343], 2: [2.1053, 0.1621], 8: [1.7008, 0.9958]}, aim=18.1136, power=0.3, tip=[0, 0])
MINE = dict(balls={0: [1.9865, 0.697], 2: [2.1053, 0.1621], 8: [2.0564, 0.812]}, aim=-80.4913, power=0.34, tip=[0, -0.19])
WIN = dict(balls={0: [1.8689, 0.2193], 8: [2.0564, 0.812]}, aim=73.8766, power=0.38, tip=[0, 0])
P = dict(mode='pass', settings={'names': ['You', 'Ray']}); HE = dict(P, rules={'solids': 0, 'turn': 1}); ME = dict(P, rules={'solids': 0, 'turn': 0}); ST = 11.114   # ST: the line that pots the 8; he comes off it
R = dict(takes={'four': dict(HE, **FOUR, pre=0.3, pull_s=0.3, post=0.4), 'five': dict(HE, **FIVE, pre=0.5, pull_s=0.4, post=0.4), 'six': dict(HE, **SIX, pre=0.5, pull_s=0.4, post=0.6),
    'miss': dict(HE, **MISS, rules=dict(HE['rules'], call=3), aims=[[0, ST + 3], [0.5, ST], [1.3, ST], [2.3, MISS['aim']]], pre=2.5, pull_s=0.5, post=1.4), 'slow': dict(HE, **MISS, rules=dict(HE['rules'], call=3), pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=8),
    'mine': dict(ME, **MINE, pre=0.5, pull_s=0.4, post=0.5), 'win': dict(ME, **WIN, rules=dict(ME['rules'], call=3), pre=0.5, pull_s=0.4, post=2.5)},
    film=[
        dict(t='four', T=[(0, 'strike-0.25'), (0.25, 'strike'), (0.95, 'pot10+0.1'), (2.1, 'rest-0.9')], beat='full', say=[(0, None, "*Ray* says\nhe's a 3.", 'hook', dict(at=(430, 800), size=88))], count=dict(at=(600, 560), size=130, name='RAY: IN A ROW', keys=[('@pot10', '1')])),
        dict(t='five', T=[(0, 'strike-0.25'), (0.25, 'strike'), (1.3, 'pot13'), (1.95, 'pot13+1.5')], beat='full', say=[(0, None, '*Really?*', 'mid', dict(at=(430, 800), size=110))], count=dict(at=(600, 560), size=130, name='RAY: IN A ROW', keys=[(0, '1'), ('@pot13', '2')])),
        dict(t='six', T=[(0, 'strike-0.25'), (0.25, 'strike'), (1.1, 'pot15'), (1.9, 'rest-0.8')], beat='full', count=dict(at=(600, 560), size=130, name='RAY: IN A ROW', keys=[(0, '2'), ('@pot15', '3')])),
        dict(t='miss', T=[(0, 0.7), (0.5, 1.2), (2.0, 2.5), (2.3, 'strike')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.8, 330, 715, 1.7), (2.3, 330, 715, 1.72)], beat='low', rings=[(8, 'yellow', 0, None)], say=[(0, None, 'Then Ray\nsaw the\n*scoresheet.*', 'mid', dict(at=(612, 1100), size=60))]),
        dict(t='slow', T=[(0, 'strike'), (0.5, 'hit8'), (2.3, 'rail8'), (3.6, 'rail8+1.5')], cam=[(0, 300, 640, 2.0), (1.0, 270, 570, 2.3), (3.6, 265, 555, 2.4)], beat='low', trails=[(8, 'yellow')], dashes=[((1.7008, 0.9958), (2.2352, 1.1176), 'white')], say=[('@rail8', None, 'Wide by\n*a foot.*', 'mid', dict(at=(700, 1130), size=120))]),
        dict(t='mine', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.3, 'pot2'), (1.8, 'pot2+1.0')], beat='low', say=[(0, None, '*Your* turn.', 'mid', dict(at=(444, 800), size=110))]),
        dict(t='win', T=[(0, 'strike-0.75'), (0.75, 'strike'), (1.65, 'pot8'), (2.7, 'pot8+0.6')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.6, 430, 790, 1.5), (2.7, 430, 790, 1.5)], beat='full', rings=[(8, 'yellow', 0, 0.9)], trails=[(8, 'b8')], say=[('@pot8~', None, '8 ball. *Game.*', 'mid', dict(at=(540, 1100), size=110))]),
        dict(t='win', T=[(0, 'pot8+0.6'), (2.0, 'rest-0.1')], loose=True, cam=[(0, 430, 790, 1.5), (2.0, 430, 830, 1.4)], beat='full', say=[(0, None, 'Who\'s *your* Ray?', 'hook', dict(at=(540, 1100), size=92))])],
    line=(16.3, 1440), cover=dict(shot=0, at=0.3, text="Ray's a 3", xy=(444, 780), size=130),
    caption='The league has Ray down as a 3.\nHe made three in a row, saw the scoresheet, and missed a straight 8 by a foot.\nYou know why.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Take the win, or say something?')
