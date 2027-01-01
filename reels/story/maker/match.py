"""Maker reel 4, version 3: the match, Claude against Master, race to 3, played and filmed by match.mjs in one unbroken take (reels/work/maker-m4/match/one).
Everything on screen is that film, in its own order; the pots, misses and shots are counted from its log. python -m reels.story.maker.match [shots [name ...]]"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from PIL import Image, ImageDraw
from reels.kit.draw import font
from reels.kit.story import Story
from reels.kit.tokens import CHALK, FPS, GROUND
from reels.story.batch4.table_sfx import KIND
from .reel import REPO, name, spec, work
from .shots import H, W, line, touch
from .trail import COL

GAME = os.path.join(REPO, 'reels', 'work', 'maker-m4', 'match', 'one'); FILM = os.path.join(REPO, 'reels', 'work', 'maker-match', 'takes', 'match.mp4')
LOG = [json.loads(x) for x in open(os.path.join(GAME, 'events.jsonl'), encoding='utf8')]
POS = {e['n']: {q[0]: q[1:] for q in e['pos']} for e in LOG if e['t'] == 'f'}
SEEN = lambda f: POS[max(0, f - 3)]                                       # the film shows the balls three frames after the log has them (measured on the white)
HITS = [(e['n'], e['who']) for e in LOG if e['t'] == 'strike']; POTS = [(e['n'], e['a']) for e in LOG if e['t'] == 'pocket']
STROKES = [(n, who, [p for p in POTS if n < p[0] < m]) for (n, who), (m, _) in zip(HITS, HITS[1:] + [(10 ** 9, 0)])]        # (frame, 0 Claude or 1 Master, its pots)
MASTER = [s for s in STROKES if s[1]]; CLAUDE = [s for s in STROKES if not s[1]]
assert len(CLAUDE) == 2 and not any(p for *_, p in CLAUDE) and all(len(p) == 1 for *_, p in MASTER), 'the words say: two shots, nothing down, and Master never misses'
px = lambda q: (780 - 601.03 * q[1], 1596 - 601.03 * q[0])                # film px of table metres
Z, CX, CY = 0.86, 430, 615.4; scr = lambda p: ((p[0] - CX) * Z + 540, (p[1] - CY) * Z + 960); TOP = 562   # captions stand between the match bar and the table: never on a ball


HINT = (170, 172, 718, 318)                                                 # the app's "Ball in hand" hint, film px: it stays up while a break rolls


def grab(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{max(0, f / FPS - 0.001):.4f}', '-i', FILM, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout, np.uint8).reshape(H, W, 3)


def unhint(films, late):
    """the film's frames of a break with the hint taken off: the same cloth from a frame without it, and the balls that roll under it, from the log, as they look a moment before or after. late: a frame when it is gone"""
    plate = grab(1850).copy(); plate[:250] = grab(1900)[:250]; films = {**films, late: grab(late)}   # no ball stands there in these two
    x0, y0, x1, y1 = HINT; near = lambda q, d: x0 - d < q[0] < x1 + d and y0 - d < q[1] < y1 + d; out = {}
    for f, im in films.items():
        if f == late: continue
        im = im.copy(); im[y0:y1, x0:x1] = plate[y0:y1, x0:x1]
        for b, q in SEEN(f).items():
            x, y = px(q)
            if not near((x, y), 18): continue
            ok = lambda g: g in films and b in SEEN(g) and (g == late or not near(px(SEEN(g)[b]), 24)) and all(c == b or np.hypot(*np.subtract(px(SEEN(g)[c]), px(SEEN(g)[b]))) > 44 for c in SEEN(g))
            g = min((g for g in films if ok(g)), key=lambda g: abs(g - f), default=None); assert g is not None, (f, b)
            u, v = px(SEEN(g)[b]); S_ = 26; A = np.float32([[1, 0, S_ - u], [0, 1, S_ - v]]); ball = cv2.warpAffine(films[g], A, (2 * S_, 2 * S_)); m = np.zeros((2 * S_, 2 * S_), np.uint8); [cv2.circle(m, c, 17, 255, -1, cv2.LINE_AA) for c in ((S_ + 6, S_ + 7), (S_, S_))]
            a, c = round(x) - S_, round(y) - S_; m = m[..., None] / 255.0; im[c:c + 2 * S_, a:a + 2 * S_] = (ball * m + im[c:c + 2 * S_, a:a + 2 * S_] * (1 - m)).astype(np.uint8)
        out[f] = im
    return out


