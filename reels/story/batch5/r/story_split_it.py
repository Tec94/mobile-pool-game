"""$200 on a 45 degree cut, five feet to the corner; Rudy offers to split it, you say no. The 8 touches the side rail, then the far jaw, hangs there and drops (hunt/story-split-it.mjs)."""
T0 = dict(balls={0: [0.4857, 0.9109], 8: [0.7701, 0.4452], 15: [0.055, 0.06]}, aim=-63.0511, power=0.42, tip=[0, 0])
AT = (290, 640)
R = dict(money=True, takes={'eight': dict(T0, mode='pass', settings={'names': ['You', 'Rudy']}, rules={'solids': 0, 'call': 1}, pre=2.9, pull_s=0.5, aims=[[0, -67], [0.9, -61.8], [1.7, -63.6], [2.3, -63.0511]], dt=8, frameMs=8, post=40, max=27)},
    film=[
        dict(t='eight', T=[(0, 0.05), (2.7, 2.75), (3.25, 'strike'), (3.5, 'hit8')], loose=True, cam=[(0, 540, 960, 1.0), (3.5, 530, 950, 1.05)], beat='tick', rings=[(8, 'yellow', 0, 3.2)],
             say=[(0, 1.95, '$200 on the 8.\nRudy: *"Split it?"*', 'hook', dict(at=(390, 620), size=76)), (1.95, None, 'You: *"No."*', 'hook', dict(at=(390, 620), size=92))]),
        dict(t='eight', T=[(0, 'hit8'), (1.2, 'hit8+6.5'), (2.4, 'rail8-0.9'), (3.2, 'rail8'), (4.1, 'rail8#2'), (5.4, 'pot8'), (6.2, 'pot8+0.5'), (7.5, 'rest-0.05')], loose=True, cam=[(0, 530, 950, 1.05), (0.6, 560, 900, 1.3), (2.3, 640, 520, 2.1), (3.2, 690, 370, 3.4), (6.2, 690, 350, 3.7), (7.0, 540, 960, 1.0), (7.5, 540, 960, 1.0)], beat='hold', rings=[('P1', 'yellow', 0, 2.9)], trails=[(8, 'yellow')],
             say=[(0.3, 1.9, 'Miss, and\nit\'s *$0.*', 'mid', dict(at=(270, 520), size=92)), ('@rail8~', '@rail8#2~', '*Rail...*', 'mid', dict(at=(430, 1250), size=130)), ('@rail8#2~', '@pot8', '*Jaw...*', 'mid', dict(at=(430, 1250), size=130)), ('@pot8~+0.05', None, '*In.*', 'mid', dict(at=(430, 1250), size=170))]),
        dict(t='eight', T=[(0, 'rest+0.5'), (4.6, 'rest+0.9')], loose=True, cam=[(0, 540, 960, 1.0), (4.6, 540, 930, 1.08)], beat='full', say=[(0.1, 1.6, 'All *$200.*', 'hook', dict(at=(540, 930), size=110)), (1.6, None, 'Rudy: *"So...*\n*split it?"*', 'hook', dict(at=(540, 930), size=100))])],
    line=(13.6, 1300), cover=dict(shot=1, at=4.6, text='Split it?', xy=(430, 1200), size=150),
    caption='Last rack, $200, a long cut on the 8.\nRudy offered to split it before you shot. You said no.\nRail, jaw, in. Now he wants to talk again.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Would you have taken the $100?')
