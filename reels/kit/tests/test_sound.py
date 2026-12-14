import json, os
import numpy as np
import pytest
from reels.kit import sound as S
from reels.kit.render import Reel
from reels.kit.tokens import SR, FPS, CLOSE_THUD, CLOSE_SILENCE
from conftest import make_take

FIX = os.path.join(os.path.dirname(__file__), 'fixtures')


def test_app_mix_port_matches_mix_ts():
    rows = json.load(open(os.path.join(FIX, 'mix_ts.json')))['rows']; assert len(rows) == 20
    for r in rows:
        h = S.strike_hit(r['v']); assert (h is None) == (r['strike'] is None)
        if h: assert h[0] == r['strike'][0] and h[1] == pytest.approx(r['strike'][1], abs=1e-6)
        for k in ('clack', 'pocket'):
            s = S.strength(k, r['v']); assert (s < 0) == (r[k] is None)
            for salt in (0, 1):
                if r[k]: assert list(S.hit(k, s, salt)) == pytest.approx(r[k][salt], abs=1e-6)


def test_app_sample_lead_in_trim():
    x = S.app('pocket-3'); i = int(np.argmax(np.abs(x) > 0.1 * np.abs(x).max()))
    assert i == pytest.approx(0.002 * SR, abs=2)


def test_span_duck_on_synthetic_vo():
    n = 4 * SR; x = np.zeros(SR); x[int(0.3 * SR):int(0.7 * SR)] = 0.5 * np.sin(np.arange(int(0.4 * SR)) * 0.05)
    d = S.span_duck([dict(t=1.0, x=x)], n, 3 * SR, pad=0.05)
    a, b = int(1.25 * SR), int(1.75 * SR)                                                     # speech 1.3-1.7 s, pad 50 ms
    assert d[a:b].min() == 1 and d[int(1.205 * SR)] == pytest.approx(0.5, abs=0.1)            # 80 ms ramps outside the pad
    assert d[:int(1.16 * SR)].max() == 0 and d[int(1.84 * SR):].max() == 0


def make_reel(d):
    for n in ('t1', 't2'): make_take(d, n, n=60, pot_t=0.9, rest_t=1.2)
    spec = {'kit': 1, 'stem': 'snd', 'series': 'runout', 'music': {'bpm': 112.345}, 'takes': {'t1': 't1', 't2': 't2'},
            'shots': [{'id': 's1', 'take': 't1', 'sync': ['pocket:1', 'b2'], 'frame': 'wide', 'cut': {'type': 'whip', 'at': 'rest+1f'}},
                      {'id': 's2', 'take': 't2', 'sync': ['pocket:1', 'b6'], 'frame': 'wide', 'cut': {'type': 'end', 'at': 'b9', 'dive': {'pocket': 4}}}],
            'slab': [{'at': 's1.pocket:1', 'in': 'slam', 'face': {'ball': 1, 'tag': '1 OF 2', 'h': 'One.'}}]}
    return Reel(spec, work=str(d))


def test_mix_places_the_app_sounds_and_zeroes_the_close(take_dir):
    r = make_reel(take_dir); mx = S.Mix(r, with_music=False)
    kinds = [p['kind'] for p in mx.placed]
    assert kinds.count('click') == 2 and 'thud' in kinds and 'logo' in kinds and 'slam' in kinds and 'whoosh' in kinds
    snd = [p for p in mx.placed if p['kind'] == 'click']
    assert snd[0]['f'] == pytest.approx(r.tl.shots[0].reel(r.takes['t1'].ev('bb', 0)['f']))   # on the lag-corrected contact
    y = mx.total(); a, b = int((r.END / FPS + CLOSE_THUD) * SR), int((r.END / FPS + CLOSE_SILENCE) * SR)
    assert np.abs(y[a:b]).max() == 0 and np.abs(y[b + int(0.05 * SR):]).max() > 0.1


def test_beats_on_a_click_track():
    bpm, first, n = 112.30, 0.211, 30 * SR; y = np.zeros(n); p = 60 / bpm
    for j in range(int((30 - first) / p)):
        i = int((first + j * p) * SR); g = 1.0 if j % 4 == 2 else 0.5; L = int(0.03 * SR)
        t = np.arange(L) / SR; y[i:i + L] += g * np.sin(2 * np.pi * (60 if j % 4 == 2 else 1500) * t) * np.exp(-t / 0.01)
    b = S.beats(y)
    assert b['bpm'] == pytest.approx(bpm, abs=0.02) and b['first'] == pytest.approx(first, abs=0.005) and b['stable']
    assert b['bars'][0] == pytest.approx(first + 2 * p, abs=0.005)                            # the accented beat starts the bar


def test_master_on_pink_noise(tmp_path):
    rng = np.random.default_rng(1); w = rng.standard_normal(8 * SR); X = np.fft.rfft(w); f = np.fft.rfftfreq(len(w), 1 / SR)
    X[1:] /= np.sqrt(f[1:]); X[0] = 0; pink = np.fft.irfft(X, len(w)); pink *= 0.3 / np.abs(pink).max()
    I, TP, _ = S.master(np.stack([pink, pink], 1), str(tmp_path / 'm.m4a'))
    assert I == pytest.approx(-14, abs=0.5) and TP <= -1.0
