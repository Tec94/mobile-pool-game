import json, os
import numpy as np
import pytest
from reels.kit import sound as S
from reels.kit.render import Reel
from reels.kit.tokens import SR, FPS, CLOSE_THUD, CLOSE_SILENCE
from conftest import make_take, make_clicks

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


def make_reel(d, **over):
    for n in ('t1', 't2'): make_take(d, n, n=60, pot_t=0.9, rest_t=1.2)
    spec = {'kit': 1, 'stem': 'snd', 'series': 'runout', 'music': {'bpm': 112.345}, 'takes': {'t1': 't1', 't2': 't2'},
            'shots': [{'id': 's1', 'take': 't1', 'sync': ['pocket:1', 'b2'], 'frame': 'wide', 'cut': {'type': 'whip', 'at': 'rest+1f'}},
                      {'id': 's2', 'take': 't2', 'sync': ['pocket:1', 'b6'], 'frame': 'wide', 'cut': {'type': 'end', 'at': 'b9', 'dive': {'pocket': 4}}}],
            'slab': [{'at': 's1.pocket:1', 'in': 'slam', 'face': {'ball': 1, 'tag': '1 OF 2', 'h': 'One.'}}]}
    return Reel(dict(spec, **over), work=str(d))


def test_mix_places_the_app_sounds_and_zeroes_the_close(take_dir):
    r = make_reel(take_dir); mx = S.Mix(r, with_music=False)
    kinds = [p['kind'] for p in mx.placed]
    assert kinds.count('click') == 2 and 'thud' in kinds and 'logo' in kinds and 'slam' in kinds and 'whoosh' in kinds
    snd = [p for p in mx.placed if p['kind'] == 'click']
    assert snd[0]['f'] == pytest.approx(r.tl.shots[0].reel(r.takes['t1'].ev('bb', 0)['f']))   # on the lag-corrected contact
    y = mx.total(); a, b = int((r.END / FPS + CLOSE_THUD) * SR), int((r.END / FPS + CLOSE_SILENCE) * SR)
    assert np.abs(y[a:b]).max() == 0 and np.abs(y[b + int(0.05 * SR):]).max() > 0.1


def test_flip_tick_under_its_pocket_and_pocket_floor(take_dir):
    """L4 (Pilot 2 review): a quiet app pocket (gain 0.1) is floored at the loudest pocket (the no-VO bed rule), and the
    flip tick on that pot peaks >= 12 dB under the drop"""
    r = make_reel(take_dir); p = os.path.join(take_dir, 't2.json'); tk = json.load(open(p))
    for e in tk['ev']:
        if e['t'] == 'snd' and e['k'] == 'pocket': e['gain'] = 0.1
    json.dump(tk, open(p, 'w'))
    r = Reel(dict(r.S, slab=r.S['slab'] + [{'at': 's2.pocket:1', 'in': 'flip', 'face': {'ball': 1, 'tag': '2 OF 2', 'h': 'Two.'}}]), work=str(take_dir))
    mx = S.Mix(r, with_music=False); pk = [p['peak'] for p in mx.placed if p['kind'] == 'pocket']; fl = [p for p in mx.placed if p['kind'] == 'flip']
    assert len(pk) == 2 and pk[0] == pytest.approx(pk[1]) and fl and 20 * np.log10(pk[1] / fl[0]['peak']) >= 12 - 1e-6


def test_flip_tick_on_no_pot_under_the_loudest_pocket(take_dir):
    """Pilot 1 review: the tease and trap flips (on a beat and a kiss, no pot) peaked ~1 dB under the pocket"""
    r = make_reel(take_dir)
    r = Reel(dict(r.S, slab=r.S['slab'] + [{'at': 'b4', 'in': 'flip', 'face': {'ball': 1, 'tag': '2 OF 2', 'h': 'Two.'}}]), work=str(take_dir))
    mx = S.Mix(r, with_music=False); top = max(p['peak'] for p in mx.placed if p['kind'] == 'pocket')
    pots = [p['f'] for p in mx.placed if p['kind'] == 'pocket']; fl = [p for p in mx.placed if p['kind'] == 'flip' and min(abs(p['f'] - q) for q in pots) > 15]
    assert fl and all(20 * np.log10(top / p['peak']) >= 12 - 1e-6 for p in fl)


