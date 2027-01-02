"""Walt calls safe: he rolls his 2 up the rail and the cue ball in behind the 8, which hides his 7 and your 13. Then the 2 creeps into the corner. BCA and world rules: a called safety ends the turn, so you would be the one hooked. APA: a ball made on a defensive shot does not end the turn, so he kicks out of his own hide, misses everything, and you have ball in hand: 13, 8.
Rule text: APA "Defensive Shots" note 1, CSI/BCA 2-8, WPA 4.6 (21 Oct 2026). hunt/safe_went_in.mjs: one chain, every stroke starts where the last one stopped. Of 150 strokes with a human spread he is hooked after 123 and the 2 drops on 72: an accident."""
UP = {7: [0.6658, 0.0625], 8: [0.9292, 0.4412]}; W = [0.967, 0.5266]
T0 = dict(balls={0: [0.386, 0.6238], 2: [0.8016, 0.9525], 13: [0.825, 0.2607], **UP}, aim=41.8721, power=0.35)
T1 = dict(balls={0: W, 13: [0.825, 0.2607], **UP}, aim=102.5, power=0.4)
T2 = dict(balls={0: [0.5492, 0.6629], 13: [0.825, 0.2607], **UP}, aim=-57.551, power=0.3)
T3 = dict(balls={0: [0.785, 0.132], **UP}, aim=62.847, power=0.35)
S = dict(mode='pass', settings={'names': ['You', 'Walt']}, tip=[0, 0], dt=16, frameMs=16); HE = {'turn': 1, 'solids': 1}; ME = {'turn': 0, 'solids': 1}
TO13, TO7 = (tuple(W), (0.825, 0.2607), 'red'), (tuple(W), (0.6658, 0.0625), 'red')
say = lambda a, b, x, at, size=92: (a, b, x, 'hook', dict(at=at, size=size))
R = dict(takes={'safe': dict(S, **T0, rules=HE, pre=0.7, pull_s=0.4, post=2.0, max=16), 'kick': dict(S, **T1, rules=HE, pre=1.5, pull_s=0.3, aims=[[0, -123], [0.5, -123], [1.3, -257.5]], post=0.3, max=16),
                'one': dict(S, **T2, rules=dict(ME, hand='any'), pre=0.5, pull_s=0.4, post=0.3, max=9), 'eight': dict(S, **T3, rules=dict(ME, call=5), pre=0.5, pull_s=0.4, post=40, max=14)},
    film=[
        dict(t='safe', T=[(0, 'strike-0.5'), (0.6, 'strike'), (0.9, 'hit2'), (2.3, 'strike+6.0'), (3.0, 'rail2#2'), (3.85, 'pot2'), (4.45, 'pot2+0.3')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.2, 330, 1130, 1.8), (2.3, 350, 1100, 1.85), (2.9, 234, 545, 2.6), (4.45, 234, 535, 2.7)], beat='tick', rings=[(2, 'yellow', 0, '@pot2')], trails=[(2, 'b2')],
             say=[say(0, 2.3, 'He calls *safe.*\nHis ball drops.\n*Whose shot?*', (590, 560), 70), say(2.75, 3.8, "*Don't drop...*", (600, 900)), say('@pot2~+0.02', None, '*Drops.*', (600, 900), 120)]),
        dict(t='safe', T=[(0, 'rest-0.1'), (1.6, 'rest-0.05')], cam=[(0, 560, 1080, 2.4), (1.6, 555, 1075, 2.5)], hud=False, beat='low', rings=[(13, 'yellow', 0, None)], dashes=[TO13], say=[say(0, None, "BCA: turn over.\n*You're* hooked.", (540, 420))]),
        dict(t='safe', T=[(0, 'rest+0.2'), (1.7, 'rest+1.2')], loose=True, cam=[(0, 540, 960, 1.0), (1.7, 530, 950, 1.05)], beat='low', rings=[(7, 'yellow', 0, None)], dashes=[TO7], say=[say(0, None, 'APA table tonight:\n*Walt shoots again.*', (470, 600), 84)]),
        dict(t='kick', T=[(0, 'strike-0.45'), (0.8, 'strike'), (1.2, 'rail0'), (2.0, 'strike+4.9'), (2.85, 'rail0#2+1.3')], loose=True, cam=[(0, 440, 994, 1.4), (1.2, 440, 1012, 1.45), (1.9, 560, 1170, 1.9), (2.85, 560, 1180, 1.95)], hud=False, beat='tick', rings=[(7, 'yellow', 0, None), ((0.8421, 1.112), 'white', '@rail0', 1.6)], trails=[(0, 'white')],
             say=[say(0, 1.75, 'Hooked by\n*his own safety.*', (560, 500)), say(1.98, None, '*Misses everything.*', (500, 1400))]),
        dict(t='one', T=[(0, 'strike-0.8'), (0.9, 'strike'), (1.55, 'pot13'), (1.85, 'rest-0.1')], loose=True, rack='@pot13~+0.1', beat='low', rings=[(0, 'white', 0, 0.5), (13, 'yellow', 0, '@pot13')], trails=[(13, 'b13')], say=[say(0, 1.5, 'Foul. Your\n*ball in hand.*', (470, 600))]),
        dict(t='eight', T=[(0, 'strike-0.4'), (0.5, 'strike'), (0.7, 'hit8'), (1.4, 'pot8'), (2.45, 'rest-0.05')], loose=True, cam=[(0, 540, 960, 1.0), (0.4, 540, 960, 1.0), (1.3, 340, 900, 1.7), (2.45, 340, 890, 1.75)], beat='full', rings=[('P5', 'yellow', 0, '@pot8'), (8, 'yellow', 0, '@pot8')], trails=[(8, 'yellow')], say=[say('@pot8~+0.2', None, '*8 ball.*', (680, 1180), 120)]),
        dict(t='eight', T=[(0, 'rest+0.37'), (2.05, 'rest+0.46')], loose=True, cam=[(0, 540, 960, 1.0), (2.05, 540, 940, 1.04)], beat='full', say=[say(0, None, 'Who calls safe\n*and makes it?*', (540, 930))])],
    line=(15.0, 1200), cover=dict(shot=0, at=0.4, text='Safe.\n*It went in.*', xy=(470, 620), size=130),
    caption='He called safe and hid the cue ball behind the 8.\nThen his own ball dropped.\nAPA: he has to shoot again. BCA and world rules: call "safe" and the turn is over.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolleague #barpool', comment='APA or BCA: which way does your league call it?')
