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


PLAY = 'Play a free match in your browser: runout.win/play (link in bio).'


def test_play_link_line_in_the_caption_passes_only_with_a_dilemma(tmp_path):
    cap = f'One ball left.\n{PLAY}\nWould you take the shot?'
    assert dict((n, s) for n, _, s, _ in ST.qa(make(tmp_path, ig_caption=cap, dilemma=DILEMMA)))[9] == 'PASS'   # arm C moves the play link into the caption
    assert dict((n, s) for n, _, s, _ in ST.qa(make(tmp_path, ig_caption=cap)))[9] == 'FAIL'
    cap = f'Download it now.\n{PLAY}\nWould you take the shot?'
    assert dict((n, s) for n, _, s, _ in ST.qa(make(tmp_path, ig_caption=cap, dilemma=DILEMMA)))[9] == 'FAIL'  # only that line is let through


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
    assert ST.q_rows('Would you play doubles with your ex?'.split(), fits) == [['Would', 'you', 'play'], ['doubles', 'with'], ['your', 'ex?']]   # three rows: no orphan either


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


def test_game_scene_can_keep_the_hud(tmp_path):
    scenes = [dict(id='s1', at='l0', src='s0.png'), dict(id='s2', at='l1', src='s1.png'),
              dict(id='s3', at='l2', src='s1.png', game='the 8 drops', hud=True), dict(id='s4', at='l3', src='s0.png')]
    st = make(tmp_path, scenes=scenes, hud=dict(label='Times', steps=[['l0', 3]]))
    f0 = next(d['f0'] for d in st.scenes if d['id'] == 's3')
    assert st.overlay(f0 + 1)[0][330, 52, 3] > 100              # hud: true keeps it on a game scene (its plate clears every ball)


def test_hud_plate_fits_its_counters(tmp_path):
    st = make(tmp_path, hud=dict(label='Times', steps=[['l0', 3], ['l1', 12]]))
    ov = st.overlay(next(d['f0'] for d in st.scenes if d['id'] == 's3') + 1)[0]
    assert ov[330, 52, 3] > 100 and ov[330, 400, 3] == 0              # a short counter gets a plate its size, not a dark slab out to x 620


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


# ---------------------------------------------------------------- hybrid test arms: open (A), quiz (B), dilemma (C)
def game_clip(tmp, name='g.mp4', d=12):
    """a live test clip (testsrc2 changes every frame: no still run)"""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', f'testsrc2=s=216x384:d={d}:r=30', '-pix_fmt', 'yuv420p', str(tmp / name)], check=True)
    return name


def opened(tmp, **over):
    game_clip(tmp)
    scenes = [dict(id='s1', at='l0', src='g.mp4', move='still', game='the decisive shot lined up'), dict(id='s2', at='l1', move='shake', src='s1.png'),
              dict(id='s3', at='l2', src='s1.png'), dict(id='s4', at='l3', src='s0.png')]
    return make(tmp, scenes=scenes, **{'open': {}, **over})


def kinds(st, f): return [b[0] for b in st.overlay(f)[1]]


def test_open_puts_the_hook_line_on_screen_from_the_start_and_holds_the_captions(tmp_path):
    st = opened(tmp_path)
    assert 'hook' in kinds(st, 15) and 'caption' not in kinds(st, 15)
    end = ST.voiced_end(st, *st.words[0][-1][1:]) + ST.OPEN['hold']
    assert 'hook' in kinds(st, round(end * FPS) - 2)
    after = round((end + 0.3) * FPS)
    assert 'hook' not in kinds(st, after) and 'caption' in kinds(st, after)


def qa_of(st): return {name: s for _, name, s, _ in ST.qa(st)}


def test_open_qa_passes_a_cold_open_on_a_game_clip(tmp_path):
    r = qa_of(opened(tmp_path))
    for k in ('open: first scene is a game clip', 'open: hook on screen by 0.5 s', 'open: VO starts by 0.5 s', 'open: hook <= 12 words, in safe zones'):
        assert r[k] == 'PASS', k


