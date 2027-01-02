"""UK words. Snookered full behind the black, last ball over the top left: off the side cushion with no side it pots and the white follows it in; off the bottom cushion it pots and leaves the black, which wins the frame.
hunt/quiz-snookered-uk.mjs: the black covers the whole ball; 1.2 degrees of aim work off the bottom cushion. The white meets the last ball 7 degrees off full from the side (it follows in) and 39 degrees off full from the bottom (it comes back out).
hideCall takes the called-pocket ring away (UK pool has no call); the app then scores the black as not called, on a card after the last frame used."""
from ..film import FULL
B = {0: [1.347, 0.4209], 3: [2.1675, 1.0771], 8: [1.4974, 0.5378], 9: [0.5663, 1.0032], 11: [2.131, 0.3768], 13: [1.7427, 0.061], 14: [1.0372, 0.2766]}
N = {**{k: B[k] for k in (8, 9, 11, 13, 14)}, 0: [1.6624, 0.7344]}
T, NEAR = (431, 924, 1.2), (250, 520, 2.6)
HA = dict(at=(462, 1125), size=68); SA, BA = -63.5404, -188.9468
S = dict(mode='pass', settings={'names': ['You', 'Dave']}, balls=B, rules={'solids': 0})
SIDE, BOT = (1.5428, 0.0275), (0.0275, 0.6286); W, L3 = tuple(B[0]), tuple(B[3])
SIDEWAY = dict(dashes=[(W, L3, 'red'), (W, SIDE, 'white'), (SIDE, L3, 'white')], labels=[('SIDE', (1.95, 0.47), 'white', 0, None, 54)]); BOTWAY = dict(dashes=[(W, L3, 'red'), (W, BOT, 'yellow'), (BOT, L3, 'yellow')], labels=[('BOTTOM', (0.3, 0.9), 'yellow', 0, None, 50)])
HOOK = ('Snookered. *Side*\ncushion or *bottom?*', 'hook', HA)
OPEN = lambda T, way, say: dict(t='open', T=T, loose=True, cam=FULL, beat='tick', rings=[(3, 'yellow', -1, None), (8, 'red', -1, None)], say=[say], **way)      # one road at a time, with the aim
# where the white would run if the 3 were not there (the engine, without the 3): from the side into the pocket, from the bottom on to the cushion beside it
ONS, ONB = ((2.1438, 1.0252), (2.225, 1.156)), ((2.131, 1.0332), (2.2103, 1.0531))
R = dict(takes={'open': dict(S, aim=SA, power=0.5, aims=[[0, SA], [0.3, SA], [0.8, BA], [1.25, BA], [1.75, SA]], pre=2.0, pull_s=0.4, post=0.1, max=4), 'side': dict(S, aim=SA, power=0.5, dt=16, pre=0.5, pull_s=0.5, post=0.1, max=9), 'bottom': dict(S, aim=171.0532, power=0.7, dt=16, pre=0.3, pull_s=0.5, post=0.2, max=18),
                'black': dict(S, balls=N, aim=-131.645, power=0.5, rules={'solids': 0, 'call': 4}, hideCall=True, aims=[[0, -125], [0.5, -131.645]], pre=0.8, pull_s=0.3, dt=16, post=0.1, max=9)},
    film=[
        OPEN([(0, 0.03), (0.5, 0.3), (0.7, 0.55)], SIDEWAY, (0, None, *HOOK)),
        OPEN([(0, 0.55), (0.2, 0.8), (1.1, 1.25), (1.3, 1.5)], BOTWAY, (-1, None, *HOOK)),
        OPEN([(0, 1.5), (0.2, 1.75), (0.75, 'strike')], SIDEWAY, (0, None, '*Side* cushion.', 'mid', dict(at=(462, 1125), size=92))),
        dict(t='side', T=[(0, 'strike'), (0.6, 'rail0'), (1.6, 'hit3-0.1'), (2.6, 'hit3+0.05'), (2.9, 'pot3+0.1'), (3.7, 'pot0'), (4.6, 'pot0+0.6')], loose=True, cam=[(0, 540, 955, 1.02), (0.4, 540, 940, 1.05), (1.5, *NEAR), (4.6, 245, 510, 2.7)], beat='tick', trails=[(0, 'white')], dashes=[(*ONS, 'red', 1.5, 12)], rings=[(3, 'yellow', -1, 1.4), ('P3', 'red', 1.5, '@pot0')],
             say=[(-1, 0.6, '*Side* cushion.', 'mid', dict(at=(462, 1125), size=92)), ('@hit3-0.05', '@pot3~+0.1', 'Nearly *full* hit.', 'mid', dict(at=(640, 1300), size=84)), ('@pot3~+0.1', '@pot0', 'Potted...', 'mid', dict(at=(640, 1300), size=92)), ('@pot0', None, '*In-off.* Foul.', 'mid', dict(at=(640, 1300), size=92))]),
        dict(t='side', T=[(0, 'pot0+0.3'), (0.5, 'strike-0.05')], hud=False, cam=T, beat='hold', say=[(0, None, '<<', 'big', dict(at=(600, 1370), size=150))]),
        dict(t='bottom', T=[(0, 'strike-0.5'), (0.9, 'strike'), (2.3, 'hit3-0.1'), (3.3, 'hit3+0.05'), (3.6, 'pot3+0.1'), (4.4, 'pot3+1.5'), (5.8, 'rest-0.05')], hud=False, loose=True, cam=[(0, *T), (1.1, *T), (2.2, *NEAR), (4.4, *NEAR), (5.1, 480, 760, 1.5), (5.8, 480, 760, 1.5)], beat='low', trails=[(0, 'white')], dashes=[(*ONB, 'yellow', 2.2, 12)], marks=[(ONB[1], 'yellow', 2.2)], rings=[(3, 'yellow', 0, 2.1)],
             say=[(0, 1.0, '*Bottom* cushion.', 'mid', dict(at=(560, 1180), size=88)), ('@hit3-0.05', '@pot3~+0.1', '*Thinner* hit.', 'mid', dict(at=(765, 1300), size=80)), ('@pot3~+0.1', 4.45, 'White *stays out.*', 'mid', dict(at=(758, 1300), size=62)), (5.1, None, '*On the black.*', 'mid', dict(at=(745, 1480), size=76))]),
        dict(t='black', T=[(0, 'strike-0.8'), (0.8, 'strike'), (1.5, 'pot8'), (4.3, 'rest-0.05')], hud=False, loose=True, cam=[(0, 480, 760, 1.5), (1.8, 480, 760, 1.5), (2.8, *T), (4.3, 431, 924, 1.24)], beat='full', rings=[(8, 'yellow', 0, '@pot8'), ('P4', 'yellow', 0, '@pot8')], trails=[(8, 'yellow')], say=[(-1, 0.8, '*On the black.*', 'mid', dict(at=(745, 1480), size=76)), ('@pot8~+0.1', '@pot8~+1.0', '*Frame.*', 'mid', dict(at=(440, 1480), size=130)), ('@pot8~+1.0', None, 'Who tucks you up\n*every frame?*', 'hook', dict(at=(540, 1185), size=76))])],
    line=(15.9, 1450), cover=dict(shot=0, at=0.5, text='Snookered.\n*Side or bottom?*', xy=(462, 1130), size=80),
    caption='Snookered behind the black, last ball over the pocket.\nSide cushion or bottom cushion?\nSide, with no side spin: in-off. Bottom: potted, and on the black.\nRunout: play it on iPhone. Link in bio.\n#pool #8ballpool #pubpool #englishpool #ukpool', comment='Which cushion did you go for?')
