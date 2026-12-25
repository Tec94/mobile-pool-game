"""Maker reel 4, "Seven levels": the app's own AI test, one turn each. Takes and numbers: seven.mjs (level 1 seed 1033, level 3 1040, level 5 1010 and 1075, level 7 RUN7),
on the 1.5.0 code. python -m reels.story.maker.m4 [shots [name ...]]"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from PIL import ImageDraw
from reels.kit.draw import font
from reels.kit.story import Story
from reels.kit.tokens import CHALK, FPS, GROUND
from .m1 import BALLS
from .reel import REPO, film, name, sounds, spec, work
from .trail import COL

T4 = os.path.join(REPO, 'reels', 'work', 'maker-m4', 'takes'); HOLE = [(780, 1596), (780, 252), (108, 1596), (108, 252), (780, 924), (108, 924)]
LEVELS = [('ROOKIE', 0, 1.3), ('REGULAR', 0, 1.8), ('HUSTLER', 3, 2.7), ('SHARK', 8, 3.4), ('PRO', 29, 5.3), ('LEGEND', 46, 6.5), ('MASTER', 72, 7.1)]   # run-outs in 100 turns, balls a turn (seven.mjs)


def hud(im, s, level=None, had=0, at=9, note=None, note_at=0, col='yellow', title=None):
    """above the table: the level (or a title), the balls of this turn (had before the stroke, one more at s) and two short lines on the right"""
    d = ImageDraw.Draw(im, 'RGBA'); d.rectangle((0, 0, 1080, 428), fill=GROUND); n = had + (s >= at); t = f'LEVEL {level} of 7'; fn = font('display', 50); w = fn.getlength(t)
    if title: d.text((66, 300), title, font=font('display', min(72, int(72 * 940 / font('display', 72).getlength(title)))), fill=COL['yellow'], anchor='lm')
    else: d.rounded_rectangle((64, 266, 64 + w + 44, 336), 24, fill=COL['yellow']); d.text((86, 301), t, font=fn, fill=GROUND, anchor='lm'); d.text((64 + w + 66, 301), LEVELS[level - 1][0], font=font('display', 56), fill=CHALK, anchor='lm')
    if title:                                                        # the opening: the seven levels light up in place of the balls
        for i in range(7):
            x = 104 + 145 * i; on = s + (9 if had > 4 else 0) >= 0.25 + 0.12 * i; d.rounded_rectangle((x - 54, 354, x + 54, 412), 16, fill=COL['yellow'] if on else None, outline=COL['yellow'], width=4); d.text((x, 383), str(i + 1), font=font('display', 44), fill=GROUND if on else CHALK, anchor='mm')
        return
    for i in range(8):
        k = 1.3 if i == n - 1 and 0 <= s - at < 0.12 else 1; x, y, r = 94 + 69 * i, 382, 27 * k; on = i < n; d.ellipse((x - r, y - r, x + r, y + r), fill=((28, 34, 34) if i == 7 else COL['yellow']) if on else None, outline=CHALK, width=4)
        if on and i == 7: d.text((x, y), '8', font=font('display', 34), fill=CHALK, anchor='mm')
    if not note: d.text((1016, 382), 'BALLS POTTED', font=font('display', 40), fill=CHALK, anchor='rm')
    if note and s >= note_at:
        for x, y in zip(note, (301, 378)): d.text((1016, y), x, font=font('display', 62), fill=COL[col], anchor='rm')


def chart(im, s, ask=False):
    """run-outs in 100 turns for the seven levels; ask: balls a turn, and an empty line for the viewer"""
    d = ImageDraw.Draw(im, 'RGBA'); d.text((540, 330), 'BALLS IN ONE TURN' if ask else 'RUN-OUTS IN 100 TURNS', font=font('display', 68), fill=CHALK, anchor='mm', stroke_width=6, stroke_fill=GROUND)
    for i, (n, outs, balls) in enumerate(LEVELS):
        y = (440 + 106 * i) if ask else 440 + 118 * i; u = 1 if ask else min(1, max(0, (s - 0.05 * i) / 0.35)); v = balls * 9 if ask else outs; top = i == 6; c = fill = COL['yellow'] if top else COL['sky']; fill = c if top else CHALK
        d.text((370, y), n, font=font('display', 54), fill=fill, anchor='rm'); d.rounded_rectangle((400, y - 32, 408 + 6.6 * v * u, y + 32), 8, fill=(*c, 255)); d.text((430 + 6.6 * v * u, y), str(balls) if ask else str(round(v * u)), font=font('display', 58), fill=fill, anchor='lm')
    if not ask and s > 0.75: d.text((424, 440 + 118 * 6), 'BEATS ME', font=font('display', 50), fill=GROUND, anchor='lm')
    if ask and s > 1.75: d.text((540, 1400), 'RUNOUT.WIN', font=font('display', 92), fill=CHALK, anchor='mm')
    if ask:
        y = 440 + 106 * 7 + 20; k = 1 + 0.12 * max(0, 1 - (s % 0.6) / 0.3); d.rounded_rectangle((64, y - 54, 1016, y + 54), 22, outline=COL['red'], width=7); d.text((370, y), 'YOU', font=font('display', 72), fill=CHALK, anchor='rm'); d.text((440, y), '?', font=font('display', round(88 * k)), fill=COL['red'], anchor='mm')


VIEW = [(0, 430, 699, 0.95)] * 2                                        # the whole table, under the counters, the same for every stroke


def stroke(k, dur, at, level, had, note=None, title=None, lead=0.06):
    """one stroke of a turn in dur s, from the hit to the pot (or past the pocket), seen from one place"""
    p = json.load(open(os.path.join(T4, k + '.paths.json'))); t = json.load(open(os.path.join(T4, k + '.json'))); hit = next(e['s'] for e in t['ev'] if e['t'] == 'strike') + 0.03; P = p['pots']
    b = P[0]['ball'] if P else p['first']; rows = p['paths'][str(b)]
    if P: end = P[0]['t']
    else: end = min((r for r in rows if r[0] > rows[1][0] + 0.1), key=lambda r: min((r[3] - x) ** 2 + (r[4] - y) ** 2 for x, y in HOLE))[0] + 0.5; end = min([end] + [e['s'] - hit - 0.3 for e in t['ev'] if e['t'] == 'ui' and e['s'] > hit])   # before the app's own message
    hold = 0.1 if P else 0.0
    T = [(0, hit - 0.02), (lead, hit), (dur - hold, hit + end + 0.1), (dur + 0.1, hit + end + 0.2)]; more = dict(level=level, had=had, at=dur - hold - 0.02 if P else 99, note=note, title=title) if P else dict(level=level, had=had, at=99, note=('', 'MISS'), note_at=dur * 0.7, col='red')
    return at, k, T, VIEW, dict(trails=[('0', 'white'), (str(b), f'b{b}' if b != 8 else 'white')], after=partial(hud, **more))


def turn(keys, line, t0, t1, level, note=None, had=0, share=None, title=None, note_from=0):
    """a turn's strokes, shared out over t0 to t1 s after the start of the line"""
    n = len(keys); share = share or [1] * n; out = {}; a = t0
    for i, (k, w) in enumerate(zip(keys, share)): d = (t1 - t0) * w / sum(share); out[k] = stroke(k, d, f'{line}+{a:.3f}' if a else line, level, had + i, note if i >= note_from else None, title); a += d
    return out


