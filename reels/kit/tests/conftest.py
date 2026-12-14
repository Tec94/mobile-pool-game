"""Fake takes for the kit tests: a sidecar, an engine paths file and (on request) a felt-colour mp4 with a moving cue ball."""
import json, os, subprocess
import numpy as np
import pytest

NOTE = 'output px of table metres (x,y): px = 1169.8 - 901.55*y, py = 2393.4 - 901.55*x'   # hires take, view.sc 1.5
BALLS = {'0': [1.0, 0.7], '1': [1.0, 0.3], '2': [1.6, 0.5]}


def make_take(d, name='t1', n=90, strike=10, dt=32, pot_t=0.6, ui=(), rest_t=0.9, extra_ev=()):
    """write <d>/<name>.json + .paths.json: the cue ball rolls (1.0, 0.7) -> (1.0, 0.33) in 0.3 s and stops; ball 1 rolls
    from there into pocket 4 at pot_t; ball 2 does not move. Event stamps are the path times minus the default lags."""
    fpt = 1000 / dt; st = lambda t, lag: int(round(strike + 1 + t * fpt - lag))
    ts = np.linspace(0, rest_t, 46)
    p0 = [[t, 1.0, 0.7 - 0.37 * min(t, 0.3) / 0.3] for t in ts]
    p1 = [[t, 1.0 + 0.1176 * max(0, t - 0.3) / (pot_t - 0.3), 0.3 - 0.365 * max(0, t - 0.3) / (pot_t - 0.3)] for t in ts if t <= pot_t]
    p2 = [[0, 1.6, 0.5], [rest_t, 1.6, 0.5]]
    ev = [{'t': 'ui', 'text': 'HUD', 'frame': 0},
          {'t': 'strike', 'v': 2.0, 'frame': strike},
          {'t': 'bb', 'a': 0, 'b': 1, 'x': 1.0, 'y': 0.33, 'frame': st(0.3, 3)},
          {'t': 'snd', 'k': 'clack', 'take': 4, 'gain': 0.35, 'frame': st(0.3, 3)},
          {'t': 'pocket', 'a': 1, 'x': 1.1176, 'y': -0.065, 'pocket': 4, 'frame': st(pot_t, 3)}]
    ev += [{'t': 'ui', 'text': 'Solids.', 'frame': f} for f in ui] + list(extra_ev)
    side = {'spec': {'balls': BALLS, 'hires': True}, 'fps': 30, 'times': [5000 + dt * k for k in range(n)], 'ev': ev,
            'final': {'0': [1.0, 0.33], '1': None, '2': [1.6, 0.5]},
            'mapping': {'note': NOTE, 'view': {'sc': 1.5}}, 'engineCheck': {'maxDiffM': 0.0, 'ok': True}}
    p = os.path.join(d, name)
    json.dump(side, open(p + '.json', 'w'))
    json.dump({'paths': {'0': p0, '1': p1, '2': p2}, 'pots': [{'ball': 1, 't': pot_t}]}, open(p + '.paths.json', 'w'))
    return p


def make_mp4(p, n=90, strike=10, dt=32):
    """a felt-colour 1620x2880 clip of the fake take: the cue ball (white disc) follows its path at one app step a frame"""
    from reels.kit.take import Take
    tk = Take(p); w, h = 1620, 2880
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', '30', '-i', '-',
                           '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '18', '-pix_fmt', 'yuv420p', p + '.mp4'], stdin=subprocess.PIPE)
    r = 17.2 * 1.5; yy, xx = np.mgrid[-30:31, -30:31]; disc = xx ** 2 + yy ** 2 < r * r
    for k in range(n):
        img = np.zeros((h, w, 3), np.uint8); img[:] = (39, 80, 74)
        img[150:250, :] = (60, 60, 60)                                             # a HUD strip above the felt
        for b, col in (('0', (246, 244, 236)), ('2', (75, 152, 238)), ('1', (242, 194, 48))):
            if tk.potted_by(b, k): continue
            x, y = tk.ball_at(b, k); x, y = int(round(x * 1.5)), int(round(y * 1.5))
            if 30 <= x < w - 30 and 30 <= y < h - 30: img[y - 30:y + 31, x - 30:x + 31][disc] = col
        ff.stdin.write(img.tobytes())
    ff.stdin.close(); ff.wait()
    return p


@pytest.fixture
def take_dir(tmp_path):
    return tmp_path
