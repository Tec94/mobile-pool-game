"""Checks for the drawn-scene library: the IK, the rig's rev 3 limits, and the drawings against the overlay and camera rules
(art-direction.md 5, 6 and 9)."""
import inspect, json, math, os, re
import cv2
import numpy as np
import pytest
from PIL import Image
from reels.story.art.core import ik, dist, render, HUD_BOX, BAND, BAND_X, W, H, INK, NIGHT
from reels.story.art.props import neon
from reels.story.art.stage import WIDE, to_frame
from reels.story.art.figure import figure, rig, CAST, says, crowd_row, crowd_check
from reels.story.art.props import pint
from reels.story.art.core import AMBER, CREAM
from reels.story.art.__main__ import scenes, REPO

SPEC = json.load(open(os.path.join(REPO, 'reels', 'specs', 'story-on-the-eight', 'reel.json')))['scenes']
SCENES = scenes('on-the-eight')   # one load: the scene module's CROWDS and JOINTS fill as these draw
K = 1.2   # drawings are laid out at 1080x1920 and rendered at 1296x2304


@pytest.fixture(scope='module')
def stills(tmp_path_factory):
    """every drawn scene rendered once: id -> RGB array"""
    d = tmp_path_factory.mktemp('stills')
    return {sid: np.asarray(Image.open(render(draw(), str(d / f'{sid}.png'))).convert('RGB'), float)
            for sid, draw in SCENES.items()}


def moves(sid, spec=None):
    """the camera of every spec scene that shows this still, at its first and last frame: (z, P, dx, dy) with the kit's
    plate math (reels/kit/story.py plate): a layout point q lands on (q - P) * z + P + (dx, dy)"""
    out = []
    for d in spec or SPEC:
        if d.get('src') != f'stills/{sid}.png': continue
        mv = d.get('move', 'still')
        for u in (0.0, 1.0):
            z, dx, dy = {'push': (1 + 0.08 * u, 0, 0), 'pull': (1.08 - 0.08 * u, 0, 0), 'pan_l': (1.1, 40 - 80 * u, 0), 'pan_r': (1.1, -40 + 80 * u, 0),
                         'up': (1.1, 0, 60 - 120 * u), 'down': (1.1, 0, -60 + 120 * u), 'still': (1.02 + 0.01 * u, 0, 0), 'shake': (1.06, 7 * (2 * u - 1), 6 * (2 * u - 1))}[mv]
            fx, fy = d.get('focus', [0.5, 0.5]) if mv in ('push', 'pull', 'still') else (0.5, 0.5)
            out.append((d['id'], z * float(d.get('zoom', 1.0)), (fx * W, fy * H), dx, dy))
    return out


def test_ik_bends_within_reach_and_straightens_beyond():
    m, t = ik((0, 0), (0, 100), 60, 60, 1)
    assert abs(dist(m, (0, 0)) - 60) < 1e-6 and abs(dist(m, t) - 60) < 1e-6 and m[0] < 0
    m, t = ik((0, 0), (0, 500), 60, 60, 1)
    assert m == (0, 60) and t == (0, 120)


def test_neon_stays_60px_inside_the_frame_through_the_pull():
    a = inspect.signature(neon).parameters; x0, y0, x1, y1 = (a[k].default for k in ('x0', 'y0', 'x1', 'y1'))
    for z in (1.0, 1.08):     # the kit's pull starts at 1.08 about the frame centre
        for x, y in (to_frame(WIDE, (x0, y0)), to_frame(WIDE, (x1, y1))):
            X, Y = W / 2 + (x - W / 2) * z, H / 2 + (y - H / 2) * z
            assert 60 <= X <= W - 60 and 60 <= Y <= H - 60, (z, X, Y)


def test_pilot_stills_keep_the_calm_zones_calm(stills):
    calm_zones_calm(stills, SPEC)


