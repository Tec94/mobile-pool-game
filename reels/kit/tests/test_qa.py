"""Every check of 6.1: one passing case (the synthetic reel, rendered once) and one failing synthetic case."""
import json, os, subprocess, types
import numpy as np
import pytest
from PIL import Image
from reels.kit import qa as Q
from reels.kit.render import Reel
from reels.kit.take import Take
from reels.kit.templates import expand
from reels.kit.tokens import SR, FPS
from conftest import make_take, make_mp4, make_quiz


def reel_of(synth, **params):
    sp, w, o = synth; spec = json.load(open(os.path.join(sp, 'reel.json'))); spec['params'].update(params)
    return Reel(expand(spec), sp, w)


def spec_with(synth, **keys):
    sp, w, o = synth; spec = expand(json.load(open(os.path.join(sp, 'reel.json')))); spec.update(keys); return Reel(spec, sp, w)


@pytest.fixture(scope='module')
def base(synth):
    """the passing run and its context (decoded frames, stems) to copy into failing variants"""
    sp, w, o = synth; c = Q.Ctx(reel_of(synth), o); res = {}
    for n, name, static, fn in Q.CHECKS: res[n] = fn(c)
    return c, res


def ctx(base, synth, reel=None, **attrs):
    """a fresh context on the same output, with the base's decoded data and any attribute replaced"""
    c0 = base[0]; c = Q.Ctx(reel or reel_of(synth), c0.od)
    for k in ('frames', 'changed', 'stems', 'sound', 'words', 'music'):
        if k in c0.__dict__: c.__dict__[k] = c0.__dict__[k]
    c.__dict__.update(attrs); return c


def remux(src, dst, *args):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, *args, dst], check=True); return dst


@pytest.mark.parametrize('n', [n for n, *_ in Q.CHECKS])
def test_passes_on_the_synthetic_reel(base, n):
    st, note = base[1][n]; assert st == 'PASS', f'{n}: {note}'


def fails(fn, c): st, note = fn(c); assert st == 'FAIL', note; return note


def test_1_format(base, synth, tmp_path):
    c = ctx(base, synth); c.mp4 = remux(base[0].mp4, str(tmp_path / 'small.mp4'), '-vf', 'scale=720:1280'); fails(Q.c1, c)


def test_2_length(base, synth):
    r = reel_of(synth); r.N = r.END + 60; fails(Q.c2, Q.Ctx(r))


def test_3_loudness(base, synth, tmp_path):
    c = ctx(base, synth); c.mp4 = remux(base[0].mp4, str(tmp_path / 'quiet.mp4'), '-c:v', 'copy', '-af', 'volume=-10dB'); fails(Q.c3, c)


def test_4_sync_sound(base, synth):
    st = base[0].stems; fails(Q.c4, ctx(base, synth, stems=dict(st, sfx=np.roll(st['sfx'], int(0.06 * SR)))))


def test_4_quiet_sound_before_a_loud_one():
    """a quiet pocket placed right, a soft click tail before it and the slam 3 f after, at a master gain of +12 dB: the
    pocket is measured on its own onset (the old window saw the slam's edge, and the pre-master peak called it masked)"""
    n = 2 * SR; x = np.zeros(n); g = 10 ** (12 / 20); t = np.arange(int(0.3 * SR)) / SR
    put = lambda at, y: x.__setitem__(slice(int(at * SR), int(at * SR) + len(y)), x[int(at * SR):int(at * SR) + len(y)] + y * g)
    put(0.94, 0.004 * np.exp(-t / 0.05) * np.cos(2 * np.pi * 2000 * t))
    put(1.0, 0.01 * np.minimum(1, t / 0.004) * np.exp(-t / 0.08) * np.sin(2 * np.pi * 300 * t))
    put(1.1, 0.8 * np.exp(-t / 0.05) * np.cos(2 * np.pi * 90 * t))
    placed = [dict(kind='click', t=0.94, f=28.2, peak=0.004, len=0.3), dict(kind='pocket', t=1.0, f=30.0, peak=0.01, len=0.3),
              dict(kind='slam', t=1.1, f=33.0, peak=0.8, len=0.3)]
    c = types.SimpleNamespace(stems={'sfx': x}, sound={'placed': placed, 'master': {'main': {'gain_db': 12.0}}})
    st, note = Q.c4(c); assert st == 'PASS' and '3 sounds' in note, note