def bar(im, film, f, potted):
    """the app's own match bar over the table, and above it who is who"""
    b = film[8:148, 212:1062]; w = 860; b = cv2.resize(b, (w, round(b.shape[0] * w / b.shape[1])), interpolation=cv2.INTER_AREA); im[292:292 + len(b), 110:110 + w] = b
    pi = Image.fromarray(im); d = ImageDraw.Draw(pi); fn = font('display', 40)
    d.text((112, 268), 'CLAUDE (plays as You)', font=fn, fill=COL['sky'], anchor='lm'); d.text((968, 268), f'MY AI: {potted} IN A ROW' if potted else 'MY AI, LEVEL 7 of 7', font=fn, fill=COL['yellow'], anchor='rm'); return np.array(pi)


def table(film, f, hit=None, ball=None, potted=0, title=None):
    im = cv2.warpAffine(film, np.float32([[Z, 0, 540 - CX * Z], [0, Z, 960 - CY * Z]]), (W, H), flags=cv2.INTER_AREA, borderValue=GROUND); im[:TOP] = GROUND; im[:, round(scr((864, 0))[0]):] = GROUND; clean = im
    if hit and not (hit == BREAK and f > 2350):                              # a break's paths go while it rolls out; the paths of the white and of the ball that drops, under the balls
        rows = [SEEN(k) for k in range(hit + 3, f + 1)]
        for b, c in ((0, 'white'), (ball, f'b{ball}' if ball != 8 else 'white')): im = line(im, [scr(px(r[b])) for r in rows if b in r], COL[c], 7)
        m = np.zeros((H, W), np.uint8)
        for q in SEEN(f).values(): cv2.circle(m, tuple(int(v * 16) for v in scr(px(q))), int(17.2 * Z * 1.08 * 16), 255, -1, cv2.LINE_AA, 4)
        m = m[..., None] / 255.0; im = (clean * m + im * (1 - m)).astype(np.uint8)
    if not title: return bar(im, film, f, potted)
    pi = Image.fromarray(im); d = ImageDraw.Draw(pi); fn = font('display', 100); fn = font('display', int(100 * min(1, 960 / fn.getlength(title)))); d.text((540, 350), title, font=fn, fill=COL['yellow'], anchor='mm'); return np.array(pi)


BREAK = next(n for n, who, _ in STROKES if who and n > 2195)              # Master's break, rack 2 (racks 1 and 3 are Claude's)


def run(strokes, dur, first):
    """[(s, stroke, balls potted before it)]: a rack's strokes share dur, a longer roll gets a little more of it, and Master's break gets time to be seen"""
    w = np.array([(p[0][0] - n) ** 0.4 * (4.2 if n == BREAK else 1) for n, _, p in strokes]); t = np.r_[0, np.cumsum(w / w.sum() * dur)]; return [(t[i], t[i + 1], s, first + i) for i, s in enumerate(strokes)]


def shot_at(part, s):
    a, b, (n, _, p), had = next((x for x in part if s < x[1] - 1e-6), part[-1]); end = 2496 if n == BREAK else p[0][0] + 7; hold = 0.3 if n == part[-1][2][0] else 0.07   # the 8 is seen to drop
    f = round(n + 2 + (end - n - 2) * min(1, (s - a) / max(0.05, b - a - hold)) ** (1.7 if n == BREAK else 1)); return f, n, p[0][1], had + (f >= p[0][0] + 3)