def calm_zones_calm(stills, spec):
    for sid, rgb in stills.items():
        assert rgb.shape == (2304, 1296, 3), sid
        im = rgb @ [0.299, 0.587, 0.114]
        zoomed = any(d['id'] == sid and d.get('zoom', 1) != 1 for d in spec)
        # the zones where the overlay sits in the layout; a still the spec zooms into is checked only where the camera puts them (below)
        boxes = [] if zoomed else [(HUD_BOX, BAND, 0)]
        # rev 3: also wherever each move puts them on its first and last frame (a zoomed or panned still, s17 on s16)
        for _, z, P, dx, dy in moves(sid, spec):
            q = lambda X, Y: ((X - dx - P[0]) / z + P[0], (Y - dy - P[1]) / z + P[1])
            (a, b), (c, e) = q(*HUD_BOX[:2]), q(*HUD_BOX[2:]); (f, h), (i, j) = q(BAND_X[0], BAND[0]), q(BAND_X[1], BAND[1])
            boxes.append(((a, b, c, e), (h, j), (f, i)))
        for hud, band, bx in boxes:
            x0, y0, x1, y1 = (int(v * K) for v in hud)
            box = (slice(max(0, y0), y1), slice(max(0, x0), x1))
            # HUD box: nothing bright, and no Amber, Cream, Skin or Red at full strength (all have red above 190; lit wall under the cone is ~83)
            assert (im[box] > 120).sum() == 0 and rgb[box][..., 0].max() < 150, f'{sid}: bright or warm shape in the HUD box {hud}'
            # caption band behind the text column: one flat dark shape (Ink, Night, unlit felt, or one flat garment such as the
            # OTS back in #3C4442, luminance ~65: rev 2 allows it, so the mean limit moved from 40 to 70), no bright pixel at all
            cx0, cx1 = (BAND_X[0], BAND_X[1]) if not bx else bx
            band_ = im[int(band[0] * K):int(band[1] * K), int(cx0 * K):int(cx1 * K)]
            assert band_.max() <= 120 and band_.mean() < 70, f'{sid}: caption band not flat and dark ({band_.max():.0f}, {band_.mean():.1f}) at {band}'
        assert im[int(1600 * K):].max() <= 120, f'{sid}: detail under the platform UI (y 1600-1920)'


def test_named_heads_and_lettering_stay_60px_inside_through_every_move(stills):
    """rule 10: on the first and last frame of each move that shows a still, no named head or lettering is cut"""
    sc = scenes('on-the-eight'); [draw() for draw in sc.values()]     # KEEP is filled as each scene draws
    keep = next(iter(sc.values())).__globals__['KEEP']
    assert set(keep) >= {'s01', 's03', 's07', 's09', 's10', 's16'}, sorted(keep)   # every scene with the hero or the buddy's head
    heads_inside(keep, SPEC)


def heads_inside(keep, spec):
    for sid, boxes in keep.items():
        for scene, z, P, dx, dy in moves(sid, spec):
            for x0, y0, x1, y1 in boxes:
                for x, y in ((x0, y0), (x1, y1)):
                    X, Y = (x - P[0]) * z + P[0] + dx, (y - P[1]) * z + P[1] + dy
                    assert 60 <= X <= W - 60 and 60 <= Y <= H - 60, f'{scene} ({sid}): {(x0, y0, x1, y1)} reaches ({X:.0f}, {Y:.0f})'


def test_total_zoom_never_passes_1_2():
    """rev 3 camera rule (art-direction.md 6): zoom x the move's own scale stays at or under 1.2 (no upscaled still)"""
    zoom_capped(SPEC)


def zoom_capped(spec):
    top = {'push': 1.08, 'pull': 1.08, 'pan_l': 1.1, 'pan_r': 1.1, 'up': 1.1, 'down': 1.1, 'still': 1.03, 'shake': 1.06}
    over = [(d['id'], round(top[d.get('move', 'still')] * d.get('zoom', 1.0), 3)) for d in spec
            if not d.get('game') and top[d.get('move', 'still')] * d.get('zoom', 1.0) > 1.2 + 1e-9]
    assert not over, over


def test_no_flat_shape_covers_over_30_percent_of_the_frame(stills):
    """rule 6: no single flat colour region (connected, luminance 30 or more: darkness is negative space) over 30% of the frame"""
    no_big_flat(stills)