def test_open_qa_fails_a_still_first_scene(tmp_path):
    assert qa_of(make(tmp_path, open={}))['open: first scene is a game clip'] == 'FAIL'


def test_open_qa_fails_a_long_hook_and_a_late_voice(tmp_path):
    st = opened(tmp_path, open=dict(text='What if you never missed one single ball in your whole long life, not once?'))
    assert qa_of(st)['open: hook <= 12 words, in safe zones'] == 'FAIL'
    ws = json.load(open(tmp_path / 'words.json')); json.dump([[w, a + 0.5, b + 0.5] for w, a, b in ws], open(tmp_path / 'words.json', 'w'))
    st = ST.Story(st.S, str(tmp_path), str(tmp_path))
    assert qa_of(st)['open: VO starts by 0.5 s'] == 'FAIL'


def test_open_qa_fails_a_hook_in_the_ig_top_zone(tmp_path):
    assert qa_of(opened(tmp_path, open=dict(cy=200)))['open: hook <= 12 words, in safe zones'] == 'FAIL'


QUIZ = dict(at='l2', gap=6.0, src='g.mp4', question='Which pocket does he call?', pockets=[[200, 700], [860, 700], [200, 1300]], answer='B')


def quizzed(tmp, q=None, **over):
    game_clip(tmp)
    return make(tmp, quiz={**QUIZ, **(q or {})}, **over)


def test_quiz_stop_shifts_every_later_time_by_the_gap(tmp_path):
    plain = make(tmp_path); st = quizzed(tmp_path)
    T = plain.t('l2')
    assert st.t('l1.w2') == pytest.approx(plain.t('l1.w2'))                    # before the stop: unchanged
    assert st.t('l2') == pytest.approx(T + 6) and st.t('l3.end') == pytest.approx(plain.t('l3.end') + 6)
    assert st.t(T + 0.5) == pytest.approx(T + 6.5) and st.t(1.0) == 1.0           # a number in the VO clock shifts too
    assert st.END == pytest.approx(plain.END + 6)
    d = st.scene_at(round((T + 3) * FPS)); assert d['id'] == 'quiz' and d['src'] == 'g.mp4' and d['hud'] is False
    assert st.scene_at(round((T + 6.1) * FPS))['id'] == 's3'


def test_quiz_must_sit_on_a_scene_cut(tmp_path):
    with pytest.raises(ValueError, match='scene'): quizzed(tmp_path, dict(at='l2.w1'))


def test_quiz_stop_splices_silence_into_the_voice_and_the_bed_plays_on(tmp_path):
    S.write_wav(str(tmp_path / 'bed.wav'), 0.2 * np.sin(2 * np.pi * 220 * np.arange(20 * SR) / SR))
    st = quizzed(tmp_path, music=dict(file=str(tmp_path / 'bed.wav')))
    T = st.stop[0]; _, stems, rep = st.mix(); v, m = stems['voice'], stems['music'].mean(1)
    rms = lambda x, a, b: np.sqrt(np.mean(x[int(a * SR):int(b * SR)] ** 2))
    assert rms(v, T + 0.1, T + 5.9) < 1e-6                                   # the stop: no voice
    w = st.words[2][0]; assert rms(v, w[1] + 0.05, w[2] - 0.05) > 0.05          # line 2 is heard at its shifted time
    assert rms(m, T + 1, T + 5) > 1e-3                                         # the bed plays on under the stop


def test_quiz_count_ticks_on_each_number(tmp_path):
    st = quizzed(tmp_path); _, _, rep = st.mix()
    ticks = [t for k, t in rep['placed'] if k == 'tick']
    assert len(ticks) == 3
    for n, t in zip('321', ticks):
        assert f'count {n}' in kinds(st, round(t * FPS)) and f'count {n}' not in kinds(st, round(t * FPS) - 2), (n, t)   # the tick lands as the number pops


