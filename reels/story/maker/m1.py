"""Maker reel 1, the tour: films each shot (shots.py), writes reels/specs/maker-m1/reel.json and puts the table sounds on the frames that show them.
A shot runs from its line to the next shot's; its times are s from its own start. python -m reels.story.maker.m1 [shots [name ...]]"""
import json, os, subprocess, sys
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw
from reels.kit.draw import font
from reels.kit.story import Story
from reels.kit.tokens import ASSETS, CHALK, FPS, GROUND
from reels.story.batch4.table_sfx import KIND, LAG
from .shots import H, W, keyed, shoot

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..', '..'); M = os.path.join(REPO, 'reels', 'work', 'maker-m1'); SPEC = os.path.join(REPO, 'reels', 'specs', 'maker-m1', 'reel.json')
P = lambda n: os.path.normpath(os.path.join(M, 'takes' if '/' not in n else '', n))
LINES = ["I'm building a pool game for your phone.", 'One rule.', 'It has to play like a real table.', 'So every ball runs on real physics.', 'Draw.', 'Follow.', 'Side spin off the rail.', 'Swerve.', 'Massé.',
         'Jump shots too.', 'The ball really leaves the table.', 'Spin throws the object ball', 'and it carries into the bank.', 'Hit it soft and it drops.', 'Too hard and it rattles.', 'Eight ball', 'and nine ball.', 'Real rules.',
         'You call your pocket.', 'The AI goes from a beginner', 'to one that runs the table on you.', "There's a career,", 'a daily table', 'and online matches.', "It's called Runout.", 'Try it on iPhone today.', 'Link in bio.']