def no_big_flat(stills):
    for sid, rgb in stills.items():
        q = rgb.astype(np.int64); key = (q[..., 0] << 16) | (q[..., 1] << 8) | q[..., 2]; N = key.size
        vals, counts = np.unique(key, return_counts=True)
        for v in vals[counts > 0.3 * N]:
            r, g_, b = v >> 16, (v >> 8) & 255, v & 255
            if 0.299 * r + 0.587 * g_ + 0.114 * b < 30: continue
            _, _, stats, _ = cv2.connectedComponentsWithStats((key == v).astype(np.uint8), connectivity=4)
            assert stats[1:, cv2.CC_STAT_AREA].max() <= 0.3 * N, f'{sid}: flat #{v:06X} covers {stats[1:, cv2.CC_STAT_AREA].max() / N:.0%}'


def test_a_lit_cast_member_has_no_ink_or_night_part():
    """rule 4: value separation; shoes, legs and the far arm of a lit figure are Grey or garment mixed with Ink, never Ink or Night"""
    for name, face in (('hero', 'back'), ('hero', 'tq'), ('buddy', 'tq'), ('buddy', 'side')):
        svg, _ = figure(name, 500, 1500, 700, dict(facing=face, dir=1))
        assert INK.lower() not in svg.lower() and NIGHT.lower() not in svg.lower(), (name, face)


def test_the_rig_refuses_short_arms_and_raised_elbows():
    """rule 3: a straight arm drawn under 2.3 head units, or an elbow above the shoulder line, is an error, not a drawing"""
    with pytest.raises(ValueError, match='rule 3'):
        rig(CAST['hero'], 500, 1500, 700, dict(facing='back', straight='LR', armL=(-1.0, 1.0), armR=(-1.0, 1.0)))
    with pytest.raises(ValueError, match='rule 3'):
        rig(CAST['hero'], 500, 1500, 700, dict(facing='back', armL=('at', 300, 900), elbowL=1))
    J = rig(CAST['hero'], 500, 1500, 700, dict(facing='back', straight='LR', armL=(-1.6, 1.8), armR=(-1.6, 1.8)))
    assert dist(J['SL'], J['HL']) >= 2.3 * J['u']


def _scene_globals():
    return SCENES['s02'].__globals__     # the scene module: CROWDS and JOINTS fill as its scenes draw (the stills fixture)


def test_crowds_are_not_clones(stills):
    """rev 4 rule 10.2: in every crowd no two neighbours share a build, head tops step 30-60 frame px, no mirror symmetry,
    no two identical figures, at most one with raised arms; and the check refuses a row of clones"""
    crowds = _scene_globals()['CROWDS']
    assert set(crowds) >= {'s01', 's02', 's09', 's10'}, sorted(crowds)
    for sid, rows in crowds.items():
        for row, k, up in rows:
            crowd_check(row, k, up)
    for bad, up in (([(0, 'extra_avg', 600), (200, 'extra_avg', 640)], 0),                          # same build side by side
                    ([(0, 'extra_avg', 600), (200, 'extra_tall', 610)], 0),                         # a 10 px step
                    ([(0, 'extra_avg', 600), (200, 'extra_tall', 640), (400, 'extra_avg', 600)], 0),   # mirror
                    ([(0, 'extra_avg', 600), (200, 'extra_tall', 640)], 2)):                        # two with arms up
        with pytest.raises(ValueError, match='rule 10.2'):
            crowd_check(bad, 1, up)
    assert len(crowd_row((100, 300, 500, 700, 900), 600, seed=1)) == 5


