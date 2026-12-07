# Compose App Store and Google Play screenshots from raw captures of the web build (store/capture/run.sh makes the captures and calls this).
# Usage: python3 store/compose-screenshots.py <raw-dir> <out-dir>
# <raw-dir> holds 69/<slide>.png captured at 3x, 440x956 pt (1320x2868): every size is made from them, as the 6.3" screen
# (402x874 pt) has the same shape and the 6.9" layout shows more of each screen.
# <out-dir> gets <size>/NN-<slide>.png and preview-<size>.png, a contact sheet of the slides at 300 px wide.
import os
import sys
from PIL import Image, ImageDraw, ImageFont

F = 'node_modules/@expo-google-fonts/'
HEAD = F + 'bricolage-grotesque/800ExtraBold/BricolageGrotesque_800ExtraBold.ttf'
BAR = F + 'instrument-sans/700Bold/InstrumentSans_700Bold.ttf'
SIZES = {'69': (1320, 2868), '63': (1206, 2622), 'play': (1080, 1920)}  # play = Google Play phone (no more than 2:1)
INK, CHALK = (22, 25, 26), (238, 242, 234)
# slide, headline lines, background, text colour (the game's mode paints, src/theme.ts; the first three far apart)
SLIDES = [
    ('play', ['Real pool.', 'No ads.'], (242, 194, 48), INK),
    ('spin', ['Bend it.', 'Jump it.'], (132, 72, 200), CHALK),
    ('ai', ['AI that', 'plays back.'], (75, 152, 238), INK),
    ('tour', ['Win the', 'cup.'], (168, 50, 63), CHALK),
    ('cues', ['25 wild', 'cues.'], (63, 191, 127), INK),
    ('stars', ['324 stars', 'to earn.'], (236, 116, 40), INK),
    ('learn', ['Learn every', 'shot.'], (47, 167, 160), INK),
    ('own', ['Pay once,', 'own it all.'], (239, 230, 210), INK),
]


def fit(path, text, size, width):
    while ImageFont.truetype(path, size).getlength(text) > width:
        size -= 2
    return ImageFont.truetype(path, size)


def status_bar(im, k):
    # iOS status bar in the top safe area (62 pt): time left, signal and battery right.
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(BAR, int(17 * k))
    d.text((int(56 * k), int(31 * k)), '9:41', font=f, fill=CHALK, anchor='mm')
    w = im.width
    x0, y0 = w - int(40 * k), int(31 * k)  # battery
    d.rounded_rectangle((x0 - 26 * k, y0 - 6.5 * k, x0, y0 + 6.5 * k), radius=4 * k, outline=CHALK, width=max(2, int(1.2 * k)))
    d.rounded_rectangle((x0 - 24 * k, y0 - 4.5 * k, x0 - 4 * k, y0 + 4.5 * k), radius=2.5 * k, fill=CHALK)
    d.rounded_rectangle((x0 + 1.5 * k, y0 - 2.5 * k, x0 + 3 * k, y0 + 2.5 * k), radius=1 * k, fill=CHALK)
    for i in range(4):  # signal bars
        bx = w - int(108 * k) + i * int(5.5 * k)
        d.rounded_rectangle((bx, y0 + 5 * k - (4 + 2.6 * i) * k, bx + 3.4 * k, y0 + 5 * k), radius=1 * k, fill=CHALK)


def slide(raw, out, size, n, name, lines, bg, fg):
    W, H = SIZES[size]
    k = W / 440  # px per pt of the 6.9" layout; the layout scales with width
    c = Image.new('RGB', (W, H), bg)
    d = ImageDraw.Draw(c)
    hf = ImageFont.truetype(HEAD, min(fit(HEAD, l, int(64 * k), W - int(80 * k)).size for sl in SLIDES for l in sl[1]))  # one size on every slide
    for i, l in enumerate(lines):  # on the baseline: lines without ascenders sit level
        d.text((W / 2, int((56 + 50 + 62 * i) * k)), l, font=hf, fill=fg, anchor='ms')
    # the phone: the whole screen with a status bar, a black bezel and rounded corners. It runs off the bottom edge:
    # only the foot of each screen (the last 6%) is cut.
    shot = Image.open(f'{raw}/69/{name}.png').convert('RGB')
    status_bar(shot, 3)  # captured at 3 px per pt
    top, bez = int(224 * k), int(9 * k)
    h = int((H - top - bez) / 0.94)
    w = int(h * shot.width / shot.height)
    x, r = (W - w) // 2, 3 * w / shot.width  # r = px per pt of the screen
    shot = shot.resize((w, h), Image.LANCZOS)
    frame = Image.new('L', (w + 2 * bez, h + 2 * bez), 0)
    ImageDraw.Draw(frame).rounded_rectangle((0, 0, w + 2 * bez - 1, h + 2 * bez - 1), int(55 * r + bez), fill=255)
    c.paste((8, 10, 10), (x - bez, top - bez), frame)
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), int(55 * r), fill=255)
    c.paste(shot, (x, top), m)
    c.save(f'{out}/{n:02d}-{name}.png', optimize=True)
    assert c.size == (W, H) and c.mode == 'RGB'
    return c


if __name__ == '__main__':
    raw, out = sys.argv[1], sys.argv[2]
    for size in SIZES:
        os.makedirs(f'{out}/{size}', exist_ok=True)
        ims = [slide(raw, f'{out}/{size}', size, n, *s) for n, s in enumerate(SLIDES, 1)]
        pw = 300  # the contact sheet: each slide 300 px wide, as in a search result, on the store's white
        prev = Image.new('RGB', ((pw + 12) * len(ims) - 12, int(pw * ims[0].height / ims[0].width)), (255, 255, 255))
        for i, im in enumerate(ims):
            prev.paste(im.resize((pw, prev.height)), (i * (pw + 12), 0))
        prev.save(f'{out}/preview-{size}.png')