def test_4_unmeasured_pot_sound_warns():
    """R2-5: a pocket 1 f after a louder rail cannot be measured; QA 4 says so with a WARN naming its frame, not a PASS"""
    n = 2 * SR; x = np.zeros(n); t = np.arange(int(0.3 * SR)) / SR
    put = lambda at, y: x.__setitem__(slice(int(at * SR), int(at * SR) + len(y)), x[int(at * SR):int(at * SR) + len(y)] + y)
    put(1.0, 0.6 * np.exp(-t / 0.08) * np.sin(2 * np.pi * 200 * t)); put(1.0 + 1 / FPS, 0.3 * np.exp(-t / 0.05) * np.sin(2 * np.pi * 300 * t))
    placed = [dict(kind='rail', t=1.0, f=30.0, peak=0.6, len=0.3), dict(kind='pocket', t=1.0 + 1 / FPS, f=31.0, peak=0.3, len=0.3)]
    c = types.SimpleNamespace(stems={'sfx': x}, sound={'placed': placed, 'master': {'main': {'gain_db': 0.0}}})
    st, note = Q.c4(c); assert st == 'WARN' and 'pocket f31' in note, note


def test_5_sync_picture(base, synth):
    r = reel_of(synth); r.takes['t1'].lag['strike'] = 3; fails(Q.c5, ctx(base, synth, r))


def test_6_pots_on_beats(base, synth):
    assert '2.0 f off' in fails(Q.c6, Q.Ctx(reel_of(synth, pots=[2.625, 6.5, 11])))


def test_7_beat_grid(base, synth):
    r = reel_of(synth); r.S['music'] = dict(r.S['music'], **{'in': 0.6}); fails(Q.c7, ctx(base, synth, r))


def test_7_wrong_tempo_and_missing_beats(base, synth):
    """R2-2: a stable track at another tempo fails, and so does a grid where most sampled beats have no onset near them,
    also when the reel is not beat-locked (the rest filter must not hide a wrong grid)"""
    m = base[0].music; inp = base[0].S['music']['in']
    for locked in (True, False):
        r = reel_of(synth); r.S['music'] = dict(r.S['music'], beat_locked=locked)
        slow = dict(m, bpm=100.0, stable=True)                                        # the track reads 100 BPM, the spec says 112.345
        assert 'spec 112.345 BPM' in fails(Q.c7, ctx(base, synth, r, music=slow, locked=locked))
        rest = dict(m, onsets=m['onsets'][m['onsets'] < inp + 1], stable=False)       # onsets only at the in-point
        assert 'have an onset within 60 ms' in fails(Q.c7, ctx(base, synth, r, music=rest, locked=locked))

def test_7_unclear_bar_start_warns(base, synth):
    """R3-1: an in-point off the detected bar start fails a locked reel only when beats() is sure of the bar start
    (margin >= 15%); else it is a WARN that says the bar start is not clear"""
    m = base[0].music; off = dict(m, bars=[b + 60 / base[0].tl.bpm for b in m['bars']])   # the pick one beat late
    assert 'in-point not on a detected bar start' in fails(Q.c7, ctx(base, synth, music=dict(off, bar_margin=0.5)))
    st, note = Q.c7(ctx(base, synth, music=dict(off, bar_margin=0.02))); assert st == 'WARN' and 'bar start not clear (margin 2%)' in note, note


def test_7_double_or_half_tempo_read(base, synth):
    """R3-3: beats() can read a slow track with off-beat hats at double tempo (R2-4); the spec's true tempo still passes"""
    m = base[0].music; bpm = base[0].tl.bpm
    for k in (2, 0.5):
        st, note = Q.c7(ctx(base, synth, music=dict(m, bpm=bpm * k, stable=True))); assert st == 'PASS', note


VO = dict(vo=[{'n': 1, 'text': 'two words', 'start': 1.0}])


def stems(voice_db, bed_db, n=5 * SR):
    rng = np.random.default_rng(3); t = np.arange(n) / SR
    v = np.sin(2 * np.pi * 220 * t) * np.sqrt(2) * 10 ** (voice_db / 20); b = rng.standard_normal(n) * 10 ** (bed_db / 20)
    return dict(voice=v, bed=b, sfx=np.zeros(n))


def test_8_vo_over_music(base, synth):
    words = [(1, 'two', 1.0, 1.4), (1, 'words', 1.4, 1.9)]
    assert Q.c8(ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -30), words=words))[0] == 'PASS'
    fails(Q.c8, ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -27), words=words))


def test_9_sound_in_words(base, synth):
    words = [(1, 'two', 1.0, 1.4)]; snd = lambda t: {'placed': [{'kind': 'pocket', 't': t, 'len': 0.3, 'f': t * FPS}]}
    assert Q.c9(ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -40), words=words, sound=snd(2.0)))[0] == 'PASS'
    fails(Q.c9, ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -40), words=words, sound=snd(1.2)))
    cue = lambda t: {'placed': [{'kind': 'cue', 't': t, 'len': 0.2, 'f': t * FPS}]}          # P7: a strike inside a line, not only after it
    assert Q.c9(ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -40), words=words, sound=cue(1.6)))[0] == 'PASS'
    assert 'strike 1.20 s' in fails(Q.c9, ctx(base, synth, spec_with(synth, **VO), stems=stems(-20, -40), words=words, sound=cue(1.2)))


