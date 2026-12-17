"""story template: word alignment, time expressions, captions, render + QA on a synthetic VO and stills"""
import json, os, subprocess
import numpy as np
import pytest
from PIL import Image
from reels.kit import story as ST, sound as S
from reels.kit.tokens import SR, FPS, ZONES

LINES = ['You are on the eight.', 'Everyone is watching, nobody breathes.', 'You call the corner pocket.', 'Would you take the shot?']


def words_for(lines, t=0.2, d=0.3):
    out = []
    for ln in lines:
        for w in ln.split(): out.append([w.strip('.,?'), t, t + d * 0.9]); t += d
        t += 0.4
    return out


def make(tmp, lines=LINES, **over):
    for i, c in enumerate([(30, 60, 50), (80, 40, 30)]):
        Image.new('RGB', (768, 1376), c).save(tmp / f's{i}.png')
    ws = words_for(lines); json.dump(ws, open(tmp / 'words.json', 'w'))
    n = int((ws[-1][2] + 0.2) * SR); y = np.zeros(n)
    for _, a, b in ws: i, j = int(a * SR), int(b * SR); y[i:j] = 0.3 * np.sin(2 * np.pi * 180 * np.arange(j - i) / SR)
    S.write_wav(str(tmp / 'vo.wav'), y)
    Image.new('RGB', (64, 64)).save(tmp / 'x.png')
    spec = dict(kit=1, stem='story-test', template='story', lines=lines, vo='vo.wav', words='words.json', tail=0.8,
                scenes=[dict(id='s1', at='l0', move='push', src='s0.png'), dict(id='s2', at='l1', move='shake', src='s1.png'),
                        dict(id='s3', at='l2', move='pan_l', src='s1.png', grade='mono', zoom=1.2), dict(id='s4', at='l3', move='pull', src='s0.png')],
                hud=dict(label='Times missed', steps=[['l0', 0], ['l1.w2', 412]]), hl=['eight'], question='Would you take the shot?',
                ig_caption='One ball left.\nWould you take the shot?', sfx=[['l2.end', 'thud', -6]])
    spec.update(over); return ST.Story(spec, str(tmp), str(tmp))


def test_align_respelled_and_missing_words_stay_in_order():
    heard = [('You', 0.1, 0.3), ('are', 0.3, 0.5), ('on', 0.5, 0.6), ('the', 0.6, 0.7), ('ate', 0.7, 1.0), ('four', 1.5, 1.7), ('twelve', 1.7, 2.0)]
    w, share = ST.align(['You are on the eight.', '412'], heard)
    flat = [x for r in w for x in r]
    assert [x[0] for x in flat] == ['You', 'are', 'on', 'the', 'eight.', '412']
    assert all(a <= b for _, a, b in flat) and all(p[1] <= q[1] for p, q in zip(flat, flat[1:]))
    assert 0.5 < share < 1


def test_time_expressions(tmp_path):
    st = make(tmp_path)
    assert st.t('l0') == pytest.approx(0.2) and st.t('l0.w1') == pytest.approx(0.5)
    assert st.t('l0.end+0.5') == pytest.approx(st.words[0][-1][2] + 0.5) and st.t(3) == 3.0
    for bad in ('l9', 'l0.w9', 'w2', 'l1.x'):
        with pytest.raises(ValueError): st.t(bad)


def test_chunks_cap_words_and_break_at_lines_and_punctuation(tmp_path):
    st = make(tmp_path)
    caps = [' '.join(w) for _, _, w in st.caps]
    assert caps[:4] == ['You are', 'on the eight.', 'Everyone is watching,', 'nobody breathes.']   # 2 + 3, no one-word tail
    assert not any('shot?' in c for c in caps)           # the question line is the closing card, not a caption
    assert all(len(w) <= 3 for _, _, w in st.caps)


def test_estimated_clock_without_vo(tmp_path):
    st = make(tmp_path, vo='none.mp3')
    assert st.est and st.END > 3 and dict((n, s) for n, _, s, _ in ST.qa(st))[2] == 'WARN'


def test_spec_errors(tmp_path):
    with pytest.raises(ValueError, match='unknown spec keys'): make(tmp_path, shots=[])
    with pytest.raises(ValueError, match='move'): make(tmp_path, scenes=[dict(id='a', at='l0', move='zoom', src='s0.png')])


def test_overlay_stays_out_of_ig_zones_with_long_caption(tmp_path):
    st = make(tmp_path, lines=['Unbelievably extraordinary championship.', 'Another line.', 'One more.', 'Would you take the shot?'], hud=dict(label='Times you have missed this', steps=[['l0', 1234567]]))
    for f in range(0, st.N, 5):
        for kind, x0, y0, x1, y1 in st.overlay(f)[1]:
            assert not any(x0 < zx1 and x1 > zx0 and y0 < zy1 and y1 > zy0 for zx0, zy0, zx1, zy1 in ZONES), (kind, f)