def test_quiet_pots_are_floored_in_a_no_vo_mix(take_dir):
    """Pilot 1: a slow drop (app pocket ~-23 dB) set the no-VO bed 4.5 dB under it, the music sat ~20 dB under the slam
    and the master could not reach -14 LUFS; every pocket is raised to POCKET_FLOOR_DB at least, the bed follows"""
    r = make_reel(take_dir)
    for n in ('t1', 't2'):
        p = os.path.join(take_dir, f'{n}.json'); tk = json.load(open(p))
        for e in tk['ev']:
            if e['t'] == 'snd' and e['k'] == 'pocket': e['gain'] = 0.02
        json.dump(tk, open(p, 'w'))
    mx = S.Mix(Reel(r.S, work=str(take_dir)), with_music=False); pk = [p['peak'] for p in mx.placed if p['kind'] == 'pocket']
    assert len(pk) == 2 and min(pk) == pytest.approx(10 ** (S.POCKET_FLOOR_DB / 20))


def test_beats_on_a_click_track():
    bpm, first, n = 112.30, 0.211, 30 * SR; y = np.zeros(n); p = 60 / bpm
    for j in range(int((30 - first) / p)):
        i = int((first + j * p) * SR); g = 1.0 if j % 4 == 2 else 0.5; L = int(0.03 * SR)
        t = np.arange(L) / SR; y[i:i + L] += g * np.sin(2 * np.pi * (60 if j % 4 == 2 else 1500) * t) * np.exp(-t / 0.01)
    b = S.beats(y)
    assert b['bpm'] == pytest.approx(bpm, abs=0.02) and b['first'] == pytest.approx(first, abs=0.005) and b['stable']
    assert b['bars'][0] == pytest.approx(first + 2 * p, abs=0.005)                            # the accented beat starts the bar


@pytest.mark.parametrize('bpm, first', [(100, 0.5), (100, 0.25), (112.345, 0.211), (112.345, 0.45), (128, 0.25), (128, 0.4), (85, 0.4), (140, 0.3)])
def test_beats_phase_and_tempo(bpm, first):
    """the off-beat hats must not pull the phase (a cosine kernel put 100 BPM from 0.5 s at 0.5625 s and called it stable)"""
    b = S.beats(make_clicks(bpm, first)); p = 60 / bpm
    assert b['bpm'] == pytest.approx(bpm, abs=0.01) and b['stable'], b
    assert abs((b['first'] - first + p / 2) % p - p / 2) <= 0.005, b                     # phase within 5 ms (mod one beat)


@pytest.mark.parametrize('bpm, first', [(85, 0.4), (100, 0.5), (112.345, 0.211), (128, 0.25), (140, 0.3)])
def test_onsets_over_a_pad(bpm, first):
    """R2-3: a sustained pad under the hits (as make_music, the synthetic reel's track) must not pull the onsets early:
    each sits within 5 ms of its hit, which leaves 10 ms of QA 7's 15 ms"""
    y = make_clicks(bpm, first, pad=True); p = 60 / bpm; on = S.onsets(y)
    hits = first + np.arange(int((40 - 0.1 - first) / p)) * p
    d = np.array([on[np.argmin(np.abs(on - h))] - h for h in hits])
    assert np.abs(d).max() <= 0.005, (np.median(d), d.min(), d.max())
    b = S.beats(y); assert b['stable'] and abs((b['first'] - first + p / 2) % p - p / 2) <= 0.005, b


def test_bar_margin():
    """R3-1: an accented downbeat gives a clear bar start; equal kicks on every beat do not, and beats() says so"""
    assert S.beats(make_clicks(112.345, 0.3))['bar_margin'] >= 0.15
    y = np.zeros(40 * SR); p = 60 / 112.345; t = np.arange(int(0.03 * SR)) / SR
    for j in range(int((40 - 0.4) / p)):
        i = int((0.3 + j * p) * SR); y[i:i + len(t)] += 0.8 * np.sin(2 * np.pi * 60 * t) * np.exp(-t / 0.01)
    b = S.beats(y); assert b['stable'] and b['bar_margin'] < 0.15, b


