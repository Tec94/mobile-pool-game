import math
import pytest
from reels.kit.motion import spring, bump, E_OUT, E_INOUT, bf, read_time, gravity
from reels.kit.tokens import S_CAM, S_POP, S_BOUNCE, S_LAND

S_CAM_F = [0, .053, .172, .313, .451, .575, .679, .764, .830, .880, .918, .945, .964, .977, .986, .992, .996, .998, 1.000]
S_POP_F = [0, .114, .355, .612, .823, .968, 1.049, 1.081, 1.080]


def test_spring_tables():
    for f, v in enumerate(S_CAM_F): assert spring(f / 30, *S_CAM) == pytest.approx(v, abs=0.001)
    for f, v in enumerate(S_POP_F): assert spring(f / 30, *S_POP) == pytest.approx(v, abs=0.001)


@pytest.mark.parametrize('k,c,over', [(*S_CAM, 0.001), (*S_POP, 0.083), (*S_BOUNCE, 0.208), (*S_LAND, 0.120)])
def test_spring_overshoot(k, c, over):
    peak = max(spring(i / 1000, k, c) for i in range(2000))
    assert peak - 1 == pytest.approx(over, abs=0.002)


@pytest.mark.parametrize('k,c', [S_CAM, S_POP, S_BOUNCE, S_LAND])
def test_closed_form_matches_sim(k, c):
    # a 120 Hz semi-implicit Euler is 3-6% off these springs (its own step error); 2400 Hz holds the spec's 0.5%
    x, v, dt = 0.0, 0.0, 1 / 2400
    for step in range(1, 2401):
        v += (k * (1 - x) - c * v) * dt; x += v * dt
        if step % 80 == 0: assert abs(spring(step * dt, k, c) - x) <= 0.005


def test_bezier():
    for e in (E_OUT, E_INOUT):
        assert e(0) == 0 and e(1) == 1
        ys = [e(i / 100) for i in range(101)]
        assert all(b >= a - 1e-9 for a, b in zip(ys, ys[1:]))
    assert gravity(0) == 0 and gravity(1) == 1 and gravity(0.5) == 0.75


def test_bump_peak():
    ts = [i / 10000 for i in range(1, 3000)]; t = max(ts, key=bump)
    assert bump(t) == pytest.approx(1.0) and t == pytest.approx(0.069, abs=0.001)
    want = [0.757, 0.999, 0.873, 0.566, 0.234, -0.023, -0.168, -0.208, -0.176, -0.110, -0.042]
    for j, v in enumerate(want): assert bump((j + 1) / 30) == pytest.approx(v, abs=0.002)


def test_beat_frames():
    want = {2.5: 40, 6.5: 104, 11: 176, 14: 224, 18: 288, 21: 336, 22: 352, 23: 369, 24: 385, 25: 401, 26: 417}
    for n, f in want.items(): assert bf(n, 112.345) == f


def test_read_time():
    assert read_time('Bank.') == 0.8 and read_time('2,485 of 2,546: no pot') == pytest.approx(1.55)
    assert read_time("5 OF 5 That's a runout.") == pytest.approx(1.3)                        # a slab counter is one group
