"""Maker reel 3, spin and the bank: one bank three times, only the spin changes. python -m reels.story.maker.m3 [shots [name ...]]"""
from .m1 import BALLS
from .reel import main

LINES = ['Same shot.', 'Same aim.', 'The only thing I change is the spin.', 'No spin:', 'it banks in.', 'Left spin:', 'it comes off the rail short.', 'Right spin:', 'long.', 'Three paths,', 'one aim.', 'Real tables do this.', 'So does Runout.', 'Play it on iPhone.']
WIDE = [(0, 440, 800, 1.32)] * 2
S = {
    'plain': ('l0', 'bank0', [(0, 0.62), (4, 4.62)], [(0, 520, 960, 1.7), (1.2, 520, 960, 1.7), (3.2, 520, 700, 1.7)], {}),
    'none': ('l3', 'bank0', [(0, 0.75), (2.4, 4.3)], WIDE, dict(trails=[('1', 'white')], labels=[('NO SPIN', (600, 1160), 'white', 0, 90, 1)])),
    'left': ('l5', 'bankl', [(0, 0.6), (0.3, 0.83), (2.9, 3.6)], [(0, 440, 800, 1.32), (1.2, 380, 860, 1.7), (2.8, 380, 860, 1.75)], dict(trails=[('1', 'yellow')], ghosts=[('bank0', '1', 'white', 0)], labels=[('LEFT SPIN', (640, 420), 'yellow', 0, 90, 1)])),
    'right': ('l7', 'bankr', [(0, 0.7), (2.2, 3.4)], [(0, 440, 800, 1.32), (2.1, 420, 820, 1.45)], dict(trails=[('1', 'blue')], ghosts=[('bank0', '1', 'white', 0), ('bankl', '1', 'yellow', 0)], labels=[('RIGHT SPIN', (640, 420), 'blue', 0, 90, 1)])),
    'three': ('l9', 'bankr', [(0, 6.4), (2.1, 6.6)], [(0, 440, 800, 1.32), (2.1, 330, 850, 1.9)], dict(trails=[('1', 'blue')], ghosts=[('bank0', '1', 'white', 0), ('bankl', '1', 'yellow', 0)])),
    'real': ('l11', '../maker-m1/takes/brk', [(0, 0.7), (1.5, 2.2)], WIDE, dict(trails=[('0', 'white')] + BALLS)),
    'end': ('l12', '../maker-m1/takes/brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
R = dict(stem='maker-m3', vo='m3', lines=LINES, hl=['shot.', 'aim.', 'spin.', 'No', 'Left', 'short.', 'Right', 'long.', 'Three', 'Real', 'Runout.', 'iPhone.'], shots=S, brand=[], quiet=('three', 'end'), logo=16.9, tail=1.4,
         ig_caption='One bank, three times. Same aim, same speed. Only the spin changes.\nNo spin banks it in. Left comes off the rail short. Right goes long.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #bankshot #indiedev\nDo you bank with spin or without?')

if __name__ == '__main__': main(R)