HL = ['phone.', 'real', 'physics.', 'Draw.', 'Follow.', 'Side', 'Swerve.', 'Massé.', 'Jump', 'leaves', 'throws', 'bank.', 'drops.', 'rattles.', 'Eight', 'nine', 'rules.', 'pocket.', 'beginner', 'runs', 'career,', 'daily', 'online', 'Runout.', 'iPhone']
# (id, start, source, the take's moment s, the spoken time it lands on, rate, zoom, the take px at the middle of the frame)
B4 = '../quiz-eight-game/takes/'
CAP_Y = 1400
BALLS = [(str(b), f'b{b}') for b in range(1, 16)]
# id: (start, take, T, cam, more of shoot())
S = {
    'brk': ('l0', 'brk', [(0, 0.5), (3.2, 3.7)], [(0, 470, 640, 1.9), (0.25, 470, 640, 1.9), (1.2, 480, 800, 1.32), (3.2, 480, 800, 1.42)], {}),
    'four': ('l2', 'brk', [(0, 1.7), (1.9, 3.6)], {'ball': '4', 'z': [(0, 1.7), (1.5, 2.3)], 'box': (300, 500, 600, 940)}, {}),
    'paths': ('l3', 'brk', [(0, 0.72), (2.45, 3.17)], [(0, 480, 800, 1.32), (2.45, 480, 800, 1.42)], dict(trails=[('0', 'white')] + BALLS)),
    'draw': ('l4', 'draw', [(0, 0.86), (1, 2.76)], {'ball': '0', 'z': 2.1, 'box': (290, 560, 640, 1200), 'lag': 0.3}, dict(trails=[('0', 'yellow')])),
    'follow': ('l5', 'follow', [(0, 1.18), (1, 2.3)], {'ball': '0', 'z': 2.1, 'box': (290, 560, 640, 1200)}, dict(trails=[('0', 'yellow')])),
    'side': ('l6', 'side', [(0, 0.85), (1, 2.3)], [(0, 290, 1010, 2.0), (1, 330, 1000, 1.9)], dict(trails=[('0', 'yellow')], ghosts=[(P('side0'), '0', 'white', 2)], labels=[('NO SPIN', (0.72, 0.55), 'white', 0, 52), ('SIDE SPIN', (1.1, 0.72), 'yellow', 0.3, 52)])),
    'swerve': ('l7', 'swerve', [(0, 0.84), (1, 1.58)], [(0, 460, 960, 2.0), (1, 450, 900, 2.0)], dict(trails=[('0', 'yellow')], dashes=[((0.5, 0.45), (1.65, 0.62), 'white')])),
    'masse': ('l8', 'masse', [(0, 0.88), (1, 2.1)], [(0, 500, 760, 2.05), (1, 520, 660, 2.05)], dict(trails=[('0', 'yellow')], dashes=[((0.9689, 0.7857), (2.0007, 0.1555), 'white')])),
    'jump': ('l9', 'jump', [(0, 0.5), (0.4, 0.83), (1, 1.5)], [(0, 480, 780, 2.1), (1, 420, 700, 2.1)], {}),
    'slow': ('l10', 'slow', [(0, 0.44), (2.12, 2.4)], [(0, 560, 880, 3.4), (0.4, 545, 850, 3.4), (2.12, 450, 740, 3.4)], {}),
    'throw': ('l11', 'throw', [(0, 0.55), (3.3, 3.85)], {'ball': '1', 'z': [(0, 2.0), (2, 1.7)], 'box': (330, 600, 560, 900), 'lag': 0.2}, dict(trails=[('1', 'yellow')], ghosts=[(P('throw0'), '1', 'white', 2)], labels=[('NO SPIN', (1.62, 0.5), 'white', 0, 52), ('LEFT SPIN', (1.02, 0.5), 'yellow', 0.7, 52)])),
    'soft': ('l13', 'soft', [(0, 0.5), (1.8, 2.8)], [(0, 252, 440, 2.6)] * 2, dict(trails=[('8', 'blue')], labels=[('SOFT', (640, 1000), 'blue', 0, 90, 1)])),
    'hard': ('l14', 'hard', [(0, 0.35), (2, 2.35)], [(0, 252, 440, 2.6)] * 2, dict(trails=[('8', 'red')], labels=[('HARD', (640, 1000), 'red', 0, 90, 1)])),
    'eight': ('l15', '../quiz-eight-game/takes/A', [(0, 11.0), (0.6, 11.72)], [(0, 640, 1010, 2.3), (0.6, 660, 990, 2.4)], {}),
    'nine': ('l16', 'nine', [(0, 0.52), (0.9, 1.42)], [(0, 460, 640, 1.9), (0.2, 460, 640, 1.9), (0.9, 470, 760, 1.45)], {}),
    'rules': ('l17', 'ai/legend1', [(0, 16.35), (1, 17.35)], [(0, 430, 660, 1.4), (1, 430, 640, 1.5)], {}),
    'call': ('l18', 'call', [(0, 0.63), (1.25, 2.76)], [(0, 350, 600, 2.0), (1.2, 290, 500, 2.4)], {}),
    'rookie': ('l19', 'ai/rn4', [(0, 1.95), (1.6, 4.2)], [(0, 610, 560, 2.0), (1.55, 640, 500, 2.1)], dict(labels=[('ROOKIE', (380, 500), 'white', 0, 90, 1), ('MISS', (380, 640), 'red', 0.8, 110, 1)])),
    'legend': ('l20', 'ai/lm1', [(0, 1.8), (0.36, 3.1), (0.36, 7.3), (0.95, 9.5), (0.95, 13.95), (1.8, 17.15), (1.8, 21.02), (2.13, 22.25), (2.4, 22.3)], [(0, 440, 820, 1.32)] * 2, dict(labels=[('LEGEND', (440, 520), 'yellow', 0, 90, 1)])),
    'last': ('l24', '../story-one-shot-year/takes/F', [(0, 15.82), (1.2, 17.02)], [(0, 640, 400, 2.4)] * 2, {}),
    'end': ('l25', 'brk', [(0, 1.0), (3.7, 4.7)], [(0, 480, 800, 1.5), (3.7, 480, 800, 1.7)], dict(trails=BALLS, dim=0.22, after='name'))}
# app screens: (start, screenshot, rows kept, [(s, x, y, zoom)]) in px of a 1080-wide screen
UI = {'career': ('l21', 'map', (0, 1000), [(0, 540, 640, 1.0), (1.1, 540, 600, 1.12)]), 'daily': ('l22', 'daily', (690, 1870), [(0, 540, 1440, 1.0), (0.9, 540, 1400, 1.06)]), 'online': ('l23', 'home', (1130, 1720), [(0, 540, 1560, 1.0), (0.35, 540, 1560, 1.0), (0.9, 800, 1440, 1.9), (1.4, 800, 1440, 2.0)])}


def name(im, s, link):
    """the app's icon and name over the dimmed table; the link line takes over where the caption was"""
    d = ImageDraw.Draw(im); ic = Image.open(os.path.join(ASSETS, 'icon-8.png')).convert('RGBA').resize((330, 330), Image.LANCZOS); m = Image.new('L', ic.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 329, 329), 74, fill=255)
    im.paste(ic.convert('RGB'), (375, 420), m); d.text((540, 870), 'RUNOUT', font=font('display', 168), fill=CHALK, anchor='mm')
    if s >= link: d.text((540, CAP_Y), 'LINK IN BIO.', font=font('display', 92), fill=CHALK, stroke_width=10, stroke_fill=GROUND, anchor='mm')