def wav(path, x):
    from reels.kit.sound import write_wav
    write_wav(path, x); return path


def test_10_vo_edges(base, synth, tmp_path):
    t = np.arange(SR) / SR; x = 0.5 * np.sin(2 * np.pi * 200 * t) * np.sin(np.pi * t) ** 2
    ok = wav(str(tmp_path / 'ok.wav'), x); bad = wav(str(tmp_path / 'bad.wav'), x + 0.3 * (t < 0.01))
    vo = lambda p: spec_with(synth, vo=[{'n': 1, 'text': 'two words', 'start': 1.0, 'wav': p}])
    assert Q.c10(ctx(base, synth, vo(ok)))[0] == 'PASS'; fails(Q.c10, ctx(base, synth, vo(bad)))


def test_11_stub_vo(base, synth):
    t = np.arange(2 * SR) / SR; buzz = sum(np.sin(2 * np.pi * 120 * k * t) / k for k in range(1, 6)) * 0.2
    rng = np.random.default_rng(1); speech = np.convolve(rng.standard_normal(len(t)), np.ones(8) / 8, 'same') * 0.2
    assert Q.c11(ctx(base, synth, spec_with(synth, **VO), stems=dict(voice=speech)))[0] == 'PASS'
    fails(Q.c11, ctx(base, synth, spec_with(synth, **VO), stems=dict(voice=buzz)))


def test_12_close(base, synth):
    st = base[0].stems; fails(Q.c12, ctx(base, synth, stems=dict(st, bed=st['bed'] + 0.01)))
    room = np.random.default_rng(2).standard_normal(len(st['voice'])) * 10 ** (-44 / 20)     # a VO reel's room tone runs to the end
    st2, note = Q.c12(ctx(base, synth, stems=dict(st, voice=st['voice'] + room))); assert st2 == 'PASS', note


def audio_to(base, path, dur):
    """the reel with its audio cut or padded to exactly dur s (PCM in mkv: no encoder padding)"""
    return remux(base[0].mp4, path, '-c:v', 'copy', '-af', f'apad=whole_dur={dur},atrim=end={dur}', '-c:a', 'pcm_s16le')


def test_12_tail_ignores_aac_end_padding(base, synth, tmp_path):
    """R2-1: the encoder pads the audio up to 20 ms past the last frame for some lengths; the tail is read on the timeline"""
    c = ctx(base, synth); c.mp4 = audio_to(base, str(tmp_path / 'pad.mkv'), c.r.N / FPS + 0.020)
    st, note = Q.c12(c); assert st == 'PASS', note


def test_12_audio_length(base, synth, tmp_path):
    """R3-2: the file's audio ends 0 to 25 ms (one AAC frame) after the last frame: cut short or padded long fails"""
    N = base[0].r.N / FPS
    for name, dur in (('short', N - 0.45), ('long', N + 0.060)):
        c = ctx(base, synth); c.mp4 = audio_to(base, str(tmp_path / f'{name}.mkv'), dur)
        assert 'audio ends' in fails(Q.c12, c)


def test_13_dropouts(base, synth, tmp_path):
    c = ctx(base, synth); c.mp4 = remux(base[0].mp4, str(tmp_path / 'gap.mp4'), '-c:v', 'copy', '-af', "volume=enable='between(t,3,3.5)':volume=0")
    fails(Q.c13, c)


def test_14_joins(base, synth):
    r = reel_of(synth); r.S['music'] = dict(r.S['music'], joins=[{'at': 5.0, 'overlap': 0.01}]); fails(Q.c14, Q.Ctx(r))


def test_15_frame0(base, synth):
    r = reel_of(synth); f, k, fc = r.slab.e[0]; r.slab.e[0] = (0, k, fc); fails(Q.c15, Q.Ctx(r))
    assert 'on 3 lines (max 2)' in fails(Q.c15, Q.Ctx(reel_of(synth, hook=['Five', 'balls,', 'one turn.'])))   # P6: a short hook on <= 2 lines


def test_24_bottom_hud_is_checked():
    """QA 24 also checks the bottom mask: px under world y 1690 at s > 1 (the aim slider; Pilot 2 review L1)"""
    from reels.kit.tokens import W, H, MASK_X, MASK_YB, MASK_RAMP
    c = np.array([1.3, 500.0, 1200.0]); yy, xx = np.mgrid[0:H, 0:W]; reg = Q.masked(c, yy, xx)
    y2 = Q.to_screen(c, (MASK_X, MASK_YB))[1]
    assert reg[int(y2 + MASK_RAMP + 9):, :400].all() and not reg[int(y2) - 40:int(y2), :400].any()


