"""Maker reel 3, spin and the bank: one bank three times, only the spin changes. python -m reels.story.maker.m3 [shots [name ...]]"""
from .m1 import BALLS
from .reel import main

LINES = ['Same shot.', 'Same aim.', 'The only thing I change is the spin.', 'No spin:', 'it banks in.', 'Left spin:', 'it comes off the rail short.', 'Right spin:', 'long.', 'Three paths,', 'one aim.', 'Real tables do this.', 'So does Runout.', 'Play it on iPhone.']
VIEW = [(0, 425, 824, 1.45)] * 2                                          # the bank whole, above the captions
spin = lambda x, dot, col: [(x, (290, 330), col, 0, 72, 1), (dot, (150, 480), 'white', 0, 80, 3)]
S = {
    'plain': ('l0', 'kick0', [(0, 0.7), (1.8, 3.1), (2.0, 3.3)], VIEW, dict(trails=[('0', 'white')], labels=[('1 AIM, 3 SPINS', (660, 1090), 'yellow', 0, 88, 1)])),
    'dial': ('l2', 'kick0', [(0, 0.1), (2.2, 0.4)], [(0, 360, 1010, 2.2), (2.1, 355, 1000, 2.35)], dict(labels=[('SAME AIM', (760, 860), 'white', 0, 72, 1)] + [(d, (760, 480), 'white', s, 200, 3) for s, d in ((0, '0,0'), (0.75, '-0.55,0'), (1.45, '0.55,0'))])),
    'none': ('l3', 'kick0', [(0, 0.6), (0.25, 0.84), (1.75, 3.0), (2.4, 3.5)], VIEW, dict(trails=[('0', 'white')], labels=spin('NO SPIN', '0,0', 'white'))),
    'left': ('l5', 'kickl', [(0, 0.6), (0.25, 0.84), (1.8, 2.6), (2.9, 3.8)], VIEW, dict(trails=[('0', 'yellow')], ghosts=[('kick0', '0', 'white', 2)], labels=spin('LEFT SPIN', '-0.55,0', 'yellow') + [('SHORT', (400, 480), 'yellow', 1.6, 84, 1)])),
    'right': ('l7', 'kickr', [(0, 0.75), (0.1, 0.84), (1.3, 2.6), (2.2, 3.4)], VIEW, dict(trails=[('0', 'sky')], ghosts=[('kick0', '0', 'white', 2), ('kickl', '0', 'yellow', 2)], labels=spin('RIGHT SPIN', '0.55,0', 'sky') + [('LONG', (350, 480), 'sky', 1.2, 84, 1)])),
    'three': ('l9', 'kickr', [(0, 3.4), (3.4, 4.0)], [(0, 425, 824, 1.45), (3.4, 330, 800, 1.8)], dict(trails=[('0', 'sky')], ghosts=[('kick0', '0', 'white', 2), ('kickl', '0', 'yellow', 2)], labels=[('SAME LINE IN', (760, 1230), 'white', 0.2, 64, 1)])),
    'end': ('l12', '../maker-m1/takes/brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-m3', vo='m3', lines=LINES, hl=['shot.', 'aim.', 'spin.', 'No', 'Left', 'short.', 'Right', 'long.', 'Three', 'Real', 'Runout.', 'iPhone.'], shots=S, brand=[], quiet=('three', 'end'), logo=16.9, tail=1.1, cover={'at': 'l9+0.4', 'text': 'Same aim / three spins', 'y': 1150},
         ig_caption='One bank, three times. Same aim, same speed. Only the spin changes.\nNo spin banks it in. Left comes off the rail short. Right goes long.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #bankshot #indiedev\nDo you bank with spin or without?')

if __name__ == '__main__': main(R)
