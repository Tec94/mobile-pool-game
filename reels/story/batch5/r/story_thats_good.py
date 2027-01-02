"""Hank wants his hanging 8 given to him; you make him shoot it. The 8 drops and the cue ball comes off the end rail, rolls the whole left rail and scratches: 18 of 27 strokes round this one do it (hunt/story-thats-good.mjs)."""
from reels.kit import sound as snd
from .story_split_it import roll

snd.long_roll = lambda: roll(4.1)      # the cue ball's way to the scratch
T0 = dict(balls={0: [1.115, 0.3107], 2: [1.84, 0.24], 5: [0.24, 0.42], 7: [1.45, 0.14], 8: [2.1917, 1.0644]}, aim=33.6329, power=0.8, tip=[0, 0.15])
R = dict(money=True, takes={'his': dict(T0, mode='pass', settings={'names': ['You', 'Hank']}, rules={'turn': 1, 'solids': 0, 'call': 3}, pre=1.9, pull_s=0.4, aims=[[0, 30.5], [0.9, 34.4], [1.5, 33.6329]], dt=16, frameMs=16, post=4, max=24)},
    film=[
        dict(t='his', T=[(0, 0.05), (2.25, 'strike-0.1'), (2.35, 'strike'), (2.6, 'hit8'), (2.9, 'pot8+0.3')], loose=True, cam=[(0, 300, 560, 2.2), (1.69, 300, 560, 2.1), (1.7, 540, 960, 1.0), (2.42, 540, 960, 1.0), (2.43, 330, 560, 1.9), (2.9, 320, 540, 2.0)], beat='tick', rings=[(8, 'yellow', 0, 2.5)], trails=[(0, 'white')],
             say=[(0, 1.7, '$50 rack.\nHank: *"That\'s*\n*good, right?"*', 'hook', dict(at=(335, 1240), size=76)), (1.7, 2.7, 'You:\n*"Shoot it."*', 'hook', dict(at=(335, 1240), size=88))]),
        dict(t='his', T=[(0, 'pot8+0.3'), (1.1, 'pot8+2.4'), (2.3, 'pot0-2.2'), (3.5, 'pot0-0.5'), (4.1, 'pot0'), (4.6, 'pot0+0.45'), (5.3, 'pot0+0.5')], loose=True, cam=[(0, 320, 540, 2.0), (1.2, 330, 860, 1.5), (2.3, 330, 1180, 1.7), (3.4, 300, 1370, 2.3), (5.3, 290, 1390, 2.45)], beat='hold', sfx=[(0, 'long_roll', -27)], rings=[('P2', 'yellow', 1.1, '@pot0')], trails=[(0, 'white')],
             say=[(0, 1.6, 'Hank:\n*"Told you."*', 'mid', dict(at=(660, 1450), size=92)), (1.6, '@pot0~+0.1', 'Hank:\n*"Slow down..."*', 'mid', dict(at=(740, 1000), size=80)), ('@pot0~+0.1', None, '*Scratch.*', 'mid', dict(at=(640, 700), size=140))]),
        dict(t='his', T=[(0, 'rest+0.8'), (4.6, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (4.6, 540, 930, 1.08)], only=(540, -8172, 9000), beat='full', say=[(0.1, 1.9, '8 on a scratch:\n*Hank loses.*', 'hook', dict(at=(540, 975), size=92)), (1.9, None, 'You: *"Now*\n*that\'s good."*', 'hook', dict(at=(540, 975), size=100))])],
    line=(10.7, 1300), cover=dict(shot=0, at=0.4, text='That\'s good,\n*right?*', xy=(430, 1180), size=116),
    caption='His 8 was hanging. He asked if it was good.\nYou said shoot it. He never looked at the cue ball.\nAn 8 made on a scratch loses in APA, BCA and world rules.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Do you make your friends shoot the hanger?')
