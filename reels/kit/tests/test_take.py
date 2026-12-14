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

