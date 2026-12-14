import pytest
from reels.kit.take import Take
from conftest import make_take


def test_take_events_are_lag_corrected(take_dir):
    tk = Take(make_take(take_dir))
    assert tk.ev('strike')['f'] == 11 and tk.ev('pocket', 1)['f'] == tk.ev('pocket', 1)['frame'] + 3
    assert tk.ev('snd', None, 1)['f'] == tk.ev('bb')['f']                                   # the clack
    assert tk.fpt == pytest.approx(31.25) and tk.rest == pytest.approx(11 + 0.9 * 31.25)
    assert tk.ball_at('0', 0) == pytest.approx(tk.m2w(1.0, 0.7)) and tk.ball_at('0', 40) == pytest.approx(tk.m2w(1.0, 0.33))
    assert tk.hole(4) == pytest.approx((1169.8 / 1.5 + 0.065 * 601.0333, 2393.4 / 1.5 - 1.1176 * 601.0333), abs=0.01)


def test_missing_sidecar_names_the_path(tmp_path):
    import pytest
    with pytest.raises(FileNotFoundError, match='no take sidecar at .*t9.json'): Take(str(tmp_path / 't9'))


def test_snd_events_take_their_own_lag(take_dir):
    tk = Take(make_take(take_dir, 't1')); snd = {e['k']: e for e in tk.events if e['t'] == 'snd'}
    assert snd['cue']['f'] == snd['cue']['frame'] + tk.lag['strike'] and snd['pocket']['f'] == snd['pocket']['frame'] + tk.lag['pocket']


def test_check_take_fails_on_a_timed_out_capture(take_dir, monkeypatch):
    from reels.kit import take as T
    tk = Take(make_take(take_dir, 't1')); tk.side['timedOut'] = True
    monkeypatch.setattr(T, 'duplicates', lambda t: []); monkeypatch.setattr(T, 'judder', lambda t: ([], 0))
    ok, lines = T.check_take(tk); assert not ok and any('timed out' in l for l in lines)