def test_says_puts_an_open_hand_beside_the_chin_on_the_side_he_faces():
    """rev 4 rule 10.1: the speech hand is centred at chin height, in front of the face edge on the facing side, overlaps
    the head by at most 20%, and its elbow sits below the shoulder"""
    for d in (1, -1):
        base = dict(facing='tq', dir=d, head=-10, shoulders=0.25)
        J = rig(CAST['buddy'], 500, 1800, 1500, says('buddy', 500, 1800, 1500, base))
        u = J['u']; s = 'R' if d > 0 else 'L'; hc, H = J['head'], J['H' + s]
        assert abs(H[1] - (hc[1] + 0.5 * u)) < 0.1 * u, (d, H, hc)
        assert 0.42 * u < (H[0] - hc[0]) * d < 0.8 * u, (d, H, hc)
        assert J['E' + s][1] > J['S' + s][1], (d, J['E' + s], J['S' + s])
        fw, fh = J['pose']['flat'][s]
        pts = [(H[0] + fw / 2 * u * i / 20, H[1] + fh / 2 * u * j / 20) for i in range(-20, 21) for j in range(-20, 21) if i * i + j * j <= 400]
        inside = sum(((x - hc[0]) / (0.42 * u)) ** 2 + ((y - hc[1]) / (0.52 * u)) ** 2 <= 1 for x, y in pts)
        assert inside <= 0.2 * len(pts), (d, inside / len(pts))


def test_the_s16_brace_keeps_the_hands_near_the_spine(stills):
    """rev 4 rule 10.4: braced hands within 1.6 head-widths (0.84 units) of the spine, arms still 2.3 units or longer"""
    J = _scene_globals()['JOINTS']['s16']; u = J['u']; spine = J['neck'][0]
    for s in 'LR':
        assert abs(J['H' + s][0] - spine) <= 1.6 * 0.84 * u, (s, J['H' + s], spine)
        assert dist(J['S' + s], J['H' + s]) >= 2.3 * u, s


def test_every_insert_has_a_second_element_below_y_1300(stills):
    """rev 4 rule 10.5: an insert carries something besides its subject in layout y 1300-1600 (not an empty floor)"""
    for sid in ('s06', 's11', 's12', 's15'):
        L = stills[sid][int(1300 * K):int(1600 * K)] @ [0.299, 0.587, 0.114]
        assert (abs(L - np.median(L)) > 12).mean() >= 0.1, sid


def test_no_gradient_but_the_pool_and_a_pint_is_amber_and_cream():
    """rev 4 rules 10.3 and 10.5: the only gradient in any scene is the pool of light; a glass is an Amber body with a Cream head"""
    for sid, draw in scenes('on-the-eight').items():
        ids = set(re.findall(r'<(?:linear|radial)Gradient[^>]*id="([^"]+)"', draw()))
        assert ids <= {'pool'}, (sid, ids)
    g = pint(100, 100, 120)
    assert AMBER.lower() in g.lower() and CREAM.lower() in g.lower()


def test_a_front_head_is_no_taller_than_its_ellipse(tmp_path):
    """rule 2 regression: a front-facing short head's hairline is a cap on the head, not a second dome above it"""
    from reels.story.art.core import doc, rect
    pose = dict(facing='front', head=-22, armL=(-0.05, 2.55), armR=(-0.05, 2.55))
    svg, J = figure('extra_avg', 500, 1800, 1200, pose, lit=False)
    a = np.asarray(Image.open(render(doc(rect(0, 0, W, H, '#ffffff') + svg), str(tmp_path / 'h.png'))).convert('L'), float)
    top = np.nonzero((a < 128).any(1))[0].min() / K
    assert abs(top - (J['head'][1] - 0.52 * J['u'] * 1.03)) < 6, (top, J['head'])


# ---------------------------------------------------------------- the batch (rev 4): the same per-scene checks on every other drawn reel
BATCH = ['never-missed', 'the-line', 'the-machine', 'hasnt-played', 'dad-412', 'winner-stays-on', 'slop',
         'one-shot-back', 'tab-shot', 'nobody-saw', 'you-at-twenty', 'not-a-word', 'lend-your-cue']     # add a reel here once its scenes file exists


