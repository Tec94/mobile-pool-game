import math
import cv2
import numpy as np
import pytest
from PIL import Image, ImageDraw
from reels.kit import draw
from reels.kit.draw import (Face, Slab, Marks, slam_pose, jolt_px, cap_pose, cap_width, end_card, end_boxes, icon_pose,
                            hook_layout, trail, ink_on, lip_of)
from reels.kit.camera import WIDE_C, to_screen
from reels.kit.motion import E_OUT
from reels.kit.take import Take
from reels.kit.timeline import Timeline
from reels.kit.tokens import W, H, SLAB, BALL_R, INK, CHALK, CUE, hexrgb, BALL_COLOUR, GROUND
from conftest import make_take


def test_slam():
    f = lambda j: slam_pose(j / 30)
    assert f(0) == (-60, 1.0) and f(3)[0] == pytest.approx(0, abs=1e-9) and f(3)[1] == pytest.approx(0.93)
    assert min(f(j)[1] for j in range(15)) == pytest.approx(0.93)
    assert abs(f(10)[0]) < 0.05 and abs(1 - f(10)[1]) < 0.01                              # P6's own formula: -0.036 px at t0 + 10
    for j in range(11, 30): assert abs(f(j)[0]) < 0.01 and abs(1 - f(j)[1]) < 0.01
    assert jolt_px(0.15) == pytest.approx(9) and max(jolt_px(j / 300) for j in range(40, 50)) <= 9
    for j in list(range(0, 4)) + list(range(6, 20)): assert jolt_px(j / 30) == 0


def faces():
    return [(10, 'slam', Face({'ball': 1, 'tag': '1 OF 2', 'h': 'Stop shot.'})), (60, 'flip', Face({'ball': 7, 'tag': '2 OF 2', 'h': 'Draw.'})),
            (120, 'out', None)]


def test_flip_rotations():
    sl = Slab(faces()); rot = lambda f: sl.pose(f) and sl.pose(f)[3]
    assert [rot(f) for f in (57, 58, 59)] == [0, 30, 60] and sl.pose(60) is None
    assert [rot(f) for f in (61, 62, 63)] == [-60, -30, 0]
    assert [rot(f) for f in (120, 121, 122)] == [0, 30, 60] and sl.pose(123) is None   # exit: 0 to 90 over 3 f, then gone
    out = np.zeros((H, W, 3), np.float32); sl.draw(out, 60); assert out.max() == 0   # edge-on: nothing drawn


def test_swap_keeps_baselines():
    a = Face({'ball': 4, 'tag': 'Q', 'h': 'Which ball?', 'reserve_sub': True}); b = Face({'ball': 4, 'tag': 'Q', 'h': 'Which ball?', 'sub': 'The 4.'})
    assert a.boxes() == b.boxes()
    Slab([(0, 'slam', a), (40, 'swap', b)])
    with pytest.raises(ValueError, match='reserve_sub'):
        Slab([(0, 'slam', Face({'ball': 4, 'tag': 'Q', 'h': 'Which ball?'})), (40, 'swap', b)])
    with pytest.raises(ValueError): Face({'ball': 1, 'h': 'A headline far too long here'})