def test_cta_text_fails_qa(tmp_path):
    st = make(tmp_path, ig_caption='Play it, link in bio\nWould you take the shot?')
    assert dict((n, s) for n, _, s, _ in ST.qa(st))[9] == 'FAIL'


def test_render_and_qa(tmp_path):
    st = make(tmp_path); od = tmp_path / 'out'; od.mkdir()
    rep = st.render(str(od))
    assert os.path.exists(rep['file']) and rep['vo_over_music_db'] is None
    res = {n: (s, note) for n, _, s, note in ST.qa(st, str(od))}
    assert res[3][0] == 'FAIL'                             # a 5 s story is too short
    for n in (1, 2, 4, 6, 8, 9, 12, 13): assert res[n][0] == 'PASS', (n, res[n])
    a = st.frame(round(st.t('l1') * FPS) + 6); assert a.shape == (1920, 1080, 3)
    q = st.frame(st.N - 1); assert q.mean() < a.mean()      # the question card dims the plate


def test_cli_routes_story_specs(tmp_path, capsys):
    from reels.kit.__main__ import main
    st = make(tmp_path); json.dump(st.S, open(tmp_path / 'reel.json', 'w'))
    with pytest.raises(SystemExit) as e: main(['plan', str(tmp_path), '--work', str(tmp_path)])
    out = capsys.readouterr().out
    assert 'scene s3' in out and 'l3' in out and e.value.code == 1     # 1: the 8 s test story fails the 15 s floor


def test_mono_grade_desaturates(tmp_path):
    st = make(tmp_path); a = st.plate(round(st.t('l2') * FPS) + 2)
    assert np.abs(a[..., 0] - a[..., 2]).mean() < 12        # s1.png is (80, 40, 30): red-brown in colour, near grey in mono


def test_question_rows_break_by_sense():
    fits = lambda s: len(s) <= 18
    assert ST.q_rows('Fair play, or dirty pool?'.split(), fits) == [['Fair', 'play,'], ['or', 'dirty', 'pool?']]
    assert ST.q_rows('Would you sink it, or go home?'.split(), fits) == [['Would', 'you', 'sink', 'it,'], ['or', 'go', 'home?']]
    assert ST.q_rows('Would you want the line?'.split(), fits) == [['Would', 'you'], ['want', 'the', 'line?']]   # no orphan word
    assert ST.q_rows('Paid him?'.split(), fits) == [['Paid', 'him?']]