def test_bar_start_from_the_loudest_hit():
    """Pilot 2 review P2: the low band can be flat across the beats (a kick on every beat) while the bar's first beat is
    the loudest hit in the full band (a crash on it): the bar start is that beat, and it is clear"""
    y = np.zeros(40 * SR); p = 60 / 112.345; t = np.arange(int(0.03 * SR)) / SR; first = 0.3
    for j in range(int((40 - 0.4) / p)):
        i = int((first + j * p) * SR); y[i:i + len(t)] += 0.6 * np.sin(2 * np.pi * 60 * t) * np.exp(-t / 0.01)
        if j % 4 == 1: y[i:i + len(t)] += 0.6 * np.sin(2 * np.pi * 2000 * t) * np.exp(-t / 0.01)
    b = S.beats(y); assert b['bar_margin'] >= 0.15 and b['bars'][0] == pytest.approx(first + p, abs=0.005), b


def test_beats_tempo_drift_is_not_stable():
    b = S.beats(make_clicks(100, 0.5, drift=0.03)); assert not b['stable'] and b['drift_ms'] > 20, b


def test_master_on_white_noise(tmp_path):
    """R2-10: the AAC encode reads 1.2 LU under the pre-encode measure on white noise; the two corrections undid each
    other for 20 rounds"""
    w = np.random.default_rng(2).standard_normal((8 * SR, 2)) * 0.1
    I, TP, *_ = S.master(w, str(tmp_path / 'w.m4a')); assert I == pytest.approx(-14, abs=0.5) and TP <= -1.0


def test_master_meets_the_true_peak_target(tmp_path):
    """Pilot 2 draft 3: master stopped at -1.1 dBTP (passes -1.0, QA 3 warns above the -1.2 target); noise with hard hits"""
    from reels.kit.tokens import TP_TARGET
    rng = np.random.default_rng(3); w = rng.standard_normal((8 * SR, 2)) * 0.05
    for k in range(16): i = int((0.3 + k * 0.5) * SR); w[i:i + 200] += rng.standard_normal((200, 2)) * 0.9 * np.linspace(1, 0, 200)[:, None]
    I, TP, *_ = S.master(w, str(tmp_path / 'h.m4a')); assert I == pytest.approx(-14, abs=0.5) and TP <= TP_TARGET


def test_master_on_pink_noise(tmp_path):
    rng = np.random.default_rng(1); w = rng.standard_normal(8 * SR); X = np.fft.rfft(w); f = np.fft.rfftfreq(len(w), 1 / SR)
    X[1:] /= np.sqrt(f[1:]); X[0] = 0; pink = np.fft.irfft(X, len(w)); pink *= 0.3 / np.abs(pink).max()
    I, TP, *_ = S.master(np.stack([pink, pink], 1), str(tmp_path / 'm.m4a'))
    assert I == pytest.approx(-14, abs=0.5) and TP <= -1.0


def test_chalk_scratch_under_the_pocket(take_dir):
    """Pilot 1 d2: the answer line's scratch peaked 0.449, 5 f after a 0.355 pocket drop. A scratch peaks at its gain and
    >= 6 dB under the loudest pocket"""
    assert np.abs(S.scratch(0.2, 0.35)).max() == pytest.approx(0.35)
    r = make_reel(take_dir)
    r = Reel(dict(r.S, marks=[{'type': 'line', 'pts': [[300, 900], [700, 1200]], 't0': 'b4'}]), work=str(take_dir))
    mx = S.Mix(r, with_music=False); top = max(p['peak'] for p in mx.placed if p['kind'] == 'pocket')
    sc = [p for p in mx.placed if p['kind'] == 'scratch']; assert sc and all(20 * np.log10(top / p['peak']) >= 6 - 1e-6 for p in sc)