def phone(film):
    """the whole phone screen under who is who: the player's hands are the point here"""
    im = np.full((H, W, 3), GROUND, np.uint8); k = 0.86; q = cv2.resize(film, (round(W * k), round(H * k)), interpolation=cv2.INTER_AREA)[:H - 296]; im[296:296 + len(q), 75:75 + q.shape[1]] = q
    pi = Image.fromarray(im); ImageDraw.Draw(pi).text((258, 272), 'CLAUDE (plays as You)', font=font('display', 40), fill=COL['sky'], anchor='lm'); return np.array(pi)


RACKS = [[s for s in MASTER if a < s[0] < b] for a, b in ((0, 2123), (2195, 4333), (4442, 6722))]
HAD = [0, len(RACKS[0]), len(RACKS[0]) + len(RACKS[1])]


def card(film, s, last=False):
    """the app's own result card; after the last rack the match in numbers under it"""
    im = film.copy(); im[1075 if last else 1210:] = GROUND
    pi = Image.fromarray(im); d = ImageDraw.Draw(pi)
    if not last: d.text((96, 1262), 'You = CLAUDE', font=font('display', 50), fill=COL['sky'], anchor='lm'); return np.array(pi)
    for t0, y, x, c in ((0.25, 1150, f'MASTER: {len(POTS)} potted, 0 missed', 'yellow'), (0.7, 1230, 'CLAUDE: 2 shots, both breaks', 'sky')):
        if s >= t0: d.text((96, y), x, font=font('display', 62), fill=COL[c], anchor='lm')
    return np.array(pi)


def setup(s):
    """the app's own match setup, as it stood when the match began, with the race and the opponent ringed"""
    im = np.full((H, W, 3), GROUND, np.uint8); im[290:1190] = cv2.cvtColor(cv2.imread(os.path.join(GAME, 'setup.png')), cv2.COLOR_BGR2RGB)[140:1040]
    for t0, (x0, y0, x1, y1) in ((0.1, (384, 424, 516, 556)), (0.55, (903, 625, 1044, 775))):
        if s >= t0: k = round(26 * max(0, 1 - (s - t0) / 0.15)); cv2.rectangle(im, (x0 - k, y0 - k), (x1 + k, y1 + k), COL['yellow'], 9, cv2.LINE_AA)
    return im


def ask(im, s):
    """the seven levels with Master lit, Claude's score against it, and an empty line for the viewer"""
    d = ImageDraw.Draw(im); q = s > 1.0; d.text((540, 330), 'COULD YOU DO BETTER?' if q else 'RACE TO 3 AGAINST LEVEL 7', font=font('display', 80 if q else 66), fill=COL['yellow'] if q else CHALK, anchor='mm')   # the question is the last thing read
    for i, n in enumerate(('MASTER', 'LEGEND', 'PRO', 'SHARK', 'HUSTLER', 'REGULAR', 'ROOKIE')):
        y = 440 + 74 * i; on = i == 0; d.rounded_rectangle((300 - 14 * (6 - i), y - 31, 780 + 14 * (6 - i), y + 31), 14, fill=COL['yellow'] if on else (30, 54, 50)); d.text((540, y), f'{7 - i}  {n}', font=font('display', 46), fill=GROUND if on else CHALK, anchor='mm')
    for y, a, b, c in ((1040, 'CLAUDE', '0', 'sky'), (1180, 'YOUR TURN', '?', 'red')):
        k = 1 + (0.14 * max(0, 1 - (s % 0.6) / 0.3) if b == '?' else 0); d.rounded_rectangle((110, y - 58, 970, y + 58), 22, outline=COL[c], width=7); d.text((160, y), a, font=font('display', 78), fill=CHALK, anchor='lm'); d.text((900, y), b, font=font('display', round(96 * k)), fill=COL[c], anchor='mm')


