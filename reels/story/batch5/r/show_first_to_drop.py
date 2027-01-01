"""One 9-ball break: the purple 4 hits the jaw of the side pocket and comes out, then drops in the far corner off the 2."""
from ..film import FULL
LOW = (431, 966, 1.3)        # the table without the app's row of balls: it still lights the 3 and 4 until the table rests
B = {0: [0.5291, 0.6428], 1: [1.582221, 0.558878], 2: [1.632088, 0.530099], 3: [1.632087, 0.587513], 4: [1.681687, 0.501296], 5: [1.681863, 0.616335], 6: [1.731591, 0.530109], 7: [1.731465, 0.587614], 8: [1.781352, 0.558779], 9: [1.681757, 0.558709]}
S = dict(game=9, mode='pass', balls=B, aim=-4.1088, speed=10.1672, tip=[0, 0], pull=1)
R = dict(takes={'slow': dict(S, pre=0.1, pull_s=0.3, dt=8, frameMs=8, post=0.1, max=4.4), 'real': dict(S, pre=0.1, pull_s=0.2, post=1.7)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.1'), (0.3, 'strike'), (0.8, 'strike+0.5'), (2.2, 'strike+1.5')], loose=True, cam=[(0, 540, 960, 1.0), (2.2, 520, 930, 1.05)], beat='tick', jolt='@hit1', rings=[(4, 'yellow', 0, None)], trails=[(4, 'b4')], say=[(0, None, 'In or out?\nWatch\n*the purple.*', 'hook', dict(at=(650, 1230), size=68))]),
        dict(t='slow', T=[(0, 'strike+1.5'), (1.6, 'rail4#3'), (2.8, 'strike+3.25'), (3.6, 'strike+3.7')], cam=dict(ball=4, z=[(0, 1.2), (0.7, 2.1)], box=(260, 480, 560, 1400), lag=0.3), hud=False, beat='low', rings=[(4, 'yellow', 0, 1.2)], trails=[(4, 'b4')], say=[('@rail4#3', 2.75, 'Hits *the jaw...*', 'mid', dict(at=(560, 1330), size=104)), (2.75, None, '*Out.*', 'mid', dict(at=(560, 1330), size=130))]),
        dict(t='real', T=[(0, 'strike+0.92'), (1.0, 'hit4#5'), (2.6, 'pot4-0.25'), (3.2, 'pot4'), (4.4, 'pot4+0.5')], loose=True, cam=LOW, beat='full', trails=[(4, 'b4')], say=[('@hit4#5', 2.6, 'Off *the 2...*', 'mid', dict(at=(660, 620), size=92)), ('@pot4~+0.15', None, 'It drops\n*anyway.*', 'mid', dict(at=(290, 1350), size=92))]),
        dict(t='real', T=[(0, 'pot4+0.5'), (2.2, 'rest-0.05')], loose=True, cam=LOW, beat='full', say=[(0, None, 'Who gets *this lucky*\n*every break?*', 'hook', dict(at=(431, 1290), size=72))])],
    line=(10.2, 780), cover=dict(shot=1, at='@rail4#3', text='In or\nout?', xy=(600, 1250)),
    caption='One real 9-ball break. Watch the purple.\nIt hits the jaw of the side pocket and comes out. Then it drops in the far corner anyway.\nWho do you know that gets this lucky every break?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague #poolbreak', comment='In or out: what did you say?')