def test_master_keeps_its_ceiling_and_reports_the_reduction(tmp_path):
    """callit-1 d3: AAC at 192k put the app's sharp transients up to 4.3 dB over the limiter's ceiling, so the master pulled
    the ceiling ~5 dB down (19 dB of reduction on the slam). At 320k the ceiling stays at its first value and the reported
    reduction is the mix peak over it"""
    from reels.kit.tokens import TP_TARGET
    t = np.arange(8 * SR) / SR; y = 0.03 * np.sin(2 * np.pi * 220 * t)
    for k, s in enumerate((1, 3, 5)): x = S.app(f'clack-{k + 1}'); i = int(s * SR); y[i:i + len(x)] += 0.6 * x / np.abs(x).max()
    y = np.stack([y, y], 1); I, TP, G, gr = S.master(y, str(tmp_path / 'c.m4a'))
    assert I == pytest.approx(-14, abs=0.5) and TP_TARGET - 0.6 <= TP <= TP_TARGET
    assert gr == pytest.approx(20 * np.log10(np.abs(y).max()) + G - 20 * np.log10(S.LIM0), abs=0.05) and gr > 3   # the ceiling held at LIM0


def test_one_shots_stay_under_the_pocket(take_dir):
    """callit-1 d3: the slam peaked 9 dB over the pocket drop, the close thud 5 dB, the countdown ticks 1.6 dB, and the master
    limited them up to 20 dB. In a no-VO mix every other one-shot peaks >= 2 dB under the loudest pot; the logo sting, alone
    after the close, peaks at most at the pot and is denser (its crest 18.5 dB raw)"""
    mx = S.Mix(make_reel(take_dir), with_music=False); top = max(p['peak'] for p in mx.placed if p['kind'] == 'pocket')
    other = [p for p in mx.placed if p['kind'] not in ('pocket', 'logo')]; assert {'slam', 'thud', 'click'} <= {p['kind'] for p in other}
    assert all(20 * np.log10(top / p['peak']) >= S.ONE_SHOT_UNDER_POCKET_DB - 1e-6 for p in other), [(p['kind'], p['peak'], top) for p in other]
    lg = mx.voice[mx.voice != 0]; assert np.abs(lg).max() == pytest.approx(top)                  # the logo sting
    assert 20 * np.log10(np.abs(lg).max() / np.sqrt(np.mean(lg[np.abs(lg) > 1e-4] ** 2))) < 16.5


def test_bed_clears_the_pots_and_keeps_its_body(take_dir):
    """runout-2 and callit-1 d3: the bed was leveled by its loudest drum hit to 4.5 dB under the pocket, so its body sat ~19 dB
    under the pocket and the master limited 6-8 dB. The bed's peaks are limited to 12 dB over its RMS; it is down from 0.05 s before each pot
    and >= 4.5 dB under the pocket until 0.1 s after it; nowhere does it peak over the pocket"""
    from conftest import make_music
    r = make_reel(take_dir); m = make_music(os.path.join(take_dir, 'm.wav'), bpm=112.345)
    r = Reel(dict(r.S, music={'file': m, 'bpm': 112.345, 'in': 0.5}), work=str(take_dir)); mx = S.Mix(r)
    pk = max(p['peak'] for p in mx.placed if p['kind'] == 'pocket'); bed = np.abs(mx.bed).max(1)
    for p in (p for p in mx.placed if p['kind'] == 'pocket'):
        i = int((p['t'] - S.POCKET_DUCK_PRE) * SR); assert bed[i:i + int((S.POCKET_DUCK_PRE + S.POCKET_CLEAR) * SR)].max() <= pk * 10 ** (-4.5 / 20) + 1e-9
    assert bed.max() <= pk + 1e-9
    raw = S.music_bed(r, mx.n); c = S.crest(raw, 12); on = np.abs(raw).max(1) > 1e-4
    assert np.abs(c).max() <= np.sqrt(np.mean(raw[on] ** 2)) * 10 ** (12.1 / 20) < np.abs(raw).max()   # the click track's peaks: 20 dB over its RMS before
    k = int(np.argmax(np.abs(raw[:, 0]) > 0.5 * np.abs(raw).max())); assert abs(int(np.argmax(np.abs(c[:, 0]) > 0.5 * np.abs(c).max())) - k) <= 48   # no delay


