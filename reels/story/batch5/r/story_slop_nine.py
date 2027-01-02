"""9-ball, loser buys. Tony sends the 2 a foot wide; it comes off three rails and bumps the 9 into the top left corner. The cue ball hit the 2 first, and 9-ball has no called shots: World and BCA rules give Tony the rack. One stroke, aimed 0.8 degrees off the line to the pocket (hunt/story-slop-nine.mjs seed 4, turned half round)."""
import numpy as np
from PIL import ImageDraw
from reels.kit.tokens import GROUND
from ...maker.shots import keyed


def no_row(cam):
    """the app's ball row over the table fades as the camera leaves it, as the other controls do"""
    def f(lay, s): cx, cy, z = keyed(cam, s); ImageDraw.Draw(lay).rectangle((0, 0, 1080, max(0, (224 - cy) * z + 960)), fill=GROUND + (int(255 * np.clip((z - 1) / 0.1, 0, 1)),))
    return f


ROLL, DROP = [(0, 540, 960, 1.0), (2.0, 540, 960, 1.0), (2.01, 445, 970, 1.2), (2.6, 445, 970, 1.2), (3.6, 420, 860, 1.5), (4.8, 320, 700, 1.9), (7.55, 318, 690, 1.95)], [(0, 318, 690, 1.95), (3.7, 330, 700, 1.85)]
S = dict(mode='pass', game=9, settings={'names': ['You', 'Tony']}, rules={'turn': 1}, tip=[0, 0], aim=140.5387, power=0.841,
    balls={0: [1.0008, 0.5821], 2: [0.5582, 0.9309], 3: [1.1878, 0.1711], 5: [1.0029, 0.9279], 6: [0.8366, 0.9184], 7: [0.6802, 0.3904], 8: [1.8246, 0.395], 9: [2.0319, 0.8779]})
R = dict(takes={'his': dict(S, pre=0.3, pull_s=0.5, post=3.5, max=12), 'drop': dict(S, pre=0.1, pull_s=0.4, dt=16, frameMs=16, post=0.1, max=16), 'slow': dict(S, pre=0.1, pull_s=0.4, dt=8, frameMs=8, post=0.1, max=2)},
    film=[
        dict(t='his', T=[(0, 'strike-0.3'), (0.3, 'strike'), (6.1, 'pot9'), (7.55, 'rest-0.03')], loose=True, cam=ROLL, draw=[no_row(ROLL)], beat='tick', rings=[(2, 'yellow', 0, 0.5), (9, 'yellow', '@hit9', '@pot9')], trails=[(2, 'b2')], dashes=[((0.269, 1.1), (-0.03, 1.13), 'yellow', '@rail2')], labels=[('1 ft', (0.215, 0.87), 'yellow', '@rail2', 3.0, 54)],
            say=[(0, 2.0, '9-ball. Misses by\na foot. *Sinks the 9.*', 'hook', dict(at=(420, 685), size=60)), (2.0, 3.0, '*Does it count?*', 'mid', dict(at=(444, 690), size=84)), (3.0, '@hit9', 'Three rails\n*later...*', 'hook', dict(at=(345, 880), size=72)), ('@pot9~+0.15', None, 'You: *"He didn\'t*\n*call it!"*', 'hook', dict(at=(430, 1120), size=76))]),
        dict(t='slow', T=[(0, 'strike-0.1'), (0.2, 'strike'), (0.7, 'hit2'), (2.9, 'end')], loose=True, cam=[(0, 400, 1150, 1.9), (2.9, 390, 1170, 2.0)], beat='low', rings=[(2, 'yellow', 0, '@hit2~+0.6')], trails=[(0, 'white')], say=[(0, '@hit2', 'Slow motion', 'mid', dict(at=(440, 430), size=100)), ('@hit2', 1.8, 'He hit the\n*2 first.*', 'hook', dict(at=(540, 490), size=92)), (1.8, None, '9-ball: *no*\n*called shots.*', 'hook', dict(at=(540, 490), size=84))]),
        dict(t='his', T=[(0, 'rest+1.0'), (1.2, 'rest+2.0')], only=(540, -8260, 9000), loose=True, cam=[(0, 540, 960, 1.0), (1.2, 540, 950, 1.03)], beat='full', say=[(0, None, 'WPA and BCA:\n*It counts.*', 'mid', dict(at=(540, 1040), size=124))]),
        dict(t='drop', T=[(0, 'pot9-1.1'), (0.55, 'pot9'), (3.7, 'rest-0.05')], loose=True, hud=False, cam=DROP, draw=[no_row(DROP)], beat='full', rings=[(9, 'yellow', 0, '@pot9')], say=[(0, None, 'REPLAY', 'small', dict(at=(540, 850), size=52)), ('@pot9~+0.05', 1.75, 'Tony: *"Rack \'em."*', 'hook', dict(at=(540, 1020), size=92)), (1.75, None, 'Who makes you\n*call the 9?*', 'hook', dict(at=(540, 1020), size=92))])],
    line=(13.4, 1330), cover=dict(shot=0, at=0.7, text='Slop 9.\n*Does it count?*', xy=(456, 765), size=84),
    caption='Loser buys. Tony sent the 2 a foot wide of the pocket. Three rails later it bumped the 9 in.\nDoes it count? Yes: he hit the lowest ball first, and 9-ball has no called shots. WPA (world) and BCA rules: the 9 wins him the rack.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #barpool #poolleague', comment='Do you make him call the 9 in your bar?')