def test_quiz_stop_draws_the_letters_the_question_and_the_reveal(tmp_path):
    st = quizzed(tmp_path); q = st.quiz
    before = q['reveal'] - 10; after = q['reveal'] + 12
    ks = kinds(st, before)
    assert {'letter A', 'letter B', 'letter C', 'quiz'} <= set(ks) and 'caption' not in ks
    box = {b[0]: b for b in st.overlay(before)[1]}['letter B']
    assert abs((box[1] + box[3]) / 2 - (540 + 1.02 * (860 - 540))) < 12             # at its pocket, through the scene's move
    ink = lambda f, k: (lambda o, b: o[round(b[2]):round(b[4]), round(b[1]):round(b[3])])(st.overlay(f)[0], {b[0]: b for b in st.overlay(f)[1]}[k])
    a, b = ink(before, 'letter A'), ink(after, 'letter A')
    assert b[..., 3].mean() < 0.75 * a[..., 3].mean()                                   # the wrong letters dim
    on = ink(after, 'letter B'); on = on[on[..., 3] > 200][:, :3].mean(0)
    assert on[2] > on[0] + 60                                                              # the answer lights blue
    assert 'letter A' not in kinds(st, q['s1'] + 1)                                        # the story resumes clean


QZ = ('quiz: answer is A, B or C', 'quiz: count ticks on its numbers', 'quiz: letters in safe zones', 'quiz: clip runs through the stop')


def test_quiz_qa_passes_a_good_stop_and_leaves_pace_and_dead_air_alone(tmp_path):
    plain = qa_of(make(tmp_path)); r = qa_of(quizzed(tmp_path))
    for k in QZ: assert r[k] == 'PASS', k
    assert r['scene pace'] == plain['scene pace'] and r['no dead air > 1.2 s'] == plain['no dead air > 1.2 s'] == 'PASS'


@pytest.mark.parametrize('q, check', [(dict(answer='D'), QZ[0]), (dict(pockets=[[200, 700], [1000, 1300], [200, 1300]]), QZ[2])])
def test_quiz_qa_fails(tmp_path, q, check):
    assert qa_of(quizzed(tmp_path, q))[check] == 'FAIL'


def test_quiz_qa_fails_a_clip_that_would_freeze(tmp_path):
    st = quizzed(tmp_path); game_clip(tmp_path, 'short.mp4', d=3)
    st = ST.Story({**st.S, 'quiz': {**QUIZ, 'src': 'short.mp4'}}, str(tmp_path), str(tmp_path))
    assert qa_of(st)[QZ[3]] == 'FAIL'


DILEMMA = dict(question='Would you take the shot?', options=['Take it', 'Walk away'], send='Send this to the one who always takes it.')


def test_dilemma_replaces_the_closing_card_and_holds_through_the_tail(tmp_path):
    st = make(tmp_path, dilemma=DILEMMA); q_t = st.t('l3')
    assert st.q_t == pytest.approx(q_t) and not any('shot?' in ' '.join(w) for _, _, w in st.caps)
    end = kinds(st, st.N - 1)
    assert {'dilemma', 'option 1', 'option 2', 'send'} <= set(end) and 'question' not in end
    early = kinds(st, round(q_t * FPS) + 2)
    assert 'dilemma' in early and 'send' not in early                       # the send line waits for the question to be asked
    assert st.frame(st.N - 1).mean() < st.frame(round(q_t * FPS) - 3).mean()  # the plate dims as for the question card


def test_dilemma_qa(tmp_path):
    r = qa_of(make(tmp_path, dilemma=DILEMMA))
    for k in ('dilemma: two options <= 3 words', 'dilemma: send line', 'dilemma: in safe zones'): assert r[k] == 'PASS', k
    r = qa_of(make(tmp_path, dilemma={**DILEMMA, 'options': ['Take the shot right now', 'No'], 'send': ''}))
    assert r['dilemma: two options <= 3 words'] == 'FAIL' and r['dilemma: send line'] == 'FAIL'


