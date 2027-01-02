"""$200 on the 8; Rudy offers to split it, you say no. The 8 takes the side rail, both jaws, and hangs (0.1 degree the other way it drops); Rudy makes his last stripe and then your 8. One chain of three strokes (hunt/story-split-it.mjs)."""
E8 = [2.2271, 0.0238]
T0 = dict(balls={0: [0.4808, 0.8252], 8: [0.7931, 0.5177], 15: [1.0344, 0.2613]}, aim=-48.2213, power=0.4, tip=[0, 0])
T1 = dict(balls={0: [0.8883, 0.5407], 8: E8, 15: [1.0344, 0.2613]}, aim=-59.4961, power=0.45, tip=[0, -0.2])
T2 = dict(balls={0: [1.3528, 0.3463], 8: E8}, aim=-18.1548, power=0.35, tip=[0, -0.25])
S = dict(mode='pass', settings={'names': ['You', 'Rudy']}); AT = (425, 620)
R = dict(money=True, takes={'you': dict(S, **T0, rules={'solids': 0, 'call': 1}, pre=2.9, pull_s=0.5, aims=[[0, -52], [0.9, -47.2], [1.7, -48.8], [2.3, -48.2213]], dt=8, frameMs=8, post=0.1, max=23),
                'last': dict(S, **T1, rules={'turn': 1, 'solids': 0}, pre=0.5, pull_s=0.4, dt=16, frameMs=16, post=0.3, max=9),
                'tap': dict(S, **T2, rules={'turn': 1, 'solids': 0, 'call': 1}, pre=0.7, pull_s=0.4, dt=16, frameMs=16, post=5, max=14)},
    film=[
        dict(t='you', T=[(0, 0.05), (2.6, 2.75), (3.1, 'strike'), (3.3, 'hit8')], loose=True, cam=[(0, 540, 960, 1.0), (3.3, 530, 950, 1.05)], beat='tick', rings=[(8, 'yellow', 0, 3.1), (15, 'red', 0, None)],
             say=[(0, 1.95, '$200 on the 8.\nRudy: *"Split it?"*', 'hook', dict(at=AT, size=76)), (1.95, None, 'You: *"No."*', 'hook', dict(at=AT, size=92))]),
        dict(t='you', T=[(0, 'hit8'), (1.0, 'hit8+4.5'), (2.3, 'rail8-0.6'), (2.8, 'rail8'), (3.6, 'rail8#2'), (4.5, 'rail8#3'), (5.9, 'rail8#3+2.2')], loose=True, cam=[(0, 530, 950, 1.05), (0.5, 560, 900, 1.3), (2.2, 640, 520, 2.1), (2.8, 690, 370, 3.4), (5.9, 690, 340, 3.8)], beat='hold', rings=[('P1', 'yellow', 0, 2.3), (15, 'red', 0, 1.5)], trails=[(8, 'yellow')],
             say=[(0.1, 1.7, 'Rudy\nneeds *one.*', 'mid', dict(at=(300, 520), size=96)), ('@rail8~', '@rail8#2~', '*Rail...*', 'mid', dict(at=(380, 1250), size=130)), ('@rail8#2~', '@rail8#3~+0.25', '*Jaw...*', 'mid', dict(at=(380, 1250), size=130)), ('@rail8#3~+0.3', None, 'It *hangs.*', 'mid', dict(at=(325, 1250), size=130))]),
        dict(t='last', T=[(0, 'strike-0.5'), (0.5, 'strike'), (0.7, 'hit15'), (1.2, 'pot15'), (2.0, 'pot15+0.9')], loose=True, cam=[(0, 540, 840, 1.35), (1.2, 620, 800, 1.5), (2.0, 620, 760, 1.55)], beat='low', rack='@pot15~+0.2', rings=[(15, 'red', 0, 0.6), (8, 'yellow', 1.3, None)], trails=[(15, 'b15')], say=[(0, None, 'Rudy\'s *last one.*', 'mid', dict(at=(400, 1400), size=92))]),
        dict(t='tap', T=[(0, 0.3), (0.8, 'strike'), (2.3, 'hit8'), (2.5, 'pot8'), (4.1, 'rest-0.05')], loose=True, cam=[(0, 600, 640, 1.6), (0.8, 610, 620, 1.65), (2.3, 660, 440, 2.5), (4.1, 660, 440, 2.6)], beat='full', rings=[('P1', 'yellow', 0, 2.4)], say=[(0, 1.9, 'Then\n*your 8.*', 'mid', dict(at=(270, 620), size=112)), ('@pot8~+0.1', None, '*His* $200.', 'mid', dict(at=(400, 1250), size=130))]),
        dict(t='tap', T=[(0, 'rest+0.37'), (3.0, 'rest+0.46')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 540, 930, 1.08)], beat='full', say=[(0.1, None, 'You: *"So...*\n*split it?"*', 'hook', dict(at=(540, 975), size=108))])],
    line=(16.2, 1300), cover=dict(shot=1, at=5.6, text='Split it?', xy=(430, 1200), size=150),
    caption='$200 on the rack, a long cut on the 8.\nRudy offered to split it before you shot. You said no.\nRail, jaw, and it hung there. Now you want to talk.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Would you have taken the $100?')
