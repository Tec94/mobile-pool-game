"""One aim, two speeds: the hard 8 rattles the jaws and hangs, the soft one drops. Then Benji takes the hanging ball."""
from ..film import FULL, TABLE
B = {0: [0.4083, 0.5385], 8: [1.6073, 0.871]}; S = dict(balls=B, aim=15.447, rules={'call': 3, 'solids': 0, 'note': ''}, tip=[0, 0])
R = dict(takes={'soft': dict(S, power=0.28, pre=0.8, pull_s=0.5, post=0.5), 'hard': dict(S, power=0.95, pre=0.8, pull_s=0.7, post=1.6), 'slow': dict(S, power=0.95, pre=0.2, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=9)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (1.5, 'rail8-0.12'), (3.5, 'rail8-0.1')], loose=True, cam=[(0, 540, 960, 1.0), (1.5, 540, 960, 1.0), (3.5, 520, 950, 1.05)], beat='tick', trails=[(8, 'yellow')], say=[(0, None, 'In or\n*out?*', 'hook', dict(at=(590, 620), size=120))]),
        dict(t='slow', T=[(0, 'rail8-0.1'), (3.6, 'rail8+4.0')], cam=dict(ball=8, z=2.3, box=(250, 420, 420, 700), lag=0.3), hud=False, beat='low', trails=[(8, 'yellow')], say=[(1.5, None, '*Out.*', 'mid', dict(at=(620, 1180), size=150))]),
        dict(t='soft', T=[(0, 'strike-0.5'), (0.5, 'strike'), (2.8, 'pot8'), (3.0, 'pot8+0.1'), (3.7, 'pot8+0.12')], beat='low', trails=[(8, 'yellow')], say=[(0, '@pot8', 'Same aim.\n*Softer.*', 'mid', dict(at=(590, 620), size=92)), ('@pot8', None, '*In.*', 'mid', dict(at=(590, 620), size=150))]),
        dict(t='hard', T=[(0, 'rest-0.2'), (3.0, 'rest+1.5')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 510, 900, 1.07)], beat='full', say=[(0, None, 'Who hits every 8\n*too hard?*', 'hook', dict(at=(444, 760), size=68))])],
    line=(11.8, 1400), cover=dict(shot=0, at=1.4, text='In or\nout?', xy=(590, 620)),
    caption='Same aim, two speeds. One catches the jaw and hangs there.\nA softer ball can touch the jaw and still fall.\nWho do you know that hits every 8 too hard?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #pooltips #poolleague', comment='In or out: what did you call before it stopped?')