@pytest.fixture(scope='module', params=BATCH)
def batch(request, tmp_path_factory):
    """(scene module globals, spec scenes, id -> RGB still) of one batch reel, every scene rendered once"""
    reel = request.param; sc = scenes(reel); d = tmp_path_factory.mktemp(reel)
    spec = json.load(open(os.path.join(REPO, 'reels', 'specs', 'story-' + reel, 'reel.json')))['scenes']
    st = {sid: np.asarray(Image.open(render(draw(), str(d / f'{sid}.png'))).convert('RGB'), float) for sid, draw in sc.items()}
    return next(iter(sc.values())).__globals__, spec, st


def test_batch_drawn_scenes_are_wired_to_their_stills(batch):
    """every scene with no game clip shows its own drawn still or reuses another scene's, and every drawing is used"""
    G, spec, st = batch
    drawn = [d for d in spec if not d.get('game') and not str(d.get('src', '')).startswith('../')]
    own = {d['id'] for d in drawn if d.get('src') == f"stills/{d['id']}.png"}
    assert own == set(st), (sorted(own ^ set(st)))
    for d in drawn:
        if d['id'] not in own: assert d.get('src') in {f'stills/{i}.png' for i in st}, d['id']   # a callback to a drawing already in the reel


def test_batch_stills_keep_the_calm_zones_calm(batch):
    calm_zones_calm(batch[2], batch[1])


def test_batch_named_heads_and_lettering_stay_60px_inside(batch):
    G, spec, _ = batch
    assert G['KEEP'], 'no KEEP boxes'
    heads_inside(G['KEEP'], spec)


def test_batch_total_zoom_never_passes_1_2(batch):
    zoom_capped(batch[1])


def test_batch_no_flat_shape_covers_over_30_percent(batch):
    no_big_flat(batch[2])


def test_batch_crowds_are_not_clones(batch):
    for sid, rows in batch[0]['CROWDS'].items():
        for row, k, up in rows:
            crowd_check(row, k, up)


def test_batch_inserts_have_a_second_element_below_y_1300(batch):
    G, _, st = batch
    for sid in G.get('INSERTS', ()):
        L = st[sid][int(1300 * K):int(1600 * K)] @ [0.299, 0.587, 0.114]
        assert (abs(L - np.median(L)) > 12).mean() >= 0.1, sid


def test_batch_no_gradient_but_the_pool(batch):
    for sid, draw in batch[0]['SCENES'].items():
        ids = set(re.findall(r'<(?:linear|radial)Gradient[^>]*id="([^"]+)"', draw()))
        assert ids <= {'pool'}, (sid, ids)


def test_cue_and_chalk_take_their_size_from_the_ball():
    """props-scale.md 3: with the plane's ball radius r, a chalk cube is 0.77 r a side and a cue tapers 0.455 r to 1.05 r over 38.5 r"""
    from reels.story.art import props
    props.DRAWN.clear()
    props.chalk(500, 900, r=60); props.chalk(500, 1400, r=60, near=1.3)
    props.cue((100, 1800), (600, 900), r=60); props.cue((100, 1800), (600, 900), r=60, fore=0.6, butt_k=1.3)
    c0, c1, q0, q1 = props.DRAWN
    assert c0['side'] == pytest.approx(0.77 * 60) and c1['side'] == pytest.approx(0.77 * 60 * 1.3)
    assert q0['tip'] == pytest.approx(0.455 * 60) and q0['butt'] / q0['tip'] == pytest.approx(30 / 13, rel=0.01)
    assert q0['length'] == pytest.approx(38.5 * 60) and q1['length'] == pytest.approx(0.6 * 38.5 * 60)
    assert 2.3 <= q1['butt'] / q1['tip'] <= 3.0
    props.cue((0, 900), (0, 100), r=4); assert props.DRAWN[-1]['tip'] == 6   # never under the 6 px minimum
    for bad in (dict(fore=0.5), dict(fore=1.1), dict(butt_k=1.4)):
        with pytest.raises(ValueError): props.cue((0, 0), (0, 500), r=60, **bad)
    with pytest.raises(ValueError): props.chalk(0, 0, r=60, near=1.4)
    props.chalk(0, 0, 90); props.cue((0, 0), (0, 500), 14)   # old calls still draw, with no plane
    assert props.DRAWN[-2]['r'] is None and props.DRAWN[-1]['r'] is None
