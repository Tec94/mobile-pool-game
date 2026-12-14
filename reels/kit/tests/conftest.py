"""Fake takes for the kit tests: a sidecar, an engine paths file and (on request) a felt-colour mp4 with the balls, an aim
line that sweeps before the strike and a HUD strip; plus a 3-shot chained synthetic reel with a click-track bed."""
import json, math, os, subprocess, wave
import numpy as np
import pytest

NOTE = 'output px of table metres (x,y): px = 1169.8 - 901.55*y, py = 2393.4 - 901.55*x'   # hires take, view.sc 1.5
BALLS = {'0': [1.0, 0.7], '1': [1.0, 0.3], '2': [1.6, 0.5]}
HOLES = [(-0.03, -0.03), (2.2652, -0.03), (-0.03, 1.1476), (2.2652, 1.1476), (1.1176, -0.065), (1.1176, 1.1826)]
BPM = 112.345


def make_take(d, name='t1', n=90, strike=10, dt=32, pot_t=0.6, ui=(), rest_t=0.9, extra_ev=(), cue=(1.0, 0.7), obj=('1', (1.0, 0.3)),
              contact=(1.0, 0.33), pocket=4, others=None, cue_end=None, snd=True):
    """write <d>/<name>.json + .paths.json: the cue ball rolls cue -> contact in 0.3 s (then on to cue_end by rest_t);
    the object ball rolls from obj into `pocket` at pot_t; the others do not move. Event stamps are the path times minus
    the default lags."""
    others = {'2': (1.6, 0.5)} if others is None else others; oid, op = obj; hole = HOLES[pocket]; ce = cue_end or contact
    fpt = 1000 / dt; st = lambda t, lag: int(round(strike + 1 + t * fpt - lag))
    lerp = lambda a, b, u: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
    ts = np.linspace(0, rest_t, 61)
    p0 = [[t] + (lerp(cue, contact, t / 0.3) if t <= 0.3 else lerp(contact, ce, (t - 0.3) / (rest_t - 0.3))) for t in ts]
    p1 = [[t] + lerp(op, hole, max(0, t - 0.3) / (pot_t - 0.3)) for t in ts if t <= pot_t]
    paths = {'0': p0, oid: p1, **{b: [[0, *q], [rest_t, *q]] for b, q in others.items()}}
    ev = [{'t': 'ui', 'text': 'HUD', 'frame': 0}, {'t': 'strike', 'v': 2.0, 'frame': strike},
          {'t': 'bb', 'a': 0, 'b': int(oid), 'x': contact[0], 'y': contact[1], 'frame': st(0.3, 3)},
          {'t': 'pocket', 'a': int(oid), 'x': hole[0], 'y': hole[1], 'pocket': pocket, 'frame': st(pot_t, 3)}]
    if snd: ev += [{'t': 'snd', 'k': 'cue', 'take': 1, 'gain': 0.4, 'frame': strike}, {'t': 'snd', 'k': 'clack', 'take': 3, 'gain': 0.35, 'frame': st(0.3, 3)},
                   {'t': 'snd', 'k': 'pocket', 'take': 2, 'gain': 0.3, 'frame': st(pot_t, 3)}]
    ev += [{'t': 'ui', 'text': 'Solids.', 'frame': f} for f in ui] + list(extra_ev)
    balls = {'0': list(cue), oid: list(op), **{b: list(q) for b, q in others.items()}}
    side = {'spec': {'balls': balls, 'hires': True}, 'fps': 30, 'times': [5000 + dt * k for k in range(n)], 'ev': ev,
            'final': {'0': list(ce), oid: None, **{b: list(q) for b, q in others.items()}},
            'mapping': {'note': NOTE, 'view': {'sc': 1.5}}, 'engineCheck': {'maxDiffM': 0.0, 'ok': True}}
    p = os.path.join(d, name)
    json.dump(side, open(p + '.json', 'w'))
    json.dump({'paths': paths, 'pots': [{'ball': int(oid), 't': pot_t}]}, open(p + '.paths.json', 'w'))
    return p


def make_mp4(p, n=90, skip=()):
    """a felt-colour 1620x2880 clip of the fake take: balls on their paths at one app step a frame, an aim line sweeping
    before the strike, a HUD strip above the felt; frames in `skip` show the frame before (a duplicate)"""
    from reels.kit.take import Take
    tk = Take(p); w, h = 1620, 2880
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '30', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-pix_fmt', 'yuv420p', p + '.mp4'], stdin=subprocess.PIPE)
    import cv2
    r = 17.2 * 1.5; yy, xx = np.mgrid[-30:31, -30:31]; disc = xx ** 2 + yy ** 2 < r * r; cols = {'0': (246, 244, 236), '1': (242, 194, 48), '2': (75, 152, 238),
                                                                                              '3': (132, 72, 200), '4': (236, 116, 40)}
    prev = None
    for k in range(n):
        if k in skip and prev is not None: ff.stdin.write(prev); continue
        img = np.zeros((h, w, 3), np.uint8); img[:] = (39, 80, 74); img[150:250, :] = (60, 60, 60)
        if k <= tk.strike0:
            x, y = tk.ball_at('0', k); a = 2.0 + 0.03 * k
            cv2.line(img, (round(x * 1.5), round(y * 1.5)), (round(x * 1.5 + 450 * math.cos(a)), round(y * 1.5 - 450 * math.sin(a))), (150, 190, 230), 6)
        for b in tk.side['spec']['balls']:
            if tk.potted_by(b, k): continue
            x, y = tk.ball_at(b, k); x, y = int(round(x * 1.5)), int(round(y * 1.5))
            if 30 <= x < w - 30 and 30 <= y < h - 30: img[y - 30:y + 31, x - 30:x + 31][disc] = cols.get(b, (200, 60, 60))
        prev = img.tobytes(); ff.stdin.write(prev)
    ff.stdin.close(); ff.wait()
    return p