LINES = ['I built the AI in my pool game.', 'Then I made another AI play it.', 'Race to three.', 'Claude breaks.', 'Nothing drops.', 'So Master clears the table.', 'One nothing.', "Next rack, Claude doesn't get a single shot.", 'Two nothing.',
         'It sees the screen, and uses the same controls you do.', 'It breaks again.', 'Nothing.', 'And Master never misses.', 'Three nothing.', 'It beats me too.', "It's Runout.", 'Play it on iPhone.', 'Could you do better?']
S = {'break': ('l0',), 'setup': ('l2',), 'claude': ('l3',), 'run1': ('l5',), 'card1': ('l6',), 'run2': ('l7',), 'card2': ('l8',), 'hands': ('l9',), 'dry': ('l10',), 'run3': ('l12',), 'card3': ('l13',), 'end': ('l15',), 'ask': ('l17',)}
R = dict(stem='maker-match', vo='match', lines=LINES, hl=['AI', 'another', 'three.', 'Claude', 'Nothing', 'clears', 'One', 'single', 'Two', 'same', 'again.', 'never', 'Three', 'beats', 'Runout.', 'iPhone.', 'you'], shots=S, brand=[], quiet=(), tail=1.5, cap_y={**{i: 486 for i in ('break', 'claude', 'run1', 'run2', 'run3', 'dry')}, 'hands': 1120},
         cover={'at': 0.9, 'text': 'Claude / vs my AI', 'y': 1180},
         ig_caption="I built the AI in my pool game. Then I made another AI play it.\nRace to three. Claude got two shots, both breaks. My AI potted 25 balls and never missed.\nPlay it on iPhone. Link in bio.\n#pool #billiards #8ball #ai\nCould you do better?")
TOUCH = [(4502, 148, 420), (4544, 148, 195.5)]                             # the match's own touches in rack 3 (css px, from its log): the drag of the cue ball, then the tap that aims


def frame_of(i, dur, s, t1):
    """the film's frame at s of a scene, and what to draw with it"""
    if i == 'break': return round(196 + FPS * (min(s, 0.7) + 0.72 * max(0, s - 0.7))), dict(title='CAN CLAUDE BEAT MY AI?' if s < t1 else None)
    if i[:3] == 'run': k = int(i[3]) - 1; f, n, b, had = shot_at(run(RACKS[k], dur, HAD[k]), s); return f, dict(hit=n, ball=b, potted=had)
    if i[:4] == 'card': return {1: 2085, 2: 4333, 3: 6730}[int(i[4])] + round(min(1.0, s) * FPS), {}
    if i == 'claude': return round(304 + (424 - 304) * min(1, s / (dur - 0.4))), {}   # the same break rolls on, and lies still on 'Nothing drops'
    if i == 'hands': return min(4590, round(4594 - (dur - s) * FPS * (4594 - 4470) / (dur * FPS))), {}
    if i == 'dry': return round(4594 + (4850 - 4594) * min(1, s / (dur - 0.1)) ** 1.25), {}   # rolls out: run3 starts from this layout
    return round(6100 + s * FPS), {}