def screen(out, dur, src, rows, cam):
    import cv2
    im = cv2.cvtColor(cv2.imread(os.path.join(M, 'ui', src + '.png')), cv2.COLOR_BGR2RGB); k = im.shape[1] / 1080; im[:round(rows[0] * k)] = GROUND; im[round(rows[1] * k):] = GROUND
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '13', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for i in range(round(dur * FPS)):
        cx, cy, z = keyed(cam, i / FPS); enc.stdin.write(cv2.warpAffine(im, np.float32([[z / k, 0, W / 2 - cx * z], [0, z / k, H / 2 - 160 - cy * z]]), (W, H), flags=cv2.INTER_AREA, borderValue=GROUND).tobytes())
    enc.stdin.close(); assert enc.wait() == 0


def spec():
    s = dict(kit=1, stem='maker-m1', template='story', maker=True, notes='Written by reels/story/maker/m1.py. Brief: reels/story/maker/BRIEF.md. The takes: m1_takes.py.', lines=LINES, vo='vo/m1-take-2-ending-3.mp3', words='vo/words.json', hl=HL, tail=1.55,
             music={'file': 'C:/Users/caoda/Downloads/runout-music_quiz-tick_4.mp3', 'in': 4.804}, brand=[['l2+0.1', 'l3-0.1'], ['l24.w2', 'l25']], sfx=[],
             ig_caption='I\'m building a pool game that plays like a real table.\nDraw, follow, side spin, swerve, massé, jump shots.\nEight-ball and nine-ball, a career, a daily table, online matches.\nTry it on iPhone today. Link in bio.\n#pool #billiards #8ball #9ball #indiedev\nWhat should I add next?', scenes=[])
    s['scenes'] = [dict(id=i, at=v[0], src=f'shots/{i}.mp4', **{'in': 0}, zoom=1, focus=[0.5, 0.5], move='still', cap_y=CAP_Y, hud=False, game=i) for i, v in {**S, **UI}.items()]
    st = Story(s, M, M); s['scenes'].sort(key=lambda d: st.t(d['at'])); return s


def film(i, dur, link):
    out = os.path.join(M, 'shots', i + '.mp4')
    if i in UI: screen(out, dur, *UI[i][1:])
    else:
        _, take, T, cam, more = S[i]; more = dict(more)
        if more.get('after'): more['after'] = lambda im, t: name(im, t, link)
        shoot(out, dur, P(take), T, cam, **more)
    return i


def sounds(st):
    out = [[round(st.t('l26.end') + 0.35, 3), 'logo', -2]]
    for d in st.scenes:
        if d['id'] not in S or d['id'] in ('paths', 'end', 'slow'): continue      # paths, end: the break again, quiet
        T = S[d['id']][2]; ev = [e for e in json.load(open(P(S[d['id']][1]) + '.json'))['ev'] if e['t'] == 'snd' and e['k'] in KIND]
        for (a, x), (b, y) in zip(T, T[1:]):
            for e in ev:
                f = e['frame'] / FPS + LAG
                if b > a and x <= f < y:
                    t = d['f0'] / FPS + a + (f - x) * (b - a) / (y - x)
                    if t < d['f1'] / FPS - 0.05: k, g = KIND[e['k']]; out.append([round(t, 3), f'{k}-{e["take"] or 1}', g])
    return sorted(out)


if __name__ == '__main__':
    s = spec(); st = Story(s, M, M); s['sfx'] = sounds(st); os.makedirs(os.path.join(M, 'shots'), exist_ok=True)
    if 'shots' in sys.argv:
        todo = [d for d in st.scenes if d['id'] in sys.argv[2:] or not sys.argv[2:]]; link = st.caps[-1][1] - st.t('l25')
        with ProcessPoolExecutor(5) as ex: print(*ex.map(film, [d['id'] for d in todo], [(d['f1'] - d['f0'] + 2) / FPS for d in todo], [link] * len(todo)))
    with open(SPEC, 'w', encoding='utf8', newline='\n') as f: json.dump(s, f, indent=1, ensure_ascii=False); f.write('\n')
    print(len(s['scenes']), 'shots', len(s['sfx']), 'sounds')