LINES = ['My pool game has seven AI levels.', 'I gave each one the same test.', 'One turn at the table.', 'Level one pots one ball,', 'then misses.', 'Level three, about three balls.', 'Level five, about five.', 'Then it changes.',
         'Level five runs out three times in ten.', 'Level seven runs out seven times in ten.', "That's the one that beats me.", "It's Runout.", 'Play it on iPhone.', 'How many do you run in one turn?']
M1 = '../maker-m1/takes/'; M = [f'm{i}' for i in range(1, 9)]
at = dict(zip(range(14), (0, 2.44, 4.48, 5.92, 8.37, 9.40, 11.72, 13.72, 15.24, 17.84, 20.56, 21.90, 22.84, 24.0)))   # when each line starts

def shots():
    S = {}
    S.update(turn(['n5', 'n6'], 'l0', 0, at[1] - at[0], 7, had=4, title='WHICH AI BEATS ME?')); S.update(turn(['n7', 'n8'], 'l1', 0, at[2] - at[1], 7, had=6, title='100 TABLES, ONE TURN EACH'))
    S.update(turn(['r1'], 'l2', 0, 3.3, 1)); S.update(turn(['r2'], 'l2', 3.3, at[5] - at[2], 1, had=1))
    S.update(turn(['h1', 'h2', 'h3', 'h4'], 'l5', 0, at[6] - at[5], 3, share=[1, 1, 1, 1.4])); S.update(turn([f'p{i}' for i in range(1, 7)], 'l6', 0, at[7] - at[6], 5, share=[1, 1, 1, 1, 1, 2.2]))
    S.update(turn([f'q{i}' for i in range(1, 9)], 'l7', 0, at[9] - at[7], 5, note=('RAN OUT', '29 of 100'), note_from=3)); S.update(turn(M, 'l9', 0, at[10] - at[9], 7, note=('RAN OUT', '72 of 100')))
    S['chart'] = ('l10', M1 + 'brk', [(0, 5.0), (1.8, 6.8)], [(0, 480, 800, 1.5)] * 2, dict(dim=0.18, after=chart))
    S['end'] = ('l11', M1 + 'brk', [(0, 1.0), (2.2, 3.1)], [(0, 480, 800, 1.5), (2.2, 480, 800, 1.6)], dict(trails=BALLS, dim=0.22, after=name))
    S['ask'] = ('l13', M1 + 'brk', [(0, 3.1), (4.2, 7.3)], [(0, 480, 800, 1.6), (4.1, 480, 800, 1.7)], dict(dim=0.18, after=partial(chart, ask=True)))
    return S


