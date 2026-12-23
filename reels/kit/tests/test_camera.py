import math, random
import numpy as np
import pytest
from reels.kit.camera import Camera, framing, band_ok, in_box, mask_of, mask_rows_cols, to_screen
from reels.kit.motion import bf
from reels.kit.take import Take
from reels.kit.timeline import Timeline
from reels.kit.tokens import BOX, H, MASK_X, MASK_Y, MASK_YB, MASK_RAMP, SCALE_MAX_HIRES
from conftest import make_take

BPM = 112.345


@pytest.fixture
def cam(take_dir):
    takes = {n: Take(make_take(take_dir, n, pot_t=0.9, rest_t=1.2)) for n in ('t1', 't2')}
    spec = {'music': {'bpm': BPM}, 'shots': [
        {'id': 's1', 'take': 't1', 'sync': ['pocket:1', 'b2'], 'frame': 'wide', 'cut': {'type': 'whip', 'at': 'rest+1f'}},
        {'id': 's2', 'take': 't2', 'sync': ['pocket:1', 'b6'], 'frame': {'pts': [{'ball': 0}, {'ball': 1}, {'pocket': 4}]},
         'creep': 0.02, 'cut': {'type': 'end', 'at': 'b9', 'dive': {'pocket': 4}}}]}
    tl = Timeline(spec, takes); return Camera(tl)


def test_framing_random_point_sets():
    rnd = random.Random(7)
    for _ in range(50):
        pts = [(rnd.uniform(120, 760), rnd.uniform(500, 1500)) for _ in range(rnd.randint(2, 5))]
        x0 = min(p[0] for p in pts); y0 = min(p[1] for p in pts)
        pts = [(x0 + (x - x0) * 0.6, y0 + (y - y0) * 0.6) for x, y in pts]       # sets a shot could frame
        try: c = framing(pts)
        except ValueError: continue
        assert all(in_box(c, p) for p in pts) and 1.12 - 1e-9 <= c[0] <= SCALE_MAX_HIRES and band_ok(c)
    with pytest.raises(ValueError, match='s9'): framing([(110, 200), (780, 1590)], name='s9')


def test_mask_covers_the_hud_and_power_bar():
    c = np.array([1.3, 500.0, 400.0]); rows, cols = mask_rows_cols(c)
    x1, y1 = to_screen(c, (MASK_X, MASK_Y))
    assert (rows[:int(y1 - MASK_RAMP)] == 1).all() and (cols[int(math.ceil(x1 + MASK_RAMP)):] == 1).all()
    assert (rows[int(math.ceil(y1)):] == 0).all() and (cols[:int(x1)] == 0).all()


def test_mask_covers_the_bottom_hud():
    """the aim slider and spin ball under the table (world y > 1690) are masked like the top HUD (Pilot 2 review L1)"""
    c = np.array([1.3, 500.0, 1200.0]); rows, cols = mask_rows_cols(c)
    y1, y2 = to_screen(c, (MASK_X, MASK_Y))[1], to_screen(c, (MASK_X, MASK_YB))[1]
    assert y2 < H - MASK_RAMP and (rows[int(math.ceil(y2 + MASK_RAMP)):] == 1).all()
    assert (rows[max(0, int(math.ceil(y1))):int(y2)] == 0).all()


def test_creep(cam):
    a, b, amt = cam.creeps[0]; s0 = cam.frames[1][0]
    assert a >= cam.tl.shots[1].start + 14                                              # the whip has settled
    assert cam.base(b)[0] == pytest.approx(s0 * 1.02, abs=0.0005 * s0)
    # the 0.1% step limit holds on the ramp; the S-cam return of 2% after the pot steps up to 0.28% a frame (CHANGES.md)
    sc = [cam.base(f)[0] for f in range(int(a), int(b) + 1)]
    assert max(abs(y / x - 1) for x, y in zip(sc, sc[1:])) <= 0.001
    assert cam.base(b + 17)[0] == pytest.approx(s0, rel=0.001)


