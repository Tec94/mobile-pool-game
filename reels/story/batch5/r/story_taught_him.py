"""You miss the 8 and leave the friend you taught the one shot you showed him: cross-corner off the second diamond."""
T0 = dict(balls={0: [1.7853, 0.4722], 8: [1.9563, 0.8752]}, aim=70.0659, power=0.55, tip=[0, -0.025])
T1 = dict(balls={0: [1.4271, 0.4921], 8: [1.5486, 0.1467]}, aim=-73.1804, power=0.75, tip=[0, 0])
S = dict(mode='pass', settings={'names': ['You', 'Danny']}); HE = {'turn': 1, 'solids': 0, 'call': 3}
R = dict(takes={'mine': dict(S, **T0, rules={'solids': 0, 'call': 3}, pre=0.2, pull_s=0.3, dt=16, post=0.3),
                'his': dict(S, **T1, rules=HE, pre=2.0, pull_s=0.5, dt=8, frameMs=8, aims=[[0, -58], [1.3, -73.6], [1.8, -73.1804]], post=0.1, max=6.4),
                'win': dict(S, **T1, rules=HE, pre=0.2, pull_s=0.3, post=3.0)},
    film=[
        dict(t='mine', T=[(0, 'strike-0.3'), (0.5, 'strike'), (0.7, 'hit8'), (1.5, 'rail8'), (1.9, 'rail8+0.25'), (3.4, 'rest-0.6')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 480, 880, 1.15), (1.4, 290, 440, 2.3), (1.9, 300, 450, 2.3), (3.4, 560, 640, 1.6)], beat='full', rings=[(8, 'yellow', 0, 1.0)], trails=[(8, 'yellow')], say=[(0, '@rail8', 'You taught him.\n*Don\'t miss.*', 'hook', dict(at=(440, 1230), size=100)), ('@rail8~+0.15', None, 'You *missed.*', 'mid', dict(at=(540, 1460), size=120))]),
        dict(t='his', T=[(0, 0.1), (2.45, 2.05)], loose=True, cam=[(0, 560, 700, 1.7), (2.45, 590, 680, 1.9)], beat='hold', rings=[(8, 'yellow', 0, 0.9), ((1.6764, -0.095), 'yellow', 0.9, None)], dashes=[((1.5486, 0.1467), (1.6764, -0.095), 'yellow', 0.9)], say=[(0, None, 'Danny has to bank it.\n*You showed him how.*', 'hook', dict(at=(458, 1420), size=77))]),
        dict(t='his', T=[(0, 'strike-0.1'), (0.4, 'hit8'), (1.1, 'rail8'), (1.6, 'rail8+0.5'), (3.6, 'pot8'), (4.7, 'pot8+1.0')], loose=True, cam=[(0, 600, 680, 1.9), (1.1, 680, 620, 2.5), (1.6, 640, 590, 2.3), (3.5, 250, 400, 2.3), (4.7, 245, 395, 2.35)], beat='full', rings=[((1.6764, -0.095), 'yellow', 0, '@rail8~+0.5')], trails=[(8, 'yellow')], say=[('@rail8', '@pot8~-0.3', '*Second diamond.*', 'mid', dict(at=(470, 1540), size=96)), ('@pot8~+0.2', None, 'He *remembered.*', 'mid', dict(at=(540, 1300), size=110))]),
        dict(t='win', T=[(0, 'rest-0.05'), (0.35, 'rest+0.12'), (3.0, 'rest+0.22')], loose=True, cam=[(0, 540, 960, 1.0), (3.0, 540, 930, 1.08)], beat='full', say=[(0.3, None, 'Who did you teach\n*too well?*', 'hook', dict(at=(540, 930), size=92))])],
    line=(10.85, 1200), cover=dict(shot=0, at=0.1, text='You taught\nhim', xy=(440, 1200), size=120),
    caption='You showed him this bank two summers ago.\nTonight you missed the 8.\nAnd it\'s his shot.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Proud of him, or a little mad?')