def test_slab_pixels():
    for n in (1, 7):
        fc = Face({'ball': n, 'tag': 'TAG', 'h': 'Headline.'}); a = np.asarray(fc.img)
        fill = hexrgb(BALL_COLOUR[n]); w = SLAB[2] - SLAB[0]; h = SLAB[3] - SLAB[1]
        assert np.abs(a[h + 2, w // 2, :3].astype(int) - lip_of(fill)).max() <= 2          # lip
        assert np.abs(a[h // 2, w - 40, :3].astype(int) - fill).max() <= 2                 # face fill
        txt = a[60:200, 190:700, :3].reshape(-1, 3).astype(int)
        want = ink_on(fill); assert want == (INK if n == 1 else CHALK)
        assert (np.abs(txt - want).max(1) <= 6).sum() > 300                                # headline drawn in the luminance-rule colour


def test_chalk_line_and_ring(monkeypatch):
    assert Marks([]).progress({'type': 'line', 't0': 0, 'len': 900}, 6) == pytest.approx(E_OUT(6 / 15), rel=0.01)
    st = {'type': 'strike', 't0': 10}; assert [round(Marks([]).progress(st, 10 + j), 2) for j in range(4)] == [0.28, 0.56, 0.83, 1.0]
    c = WIDE_C; ball = (540, 900)
    m = {'type': 'line', 't0': 0, 't1': 99, 'pts': [(540, 600), (540, 1200)], 'isball': [False, False], 'trim': False}
    out = np.zeros((H, W, 3), np.float32); Marks([m]).draw_one(out, m, 50, c, [ball])
    yy, xx = np.mgrid[0:H, 0:W]; inside = (xx - 540) ** 2 + (yy - 900) ** 2 <= (BALL_R + 1) ** 2
    assert out[inside].max() == 0 and out[1000, 540].max() > 100                            # keep-out disc, line drawn
    m = {'type': 'ring', 't0': 0, 't1': 99, 'xy': (540, 900)}
    monkeypatch.setattr(draw, 'grain_thin', lambda: np.ones((H, W), np.float32))                                      # measure the stroke without grain
    out = np.zeros((H, W, 3), np.float32); Marks([m]).draw_one(out, m, 5, c, [])
    r = np.hypot(xx + 0.5 - 540, yy + 0.5 - 900)[out.max(2) > 0.5 * max(CHALK)]               # px centres
    assert (r.min() + r.max()) / 2 == pytest.approx(BALL_R + 8, abs=1) and r.max() - r.min() == pytest.approx(12, abs=1)


def test_trail(take_dir):
    tk = Take(make_take(take_dir)); tl = Timeline({'shots': [{'id': 's1', 'take': 't1', 'sync': ['strike', 'f0'],
                                                             'cut': {'type': 'end', 'at': 'f60'}}]}, {'t1': tk})
    s = tl.shots[0]; c = WIDE_C; f = round(s.reel(tk.ev('strike')['f'] + 6))
    out = np.zeros((H, W, 3), np.float32); trail(out, tk, tl, 0, {'ball': '0', 'from': 'strike', 'to': 'rest', 'fade': 'tail'}, f, c, [])
    head = tk.ball_at('0', s.tf(f)); lag2 = tk.ball_at('0', s.tf(f) - 2)
    xs = np.nonzero(out[round(head[1])].max(1) > 20)[0]                                     # the cue ball rolls along +x on screen
    assert head[0] > lag2[0] + 30 and xs.max() == pytest.approx(lag2[0] + 6, abs=2)          # head 2 take frames behind (+ cap)
    f = round(s.reel(tk.rest)); g = tk.ball_at('1', 0)
    tr = {'ball': '0', 'from': 'strike', 'to': 'rest', 'fade': 'hold', 'gap_over': ['1']}
    out = np.zeros((H, W, 3), np.float32); trail(out, tk, tl, 0, tr, f, c, [])
    yy, xx = np.mgrid[0:H, 0:W]; assert out[(xx - g[0]) ** 2 + (yy - g[1]) ** 2 < 26 ** 2].max() == 0 and out.max() > 100
    out = np.zeros((H, W, 3), np.float32); trail(out, tk, tl, 0, tr, s.cut - 1, c, []); assert out.max() == 0
    tl = Timeline({'shots': [{'id': 's1', 'take': 't1', 'sync': ['strike', 'f0'], 'ramp': {'from': 'strike', 'rate': 3},
                              'cut': {'type': 'end', 'at': 'f60'}}]}, {'t1': tk})      # P11: under a 3x ramp the tail fades in reel frames
    s = tl.shots[0]; st = tk.ev('strike')['f']; f = round(s.reel(st)) + 6; p = tk.ball_at('0', st + 1)
    out = np.zeros((H, W, 3), np.float32); trail(out, tk, tl, 0, {'ball': '0', 'from': 'strike', 'to': 'rest', 'fade': 'tail'}, f, c, [])
    assert out[round(p[1]) - 3:round(p[1]) + 4, round(p[0]) - 3:round(p[0]) + 4].max() > 50


def test_caption_and_hook():
    assert cap_pose(10, 10, 40)[1] == pytest.approx(0.95) and cap_pose(14, 10, 40)[:2] == (1.0, 1.0)
    assert cap_width([('Draw.', 'w')]) <= 372 < cap_width([('Draw it back.', 'w')])
    sz, floor, rows, boxes = hook_layout({'lines': ['3 balls.', '1 turn.']})
    assert sz <= 129 and sz >= floor == 96 and all(b[2] - b[0] <= 620 and 270 <= b[1] and b[3] <= 1500 for b in boxes)


def test_end_card():
    END = 100; assert icon_pose(END, END)[2] >= 0.34
    a = end_card(END + 26, END); assert np.array_equal(a, end_card(END + 61, END))
    assert np.abs(end_card(END, END) - GROUND).max() > 50                                     # not blank on END
    assert all(b[3] <= 1500 for _, b in end_boxes())


def test_face_and_band_badge():
    """a badge puts a cue disc with ink text where the series ball was, on the slab face and on the cover band"""
    from reels.kit.cover import band
    h = SLAB[3] - SLAB[1]; ring = lambda a, cx, cy, r: a[round(cy), cx + r, :3].astype(int)
    plain = np.asarray(Face({'kind': 'series', 'h': 'Call it.'}, series='call', ep=20).img)
    badge = np.asarray(Face({'kind': 'series', 'h': 'Call it.', 'badge': '?'}, series='call', ep=20).img)
    assert np.abs(ring(badge, 96, h / 2, 52) - CUE).max() <= 3 and np.abs(ring(plain, 96, h / 2, 52) - CUE).max() > 30
    disc = badge[round(h / 2) - 40:round(h / 2) + 40, 56:136, :3].reshape(-1, 3).astype(int)
    assert (np.abs(disc - INK).max(1) <= 20).sum() > 200                                  # the "?" in ink
    b0, _ = band('call', 20); b1, _ = band('call', 20, 'C')
    assert np.abs(b1[125, 114 + 70, :3].astype(int) - CUE).max() <= 3 and np.abs(b0[125, 114 + 70, :3].astype(int) - CUE).max() > 30


def test_band_tag_replaces_series_and_number():
    """B3 covers: a params.tag (LEAGUE NIGHT) showed CALL IT #1 on the cover band; the tag takes the name's place and no #N is drawn"""
    from reels.kit.cover import band
    b0, f0 = band('call', 1); b1, f1 = band('call', 1, '?', 'LEAGUE NIGHT')
    assert f0 == f1 and np.abs(b0[60:190, 830:960, :3].astype(int) - b1[60:190, 830:960, :3].astype(int)).max() > 30
    assert np.abs(b1[60:190, 830:960, :3].astype(int) - np.array(f1)).max() <= 3      # nothing drawn where #N was


def test_tip_count_uses_ink_on_answer_slab():
    """B3 how-tos: the count sub-line was chalk on the cream answer slab (nearly invisible)"""
    from reels.kit.templates import expand
    x = expand({'stem': 't', 'template': 'tip', 'params': {'count': 'Pro: 9 of 10'}})
    assert [f['face']['sub_style'] for f in x['slab'] if f['face'].get('sub') == 'Pro: 9 of 10'] == ['count_ink']


def test_countdown_size_and_place():
    """Pilot 1 review: the countdown digits sat beside balls numbered 3, 2, 1. A caption takes "at" and "size"; the quiz
    template passes countdown_at / countdown_size to all three digits"""
    from reels.kit.draw import draw_cap
    from reels.kit.templates import expand
    def box(size, at):
        out = np.zeros((H, W, 3), np.float32); draw_cap(out, dict(t0=0, t1=30, parts=[['3', 'w']], at=at, size=size), 20)
        ys, xs = np.nonzero(out.max(2) > 0.3); return xs.min(), xs.max(), ys.min(), ys.max()
    a, b = box(63, (516, 1056)), box(150, (720, 1340))
    assert (b[1] - b[0]) > 2 * (a[1] - a[0]) and abs((b[0] + b[1]) / 2 - 720) < 12 and abs((b[2] + b[3]) / 2 - 1340) < 30
    assert cap_width([['3', 'w']], 150) > 2 * cap_width([['3', 'w']])
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'countdown_at': [720, 1340], 'countdown_size': 150}})
    assert [c[3] for c in x['caps']] == [{'tick': True, 'at': [720, 1340], 'size': 150}] * 3


def test_trap_letter_turns_red(monkeypatch):
    """Pilot 1 review: the trap's letter left at b16 and the trap was hard to read. With trap_at the letter dims on the
    answer pot like the other wrong options, then comes back red at full opacity on the trap's trouble frame."""
    from reels.kit.templates import expand
    from reels.kit.tokens import RED
    monkeypatch.setattr(draw, 'grain_thin', lambda: np.ones((H, W), np.float32))
    m = {'type': 'letter', 'text': 'B', 't0': 0, 't1': 99, 'xy': (540, 900), 'dim_at': 10, 'trap_at': 40}
    def px(f):
        out = np.zeros((H, W, 3), np.float32); Marks([m]).draw_one(out, m, f, WIDE_C, []); return out[out.max(2) > 1].max(0)
    lit, dim, red = px(5), px(30), px(45)
    assert dim.max() < 0.7 * lit.max() and np.abs(red - np.array(RED, np.float32)).max() < 3 and red[0] > red[2] + 60
    opts = [{'type': 'letter', 'text': L, 'at': {'ball': b}} for L, b in (('A', 2), ('B', 3), ('C', 1))]
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'options': opts, 'answer': {'take': 'A', 'ball': 1, 'option': 2, 'h': 'C.'},
                                                            'trap': {'take': 'T', 'event': 'bb:8', 'beat': 18, 'h': 'B clips the 8.', 'option': 1,
                                                                     'tease': 'Picked B?', 'tease_sub': 'It looks straight…'}}})
    lt = [m for m in x['marks'] if m['type'] == 'letter']; b = lt[1]
    assert (b['t1'], b['trap_at'], b['dim_at']) == ('b33', 'T.bb:8', 'A.pocket:1') and lt[0]['t1'] == 'b25'