def test_whip(cam):
    start, tgt, how, kind = [m for m in cam.moves if m[3] == 'whip'][0]
    assert how == 'spring' and start == cam.tl.shots[1].start - 3                     # cut = start + 3
    a = cam.frames[0]; ctr = (tgt[1], tgt[2])
    assert math.dist(to_screen(a, ctr), (540, 960)) <= 600
    for f in range(int(start), int(start) + 40):
        c = cam.base(f)
        if f >= start + 17: assert math.dist(to_screen(c, ctr), (540, 960)) <= 2
        # overshoot: never past the target by more than 1 px along the move
        d = np.array(to_screen(c, ctr)) - (540, 960); v = np.array(to_screen(a, ctr)) - (540, 960)
        assert -np.dot(d, v) / np.linalg.norm(v) <= 1.0


def test_gulp(cam):
    P, p = cam.gulps[1]; base = lambda f: cam.base(f)[0]
    assert cam(P)[0] >= 1.025 * base(P) and cam(P + 1)[0] == pytest.approx(1.04 * base(P + 1), rel=1e-3)
    assert max(cam(P + j)[0] / base(P + j) for j in range(12)) == pytest.approx(cam(P + 1)[0] / base(P + 1))
    for j in range(10, 16): assert cam(P + j)[0] == pytest.approx(base(P + j), rel=0.002)
    q = [to_screen(cam(P + j), p) for j in range(12)]
    q0 = [to_screen(cam.base(P + j), p) for j in range(12)]
    assert max(math.dist(x, y) for x, y in zip(q, q0)) <= 0.5


def test_dive(cam):
    start, p = cam.dive; end = cam.tl.END
    assert start == end - 10
    sc = [cam(f)[0] for f in range(int(start), end + 1)]
    assert all(y >= x for x, y in zip(sc, sc[1:])) and sc[10] == pytest.approx(34.0)
    assert to_screen(cam(end), p) == pytest.approx((540, 960), abs=0.01)
    assert cam.samples(start + 1) and len(cam.samples(start + 5)) == 33


def two_shot(d, s1=None, s2=None, hook=None, **top):
    takes = {n: Take(make_take(d, n, pot_t=0.9, rest_t=1.2)) for n in ('t1', 't2')}
    spec = {'music': {'bpm': BPM}, 'hook': hook, 'shots': [
        dict({'id': 's1', 'take': 't1', 'sync': ['pocket:1', 'b4'], 'frame': 'wide', 'follow': {'at': 'strike+3f'}, 'cut': {'type': 'beat', 'at': 'b8'}}, **(s1 or {})),
        dict({'id': 's2', 'take': 't2', 'sync': ['pocket:1', 'b11'], 'frame': {'same': 's1'}, 'cut': {'type': 'end', 'at': 'b13'}}, **(s2 or {}))], **top}
    return Camera(Timeline(spec, takes))


def test_same_keeps_the_outgoing_camera(take_dir):
    """3.2: a beat cut into a "same" shot keeps the camera the outgoing shot holds (the follow), not its base framing (wide)"""
    cam = two_shot(take_dir); f = cam.tl.shots[1].start
    assert cam.base(f - 1)[0] > 1.1 and np.allclose(cam.base(f - 1), cam.base(f), rtol=1e-4)
    with pytest.raises(ValueError, match='the shot before'): two_shot(take_dir, s2={'frame': {'same': 's2'}})


def test_close_pull_opens_on_the_balls(take_dir):
    """5.4: close_pull frames f0 on the decisive balls and springs out to the shot's framing (wide) by f17"""
    cam = two_shot(take_dir, s1={'follow': None}, hook={'lines': ['x'], 'open': 'close_pull'})
    assert cam(0)[0] >= 1.12 and math.dist(to_screen(cam(17), (540, 960)), (540, 960)) <= 2 and cam(17)[0] == pytest.approx(1.0, abs=0.002)