def test_24_pot_ring_is_not_a_sliver():
    """Pilot 1: the blue ring of a pot in the right side pocket spreads over the power-bar mask for a few frames; QA 24
    leaves the ring's band out (it is kit chalk, not app UI) and keeps the rest of the mask"""
    from types import SimpleNamespace
    from reels.kit.tokens import W, H
    hole = (819.0, 924.0); tk = SimpleNamespace(hole=lambda k: hole)
    tl = SimpleNamespace(pots=lambda: [(100.0, 0, {'pocket': 4})], shots=[SimpleNamespace(take=tk)])
    c = np.array([1.0, W / 2, H / 2]); yy, xx = np.mgrid[0:H, 0:W]
    b = Q.ring_band(c, tl, 104, yy, xx); r = 30 + 60 * Q.E_OUT(4 / 9)
    assert b[924, int(819 + r)] and b[int(924 - r), 819] and not b[924, 819] and not b[924, int(819 + r + 20)]
    assert not Q.ring_band(c, tl, 109, yy, xx).any() and not Q.ring_band(c, tl, 99, yy, xx).any()


def test_19_mask_edge_is_not_a_cut_pop():
    """the bottom mask edge sweeps ~70 px a frame in a whip zoom: QA 19 counts only px outside both frames' masks"""
    from types import SimpleNamespace
    from reels.kit.tokens import MASK_X, MASK_YB
    cams = [np.array([1.2, 540.0, 900.0]), np.array([1.25, 540.0, 900.0])]
    class Cam:
        def __call__(self, f): return cams[f]
        def in_dive(self, f): return False
    cam = Cam()
    G = np.zeros((2, 960, 540), np.uint8); y2 = int(Q.to_screen(cams[0], (MASK_X, MASK_YB))[1] / 2); G[1, y2:] = 200
    c = SimpleNamespace(frames={'G': G}, cam=cam)
    assert Q.cut_diff(c, 1) == 0
    G[1, 400:420, 100:200] = 200; assert Q.cut_diff(c, 1) == 20 * 100


def test_15_hook_on_the_felt(synth):
    """3.1: the hook is chalk on the felt (x 108-780); the old default centre x 300 put "4 balls." on the left rail"""
    assert 'off the felt' in fails(Q.c15, Q.Ctx(spec_with(synth, hook={'lines': ['4 balls.', '1 turn.'], 'at': [300, 540], 'open': 'wide'})))
    assert Q.c15(Q.Ctx(reel_of(synth, hook=['4 balls.', '1 turn.'])))[0] == 'PASS'   # the template's default place


def test_15_quiz_aim_dwell(tmp_path):
    """P6: the quiz pre-roll dwells the same time (+-3 f) on every option, read from the take spec's aims"""
    p = str(tmp_path / 'A'); tk = types.SimpleNamespace(mp4=p + '.mp4')
    json.dump({'aims': [[0, 80], [0.4, 80], [0.5, 100], [0.9, 100], [1.0, 120], [1.4, 120]]}, open(p + '.spec.json', 'w'))
    assert Q.aim_dwells(tk) == [12, 12, 12]
    json.dump({'aims': [[0, 80], [0.4, 80], [0.5, 100], [1.2, 100]]}, open(p + '.spec.json', 'w'))
    dw = Q.aim_dwells(tk); assert dw == [12, 21] and max(dw) - min(dw) > 6
    json.dump({'aims': [[0, 79.7], [0.4, 80.3], [0.5, 100], [0.9, 99.6], [1.0, 120], [1.4, 120.5]]}, open(p + '.spec.json', 'w'))
    assert Q.aim_dwells(tk) == [12, 12, 12]                                  # a hover of <= 1 deg is a dwell