def test_bed_returns_after_the_last_line(take_dir):
    """callit-1 d7: with VO4 dropped the bed stayed at -23 dBFS for the 6 s trap half (LRA 8.8 LU; the no-VO d4 trap ran 7 dB
    louder). After a VO reel's last line, when it ends > 1.5 s before END, the bed rises over TAIL_RISE to the no-VO bed;
    a hold_tail line within 1.5 s of END keeps the duck to the close"""
    from conftest import make_music, make_voice
    r = make_reel(take_dir); m = make_music(os.path.join(take_dir, 'm.wav'), bpm=112.345)
    os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); make_voice(os.path.join(take_dir, 'vo', 'a_01.wav'), 0.5)
    S0 = dict(r.S, music={'file': m, 'bpm': 112.345, 'in': 0.5})
    ref = S.Mix(Reel(S0, work=str(take_dir))).bed; ci = int(r.END / FPS * SR)
    mx = S.Mix(Reel(dict(S0, vo=[{'n': 1, 'start': 'f0', 'text': 'One.'}]), work=str(take_dir)))
    a = int((0.6 + S.TAIL_RISE + 0.2) * SR); assert np.allclose(mx.bed[a:ci], ref[a:ci], atol=1e-9) and not mx.hold[a:].any()
    late = S.Mix(Reel(dict(S0, vo=[{'n': 1, 'start': f'f{r.END - 30}', 'text': 'One.', 'hold_tail': True}]), work=str(take_dir)))
    a = ci - int(0.3 * SR); assert S.db(late.bed[a:ci]) < S.db(ref[a:ci]) - 15


def test_voice_peaks_held_over_its_body(take_dir):
    """real takes peak 17-20 dB over their speech RMS: at -14 LUFS the master limited them 7 dB (callit-1 draft 5, QA 33).
    The voice's peaks are limited to VO_CREST_DB over its RMS before the mix (one pass), and the loudest line peaks at 0.7"""
    from conftest import make_voice
    r = make_reel(take_dir); os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); p = os.path.join(take_dir, 'vo', 'a_01.wav')
    make_voice(p, 1.2); x = S.load(p); x[::4800] = 0.9 * np.sign(x[::4800] + 1e-9); S.write_wav(p, x)   # a plosive every 0.1 s
    crest = lambda y: 20 * np.log10(np.abs(y).max() / np.sqrt(np.mean(y ** 2)))
    assert crest(x) > S.VO_CREST_DB + 6
    mx = S.Mix(Reel(dict(r.S, vo=[{'n': 1, 'start': 'f0', 'text': 'One.'}], room_db=-120), work=str(take_dir)), with_music=False)
    v = mx.voice[:len(x)]
    assert abs(np.abs(v).max() - 0.7) < 1e-3 and crest(v) <= S.VO_CREST_DB + 2.5, crest(v)


def test_pocket_floored_in_a_vo_mix(take_dir):
    """callit-1 d6: the floor was for no-VO mixes only, so the pot (0.138) sat under the cue hit (0.251). In a VO mix too the
    pocket peaks at least at POCKET_FLOOR_DB and over the cue hit"""
    from conftest import make_voice
    r = make_reel(take_dir); os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); make_voice(os.path.join(take_dir, 'vo', 'a_01.wav'), 1.2)
    mx = S.Mix(Reel(dict(r.S, vo=[{'n': 1, 'start': 'f0', 'text': 'One.'}]), work=str(take_dir)), with_music=False)
    pk = {p['kind']: p['peak'] for p in mx.placed}
    assert pk['pocket'] >= 10 ** (S.POCKET_FLOOR_DB / 20) - 1e-6 and pk['pocket'] > pk.get('cue', 0), pk