def test_strike_sync_framing_holds_the_pocket(take_dir):
    """the default framing of a shot synced on its strike still takes the first pot after it (P8)"""
    cam = two_shot(take_dir, s1={'sync': ['strike', 'b2'], 'follow': {}, 'creep': 0})
    assert cam.tl.shots[0].take.hole(4) in cam.default_pts(0)


def test_creep_needs_a_strike_before_the_sync(take_dir):
    with pytest.raises(ValueError, match='s1: creep'): two_shot(take_dir, s1={'sync': ['strike', 'b2'], 'creep': 0.02})


def test_creep_after_the_pot(take_dir):
    """Pilot 2 review d3 P1: a second creep from P + 10 f to END keeps the held frames after the last pot alive"""
    c = two_shot(take_dir, s2={'creep': [0.02, {'amount': 0.03, 'from': 'pocket:1+10f', 'to': 'b13'}]})
    (a1, b1, m1), (a2, b2, m2) = c.creeps; P = c.tl.frame('pocket:1', 1)
    assert (m1, m2) == (0.02, 0.03) and b1 == P and a2 == P + 10 and b2 == bf(13, BPM)
    assert c.base(b2)[0] == pytest.approx(c.path(b2)[0] * 1.03, rel=1e-4)


def test_second_follow_tracks_the_cue_ball(take_dir):
    """Pilot 1 review: the answer's cue ball rolled on under the slab for 12 still frames. "follow" may be a list: a second
    follow after the pot reframes on its own points"""
    two = [{'at': 'strike+3f'}, {'at': 'pocket:1+2f', 'pts': [[300, 900], [700, 1250]], 'smin': 1.0, 'smax': 1.0}]
    cam = two_shot(take_dir, s1={'follow': two}); s = cam.tl.shots[0]; f = round(cam.tl.frame('pocket:1+2f', 0))
    assert [m[3] for m in cam.moves].count('follow') == 2 and cam.base(f + 30)[0] == pytest.approx(1.0, abs=1e-3)
    assert cam.base(f - 1)[0] > 1.1 and all(in_box(cam.base(f + 30), p) for p in ((300, 900), (700, 1250)))


def test_blur_never_crosses_a_cut(take_dir):
    """Pilot 1 d2 f252: a second follow left a framing the beat cut jumped away from, and the cut frame's blur blended
    both framings. No blur sub-frame comes from the other side of a cut."""
    two = [{'at': 'strike+3f'}, {'at': 'pocket:1+2f', 'pts': [[300, 900], [700, 1250]], 'smin': 1.0, 'smax': 1.0}]
    cam = two_shot(take_dir, s1={'follow': two}, s2={'frame': 'wide'}); C = cam.tl.shots[1].start
    assert math.dist(cam.base(C - 1)[1:], cam.base(C)[1:]) > 20                              # the cut jumps the camera
    for f in (C - 1, C, C + 1): assert all((f < C) == (f + o < C) for o in cam.samples(f))


class Holes:
    """a take's pocket centres only (world px)"""
    def __init__(self, x4, x5, y1, y0): self.h = {0: (x4 - 20, y0), 1: (x4 - 20, y1), 4: (x4, (y0 + y1) / 2), 5: (x5, (y0 + y1) / 2)}
    def hole(self, k): return self.h[k]


MATCH = Holes(818.9338, 69.0846, 234.1393, 1613.6309)       # the 8-ball match capture the MASK_* constants were set on
CAREER = Holes(798.1702, 89.8495, 338.4736, 1641.5657)      # a career capture: a smaller, lower table under a "Made: 1 of 6" bar (world y 162-262)


def test_mask_of_a_match_take_is_the_constants():
    assert np.allclose(mask_of(MATCH), (MASK_X, MASK_Y, MASK_YB), atol=0.01) and mask_of(None) == (MASK_X, MASK_Y, MASK_YB)