def test_red_blocked_mark_and_countdown_exit(monkeypatch):
    """Pilot 1 d2 review: the white blocked mark read as a kink in the trail (red matches the trap letter), and the
    countdown "1" was still up at the strike while the answer was the 1-ball"""
    from reels.kit.templates import expand
    from reels.kit.tokens import RED
    monkeypatch.setattr(draw, 'grain_thin', lambda: np.ones((H, W), np.float32))
    m = {'type': 'blocked', 't0': 0, 't1': 99, 'pts': [(300, 1200), (540, 900)], 'isball': [False, False], 'blk': (560, 880), 'color': 'red'}
    out = np.zeros((H, W, 3), np.float32); Marks([m]).draw_one(out, m, 20, WIDE_C, [])
    px = out[out.max(2) > 1]; assert len(px) and np.abs(px.max(0) - np.array(RED, np.float32)).max() < 3
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {}}); assert [c[1] for c in x['caps']] == ['b15', 'b16', 'b17-6f']


def test_answer_badge_tick_is_drawn_not_a_missing_glyph():
    face = lambda b: np.asarray(Face(dict(kind='answer', tag='TRY 3', h='It counts.', badge=b)).img)
    assert not np.array_equal(face('\u2713'), face('\ue000'))     # the display font has no check mark: draw it, as the trap's x


