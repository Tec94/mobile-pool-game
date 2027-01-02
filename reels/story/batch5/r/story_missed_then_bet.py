"""He rattles an easy 9 and it hangs, then bets twenty. You miss; he does not: the hanger, then the 8 banked cross side."""
UP = {1: [1.98, 0.3], 4: [0.25, 0.42], 6: [0.25, 0.15]}; HANG = [2.2082, 1.0507]; TWO = [0.9012, 0.5699]; EIGHT = [1.372, 0.8694]
T0 = dict(balls={0: [1.9332, 0.5396], 2: [1.3607, 0.3429], 8: EIGHT, 9: [2.136, 0.8118], **UP}, aim=49.3109, power=0.5, tip=[0, 0])
T1 = dict(balls={0: [1.6006, 0.7736], 2: [1.3607, 0.3429], 8: EIGHT, 9: HANG, **UP}, aim=-117.577, power=0.45, tip=[0, 0.2])
T2 = dict(balls={0: [1.3992, 0.3828], 2: TWO, 8: EIGHT, 9: HANG, **UP}, aim=38.4181, power=0.55, tip=[0, 0.3])
T3 = dict(balls={0: [1.5124, 1.0779], 2: TWO, 8: EIGHT, **UP}, aim=-131.8979, power=0.5, tip=[0, 0])
S = dict(mode='pass', settings={'names': ['You', 'Benji']}, pull_s=0.3, dt=16, frameMs=16); HE = {'turn': 1, 'solids': 0}
R = dict(money=True, takes={'his': dict(S, **T0, rules=HE, pre=0.2, post=0.3, max=3.6), 'you': dict(S, **T1, rules={'solids': 0}, pre=0.2, post=0.2, max=3.3), 'tap': dict(S, **T2, rules=HE, pre=0.3, post=0.2, max=3),
                'bank': {**S, **T3, 'rules': {**HE, 'call': 5}, 'pre': 0.8, 'dt': 8, 'frameMs': 8, 'aims': [[0, -129], [0.6, -131.8979]], 'post': 40, 'max': 30}},
    film=[
        dict(t='his', T=[(0, 'strike-0.1'), (0.25, 'strike'), (0.6, 'hit9+0.15')], cam=(540, 960, 1.0), beat='tick', rings=[(9, 'yellow', 0, None)], trails=[(9, 'b9')], say=[(0, None, 'He rattles *this.*', 'hook', dict(at=(600, 1130), size=92))]),
        dict(t='his', T=[(0, 'hit9+0.15'), (0.45, 'rail9'), (1.6, 'rail9+1'), (2.7, 'rail9+2.2')], loose=True, cam=[(0, 270, 568, 2.3), (2.7, 250, 550, 2.4)], beat='tick', trails=[(9, 'b9')], say=[(0, 0.8, 'He rattles *this.*', 'hook', dict(at=(600, 1130), size=92)), (0.8, None, 'Then bets $20\n*he still wins.*', 'hook', dict(at=(600, 1130), size=92))]),
        dict(t='you', T=[(0, 'strike-0.1'), (0.15, 'strike'), (0.4, 'hit2'), (0.9, 'rail2'), (1.8, 'rail2+1.2')], cam=[(0, 560, 790, 1.8), (1.8, 580, 820, 1.9)], beat='low', say=[(0, 1.0, 'You said *sure.*', 'mid', dict(at=(540, 380), size=84)), (1.0, None, 'You *missed.*', 'mid', dict(at=(540, 380), size=100))]),
        dict(t='tap', T=[(0, 'strike-0.1'), (0.15, 'strike'), (0.75, 'pot9'), (1.1, 'pot9+0.4'), (1.8, 'pot9+1.0')], cam=[(0, 330, 720, 1.7), (0.7, 270, 568, 2.3), (1.8, 260, 560, 2.4)], beat='low', rings=[(9, 'yellow', 0, 0.6)], say=[('@pot9~+0.25', None, '*He doesn\'t.*', 'mid', dict(at=(600, 1230), size=110))]),
        dict(t='bank', T=[(0, 0.3), (0.7, 'strike'), (0.95, 'hit8'), (1.9, 'rail8'), (4.0, 'pot8'), (4.5, 'pot8+0.75'), (5.7, 'rest-0.3')], cam=[(0, 195, 800, 1.9), (1.1, 205, 800, 1.9), (1.9, 560, 800, 1.9), (3.5, 240, 800, 1.9), (5.7, 230, 800, 1.95)], beat='full', rings=[('P5', 'yellow', 0, 1.1)], trails=[(8, 'yellow')], say=[(0, 2.2, '8 ball. *Cross side.*', 'mid', dict(at=(540, 430), size=84)), ('@pot8~+0.3', None, 'There goes *$20.*', 'mid', dict(at=(540, 430), size=90))]),
        dict(t='bank', T=[(0, 'rest+0.5'), (2.8, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (2.8, 540, 930, 1.08)], beat='full', say=[(0.1, None, 'Who still bets\n*this guy?*', 'hook', dict(at=(540, 930), size=92))])],
    line=(13.3, 1200), cover=dict(shot=1, at=1.5, text='Then he\n*bet $20*', xy=(560, 1130), size=140),
    caption='He missed one a foot from the pocket.\nThen he put twenty on the rack.\nYou know how this ends.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Pay up and leave, or play him again?')
