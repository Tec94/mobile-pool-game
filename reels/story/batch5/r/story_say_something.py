"""Vince makes the 12 and shoots the 8 with his 14 still on the end rail; you see it and say nothing. One chain of two strokes (hunt/story-say-something.mjs); the app rules the early 8 a loss."""
UP = {1: [1.96, 0.22], 3: [0.032, 0.74], 6: [0.034, 0.4], 8: [1.6295, 0.5773], 14: [0.032, 0.56]}
T0 = dict(balls={0: [1.2969, 0.6508], 12: [1.2308, 0.2994], **UP}, aim=-99.4013, power=0.45, tip=[0, -0.25])
T1 = dict(balls={0: [1.3054, 0.3028], **UP}, aim=40.0095, power=0.42, tip=[0, -0.15])
S = dict(mode='pass', settings={'names': ['You', 'Vince']}, rules={'turn': 1, 'solids': 0}, dt=16, frameMs=16)
R = dict(money=True, takes={'twelve': dict(S, **T0, pre=0.5, pull_s=0.5, post=0.3, max=8),
                'eight': dict(S, **T1, aimRules={'balls': [1, 3, 6, 8], 'call': 3}, hideCall=True, pre=3.6, pull_s=0.6, aims=[[0, 41.3], [1.6, 41.3], [2.4, 39], [3.0, 40.0095]], post=5, max=20)},
    film=[
        dict(t='twelve', T=[(0, 'strike-0.95'), (1.0, 'strike'), (1.2, 'hit12'), (1.6, 'pot12'), (3.1, 'pot12+1.5')], beat='tick', rack='@pot12~+0.2', rings=[(12, 'yellow', 0, 1.4), (14, 'yellow', 1.5, None)], trails=[(12, 'b12')],
             say=[(0, None, '$50 a rack.\nVince sinks the 12.\nThinks he\'s *on the 8.*', 'hook', dict(at=(440, 1250), size=74))]),
        dict(t='eight', T=[(0, 0.05), (1.7, 1.2)], loose=True, cam=[(0, 440, 1200, 1.5), (0.5, 440, 1420, 2.3), (1.7, 440, 1425, 2.4)], beat='low', rings=[(14, 'yellow', 0.3, None)], say=[(0.2, None, 'His 14 is\n*still up.*', 'mid', dict(at=(540, 800), size=130))]),
        dict(t='eight', T=[(0, 1.3), (1.7, 3.0), (2.5, 'strike-0.1'), (2.6, 'strike')], loose=True, cam=[(0, 540, 960, 1.0), (2.6, 530, 950, 1.05)], beat='tick', rings=[(14, 'yellow', 0, None), ('P3', 'yellow', 0.9, None)], say=[(0, 1.4, '*Say something?*', 'hook', dict(at=(430, 1400), size=84)), (1.4, None, 'You say *nothing.*', 'hook', dict(at=(430, 1400), size=84))]),
        dict(t='eight', T=[(0, 'strike'), (0.3, 'hit8'), (1.7, 'pot8'), (3.0, 'pot8+0.9'), (4.3, 'rest-0.05')], loose=True, cam=[(0, 500, 760, 1.5), (0.5, 450, 650, 1.7), (1.8, 300, 400, 2.2), (2.9, 300, 400, 2.25), (3.4, 440, 1400, 2.2), (4.3, 440, 1420, 2.3)], beat='full', rings=[('P3', 'yellow', 0, 1.7), (14, 'yellow', 3.1, None)], trails=[(8, 'yellow')],
             say=[('@pot8~+0.1', 2.95, 'Vince:\n*"Game!"*', 'mid', dict(at=(340, 1380), size=110)), (3.15, None, 'Vince: *"Wait."*', 'mid', dict(at=(540, 800), size=110))]),
        dict(t='eight', T=[(0, 'rest+0.37'), (1.4, 'rest+0.46')], loose=True, cam=[(0, 540, 760, 1.0), (1.4, 540, 760, 1.03)], only=(540, -8172, 9000), beat='full', say=[(0, None, 'Early 8. *Vince loses.*', 'hook', dict(at=(540, 965), size=93))] * 2),      # twice: one slab lets the app's own line shine through
        dict(t='eight', T=[(0, 'rest-1.0'), (3.6, 'rest-0.05')], loose=True, cam=[(0, 440, 1560, 2.7), (3.6, 440, 1545, 2.3)], beat='full', rings=[(14, 'yellow', 0, None)], say=[(0, 1.7, 'Vince: *"You could\'ve*\n*said something."*', 'hook', dict(at=(540, 620), size=88)), (1.7, None, 'Would *you* have\nsaid something?', 'hook', dict(at=(540, 620), size=100))])],
    line=(14.7, 1300), cover=dict(shot=2, at=1.5, text='Say\n*something?*', xy=(430, 1370), size=120),
    caption='Vince made his 12 and lined up the 8. His 14 was still on the rail.\nYou saw it. You said nothing.\nThe 8 before your last ball is a loss in APA, BCA and world rules.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolleague #barpool', comment='Would you have told him?')