def film(i, dur, t1):
    out = os.path.join(work(R), 'shots', i + '.mp4'); N = round(dur * FPS); need = [frame_of(i, dur, k / FPS, t1) for k in range(N)]; want = sorted({f for f, _ in need}); lo = want[0]
    raw = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{max(0, lo / FPS - 0.001):.4f}', '-i', FILM, '-vf', "select='" + '+'.join('(' + '+'.join(f'eq(n,{f - lo})' for f in want[k:k + 40]) + ')' for k in range(0, len(want), 40)) + "'", '-fps_mode', 'passthrough', '-frames:v', str(len(want)), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE, bufsize=10 ** 8)
    keep = {}
    for f in want: b = raw.stdout.read(W * H * 3); assert len(b) == W * H * 3, (i, f); keep[f] = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    raw.wait()
    if i in ('break', 'claude', 'dry'):
        keep = unhint(keep, 4900 if i == 'dry' else 450)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    for k, (f, o) in enumerate(need):
        s = k / FPS; im = keep[f]
        if i in ('break', 'claude', 'dry') or i[:3] == 'run': im = table(im, f, **o)
        elif i == 'setup': im = setup(s)
        elif i[:4] == 'card': im = card(im, s, i == 'card3')
        elif i == 'hands':                                                 # the whole phone screen: the drag, the tap, the pull, each under its own finger
            x, y = None, None; lead = 0
            if 4502 <= f <= 4538: u = (f - 4503) / 18; u = min(1, max(0, u)); u = u * u * (3 - 2 * u); im = touch(im, ((148 + 60 * u) * 3, (420 + u) * 3), -0.02 if f < 4534 else (f - 4534) / FPS)
            elif 4540 <= f <= 4556: im = touch(im, (148 * 3, 195.5 * 3), (f - 4546) / FPS)
            elif f >= 4561: u = min(1, (f - 4562) / 21); u = u * u * (3 - 2 * u); im = touch(im, (972, (90 + 410 * u) * 3), -0.02)
        elif i in ('end', 'ask'):
            im = (cv2.warpAffine(im, np.float32([[1.5, 0, -200], [0, 1.5, -400]]), (W, H)) * 0.2 + np.array(GROUND) * 0.8).astype(np.uint8); pi = Image.fromarray(im); (name if i == 'end' else ask)(pi, s); im = np.array(pi)
        if i == 'hands': im = phone(im)
        enc.stdin.write(im.tobytes())
    enc.stdin.close(); assert enc.wait() == 0; return i


def sounds(st, durs, t1):
    out = [[round(st.t('l17') + 0.35, 3), 'logo', -2]]
    for d in st.scenes:
        i, a = d['id'], d['f0'] / FPS
        if i[:3] == 'run': k = int(i[3]) - 1; out += [[round(a + next(x / FPS for x in range(10 ** 4) if shot_at(run(RACKS[k], durs[i], HAD[k]), x / FPS)[3] > had), 3), f'pocket-{1 + j % 4}', -5] for j, (_, _, _, had) in enumerate(run(RACKS[k], durs[i], HAD[k]))]
        if i in ('break', 'claude', 'dry'):
            seen = [frame_of(i, durs[i], k / FPS, t1)[0] for k in range(d['f1'] - d['f0'] - 1)]; last = -9
            for e in LOG:
                if e['t'] == 'snd' and e['k'] in KIND and seen[0] <= e['n'] + 3 <= seen[-1]:
                    k = next(k for k, f in enumerate(seen) if f >= e['n'] + 3)
                    if k - last >= 2: q, g = KIND[e['k']]; out.append([round(a + k / FPS, 3), f'{q}-{e["take"] or 1}', g]); last = k   # sped up, clicks pile up: one in two frames is enough
    return sorted(out)


if __name__ == '__main__':
    s = spec(R); st = Story(s, work(R), work(R)); durs = {d['id']: (d['f1'] - d['f0']) / FPS for d in st.scenes}; t1 = st.t('l1')
    if 'shots' in sys.argv:
        todo = [i for i in durs if i in sys.argv[2:] or not sys.argv[2:]]
        with ProcessPoolExecutor(4) as ex: print(*ex.map(film, todo, [durs[i] + 2 / FPS for i in todo], [t1] * len(todo)))
    s['sfx'] = sounds(st, {i: v + 2 / FPS for i, v in durs.items()}, t1); os.makedirs(os.path.join(REPO, 'reels', 'specs', R['stem']), exist_ok=True)
    with open(os.path.join(REPO, 'reels', 'specs', R['stem'], 'reel.json'), 'w', encoding='utf8', newline='\n') as f: json.dump(s, f, indent=1, ensure_ascii=False); f.write('\n')
    print({i: round(v, 2) for i, v in durs.items()}, len(s['sfx']), 'sounds')
