"""Maker reel 3, spin and the bank: one bank three times, only the spin changes. python -m reels.story.maker.m3 [shots [name ...]]"""
from .m1 import BALLS
from .reel import main

LINES = ['Same shot.', 'Same aim.', 'The only thing I change is the spin.', 'No spin:', 'it banks in.', 'Left spin:', 'it comes off the rail short.', 'Right spin:', 'long.', 'Three paths,', 'one aim.', 'Real tables do this.', 'So does Runout.', 'Play it on iPhone.']
VIEW = [(0, 450, 830, 1.5)] * 2                                          # the bank whole, above the captions
S = {
    'plain': ('l0', 'bank0', [(0, 0.55), (4, 3.4)], [(0, 560, 920, 2.0), (0.6, 560, 920, 2.0), (1.7, 330, 760, 2.0), (3.1, 620, 665, 2.0)], dict(labels=[('1 BANK, 3 SPINS', (540, 850), 'yellow', 0, 96, 1)])),
    'none': ('l3', 'bank0', [(0, 0.7), (1.9, 2.85), (2.4, 3.0)], VIEW, dict(trails=[('1', 'white')], labels=[('NO SPIN', (300, 330), 'white', 0, 84, 1)])),
    'left': ('l5', 'bankl', [(0, 0.6), (0.4, 0.83), (2.0, 2.45), (2.9, 2.9)], VIEW, dict(trails=[('1', 'yellow')], ghosts=[('bank0', '1', 'white', 0)], labels=[('LEFT SPIN', (300, 420), 'yellow', 0, 84, 1), ('SHORT', (240, 530), 'yellow', 1.9, 76, 1)])),
    'right': ('l7', 'bankr', [(0, 0.75), (1.4, 2.4), (2.2, 2.75)], VIEW, dict(trails=[('1', 'blue')], ghosts=[('bank0', '1', 'white', 0), ('bankl', '1', 'yellow', 2)], labels=[('RIGHT SPIN', (240, 290), 'blue', 0, 60, 1), ('LONG', (150, 375), 'blue', 1.3, 60, 1)])),
    'three': ('l9', 'bankr', [(0, 2.5), (2.1, 2.7)], [(0, 450, 830, 1.5), (2.1, 330, 760, 2.2)], dict(trails=[('1', 'blue')], ghosts=[('bank0', '1', 'white', 0), ('bankl', '1', 'yellow', 2)])),
    'real': ('l11', '../maker-m1/takes/brk', [(0, 0.7), (1.5, 2.2)], [(0, 480, 910, 1.32), (1.5, 480, 880, 1.42)], dict(trails=[('0', 'white')] + BALLS)),
    'end': ('l12', '../maker-m1/takes/brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-m3', vo='m3', lines=LINES, hl=['shot.', 'aim.', 'spin.', 'No', 'Left', 'short.', 'Right', 'long.', 'Three', 'Real', 'Runout.', 'iPhone.'], shots=S, brand=[], quiet=('three', 'end'), logo=16.9, tail=1.4, cover={'at': 'l9+0.4', 'text': 'Same aim / three spins', 'y': 1150},
         ig_caption='One bank, three times. Same aim, same speed. Only the spin changes.\nNo spin banks it in. Left comes off the rail short. Right goes long.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #bankshot #indiedev\nDo you bank with spin or without?')

if __name__ == '__main__': main(R)
