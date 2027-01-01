"""One 9-ball break, two balls ringed: the purple 4 is in and out of the side, the red 3 goes the length of the table and drops first, the 4 a second later."""
from ..film import FULL, TABLE
B = {0: [0.5291, 0.6428], 1: [1.582221, 0.558878], 2: [1.632088, 0.530099], 3: [1.632087, 0.587513], 4: [1.681687, 0.501296], 5: [1.681863, 0.616335], 6: [1.731591, 0.530109], 7: [1.731465, 0.587614], 8: [1.781352, 0.558779], 9: [1.681757, 0.558709]}
S = dict(game=9, mode='pass', balls=B, aim=-4.1088, speed=10.1672, tip=[0, 0], pull=1)
R = dict(takes={'slow': dict(S, pre=0.1, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=4.4), 'real': dict(S, pre=0.1, pull_s=0.2, post=1.7)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (0.6, 'strike+0.5'), (2.2, 'strike+1.5')], loose=True, cam=[(0, 540, 960, 1.0), (2.2, 520, 930, 1.05)], beat='tick', jolt='@hit1', rings=[(3, 'yellow', 0, None), (4, 'yellow', 0, None)], trails=[(3, 'b3'), (4, 'b4')], say=[(0, None, 'Red or\npurple?\n*Which*\n*drops*\n*first?*', 'hook', dict(at=(205, 1180), size=76))]),
        dict(t='slow', T=[(0, 'strike+1.5'), (2.4, 'strike+3.7')], cam=dict(ball=4, z=[(0, 1.2), (0.7, 2.1)], box=(260, 480, 560, 1400), lag=0.3), hud=False, beat='low', rings=[(4, 'yellow', 0, 1.2)], trails=[(3, 'b3'), (4, 'b4')], say=[('@rail4#3', None, 'In... *and out!*', 'mid', dict(at=(560, 1330), size=104))]),
        dict(t='real', T=[(0, 'strike+0.85'), (1.9, 'pot3'), (2.6, 'pot3+0.3'), (3.7, 'pot4'), (5.1, 'pot4+0.5')], cam=TABLE, beat='full', trails=[(3, 'b3'), (4, 'b4')], say=[('@pot3~+0.15', '@pot4', '*Red.*', 'mid', dict(at=(590, 700), size=130)), ('@pot4~+0.15', None, 'Purple:\n*1 second*\n*later.*', 'mid', dict(at=(290, 1210), size=84))]),
        dict(t='real', T=[(0, 'pot4+0.5'), (1.1, 'rest-0.8'), (3.6, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (3.6, 520, 960, 1.05)], beat='full', say=[(1.0, None, 'Who do you know with\n*a break like that?*', 'hook', dict(at=(431, 1230), size=68))])],
    line=(11.3, 780), cover=dict(shot=0, at=1.4, text='Red or\npurple?', xy=(300, 1150)),
    caption='One 9-ball break. Two balls ringed.\nThe purple is in the side pocket and comes back out. Then it has to cross the whole table.\nWhich one did you pick?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague #poolbreak', comment='Did you pick the right color?')