@pytest.mark.parametrize('over, msg', [(dict(open=dict(txt='x')), 'open'), (dict(dilemma={**DILEMMA, 'option': []}), 'dilemma'),
                                       (dict(quiz={**QUIZ, 'pocket': []}), 'quiz'), (dict(quiz={k: v for k, v in QUIZ.items() if k != 'pockets'}), 'pockets'),
                                       (dict(quiz={**QUIZ, 'gap': 4.0}), 'reveal')])
def test_arm_keys_are_checked(tmp_path, over, msg):
    game_clip(tmp_path)
    with pytest.raises(ValueError, match=msg): make(tmp_path, **over)


def held_clip(tmp, name='held.mp4'):
    """a clip that never changes: a held aim"""
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x2a6a4a:s=216x384:d=12:r=30', '-pix_fmt', 'yuv420p', str(tmp / name)], check=True)
    return name


def test_quiz_qa_fails_a_held_aim(tmp_path):
    st = quizzed(tmp_path); held_clip(tmp_path)
    st = ST.Story({**st.S, 'quiz': {**QUIZ, 'src': 'held.mp4'}}, str(tmp_path), str(tmp_path))
    assert qa_of(st)[QZ[3]] == 'FAIL'


def test_open_qa_fails_a_held_first_shot(tmp_path):
    st = opened(tmp_path); held_clip(tmp_path)
    st = ST.Story({**st.S, 'scenes': [{**st.S['scenes'][0], 'src': 'held.mp4'}] + st.S['scenes'][1:]}, str(tmp_path), str(tmp_path))
    assert qa_of(st)['open: first scene is a game clip'] == 'FAIL'


def test_open_qa_fails_a_hook_gone_before_half_a_second(tmp_path):
    assert qa_of(opened(tmp_path, open=dict(hold=-2.0)))['open: hook on screen by 0.5 s'] == 'FAIL'


def test_dilemma_question_and_at_set_the_closing_line(tmp_path):
    st = make(tmp_path, dilemma=DILEMMA, question='Something else?')     # the dilemma's question, the last line, is the question line: no caption
    assert not any('shot?' in ' '.join(w) for _, _, w in st.caps)
    assert make(tmp_path, dilemma={**DILEMMA, 'at': 'l2'}).q_t == pytest.approx(st.t('l2'))


def test_quiz_letters_ride_the_clip_zoom(tmp_path):
    st = quizzed(tmp_path, dict(zoom=1.5)); f = st.quiz['reveal'] - 10
    box = {b[0]: b for b in st.overlay(f)[1]}['letter B']
    assert abs((box[1] + box[3]) / 2 - (540 + 1.5 * 1.02 * (860 - 540))) < 12


def test_quiz_letters_pop_in_one_after_another(tmp_path):
    st = quizzed(tmp_path); f = st.quiz['s0'] + ST.STAGGER_WORDS
    assert {'letter A', 'letter B'} <= set(kinds(st, f)) and 'letter C' not in kinds(st, f)


CLOSE = dict(text='Play it on iPhone. Link in bio.', dur=1.5)


