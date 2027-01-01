"""One aim, two speeds: the soft 8 falls in, the hard one rattles the jaws and stays up."""
from ..film import FULL, TABLE
B = {0: [0.4083, 0.5385], 8: [1.6073, 0.871]}; S = dict(balls=B, aim=15.447, rules={'call': 3, 'solids': 0}, tip=[0, 0])
P3 = (70, 205)
R = dict(takes={'soft': dict(S, power=0.28, pre=3.0, pull_s=0.5, post=0.5, aims=[[0, 13.2], [0.9, 16.6], [1.7, 15.447]]), 'hard': dict(S, power=0.95, pre=0.8, pull_s=0.7, post=0.3), 'slow': dict(S, power=0.95, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=9)},
    film=[
        dict(t='soft', T=[(0, 0.0), (2.7, 2.7)], beat='tick', say=[(0, None, 'Soft or\nhard?', 'hook', dict(at=(560, 560), size=112)), (1.1, None, '*Only one drops.*', 'mid', dict(at=(560, 790), size=64))]),
        dict(t='soft', T=[(0, 'strike-0.35'), (0.35, 'strike'), (3.2, 'pot8'), (4.0, 'pot8+0.3')], cam=[(0, 431, 924, 1.2), (1.2, 431, 924, 1.2), (3.2, 300, 560, 2.0)], beat='low', trails=[(8, 'yellow')], say=[(0, 1.8, '*Soft.*', 'mid', dict(at=(560, 1120), size=130)), ('@pot8', None, 'It drops.', 'mid', dict(at=(560, 1120), size=110))]),
        dict(t='hard', T=[(0, 0.5), (0.9, 'strike-0.15'), (1.05, 'strike'), (1.75, 'strike+0.7')], cam=TABLE, beat='hold', say=[(0, None, 'Same aim.\n*Hard.*', 'mid', dict(at=(560, 1120), size=120))]),
        dict(t='slow', T=[(0, 'strike+1.2'), (4.2, 'strike+5.4')], cam=dict(ball=8, z=2.3, box=(250, 420, 420, 700), lag=0.3), hud=False, beat='low', trails=[(8, 'yellow')], say=[(0.9, 3.9, 'In. Out. *Stays up.*', 'mid', dict(at=(540, 1200), size=96))]),
        dict(t='soft', T=[(0, 'pot8-1.1'), (2.3, 'pot8+0.15'), (2.9, 'pot8+0.25')], cam=(250, 430, 2.2), hud=False, beat='low', say=[(0, None, 'A slow ball falls in.\nA fast one *bounces out.*', 'mid', dict(at=(540, 1230), size=78))]),
        dict(t='hard', T=[(0, 'rest-1.2'), (2.6, 'rest+0.2')], beat='full', say=[(0, None, 'Who always hits it\n*too hard?*', 'hook', dict(at=(560, 1010), size=76))])],
    line=(99, 0), cover=dict(shot=0, at=1.9, text='Soft or\nhard?', xy=(560, 600)),
    caption='Same aim, two speeds. Only one of them drops.\nA fast ball needs a cleaner hit on the pocket than a slow one.\nWho do you know that hits everything too hard?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #pooltips #poolleague', comment='Soft or hard: which one did you call?')