def reel():
    S = shots()
    return dict(stem='maker-m4', vo='seven', lines=LINES, hl=['seven', 'same', 'One', 'one', 'misses.', 'three', 'five.', 'changes.', 'beats', 'Runout.', 'iPhone.', 'you', 'turn?'], shots=S, brand=[], quiet=('chart', 'end', 'ask'), logo=25.8, tail=1.5,
                cover={'at': 21.4, 'text': '7 AI levels', 'y': 1330}, ig_caption="Seven AI levels, one test: 100 tables each, one turn at the table.\nLevel one pots about one ball. Level five runs out 29 times in 100. Level seven, 72.\nLevel seven is the one that beats me.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #ai\nHow many do you run in one turn?")


def join(argv):
    """a turn is one scene of the reel: its strokes are filmed one by one and joined, each cut to its own frames"""
    R = reel(); M_ = work(R); st = Story(spec(R), M_, M_); F = {d['id']: (d['f0'], d['f1']) for d in st.scenes}; todo = [k for k in R['shots'] if 'shots' in argv and (k in argv or argv[-1] == 'shots')]; os.makedirs(os.path.join(M_, 'shots'), exist_ok=True)
    with ProcessPoolExecutor(5) as ex: list(ex.map(film, [R] * len(todo), todo, [(F[k][1] - F[k][0] + 2) / FPS for k in todo]))
    sfx = [x for x in sounds(R, st) if x[1][:3] in ('log', 'poc') or any(F[k][0] / FPS <= x[0] < F[k][1] / FPS for k in ('r1', 'r2'))]   # at speed only the pots sound
    turns = {t: [k for k in R['shots'] if k[0] == t and k[1:].isdigit()] for t in 'nrhpqm'}
    for t, ks in turns.items():
        cut = ''.join(f'[{i}:v]trim=end_frame={F[k][1] - F[k][0]},setpts=PTS-STARTPTS[v{i}];' for i, k in enumerate(ks[:-1])) + f'[{len(ks) - 1}:v]null[v{len(ks) - 1}];' + ''.join(f'[v{i}]' for i in range(len(ks))) + f'concat=n={len(ks)}[o]'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *sum((['-i', os.path.join(M_, 'shots', k + '.mp4')] for k in ks), []), '-filter_complex', cut, '-map', '[o]', '-r', str(FPS), '-c:v', 'libx264', '-crf', '13', '-pix_fmt', 'yuv420p', os.path.join(M_, 'shots', f'turn-{t}.mp4')], check=True)
    R['shots'] = {**{f'turn-{t}': (R['shots'][ks[0]][0],) for t, ks in turns.items()}, **{k: R['shots'][k] for k in ('chart', 'end', 'ask')}}; s = spec(R); s['sfx'] = sfx
    with open(os.path.join(REPO, 'reels', 'specs', 'maker-m4', 'reel.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(s, f, indent=1, ensure_ascii=False); f.write('\n')
    print(len(s['scenes']), 'scenes', len(sfx), 'sounds')


if __name__ == '__main__': join(sys.argv)