def test_close_holds_the_last_frame_and_shows_its_card_after_everything(tmp_path):
    S.write_wav(str(tmp_path / 'bed.wav'), 0.2 * np.sin(2 * np.pi * 220 * np.arange(20 * SR) / SR))
    mu = dict(file=str(tmp_path / 'bed.wav'))
    plain = make(tmp_path, dilemma=DILEMMA, music=mu); st = make(tmp_path, dilemma=DILEMMA, music=mu, close=CLOSE)
    Image.fromarray(np.tile(np.arange(768, dtype=np.uint8)[None, :, None] // 3, (1376, 1, 3))).save(tmp_path / 's0.png')   # a gradient: the move shows
    last = plain.N - 1
    assert st.N == plain.N + round(1.5 * FPS) and st.END == pytest.approx(plain.END + 1.5)
    assert np.array_equal(st.plate(st.N - 1), plain.plate(last))                          # the final frame holds
    assert np.array_equal(st.plate(last - 20), plain.plate(last - 20))                    # the reel before it is unchanged
    assert 'close' not in kinds(st, last) and {'dilemma', 'send'} <= set(kinds(st, plain.N))   # the close starts over the end card
    assert set(kinds(st, st.N - 1)) == {'close'}                                        # which fades out under it: no text on text
    assert 'close' not in kinds(st, plain.N + 3) and 'close' in kinds(st, plain.N + 8)   # the card pops only once the old text is gone
    _, stems, _ = st.mix(); a = int(plain.N / FPS * SR)
    assert not np.abs(stems['voice'][a:]).any() and np.sqrt(np.mean(stems['music'][a:a + SR // 2] ** 2)) > 1e-3   # no voice; the bed plays on
    r = qa_of(st); assert r['close: text in safe zones'] == 'PASS' and r['no CTA, app or price'] == 'PASS' and r['dilemma: in safe zones'] == 'PASS'   # read before the close
    assert qa_of(make(tmp_path, close={**CLOSE, 'cy': 200}))['close: text in safe zones'] == 'FAIL'


def test_close_export_edit_carries_the_hold(tmp_path):
    st = make(tmp_path, close=CLOSE); od = tmp_path / 'out'; od.mkdir(); st.render(str(od))
    ed = tmp_path / 'edit'; ST.export_edit(st, str(od), str(ed))
    assert json.load(open(ed / 'check.json'))['psnr_min'] > 35                          # the last plate runs through the hold


def test_close_line_may_end_the_caption_after_the_question(tmp_path):
    """the with-line caption: a final line exactly "Runout: play it on iPhone. Link in bio." is let through check 9 and check 11
    reads the line before it; anywhere else, or changed, it is checked as before"""
    q = 'One ball left.\nWould you take the shot?\n'
    r = qa_of(make(tmp_path, ig_caption=q + ST.CLOSE_LINE)); assert r['no CTA, app or price'] == 'PASS' and r['ig caption ends on question'] == 'PASS'
    assert qa_of(make(tmp_path, ig_caption=f'One ball left.\n{ST.CLOSE_LINE}\nWould you take the shot?'))['no CTA, app or price'] == 'FAIL'
    assert qa_of(make(tmp_path, ig_caption=q + 'Runout: play it on iPhone. Link in bio!'))['no CTA, app or price'] == 'FAIL'
    assert ST.CLOSE_LINE == 'Runout: play it on iPhone. Link in bio.'


def test_the_hook_line_does_not_return_as_a_caption(tmp_path):
    """the hook card is line 0: once it has left, no caption of that line flashes in the frames before line 1"""
    st = opened(tmp_path, open=dict(hold=0.0)); f1 = round(st.words[1][0][1] * FPS)
    assert f1 > st.open['exit'] and not [f for f in range(f1) if 'caption' in kinds(st, f)]
    assert 'caption' in kinds(st, f1 + 2)


def test_open_full_shows_the_whole_hook_on_frame_0(tmp_path):
    """opt-in open.full: the card is at rest, full size and opacity, from frame 0; without it the card still pops in. open.cx moves it aside"""
    st = opened(tmp_path, open=dict(full=True)); o0, b0 = st.overlay(0); o1, b1 = st.overlay(30)
    hook = lambda b: [x for x in b if x[0] == 'hook']
    y0, y1 = int(hook(b0)[0][2]), int(hook(b0)[-1][4]); assert hook(b0) == hook(b1) and np.array_equal(o0[y0:y1], o1[y0:y1]) and o0[y0:y1, :, 3].max() == 255
    pop = opened(tmp_path, open={}); assert pop.overlay(0)[0][y0:y1, :, 3].max() < 128
    left = hook(opened(tmp_path, open=dict(full=True, cx=400, maxw=600)).overlay(0)[1]); mid = [(x[1] + x[3]) / 2 for x in left]
    assert all(abs(m - 400) < 1 for m in mid)


def test_open_full_draws_no_caption_band_under_the_hook(tmp_path):
    """with open.full the dark caption band waits for the first caption: under the hook card it is a stripe across the table"""
    y = round(ST.CAP['cy']); st = opened(tmp_path, open=dict(full=True)); f1 = round(st.words[1][0][1] * FPS) + 3
    assert st.overlay(0)[0][y, 5, 3] == 0 and st.overlay(f1)[0][y, 5, 3] > 90
    assert opened(tmp_path, open={}).overlay(0)[0][y, 5, 3] > 90            # other reels keep it


def test_cover_dim_is_a_setting(tmp_path):
    """cover.dim: how far the cover picture is darkened under its text (default 0.8)"""
    px = lambda **c: np.asarray(Image.open(make(tmp_path, cover=dict(at='l0', src='s1.png', text='', **c)).cover(str(tmp_path))))[5, 5]
    assert list(px()) == [64, 32, 24] and list(px(dim=1.0)) == [80, 40, 30]


def test_card_dim_is_a_setting(tmp_path):
    """card_dim: how far the picture is darkened behind the question card and the close card (default 0.55)"""
    def dims(**kw):
        st = make(tmp_path, close=CLOSE, **kw); f = st.cl['f']; return [int(st.overlay(k)[0][500, 5, 3]) for k in (f - 1, st.N - 1)]
    assert dims() == [140, 140] and dims(card_dim=0.3) == [76, 76]


def test_the_brand_slab_shows_only_in_its_times_and_inside_the_zones(tmp_path):
    st = make(tmp_path, brand=[['l1', 'l2']], sfx=[['l3', 'logo', -3]]); f0, f1 = (round(st.t(x) * FPS) for x in ('l1', 'l2'))
    kinds = lambda f: [b[0] for b in st.overlay(f)[1]]
    assert 'brand' not in kinds(f0 - 1) and 'brand' in kinds(f0 + 8) and 'brand' not in kinds(f1)
    assert not any(ST.in_zones(b) for b in st.overlay(f0 + 8)[1] if b[0] == 'brand')
    assert [k for k, _ in st.mix()[2]['placed']] == ['logo']


def test_only_a_maker_reel_may_name_the_app_and_it_never_says_free(tmp_path):
    nine = lambda line, **o: next(r[2] for r in ST.qa(make(tmp_path, lines=[line] + LINES[1:], **o)) if r[0] == 9)
    assert nine('Try it on iPhone today. Link in bio.') == 'FAIL' and nine('Try it on iPhone today. Link in bio.', maker=True) == 'PASS'
    assert nine('It is free on iPhone.', maker=True) == 'FAIL' and nine('Play it for $4.99.', maker=True) == 'FAIL'


def test_a_render_in_parts_has_every_frame_once(tmp_path):
    st = make(tmp_path, lines=['You are on.', 'Go.', 'Now.', 'Take it?'], hud=None, hl=[], question='Take it?', sfx=[]); od = tmp_path / 'out'; od.mkdir(); grey = {}
    for jobs in (1, 3):
        st.render(str(od), jobs)
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(od / 'story-test.mp4'), '-vf', 'scale=27:48', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
        grey[jobs] = np.frombuffer(raw, np.uint8).reshape(-1, 48, 27).astype(int)
    assert len(grey[1]) == len(grey[3]) == st.N and np.abs(grey[1] - grey[3]).mean() < 1
    assert not [p for p in os.listdir(od) if '.video.mp4' in p]
