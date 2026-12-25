"""The spare quiz, third try, in the shape of the best posted one (callit-repost): the whole table all the way, an aim line per option, a close replay of the failed pick,
"tell me in the comments". Takes: q1_takes.py. python -m reels.story.maker.q1 [shots [name ...]]"""
from functools import partial
from PIL import ImageDraw
from reels.kit.draw import font
from reels.kit.tokens import CHALK, GROUND
from .m1 import BALLS
from .reel import main, name
from .trail import COL

AT = {'A': (668, 1503), 'B': (232, 1503), 'C': (78, 1030)}; FULL = [(0, 540, 960, 0.955)] * 2


def chips(im, s, on='', big=(), title=None):
    """the three options at their pockets, `on` lit; big: [(text, from s, until s)] in the empty felt; title: the question over it"""
    d = ImageDraw.Draw(im, 'RGBA')
    for k, (x, y) in AT.items():
        r = 56 if k == on else 46; d.ellipse((x - r, y - r, x + r, y + r), fill=COL['yellow'] if k == on else (238, 242, 234), outline=GROUND, width=6); d.text((x, y), k, font=font('display', 72 if k == on else 58), fill=GROUND, anchor='mm')
    for t, a, b in big:
        if a <= s < b: d.text((600, 640), t, font=font('display', round((250 if len(t) == 1 else 84) * (1 + 0.2 * max(0, 1 - (s - a) / 0.15)))), fill=COL['yellow'], anchor='mm', align='center', stroke_width=9, stroke_fill=GROUND)
    if title: d.text((540, 1080), title, font=font('display', 92), fill=CHALK, anchor='mm', align='center', stroke_width=10, stroke_fill=GROUND)


LINES = ['Which pocket would you call?', 'A, bottom right.', 'B, bottom left.', 'C, the side.', 'Lock it in.', 'C! The white stays on the table.', 'So why not B?', 'Watch the white.', 'The three is on its way,', 'but the white drops first.',
         'Picked B? Be honest.', 'Tell me in the comments.', "It's Runout.", 'Play it on iPhone.']
t = [0, 1.78, 3.58, 5.46, 7.16, 11.54, 14.32]; K = [(0.1, 1.95), (2.05, 3.55), (3.65, 5.5), (5.65, 7.2), (7.2, 11.5), (11.5, 15.9)]; go = lambda i: [(0, K[i][0]), (t[i + 1] - t[i], K[i][1])]   # each line's stretch of the one take
live = lambda i, **k: (f'l{i}', 'ask', go(i), FULL, dict(clean=False, after=partial(chips, **k)))
S = {'which': live(0, title='Which\npocket?'), 'a': live(1, on='A'), 'b': live(2, on='B'), 'c': live(3, on='C'), 'lock': live(4, big=[('3', 0.9, 1.5), ('2', 1.5, 2.1), ('1', 2.1, 2.6)]), 'answer': live(5, on='C', big=[('WHITE\nIS SAFE', 0.1, 9)]),
     'why': ('l6', 'trap', [(0, 0.55), (0.9, 1.37), (1.64, 2.1)], FULL, dict(clean=False, after=partial(chips, on='B'))),
     'watch': ('l7', 'trap', [(0, 2.1), (0.55, 2.8), (1.02, 3.95), (1.14, 4.05)], FULL, dict(clean=False, trails=[('0', 'white'), ('3', 'b3')], after=partial(chips, on='B'))),
     'replay': ('l8', 'slow', [(0, 0.95), (2.85, 3.62), (3.6, 5.75), (3.78, 5.95)], [(0, 300, 760, 2.1), (2.5, 300, 790, 2.1), (3.1, 435, 985, 1.2)], dict(trails=[('0', 'white'), ('3', 'b3')], labels=[('WHITE FIRST', (660, 1040), 'red', 2.85, 80, 1)])),
     'pick': ('l10', 'ask', [(0, 3.75), (3.1, 5.5)], FULL, dict(clean=False, after=partial(chips, on='B', big=[('A, B or C?', 1.7, 9)]))),
     'end': ('l12', '../maker-m1/takes/brk', [(0, 1.0), (3.6, 4.6)], [(0, 480, 800, 1.5), (3.6, 480, 800, 1.6)], dict(trails=BALLS, dim=0.22, after=partial(name, ask='Which did you pick: A, B or C?')))}
for k in ('lock', 'answer'): S[k][4]['trails'] = [('0', 'white'), ('3', 'b3')]
R = dict(stem='maker-q1', vo='call2', lines=LINES, hl=['pocket', 'A,', 'B,', 'C,', 'Lock', 'C!', 'table.', 'not', 'white.', 'first.', 'B?', 'comments.', 'Runout.', 'iPhone.'], shots=S, brand=[], quiet=('which', 'a', 'b', 'c', 'replay', 'pick', 'end'), logo=26.55, cap_y={'answer': 330, 'watch': 330, 'replay': 330}, tail=1.5,
         cover={'at': 1.2, 'text': '', 'y': 1080}, ig_caption='A, B or C? Which pocket would you call?\nNo side spin. Two of them drop the 3, and one of those costs you the white.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #poolquiz #poolleague\nWhich did you pick: A, B or C?')

if __name__ == '__main__': main(R)
