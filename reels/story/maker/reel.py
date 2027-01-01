"""Builds a maker reel from its data file (m1.py ...): films each shot (shots.py), writes reels/specs/<stem>/reel.json and puts the table sounds on the
frames that show them. A shot runs from its line to the next shot's; its times are s from its own start.
R = dict(stem, vo (in vo/, with <name>.json beside it), lines, hl, ig_caption, shots, ui, brand, quiet (shots without table sounds), logo (s of the sound logo), tail, question (the last line, on the kit's card), open and cover (as in the kit), tag (a chip in the corner of every table shot), cap_y ({shot: another height for its captions}), ask (the question under the closing name))
shots: id: (start, take, T, cam, more of shoot()). A take without a / is this reel's. after='name' in more: the closing name over the table.
ui: id: (start, screenshot in ui/, rows kept, [(s, x, y, zoom)], touch (x, y, s)) in px of a 1080-wide screen; bg=(take, s): the dimmed table behind them."""
import json, os, subprocess, sys, textwrap
import cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
from functools import partial
from PIL import Image, ImageDraw
from reels.kit.draw import font
from reels.kit.story import Story, YELLOW
from reels.kit.tokens import ASSETS, CHALK, FPS, GROUND
from reels.story.batch4.table_sfx import KIND, LAG
from reels.kit.take import Take, Reader
from .shots import APP, H, W, keyed, shoot, touch

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.join(HERE, '..', '..', '..')
CAP_Y = 1400
work = lambda R: os.path.join(REPO, 'reels', 'work', R['stem'])
take = lambda R, n: os.path.normpath(os.path.join(work(R), 'takes' if '/' not in n else '', n))


def name(im, s, ask=None):
    """the app's icon and name over the dimmed table, with the reel's question under them"""
    d = ImageDraw.Draw(im); ic = Image.open(os.path.join(ASSETS, 'icon-8.png')).convert('RGBA').resize((330, 330), Image.LANCZOS); m = Image.new('L', ic.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, 329, 329), 74, fill=255)
    im.paste(ic.convert('RGB'), (375, 420), m); d.text((540, 870), 'RUNOUT', font=font('display', 168), fill=CHALK, anchor='mm')
    if ask: rows = textwrap.wrap(ask, 18); d.text((540, 990 + 50 * len(rows)), '\n'.join(rows), font=font('display', 84), fill=YELLOW, anchor='mm', align='center', spacing=14)


def screen(R, out, dur, src, rows, cam, tap=None):
    im = cv2.cvtColor(cv2.imread(os.path.join(work(R), 'ui', src + '.png')), cv2.COLOR_BGR2RGB); k = im.shape[1] / 1080; y0, y1 = (round(v * k) for v in rows); back = np.full((H, W, 3), GROUND, np.uint8)
    if R.get('bg'):
        x, y, x1, y2 = APP; t = Take(take(R, R['bg'][0])); f = Reader(t).get(round(R['bg'][1] * FPS)); f = f[round(y * t.sc):round(y2 * t.sc), :round(x1 * t.sc)]; z = max(W / f.shape[1], H / f.shape[0])
        f = cv2.resize(f, None, fx=z, fy=z, interpolation=cv2.INTER_AREA)[:H, :W]; back = (f * 0.45 + np.array(GROUND) * 0.55).astype(np.uint8)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '13', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for i in range(round(dur * FPS)):
        cx, cy, z = keyed(cam, i / FPS); im2 = back.copy(); a, b = (round((v / k - cy) * z + H / 2 - 230) for v in (y0, y1)); a, b = max(0, a), min(H, b)
        im2[a:b] = cv2.warpAffine(im, np.float32([[z / k, 0, W / 2 - cx * z], [0, z / k, H / 2 - 230 - cy * z]]), (W, H), flags=cv2.INTER_AREA, borderValue=GROUND)[a:b]
        if tap: im2 = touch(im2, ((tap[0] - cx) * z + W / 2, (tap[1] - cy) * z + H / 2 - 230), i / FPS - tap[2])
        enc.stdin.write(im2.tobytes())
    enc.stdin.close(); assert enc.wait() == 0