def test_hud_has_a_backing_box(tmp_path):
    st = make(tmp_path, hud=dict(label='Times', steps=[['l0', 3]]))
    o = st.overlay(st.N // 2)[0]
    assert o[330, 52, 3] > 100 and o[330, 52, :3].max() < 40     # dark, half-opaque, left of the label (below the rounded corner)


def test_align_spreads_a_run_of_unheard_words_over_the_gap():
    out, _ = ST.align(['aaa bcd fgh zzz'], [['aaa', 0.0, 0.3], ['zzz', 1.0, 1.3]])     # no shared letters: bcd, fgh unheard
    (_, _, _), (_, a2, b2), (_, a3, b3), _ = out[0]
    assert (round(a2, 2), round(b2, 2), round(a3, 2), round(b3, 2)) == (0.3, 0.65, 0.65, 1.0)


def test_hook_end_is_read_from_the_audio_not_the_whisper_word_end(tmp_path):
    st = make(tmp_path)
    ws = json.load(open(tmp_path / 'words.json')); ws[4][2] += 0.35                # whisper runs "eight" on into the pause (next word at +0.4)
    json.dump(ws, open(tmp_path / 'words.json', 'w')); st = ST.Story(st.S, str(tmp_path), str(tmp_path))
    assert abs(ST.voiced_end(st, *st.words[0][-1][1:]) - (words_for(LINES)[4][2])) < 0.03


def test_a_jump_past_the_clip_end_holds_its_last_frame(tmp_path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=red:s=108x192:d=0.5:r=30', '-pix_fmt', 'yuv420p', str(tmp_path / 'c.mp4')], check=True)
    st = make(tmp_path); d = st.scenes[1]; d['src'] = 'c.mp4'; d['rate'] = 1.0; d['in'] = 0.2
    px = st.clip_frame(d, d['f1'] - 1)                                                   # 0.2 s + scene length is past the 0.5 s clip
    assert px[960, 540, 0] > 200 and px[960, 540, 1] < 60


def test_hud_hides_on_a_game_scene_until_a_counter_ticks(tmp_path):
    scenes = [dict(id='s1', at='l0', src='s0.png'), dict(id='s2', at='l1', src='s1.png'),
              dict(id='s3', at='l2', src='s1.png', game='the 8 drops'), dict(id='s4', at='l3', src='s0.png')]
    st = make(tmp_path, scenes=scenes, hud=dict(label='Times', steps=[['l0', 3], ['l2.w2', 4]]))
    tick = st.t('l2.w2'); f0 = next(d['f0'] for d in st.scenes if d['id'] == 's3')
    probe = lambda f: st.overlay(f)[0][330, 52, 3]
    assert probe(f0 + 1) == 0                                   # game scene, no tick yet: the action stays clear
    assert probe(round((tick + 0.3) * FPS)) > 100               # the tick shows the HUD
    assert probe(st.scenes[1]['f0'] + 2) > 100                  # drawn scenes keep it


def test_story_mix_has_room_tone_after_the_last_word(tmp_path):
    st = make(tmp_path)
    y, _, _ = st.mix(); tail = y[-int(0.5 * SR):].mean(1)
    assert 20 * np.log10(np.sqrt(np.mean(tail ** 2)) + 1e-12) > -80          # no digital silence at the end


def test_scene_can_hide_the_hud(tmp_path):
    st = make(tmp_path, scenes=[dict(id='s1', at='l0', src='s0.png'), dict(id='s2', at='l1', src='s1.png', hud=False),
                                dict(id='s3', at='l2', src='s1.png'), dict(id='s4', at='l3', src='s0.png')])
    probe = lambda f: st.overlay(f)[0][330, 52, 3]
    assert probe(st.scenes[1]['f0'] + 2) == 0 and probe(st.scenes[2]['f0'] + 2) > 100


def test_scene_can_move_the_caption(tmp_path):
    st = make(tmp_path, scenes=[dict(id='s1', at='l0', src='s0.png', cap_y=760), dict(id='s2', at='l1', src='s1.png'),
                                dict(id='s3', at='l2', src='s1.png'), dict(id='s4', at='l3', src='s0.png')])
    cy = lambda f: [(b[2] + b[4]) / 2 for b in st.overlay(f)[1] if b[0] == 'caption']
    f0 = round((st.caps[0][0] + 0.1) * FPS); f1 = round((next(c for c in st.caps if c[0] >= st.scenes[1]['f0'] / FPS)[0] + 0.1) * FPS)
    assert cy(f0) == [760] and cy(f1) == [ST.CAP['cy']]


def test_hud_box_grows_with_its_live_rows(tmp_path):
    st = make(tmp_path, hud=dict(label='Times', steps=[['l0', 3]], second=dict(label='You', steps=[['l2', 1]])))
    row2 = lambda f: st.overlay(f)[0][ST.HUD['y'] + ST.HUD['gap'] + 60, 52, 3]
    assert row2(round((st.t('l1') + 0.1) * FPS)) == 0 and row2(round((st.t('l2') + 0.3) * FPS)) > 100


def test_story_music_loops_when_the_bed_is_shorter_than_the_reel(tmp_path):
    S.write_wav(str(tmp_path / 'bed.wav'), 0.2 * np.sin(2 * np.pi * 220 * np.arange(SR) / SR))   # a 1 s bed
    st = make(tmp_path, music=dict(file=str(tmp_path / 'bed.wav')))
    _, stems, _ = st.mix(); m = stems['music'].mean(1); late = m[int(0.7 * len(m)):int(0.9 * len(m))]
    assert len(m) > 2 * SR and np.sqrt(np.mean(late ** 2)) > 1e-3


def cover_ink(png, base):
    a = np.asarray(Image.open(png).convert('RGB'), np.int32); ink = np.abs(a - np.array(base)).sum(2) > 60
    ys, xs = np.nonzero(ink); return xs.min(), xs.max(), ys.min(), ys.max()


def test_cover_text_wraps_clear_of_the_action_column(tmp_path):
    st = make(tmp_path, cover=dict(at='l0', text="You can't beat this machine")); png = st.cover(str(tmp_path))
    x0, x1, y0, y1 = cover_ink(png, [round(c * 0.8) for c in (30, 60, 50)])
    assert x1 < 920 and x0 > 160, (x0, x1)
    assert y1 - y0 > 2 * 64, (y0, y1)    # two rows of big caps, not one shrunk line


def test_cover_can_use_its_own_still(tmp_path):
    Image.new('RGB', (768, 1376), (200, 20, 20)).save(tmp_path / 'red.png')
    st = make(tmp_path, cover=dict(at='l0', src='red.png', text='Hi')); px = Image.open(st.cover(str(tmp_path))).getpixel((20, 20))
    assert px[0] > 140 and px[1] < 40, px
