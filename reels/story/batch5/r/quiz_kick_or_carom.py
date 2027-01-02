"""Hooked behind his 13 with the 2 hanging. The one-rail kick at the plain mirror angle comes up short and touches nothing; a glance off your own 6 sends the cue ball into the 2."""
B = {0: [1.0938, 0.8868], 2: [0.0277, 1.1059], 6: [0.927, 1.0641], 13: [0.5854, 0.9913], 4: [1.75, 0.85], 8: [1.9, 0.35], 9: [1.2, 0.2], 15: [2.0, 0.75]}
S = dict(balls=B, rules={'solids': 0}, pre=0.5, pull_s=0.4); K = dict(S, aim=-118.845, power=0.5)
CH = [('A', (0.9, 0.42), [], (35, -55)), ('B', (0.927, 1.0641), [], (100, 50))]
DS = [((1.0938, 0.8868), (0.6205, 0.0286), 'yellow'), ((0.6205, 0.0286), (0.0277, 1.1059), 'yellow'), ((1.0938, 0.8868), (0.945, 1.01), 'white'), ((0.945, 1.01), (0.0277, 1.1059), 'white')]   # 35 mm (1.4 in) between the 2 and the kicked cue ball at its nearest
R = dict(takes={'kick': dict(K, dt=16, frameMs=16, pre=1.5, pull_s=0.5, aims=[[0, 144.031], [0.55, 144.031], [1.35, 241.155]], post=0.1, max=9), 'foul': dict(K, post=0.8), 'carom': dict(S, aim=144.031, power=0.35, post=1.2), 'slow': dict(S, aim=144.031, power=0.35, dt=16, frameMs=16, post=0.1, max=6)},
    film=[
        dict(t='kick', T=[(0, 0.0), (2.0, 'strike'), (2.9, 'rail0+0.1')], beat='tick', trails=[(0, 'white')], rings=[(2, 'yellow', -1, None), (6, 'yellow', -1, 2.0)], chips=CH, dashes=DS,
             say=[(0, 2.42, 'Hooked on the 2.\n*Kick, or off the 6?*', 'hook', dict(at=(430, 718), size=68))]),
        dict(t='kick', T=[(0, 'rail0+0.5'), (0.9, 'rail0#2-0.1'), (1.5, 'rail0#2+0.7'), (2.5, 'rail0#2+0.78'), (3.1, 'rail0#3+0.5')], loose=True, cam=[(0, 330, 1345, 1.9), (1.5, 300, 1400, 2.2), (3.1, 300, 1400, 2.3)], beat='tick', trails=[(0, 'white')], rings=[(2, 'yellow', -1, 0.9)],
             dashes=[DS[1], ((0.0533, 1.0931), (0.0846, 1.0775), 'red', 1.5)], labels=[('1.4 in', (0.29, 1.0), 'red', 1.5, 2.6, 64)], say=[(0.6, None, 'Equal angles:\n*just short.*', 'mid', dict(at=(640, 560), size=88))]),
        dict(t='foul', T=[(0, 'rail0#3+0.3'), (1.95, 'rest-0.05')], beat='low', trails=[(0, 'white')], say=[(0, None, 'Hits nothing. *Foul.*\nHis ball in hand.', 'mid', dict(at=(430, 718), size=66))]),
        dict(t='foul', T=[(0, 'rest-0.05'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(430, 718), size=150))]),
        dict(t='slow', T=[(0, 'strike-0.1'), (0.45, 'strike'), (1.0, 'hit6')], beat='low', trails=[(0, 'white')], rings=[(6, 'yellow', -1, None), (2, 'yellow', -1, None)], say=[(0, None, '*Off the 6...*', 'mid', dict(at=(430, 718), size=92))]),
        dict(t='slow', T=[(0, 'hit6'), (0.6, 'hit6+0.35'), (2.1, 'pot2-0.15'), (2.7, 'pot2+0.05'), (3.9, 'pot2+0.9')], loose=True, cam=[(0, 300, 1060, 2.0), (0.5, 300, 1080, 2.0), (2.0, 270, 1430, 2.4), (3.9, 270, 1430, 2.5)], beat='low', trails=[(0, 'white')], rings=[(2, 'yellow', -1, '@pot2')],
             say=[(0, 1.5, '*Off the 6...*', 'mid', dict(at=(700, 560), size=92)), ('@pot2~+0.25', None, '*...and in.*', 'mid', dict(at=(660, 820), size=150))]),
        dict(t='carom', T=[(0, 'pot2+0.8'), (2.6, 'rest-0.05')], rack='0', beat='full', trails=[(0, 'white')], say=[(0, None, 'Who kicks at\n*everything?*', 'hook', dict(at=(430, 718), size=80))])],
    line=(13.9, 1280), cover=dict(shot=0, at=0.3, text='Kick it, or\nuse the 6?', xy=(430, 700), size=84),
    caption='You are hooked on the 2, and it is hanging.\nKick one rail, or go off your 6?\nOne of them is a foul.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague', comment='Kick or carom: what is your move?')