def test_pot_ring_inset_draws_the_ring_smaller():
    """gate-shot T3: a pot ring by a side pocket next to the mask is drawn 'ring_in' px inside its P5 radius, so its codec halo stays in QA 24's ring band"""
    c = np.array([1.0, W / 2, H / 2]); edge = lambda o: np.nonzero(o[H // 2, :, 0] > 0.05)[0].max() - W // 2
    a = np.zeros((H, W, 3), np.float32); b = np.zeros((H, W, 3), np.float32)
    draw.pocket_ring(a, c, (W / 2, H / 2), 104, 100); draw.pocket_ring(b, c, (W / 2, H / 2), 104, 100, inset=4)
    r = 30 + 60 * E_OUT(4 / 9); assert abs(edge(a) - (r + 6)) <= 1.5 and edge(a) - edge(b) == pytest.approx(4, abs=1)


def test_a_mask_is_drawn_whole_with_its_shadow():
    """put and down work only where the mask is: the same picture as the full-frame sum, also at the frame's edge"""
    big = draw.blank(); ImageDraw.Draw(big).ellipse([-41, 3001, 263, 3305], fill=255); m = draw.down(big)
    assert np.array_equal(m, np.asarray(big.resize((W, H), Image.BOX), np.float32) / 255)
    out = np.full((H, W, 3), 90, np.float32); draw.put(out, m, alpha=0.8, shadow=True)
    sh = cv2.dilate((m > 0.02).astype(np.uint8) * 255, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))).astype(np.float32) / 255
    sh = cv2.GaussianBlur(sh, (0, 0), 1.0)[..., None] * 0.55 * 0.8; a = (m * draw.grain() * 0.8)[..., None]
    full = (90 * (1 - sh) + np.array(GROUND) * sh) * (1 - a) + np.array(draw.CHALK) * a
    assert np.abs(out - full).max() < 0.01