def contact_of(cue, obj, hole):
    """where the cue ball touches the object ball to send it at the hole"""
    u = np.subtract(obj, hole); u = u / np.linalg.norm(u); return tuple(np.add(obj, u * 2 * 0.028575))


def make_chain(d, skip=None):
    """3 chained takes (each starts on the last one's final layout): pots on b2.5, b6.5, b11 after a long aim"""
    shots = [('1', (1.0, 0.3), 4), ('2', (1.5, 0.3), 4), ('3', (1.4, 0.85), 5)]
    cue = (1.0, 0.75); others = {b: q for b, q, _ in shots}; out = []
    for k, (b, q, pk) in enumerate(shots):
        others.pop(b); c = contact_of(cue, q, HOLES[pk]); hero = k == 2
        end = (c[0] - 0.15, c[1] - 0.3) if hero else None
        p = make_take(d, f't{k + 1}', n=150 if hero else 110, strike=40, cue=cue, obj=(b, q), contact=c, pocket=pk, others=dict(others),
                      pot_t=0.9, rest_t=2.6 if hero else 1.15, cue_end=end)
        make_mp4(p, 150 if hero else 110, skip=(skip or {}).get(k + 1, ())); out.append(p); cue = end or c
    return out


def make_music(path, bpm=BPM, first=0.5, dur=30):
    """a click track over a pad: accented downbeats (60 Hz kick) every 4th beat from `first`"""
    sr = 48000; t = np.arange(int(dur * sr)) / sr; y = 0.05 * np.sin(2 * np.pi * 110 * t) + 0.03 * np.sin(2 * np.pi * 220 * t); p = 60 / bpm
    for j in range(int((dur - first) / p)):
        i = int((first + j * p) * sr); L = int(0.06 * sr); tt = np.arange(min(L, len(y) - i)) / sr
        y[i:i + len(tt)] += (0.8 * np.sin(2 * np.pi * 60 * tt) if j % 4 == 0 else 0.4 * np.sin(2 * np.pi * 1500 * tt)) * np.exp(-tt / 0.015)
        i = int((first + (j + 0.5) * p) * sr); tt = tt[:max(0, len(y) - i)]; y[i:i + len(tt)] += 0.2 * np.sin(2 * np.pi * 3000 * tt) * np.exp(-tt / 0.008)   # off-beat hat
    with wave.open(path, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr); f.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    return path


def make_clicks(bpm, first, dur=40.0, drift=0.0, sr=48000):
    """a click track with a known grid: a 60 Hz kick on every 4th beat from `first`, a 1.5 kHz click on the others, a
    quieter 3 kHz hat half way between beats; drift > 0 speeds the tempo up linearly by that share over the track"""
    n = int(dur * sr); y = np.zeros(n); t, j = first, 0
    while t < dur - 0.1:
        L = int(0.03 * sr); i = int(t * sr); tt = np.arange(min(L, n - i)) / sr; p = 60 / (bpm * (1 + drift * t / dur))
        y[i:i + len(tt)] += (0.8 * np.sin(2 * np.pi * 60 * tt) if j % 4 == 0 else 0.4 * np.sin(2 * np.pi * 1500 * tt)) * np.exp(-tt / 0.01)
        i = int((t + p / 2) * sr); tt = tt[:max(0, n - i)]; y[i:i + len(tt)] += 0.2 * np.sin(2 * np.pi * 3000 * tt) * np.exp(-tt / 0.008)
        t += p; j += 1
    return y


def synthetic_spec(d, **params):
    """a runout spec on the chained takes (takes and music under d), as a reel.json in d/spec"""
    os.makedirs(os.path.join(d, 'spec'), exist_ok=True); os.makedirs(os.path.join(d, 'work', 'takes'), exist_ok=True)
    p = {'shots': [{'take': 't1', 'ball': 1, 'type': 'stop', 'name': 'Stop shot.'}, {'take': 't2', 'ball': 2, 'type': 'draw', 'name': 'Draw.'},
                   {'take': 't3', 'ball': 3, 'type': 'stop', 'name': "That's a runout."}],
         'pots': [2.5, 6.5, 11], 'music': {'file': os.path.join(d, 'music.wav'), 'bpm': BPM, 'in': 0.5}}
    p.update(params); spec = {'kit': 1, 'stem': 'synth', 'template': 'runout', 'params': p}
    json.dump(spec, open(os.path.join(d, 'spec', 'reel.json'), 'w')); return os.path.join(d, 'spec')


@pytest.fixture
def take_dir(tmp_path):
    return tmp_path


@pytest.fixture(scope='session')
def synth(tmp_path_factory):
    """the synthetic reel rendered once: (spec dir, work dir, out dir)"""
    from reels.kit.__main__ import main
    d = str(tmp_path_factory.mktemp('synth')); tk = os.path.join(d, 'work', 'takes'); os.makedirs(tk); make_chain(tk)
    make_music(os.path.join(d, 'music.wav')); sp = synthetic_spec(d); w, o = os.path.join(d, 'work'), os.path.join(d, 'out')
    main(['render', sp, '--work', w, '--out', o]); main(['cover', sp, '--work', w, '--out', o])
    return sp, w, o