def spec(R):
    s = dict(kit=1, stem=R['stem'], template='story', maker=True, notes=f"Written by reels/story/maker/{R['stem'][-2:]}.py. Brief: reels/story/maker/BRIEF.md.", lines=R['lines'], vo=f"vo/{R['vo']}.mp3", words=f"vo/{R['vo']}.json", hl=R['hl'], tail=R.get('tail', 1.55),
             music={'file': 'C:/Users/caoda/Downloads/runout-music_quiz-tick_4.mp3', 'in': 4.804}, brand=R['brand'], sfx=[], ig_caption=R['ig_caption'], scenes=[])
    s['scenes'] = [dict(id=i, at=v[0], src=f'shots/{i}.mp4', **{'in': 0}, zoom=1, focus=[0.5, 0.5], move='still', cap_y=R.get('cap_y', {}).get(i, CAP_Y), hud=False, game=i) for i, v in {**R['shots'], **R.get('ui', {})}.items()]
    if R.get('question'): s['question'] = R['question']
    s.update({k: R[k] for k in ('open', 'cover') if k in R})
    st = Story(s, work(R), work(R)); s['scenes'].sort(key=lambda d: st.t(d['at'])); return s


def film(R, i, dur):
    out = os.path.join(work(R), 'shots', i + '.mp4')
    if i in R.get('ui', {}): screen(R, out, dur, *R['ui'][i][1:])
    else:
        _, n, T, cam, more = R['shots'][i]; more = dict(more)
        if 'ghosts' in more: more['ghosts'] = [(take(R, g), *x) for g, *x in more['ghosts']]
        if more.get('twin'): more['twin'] = (take(R, more['twin'][0]), more['twin'][1])
        if more.get('after') == 'name': more['after'] = partial(name, ask=R.get('ask'))   # or a function of its own: after(image, s)
        shoot(out, dur, take(R, n), T, cam, tag=R.get('tag'), **more)
    return i


def sounds(R, st):
    out = ([[round(R['logo'], 3), 'logo', -2]] if R.get('logo') else []) + R.get('sfx', [])   # sfx: by hand, for a slow take: its picture trails its sound stamps by more than LAG
    for d in st.scenes:
        if d['id'] not in R['shots'] or d['id'] in R['quiet']: continue
        _, n, T, *_ = R['shots'][d['id']]; ev = [e for e in json.load(open(take(R, n) + '.json'))['ev'] if e['t'] == 'snd' and e['k'] in KIND]
        for (a, x), (b, y) in zip(T, T[1:]):
            for e in ev:
                f = e['frame'] / FPS + LAG
                if b > a and x <= f < y:
                    t = d['f0'] / FPS + a + (f - x) * (b - a) / (y - x)
                    if t < d['f1'] / FPS - 0.05: k, g = KIND[e['k']]; out.append([round(t, 3), f'{k}-{e["take"] or 1}', g])
    return sorted(out)


def main(R):
    """python -m reels.story.maker.<m1 ...> [shots [name ...]]"""
    M = work(R); s = spec(R); st = Story(s, M, M); s['sfx'] = sounds(R, st); os.makedirs(os.path.join(M, 'shots'), exist_ok=True)
    if 'shots' in sys.argv:
        todo = [d for d in st.scenes if d['id'] in sys.argv[2:] or not sys.argv[2:]]
        with ProcessPoolExecutor(5) as ex: print(*ex.map(film, [R] * len(todo), [d['id'] for d in todo], [(d['f1'] - d['f0'] + 2) / FPS for d in todo]))
    out = os.path.join(REPO, 'reels', 'specs', R['stem'], 'reel.json')
    with open(out, 'w', encoding='utf8', newline='\n') as f: json.dump(s, f, indent=1, ensure_ascii=False); f.write('\n')
    print(len(s['scenes']), 'shots', len(s['sfx']), 'sounds')