def test_click_ducked_by_its_onset_in_a_word(take_dir):
    """callit-1 d6: the kiss clack's 0.31 s tail reached VO4's padded span, so it played at -20 dB 8 f before the voice.
    A click, rail or tick is ducked only when its onset falls inside a word"""
    from conftest import make_voice
    r = make_reel(take_dir); os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); make_voice(os.path.join(take_dir, 'vo', 'a_01.wav'), 0.6)
    f = min(p['f'] for p in S.Mix(r, with_music=False).placed if p['kind'] == 'click')
    def click(start):
        mx = S.Mix(Reel(dict(r.S, vo=[{'n': 1, 'start': f'f{start}', 'text': 'One.'}]), work=str(take_dir)), with_music=False)
        return next(p['peak'] for p in mx.placed if p['kind'] == 'click' and p['f'] == f)
    full, before, inside = click(int(f) + 40), click(int(f) + 2), click(int(f) - 3)    # far away; tail into the word; onset in it
    assert before == full and abs(20 * np.log10(inside / full) + 20) < 0.1, (full, before, inside)


def test_deess_holds_a_hot_sibilant_and_leaves_the_rest():
    """callit-1 d6: the /s/ of "C!" peaked near full scale with 91% of its energy over 8 kHz. Where the 7-16 kHz band holds
    most of the energy it is held to DEESS_DB over the voice's RMS; under 7 kHz nothing changes, nor does hiss under a vowel"""
    t = np.arange(SR) / SR; x = 0.1 * np.sin(2 * np.pi * 200 * t) * (1 + np.sin(2 * np.pi * 4 * t)) / 2
    s = S.bp(np.random.default_rng(3).standard_normal(SR), 8000, 12000); x[24000:26400] += 0.8 * s[24000:26400] / np.abs(s).max()
    y = S.deess(x); band = lambda z: np.sqrt(np.mean(S.bp(z, 7000, 16000)[24000:26400] ** 2))
    rms = np.sqrt(np.mean(x[np.abs(x) > 1e-4] ** 2)) * 10 ** (S.DEESS_DB / 20)
    assert band(x) > 2 * rms and band(y) < 1.15 * rms, (band(x), band(y), rms)
    assert np.allclose(S.bp(y, 0, 6000), S.bp(x, 0, 6000), atol=2e-4)   # gain changes spill < -60 dB
    z = 0.5 * np.sin(2 * np.pi * 200 * t); z[24000:26400] += 0.15 * s[24000:26400] / np.abs(s).max()   # hiss under a loud vowel: not an /s/
    assert np.allclose(S.deess(z), z)


