"""Bank the 6 at 90%: it comes off the rail straighter and hits the rail short of the side. Same aim at 55%: in. 90% again, aimed a little wider: in."""
B = {0: [1.9391, 0.7417], 1: [0.1421, 0.3266], 4: [1.5213, 0.0692], 6: [1.8021, 0.2985], 8: [0.5519, 0.9121], 9: [1.2699, 0.5377], 11: [1.6034, 0.9646], 14: [0.4854, 0.1364]}
S = dict(balls=B, aim=-106.14, rules={'solids': 0}, pre=0.3, pull_s=0.3)
IN = [(0, 540, 960, 1.0), (1.7, 540, 960, 1.0), (2.3, 440, 850, 1.5)]
R = dict(takes={'slow': dict(S, power=0.9, dt=8, frameMs=8, post=0.1, max=6.5), 'hard': dict(S, power=0.9, post=2.0), 'soft': dict(S, power=0.55, pre=0.5, dt=16, frameMs=16, post=0.3), 'wide': dict(S, aim=-105.3, power=0.9, pre=0.6, pull_s=0.4, dt=16, frameMs=16, post=0.6)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.04'), (0.4, 'strike'), (0.9, 'rail6'), (2.8, 'rail6#2'), (3.8, 'rail6#2+1.0')], loose=True, cam=IN + [(2.8, 330, 830, 2.0), (3.8, 320, 840, 2.1)], beat='tick', trails=[(6, 'b6')], rings=[(6, 'yellow', 0, 2.3), ('P5', 'yellow', 0, 2.8)],
             say=[(0, 1.95, 'Bank it at *90%.*\nIn or out?', 'hook', dict(at=(444, 1070), size=84)), ('@rail6#2~+0.05', None, '*Short.*', 'mid', dict(at=(600, 1260), size=130))]),
        dict(t='hard', T=[(0, 'rest+0.1'), (0.95, 'rest+0.8')], cam=(430, 1150, 1.6), beat='low', say=[(0, None, "*Benji's* turn.", 'mid', dict(at=(600, 720), size=92))]),
        dict(t='hard', T=[(0, 'rail6#2+0.3'), (0.45, 'strike-0.05')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(444, 1070), size=150))]),
        dict(t='soft', T=[(0, 'strike-0.04'), (0.4, 'strike'), (1.0, 'rail6'), (2.9, 'pot6'), (5.5, 'rest')], loose=True, cam=IN + [(2.9, 330, 830, 2.0), (3.4, 330, 830, 2.0), (5.5, 420, 760, 1.5)], beat='low', trails=[(6, 'b6')], ghosts=[('hard', 6, 'red', 'rail6#2')], rings=[('P5', 'yellow', 0, 2.9)],
             say=[(0, 1.75, 'Same aim.\n*55%.*', 'hook', dict(at=(444, 1070), size=92)), ('@pot6~+0.1', 3.55, '*In.*', 'mid', dict(at=(600, 1260), size=130)), (3.55, None, 'Hit hard, it leaves\nthe rail *straighter.*', 'mid', dict(at=(540, 1330), size=80))]),
        dict(t='wide', T=[(0, 0.1), (2.0, 0.5)], loose=True, cam=(690, 545, 4.0), beat='hold', dashes=[((1.8021, 0.2985), (1.6852, 0.0275), 'red'), ((1.8021, 0.2985), (1.6543, 0.0275), 'yellow', 0.5), ((1.6852, 0.004), (1.6543, 0.004), 'yellow', 0.9), ((1.6543, 0.004), (1.663, 0.012), 'yellow', 0.9), ((1.6543, 0.004), (1.663, -0.004), 'yellow', 0.9)],
             say=[(0, None, 'Want *90%?*\nAim *an inch wider.*', 'hook', dict(at=(500, 520), size=84))]),
        dict(t='wide', T=[(0, 'strike-0.04'), (0.4, 'strike'), (2.2, 'pot6'), (5.3, 'rest')], loose=True, cam=[(0, 540, 960, 1.0), (2.2, 540, 960, 1.0), (5.3, 540, 960, 1.04)], beat='full', trails=[(6, 'b6')], ghosts=[('hard', 6, 'red', 'rail6#2')], rings=[('P5', 'yellow', 0, 2.2)],
             say=[(0, 2.1, '*90%,* wider.', 'hook', dict(at=(444, 1070), size=92)), ('@pot6~+0.1', 3.1, '*In.*', 'mid', dict(at=(444, 1070), size=130)), (3.1, None, 'Who says *angle in,*\n*angle out?*', 'hook', dict(at=(444, 1070), size=70))])],
    line=(15.4, 1400), cover=dict(shot=0, at=0.3, text='Bank it *hard.*\nIn or out?', xy=(444, 1060), size=100),
    caption='Same bank, same aim, no spin.\nAt 55% it drops. At 90% it comes up short.\nA ball hit hard leaves the rail straighter, so aim it a little wider.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #pooltips #poolleague', comment='Do you aim banks differently when you hit hard?')