def test_mask_follows_a_career_table():
    """gate-shot review: the career "Made" bar (world y 162-262) showed between the HUD mask and the table's top rail
    (world y 278); the masks follow the take's table, so the bar is Ground and the rails are not"""
    c = np.array([1.12, 444.0, 990.0]); rows, cols = mask_rows_cols(c, CAREER)
    assert rows[int(to_screen(c, (0, 246))[1])] == 1 and rows[int(math.ceil(to_screen(c, (0, 278))[1]))] == 0
    assert rows[int(to_screen(c, (0, 1745))[1])] == 1 and rows[int(to_screen(c, (0, 1702))[1])] == 0    # aim slider masked, bottom rail kept
    assert cols[int(to_screen(c, (888, 0))[0])] == 1 and cols[int(to_screen(c, (838, 0))[0])] == 0      # power bar masked, right rail kept


def test_career_bar_edge_is_not_in_the_mask_ramp():
    """gate-shot blind review: a faint line above the table after the pull-out; the "Made" bar's bottom edge (world y 260)
    and its shadow (to 270) sat in the top mask's ramp, 5 world px above the rail (276), so they showed at half strength"""
    c = np.array([1.12, 444.0, 990.0]); rows, _ = mask_rows_cols(c, CAREER)
    assert all(rows[int(to_screen(c, (0, y))[1])] == 1 for y in (259, 262, 266, 269.5))
    assert rows[int(math.ceil(to_screen(c, (0, 276))[1]))] == 0                                         # the rail is kept
    m_rows, _ = mask_rows_cols(c, MATCH); assert np.array_equal(m_rows, mask_rows_cols(c)[0])          # the match layout keeps its ramp


def test_close_pull_takes_its_own_framing(take_dir):
    """a close_pull "pull" frames f0 like a shot's "frame" (pts and limits): a full-bleed table at f0, not the default balls"""
    cam = two_shot(take_dir, s1={'follow': None}, hook={'lines': ['x'], 'open': 'close_pull',
                                                        'pull': {'pts': [{'pocket': 4}], 'smin': 1.38, 'smax': 1.38}})
    assert cam(0)[0] == pytest.approx(1.38) and in_box(cam(0), cam.tl.shots[0].take.hole(4))


def test_clean_masks_are_full_from_the_slab_on(take_dir):
    """quiz-pocket-1 review: at s 1.0 the scoreboard and power bar stayed on beside the slab; "clean" masks everything
    outside the table once the slab has landed, at any zoom, and nothing before it"""
    slab = [{'at': 'b2', 'in': 'slam', 'face': {}}]; t0 = bf(2, BPM); wide = np.array([1.0, 540.0, 960.0])
    old, cam = (two_shot(take_dir, s1={'follow': None}, slab=slab, **k) for k in ({}, {'clean': True}))
    assert old.mask(t0 + 60, wide) == 0 and cam.mask(t0, wide) == 0 and cam.mask(t0 + 3, wide) == 1
    early = two_shot(take_dir, s1={'follow': None}, slab=slab, clean='b1'); assert early.mask(bf(1, BPM) + 3, wide) == 1   # a time: masks from there, before the slab
    rows, cols = mask_rows_cols(wide, clean=True)
    assert (rows[:144] == 1).all() and rows[168] == 0 and (cols[888:] == 1).all() and (cols[27:863] == 0).all() and (cols[:6] == 1).all()   # score chips end y 143, power bar starts x 888, table x 24-864

def test_clean_gulp_has_no_double_exposure(take_dir):
    """quiz-pocket-1 f171, f306, f325: the gulp starts at full size on the pot frame, so its blur samples from before the
    pot showed the table twice; a "clean" reel's samples stay on one side of the pot"""
    cam = two_shot(take_dir, s1={'follow': None}, slab=[{'at': 'b2', 'in': 'slam', 'face': {}}], clean=True)
    for P, _ in cam.gulps: f = math.ceil(P); assert all(f + o >= P for o in cam.samples(f)), f