def test_vo_line_gain_db_trims_one_line(take_dir):
    """callit-1 d6: the hook line sat 4.3 dB under the verdict under one common gain. A line's `gain_db` trims it alone"""
    from conftest import make_voice
    r = make_reel(take_dir); os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); make_voice(os.path.join(take_dir, 'vo', 'a_01.wav'), 0.5)
    vo = [{'n': 1, 'start': 'f0', 'text': 'One.'}, {'n': 2, 'start': 'f30', 'text': 'Two.', 'wav': 'vo/a_01.wav', 'gain_db': -6}]
    mx = S.Mix(Reel(dict(r.S, vo=vo, room_db=-120), work=str(take_dir)), with_music=False)
    d = S.db(mx.voice[SR + 4800:3 * SR // 2 - 4800]) - S.db(mx.voice[4800:SR // 2 - 4800])   # line 2 from f30 = 1.0 s
    assert abs(d + 6) < 0.5, d


def test_one_shots_stay_under_the_voice(take_dir):
    """the synthetic VO quiz: the slam peaked 3 dB over the voice and the master limited 5.7 dB (QA 33). In a VO mix every
    one-shot but the pocket peaks >= 2 dB under the voice's peak"""
    from conftest import make_voice
    r = make_reel(take_dir); os.makedirs(os.path.join(take_dir, 'vo'), exist_ok=True); make_voice(os.path.join(take_dir, 'vo', 'a_01.wav'), 1.2)
    mx = S.Mix(Reel(dict(r.S, vo=[{'n': 1, 'start': 'f0', 'text': 'One.'}]), work=str(take_dir)), with_music=False)
    vo = 0.7; other = [p for p in mx.placed if p['kind'] not in ('pocket', 'logo')]; assert 'slam' in {p['kind'] for p in other}
    assert all(20 * np.log10(vo / p['peak']) >= S.ONE_SHOT_UNDER_POCKET_DB - 1e-6 for p in other), [(p['kind'], p['peak']) for p in other]


def test_end_null_drops_the_end_card_and_its_sounds(take_dir):
    """spec "end": null: the reel stops on END: no end card, no close thud, silence or logo; QA 2 and 27 expect no end card"""
    from reels.kit import qa as Q
    r0, r = make_reel(take_dir), make_reel(take_dir, end=None)
    assert r.END == r0.END and r0.N > r0.END and r.N == r.END and r.manifest()['end'] == dict(END=r.END, N=r.N, lines=[], boxes=[])
    mx = S.Mix(r, with_music=False); kinds = {p['kind'] for p in mx.placed}
    assert not kinds & {'thud', 'logo'} and 'click' in kinds and mx.silence[0] >= mx.n
    assert 'N ' not in Q.c2(Q.Ctx(r))[1] and Q.c27(Q.Ctx(r))[0] == 'SKIP'


CLOSE = {'lines': ['Play it on iPhone.', 'Link in bio.'], 'dur': 1.5}


def test_close_card_holds_the_last_frame_under_its_lines(take_dir):
    """"close": {lines, dur} (with "end": null): the last frame holds dur s, dims and drops the slab, the lines pop in
    centred as the story close card; no thud or logo; QA 2 expects N = END + dur, QA 22 reads the card's rows"""
    from conftest import make_mp4
    from reels.kit import qa as Q
    for n in ('t1', 't2'): make_take(take_dir, n, n=60, pot_t=0.9, rest_t=1.2); make_mp4(os.path.join(take_dir, n), 60)
    with pytest.raises(ValueError, match='end'): make_reel(take_dir, close=CLOSE)
    with pytest.raises(ValueError, match='lines'): make_reel(take_dir, end=None, close={'text': 'x', 'dur': 1})
    r = make_reel(take_dir, end=None, close=CLOSE)
    assert r.N == r.END + 45 and S.Mix(r, with_music=False).silence[0] >= int(r.N / FPS * SR)
    last, a, z = r.frame(r.END - 1), r.frame(r.END), r.frame(r.N - 1)
    assert 0 < np.abs(a - last).max() and z[:260].mean() < 0.6 * last[:260].mean()       # moves on its first frame, then dims
    b = r.close_card(1.0)[1]; assert [x[0] for x in b] == ['close', 'close'] and all(abs((x[1] + x[3]) / 2 - 540) < 1 for x in b)
    assert np.array_equal(r.frame(r.N - 1, layer='end'), z) and r.frame(r.N - 1, layer='slab', bg=0.0).max() == 0
    assert 'N ' not in Q.c2(Q.Ctx(r))[1] and 'close' not in Q.c22(Q.Ctx(r))[1]
    assert 'close' in Q.c22(Q.Ctx(make_reel(take_dir, end=None, close=dict(CLOSE, cy=200))))[1]
    r.close()


def test_qa_23_lets_only_the_close_card_text_through(take_dir):
    """QA 23 bans "iphone": the close card's lines are the reel's one CTA and pass; the same word anywhere else fails"""
    from conftest import make_mp4
    from reels.kit import qa as Q
    for n in ('t1', 't2'): make_take(take_dir, n, n=60, pot_t=0.9, rest_t=1.2)
    r = make_reel(take_dir, end=None, close=CLOSE)
    assert ('close', 'Play it on iPhone.') in Q.texts(Q.Ctx(r)) and 'iPhone' not in Q.c23(Q.Ctx(r))[1]
    r2 = make_reel(take_dir, end=None, close=CLOSE); r2.slab.e[0][2].tag = 'ON IPHONE'
    assert "banned string in slab: 'ON IPHONE'" in Q.c23(Q.Ctx(r2))[1]
    r3 = make_reel(take_dir, end=None, close=dict(CLOSE, lines=['Play it on iPhone, $4.99.']))
    assert 'banned string in close' in Q.c23(Q.Ctx(r3))[1]
    for lines in (['Free on iPhone.', 'Link in bio.'], ['Runout. Free', 'on iPhone.']):
        assert '"free on iPhone" in close' in Q.c23(Q.Ctx(make_reel(take_dir, end=None, close=dict(CLOSE, lines=lines))))[1]