def test_15_quiz_without_aims_warns(tmp_path):
    """R2-7: with no aims in the take spec the no-spoiler dwell cannot be checked: a WARN that says so, not a PASS"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work')
    reel = lambda: Reel(expand(json.load(open(os.path.join(sp, 'reel.json')))), sp, w)
    st, note = Q.c15(Q.Ctx(reel())); assert st == 'PASS', note
    os.remove(os.path.join(w, 'takes', 'A.spec.json'))
    st, note = Q.c15(Q.Ctx(reel())); assert st == 'WARN' and 'no-spoiler check did not run' in note, note


def test_23_count_swap_reads_with_the_trap_face(tmp_path):
    """Q6-Q7: the count swaps in under the trap headline one beat after the flip; the read time runs from the flip to the
    end over every word of the swapped face, not per entry (the template's own b20 flip and b21 swap failed at 18 f)"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    reel = lambda count: Reel(expand(dict(spec, params=dict(spec['params'], count=count))), sp, w)
    st, note = Q.c23(Q.Ctx(reel('Pro: 0 OF 500')))
    assert 'Too thin' not in note, note                       # 8 words: 69 f, up 72 f from the flip
    assert 'up 72 f < ' in fails(Q.c23, Q.Ctx(reel('Pro aim: 0 of 500 lines go in')))   # 12 words: 3.3 s


def test_23_swap_sub_lines_read_from_their_own_frames(tmp_path):
    """Pilot 1 review: the count line is timed from its swap, and a sub-line swapped away needs its own read time first"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    p = spec['params']; reel = lambda **k: Reel(expand(dict(spec, params=dict(p, **k))), sp, w)
    assert "sub 'Pro: 0 of 500 potted'" not in Q.c23(Q.Ctx(reel(count='Pro: 0 of 500 potted')))[1]   # 5 words: 47 f, up 54 f
    assert "sub 'Pro aim: 0 of 500 lines in' up 54 f < 61" in fails(Q.c23, Q.Ctx(reel(count='Pro aim: 0 of 500 lines in')))
    x = expand(dict(spec, params=dict(p, count='Pro: 0 of 500 potted')))
    trap = next(e for e in x['slab'] if e['face'].get('kind') == 'trap' and e['in'] == 'flip')
    trap['face'] = dict(trap['face'], sub='It hits the 8 first.', reserve_sub=False)   # 5 words in 18 f before the b21 swap
    assert "sub 'It hits the 8 first.' up 18 f < 46" in fails(Q.c23, Q.Ctx(Reel(x, sp, w)))


def test_15_quiz_answer_strike_window(tmp_path):
    """the posted quizzes at 26% skip or less show the answer after 8 s; the old limit (<= 5.0 s) rushed ours. The answer
    strike is 8.5 to 11.5 s: both ends fail"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    reel = lambda **k: Reel(expand(dict(spec, **k)), sp, w); tl = reel().tl; lead = tl.pots()[0][0] - tl.frame('strike', 0)
    strike = lambda s: Q.c15(Q.Ctx(reel(shots=[{'id': 'A', 'sync': ['pocket:1', f'f{s * 30 + lead:.3f}']}])))
    for s in (8.5, 10.0, 11.5): st, note = strike(s); assert st == 'PASS', (s, note)
    for s in (4.8, 8.4, 11.6): st, note = strike(s); assert st == 'FAIL' and 'answer strike' in note and '8.5-11.5 s' in note, (s, note)


def test_2_quiz_length(tmp_path):
    """a quiz is 20 to 26 s long: both ends fail"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    def length(b): return Q.c2(Q.Ctx(Reel(expand(dict(spec, shots=[{'id': 'T', 'cut': {'type': 'end', 'at': f'b{b}'}}])), sp, w)))   # the end card adds 2.07 s
    for b in (30, 39): st, note = length(b); assert st == 'PASS', (b, note)
    for b in (29, 40): st, note = length(b); assert st == 'FAIL' and '20-26 s' in note, (b, note)


def test_31_quiz_answer_pot_by_13_s(tmp_path):
    """3.4 CALL IT row: the answer pot by 13.0 s, the latest strike (11.5 s) plus the 1.5 s the old pair (5.0, 6.5 s) allowed"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    reel = lambda **k: Reel(expand(dict(spec, params=dict(spec['params'], **k))), sp, w)
    st, note = Q.c31(Q.Ctx(reel())); assert st == 'PASS' and 'answer pot 11.40 s' in note, note          # b19 at 100 BPM
    assert 'answer pot 13.20 s > 13.0 s' in fails(Q.c31, Q.Ctx(reel(answer_beat=22, answer_cut=24)))


def test_18_judder(tmp_path):
    p = make_take(str(tmp_path), 'j', n=110, strike=40, pot_t=0.9, rest_t=1.3); make_mp4(p, 110, skip=(44,))
    fails(Q.c18, types.SimpleNamespace(r=types.SimpleNamespace(takes={'j': Take(p)})))


def test_18_judder_skips_the_contact_frame(tmp_path, monkeypatch):
    """Pilot 1: on the frame of the cue ball's contact the step is 1.5 px off the path's (11.53 against 10.01): the ball
    turns inside the frame, so the step length hangs on sub-frame timing. The contact frame and the one after are not judged."""
    from reels.kit import take as T
    p = make_take(str(tmp_path), 'j', n=110, strike=40, pot_t=0.9, rest_t=1.3); make_mp4(p, 110); tk = Take(p)
    hit = round(next(e for e in tk.events if e['t'] == 'bb')['f']); real = T.track_white
    def nudged(k):
        def tw(take, ks): out = real(take, ks); out[k] = (out[k][0] + 5, out[k][1]) if k in out else out.get(k); return out
        return tw
    monkeypatch.setattr(T, 'track_white', nudged(hit)); bad, n = T.judder(tk); assert n and hit not in [b[0] for b in bad], bad
    monkeypatch.setattr(T, 'track_white', nudged(hit - 3)); bad, _ = T.judder(tk); assert hit - 3 in [b[0] for b in bad], bad


def test_19_ball_jump(base, synth):
    r = reel_of(synth); r.takes['t2'].side['spec']['balls']['0'][1] += 0.005; assert 'jump 3.0' in fails(Q.c19, Q.Ctx(r))


def test_20_cut_causes(base, synth):
    sh = json.load(open(os.path.join(synth[0], 'reel.json')))['params']['shots']; sh[0] = dict(sh[0], cut='pocket:1+2f')
    fails(Q.c20, Q.Ctx(reel_of(synth, shots=sh)))


def test_21_camera(base, synth):
    sh = json.load(open(os.path.join(synth[0], 'reel.json')))['params']['shots']; sh[2] = dict(sh[2], follow={'at': 'pocket:3-2f'})
    assert 'next move' in fails(Q.c21, Q.Ctx(reel_of(synth, shots=sh)))


def test_22_safe_zones(base, synth):
    fails(Q.c22, Q.Ctx(spec_with(synth, caps=[['f60', 'f100', [['Low.', 'w']], {'at': [516, 1600]}]])))
    c = Q.Ctx(reel_of(synth)); A = np.array(Q.to_screen(c.cam(10), (0, 0))); X = np.array(Q.to_screen(c.cam(10), (1, 0))) - A
    Y = np.array(Q.to_screen(c.cam(10), (0, 1))) - A; xy = np.linalg.solve(np.stack([X, Y], 1), np.array([800, 1100]) - A)
    mark = lambda t: {'type': 'text', 'text': t, 'xy': tuple(xy), 'size': 129, 't0': 10, 't1': 11}
    c.r.marks.m[:] = [mark('A')]; assert Q.c22(c)[0] == 'PASS'                    # A8: a long text mark is measured, not a letter box
    c.r.marks.m[:] = [mark('Hit it low and soft.')]; assert 'mark text' in fails(Q.c22, c)


def test_23_type_and_strings(base, synth):
    assert 'banned' in fails(Q.c23, Q.Ctx(reel_of(synth, hook=['Download', 'it now.'])))
    assert 'claims.txt' in fails(Q.c23, Q.Ctx(reel_of(synth, hook=['Offline', 'play.'])))
    assert 'claims.txt' in fails(Q.c23, Q.Ctx(reel_of(synth, hook=['App Store pick.', 'Free to play.'])))   # A6: an allowed phrase clears only itself
    assert Q.c23(Q.Ctx(reel_of(synth, hook=['Free to play.', 'No catch.'])))[0] == 'PASS'


def test_25_app_ui(base, synth):
    r = reel_of(synth); tk = r.takes['t1']; tk.events.append({'t': 'ui', 'text': 'Solids.', 'frame': 60, 'f': 60}); fails(Q.c25, Q.Ctx(r))


def test_26_slab_motion(base, synth):
    r = reel_of(synth); r.slab.pose = lambda f: (None, 0.0, 1.0, 0.0); fails(Q.c26, Q.Ctx(r))


def test_30_cover(base, synth, tmp_path):
    Image.new('RGB', (1080, 1080)).save(tmp_path / 'cover.png'); json.dump({'hook_w': 950, 'band_fill': [0, 0, 0]}, open(tmp_path / 'cover.json', 'w'))
    c = ctx(base, synth); c.od = str(tmp_path); fails(Q.c30, c)


def full(synth, edit):
    """the expanded synthetic spec, changed by edit(spec), as a Reel"""
    sp, w, o = synth; spec = expand(json.load(open(os.path.join(sp, 'reel.json')))); edit(spec); return Reel(spec, sp, w)


def test_static_limits(synth):
    """1.6, 3.3, P9, P10 limits that plan enforces with no render"""
    def shot(k, **kw): return lambda s: s['shots'][k].update(kw)
    assert 'rate 1.2' in fails(Q.c20, Q.Ctx(full(synth, shot(0, rate=1.2))))
    assert 'creep' in fails(Q.c21, Q.Ctx(full(synth, shot(1, creep=0.2))))
    assert 'hit-stop on pocket:1' in fails(Q.c20, Q.Ctx(full(synth, shot(0, hit_stop={'at': 'pocket:1', 'frames': 2}))))
    two = lambda s: [s['shots'][k].update(hit_stop={'at': 'bb:0', 'frames': 2}) for k in (0, 1)]
    assert '3 hit-stops' in fails(Q.c20, Q.Ctx(full(synth, two)))
    assert "'f47' has no cause" in fails(Q.c20, Q.Ctx(full(synth, lambda s: s['slab'][0].update(at='f47'))))
    assert '3.9 has no cause' in fails(Q.c20, Q.Ctx(full(synth, lambda s: s['slab'][1].update(at=3.9))))
    cap = lambda s: s.update(caps=[['b3', 'b3+4f', [['Six words on one caption line', 'w']]]])
    note = fails(Q.c23, Q.Ctx(full(synth, cap))); assert '6 words' in note and 'at rest 0 f' in note
    st, note = Q.c20(Q.Ctx(full(synth, shot(1, sync=['pocket:2', 'f100'])))); assert st == 'WARN' and 's2: aim hold' in note, note
    assert 's2: strike 3 f before the camera settles' in fails(Q.c20, Q.Ctx(full(synth, shot(1, sync=['pocket:2', 'f88']))))   # R2-6: hold < 0
    assert 's3: shows take frames -' in fails(Q.c20, Q.Ctx(full(synth, shot(1, sync=['pocket:2', 'f63']))))   # A5: a window past its take
    r = full(synth, lambda s: None); r.N = r.END + 62; r.END = r.N - 200; assert 'end card' in fails(Q.c2, Q.Ctx(r))


@pytest.fixture(scope='module')
def broken(base, synth, tmp_path_factory):
    """the synthetic reel with one defect per picture check painted into its frames, re-encoded and decoded by the real
    frames() (S2): a 25 f freeze, a repeated frame in motion, a black frame, a white flash, a mask sliver, a red blob by a
    pocket on f0, a red slab, and an end card that moves at N - 2"""
    import cv2
    from reels.kit.camera import to_screen
    from reels.kit.tokens import W, H, MASK_X, MASK_Y, MASK_RAMP, SLAB
    c0 = base[0]; r, cam, ch = c0.r, c0.cam, c0.changed; END, N = r.END, r.N
    held = {f for s in r.tl.shots for f in s.held()}
    def ball_moves(f):
        (k0, a), (k1, b) = r.tl.take_at(f - 1), r.tl.take_at(f)
        return k0 == k1 and f not in held and not r.slab.pose(f) and Q.moves_px(r.tl.shots[k1].take, a, b) > 3
    wide = lambda f: cam(f)[0] < 1.08
    dup = next(f for f in range(10, END) if ball_moves(f) and wide(f)); still = dup + 20
    zoom = next(f for f in range(still + 28, END) if cam(f)[0] >= 1.12 and not cam.in_dive(f) and to_screen(cam(f), (MASK_X, MASK_Y))[1] > MASK_RAMP + 30)
    black = next(f for f in range(zoom + 3, END) if wide(f)); flash = END + 2
    slab = next(f for f in range(r.slab.t0() + 20, END) if r.slab.pose(f) and abs(f - zoom) > 3 and abs(f - black) > 3 and not dup <= f <= still + 26)
    hole = next(q for q in (to_screen(cam(0), r.tl.shots[0].take.hole(k)) for k in range(6)) if 100 < q[0] < W - 100 and 300 < q[1] < H - 300)
    d = str(tmp_path_factory.mktemp('broken'))
    for f in os.listdir(c0.od):
        if not f.endswith('.mp4'): os.symlink(os.path.join(c0.od, f), os.path.join(d, f))
    dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', c0.mp4, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-',
                            '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '15', '-pix_fmt', 'yuv420p', os.path.join(d, 'synth.mp4')], stdin=subprocess.PIPE)
    prev = frozen = None
    for f in range(N):
        a = np.frombuffer(dec.stdout.read(W * H * 3), np.uint8).reshape(H, W, 3).copy()
        if f == still: frozen = a
        if still <= f < still + 25: a = frozen.copy()
        if f == dup: a = prev.copy()
        if f == black: a[:] = 0
        if f in (flash, flash + 2, flash + 4): a[:] = 255
        if f == zoom: a[0:12, 480:600] = 230
        if f == 0: cv2.circle(a, (int(hole[0]), int(hole[1])), 14, (230, 20, 20), -1)
        if f == slab: a[SLAB[1]:SLAB[3], SLAB[0]:SLAB[2]] = (230, 20, 20)
        if f == N - 2: a[800:900, 400:700] = 255
        prev = a; enc.stdin.write(a.tobytes())
    enc.stdin.close(); enc.wait(); dec.wait()
    c = Q.Ctx(reel_of(synth), d); c.frames
    return c, dict(dup=dup, still=still, black=black, flash=flash, zoom=zoom, slab=slab)


def test_picture_detectors_fire(base, broken):
    """each picture check fails on its own defect, found by its detector in the decoded frames"""
    c, at = broken
    assert f'from f{at["still"] + 1})' in fails(Q.c16, c)
    assert f'f{at["dup"]} equals' in fails(Q.c17, c)
    fails(Q.c24, c); z = at['zoom']; assert c.frames['sliver'][z] > 0 and base[0].frames['sliver'][z] == 0
    assert 'red px by a pocket on f0' in fails(Q.c15, c)
    assert 'end card moves' in fails(Q.c27, c)
    assert int(fails(Q.c28, c).split()[1]) >= 4                                   # the flash, not only the black frame's two swings
    assert f'dark frames [{at["black"]}]' in fails(Q.c29, c)
    f, b = at['slab'], base[0].frames                                             # A7: a red slab is not app UI
    assert c.frames['red_near'][f] == b['red_near'][f] and abs(c.frames['red_frac'][f] - b['red_frac'][f]) < 1e-3



def creep_ctx(ball_step, n=40, hold=(8, 33)):
    """a reel of n frames under a 3% creep: a table with sharp edges, one ball that moves ball_step world px a frame outside the hold"""
    import cv2
    from reels.kit.camera import affine
    from reels.kit.tokens import W, H
    cam = lambda f: np.array([1.12 + 0.03 * f / n, 540.0, 1000.0 + 0.5 * f])
    G = []
    for f in range(n):
        world = np.full((1920, 1080), 90, np.uint8); world[150:170, :] = 200; world[1700:1720, :] = 200
        for x, y in ((200, 400), (880, 400), (200, 1600), (880, 1600)): cv2.circle(world, (x, y), 30, 10, -1)
        for x in range(100, 1000, 90): cv2.circle(world, (x, 160), 5, 30, -1)
        t = f if f < hold[0] else hold[0] + max(0, f - hold[1])
        cv2.circle(world, (int(round(400 + ball_step * t)), 900), 22, 240, -1)
        g = cv2.warpAffine(cv2.GaussianBlur(world, (0, 0), 1.2), affine(cam(f)), (W, H), flags=cv2.INTER_LINEAR)   # anti-aliased like a render
        G.append(cv2.resize(g, (540, 960), interpolation=cv2.INTER_AREA))
    G = np.array(G); raw = np.concatenate([[0], (np.abs(np.diff(G.astype(np.int16), axis=0)) > Q.STILL_LV).sum((1, 2))])
    return types.SimpleNamespace(frames={'G': G}, changed=raw, cam=cam, r=types.SimpleNamespace(END=n))


def test_16_creep_does_not_hide_a_rest_hold():
    """a 25 f rest hold under a creep is dead air: QA 16 measures content change with the camera taken out"""
    assert 'longest still run 2' in fails(Q.c16, creep_ctx(1.5))        # the hold f8-f33: frames f9-f33 repeat the content
    st, note = Q.c16(creep_ctx(1.5, hold=(40, 40))); assert st == 'PASS', note  # the ball moves on every frame


def test_32_double_exposure_at_a_cut():
    """Pilot 1 d2 f252 was 0.42 x one framing + 0.58 x another (QA 32 reads 0.64 on that file): half the detail of a sharp frame"""
    rnd = np.random.default_rng(3); g = np.zeros((960, 540), np.float32)
    for _ in range(60):
        x, y = rnd.integers(20, 520), rnd.integers(300, 740); g[y - 8:y + 8, x - 8:x + 8] = 200
    ghost = 0.42 * g + 0.58 * np.roll(g, (40, 30), (0, 1))
    assert Q.ghost_ratio(g, g) == pytest.approx(1.0) and Q.ghost_ratio(ghost, g) < 0.8


def test_33_limiter(base, synth):
    """callit-1 d3 rendered with ~19 dB of limiter gain reduction (the slam, thud and ticks over the pocket): QA 33 fails above
    4 dB, and a sound log without the figure (an older render) fails too"""
    snd = base[0].sound; main = snd['master']['main']
    note = fails(Q.c33, ctx(base, synth, sound=dict(snd, master=dict(snd['master'], main=dict(main, gr_db=5.0)))))
    assert '5.0 dB' in note
    assert Q.c33(ctx(base, synth, sound=dict(snd, master=dict(snd['master'], main=dict(main, gr_db=3.5)))))[0] == 'WARN'
    fails(Q.c33, ctx(base, synth, sound=dict(snd, master=dict(snd['master'], main={k: v for k, v in main.items() if k != 'gr_db'}))))


def test_24_masks_follow_the_take():
    """gate-shot review: QA 24 looked for slivers under the match-layout masks only, so a career capture's "Made" bar
    (world y 162-262, above the mask's reach at 167) was never tested; masked() takes the take's own masks"""
    from test_camera import CAREER
    from reels.kit.camera import to_screen
    c = np.array([1.12, 444.0, 990.0]); y = int(to_screen(c, (0, 200))[1]); yy, xx = np.mgrid[y:y + 1, 500:501]
    assert Q.masked(c, yy, xx, CAREER).all() and not Q.masked(c, yy, xx).any()


def test_25_app_controls_under_the_slab(tmp_path):
    """quiz-pocket-1: the scoreboard and the power bar showed beside the slab at s 1.0, where the masks are off, and
    checks 15, 24 and 25 all passed"""
    d = str(tmp_path); sp = make_quiz(d); w = os.path.join(d, 'work'); spec = json.load(open(os.path.join(sp, 'reel.json')))
    spec['shots'] = [{'id': 'A', 'follow': {'at': 'b4', 'smin': 1, 'smax': 1}}]            # the fault: a framing that never zooms
    assert 'app controls show' in fails(Q.c25, Q.Ctx(Reel(expand(spec), sp, w)))
    assert 'app controls show' not in Q.c25(Q.Ctx(Reel(expand(dict(spec, clean=True)), sp, w)))[1]
