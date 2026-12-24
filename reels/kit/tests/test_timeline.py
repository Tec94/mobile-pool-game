import math
import pytest
from reels.kit.motion import bf
from reels.kit.take import Take
from reels.kit.timeline import Timeline
from conftest import make_take

BPM = 112.345


def tl_of(d, shots, **kw):
    takes = {n: Take(make_take(d, n, **kw.get(n, {}))) for n in {s['take'] for s in shots}}
    return Timeline({'music': {'bpm': BPM}, 'shots': shots}, takes)


def shot(i, take, sync, cut, **kw): return dict(id=i, take=take, sync=sync, cut=cut, **kw)


def test_time_expressions(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'b4'], {'type': 'end', 'at': 'b8'})])
    p = tl.shots[0].take.ev('pocket', 1)['f']
    assert tl.frame(1.2) == 36 and tl.frame('f123') == 123 and tl.frame('f10+2f') == 12
    assert tl.frame('b6.5') == bf(6.5, BPM) and tl.frame('b25-1f') == bf(25, BPM) - 1
    assert tl.frame('s1.pocket:1+3f') == bf(4, BPM) + 3 and tl.frame('t1.pocket:1') == bf(4, BPM)
    assert tl.frame('strike-12f', 0) == pytest.approx(bf(4, BPM) - (p - 11) - 12)
    assert tl.frame('s1.rest') == pytest.approx(bf(4, BPM) + tl.shots[0].take.rest - p)
    assert tl.frame('s1.pocket:1+0.1') == bf(4, BPM) + 3
    for bad in ('pocket:1', 'x1.pocket:1', 's1.flip:1', 'b', 'nonsense!'):
        with pytest.raises(ValueError): tl.frame(bad)


def test_sync_pins_the_event(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['bb:0', 'f30'], {'type': 'end', 'at': 'f90'})])
    s = tl.shots[0]; assert s.reel(s.take.ev('bb', 0)['f']) == pytest.approx(30)


def test_tail_ramp_and_inverse(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'f40'], {'type': 'end', 'at': 'f60'}, ramp={'from': 'pocket:1+8f', 'rate': 3})])
    s = tl.shots[0]; p = s.take.ev('pocket', 1)['f']
    assert s.reel(p + 8) == pytest.approx(48) and s.reel(p + 8 + 30) == pytest.approx(58)   # 3x after the ramp start
    for f in range(0, 60): assert s.reel(s.tf(f)) == pytest.approx(f)


def test_freeze_holds_take_frames(take_dir):
    end = {'type': 'end', 'at': 'f110'}; fz = [{'at': 'bb:0+5f', 'frames': 40}, {'at': 'bb:0+9f', 'frames': 20}]
    s = tl_of(take_dir, [shot('s1', 't1', ['bb:0', 'f20'], end, freeze=fz)]).shots[0]; h = s.take.ev('bb', 0)['f']
    assert s.reel(h) == pytest.approx(20) and s.tf(26) == s.tf(65) == h + 5 and s.tf(66) == pytest.approx(h + 6)   # held, then on in real time
    assert s.tf(70) == s.tf(89) == h + 9 and s.tf(90) == pytest.approx(h + 10) and len(s.held()) == 60
    with pytest.raises(ValueError, match='not both'): tl_of(take_dir, [shot('s1', 't1', ['bb:0', 'f20'], end, freeze=fz, hit_stop={'at': 'bb:0'})])


def test_hit_stop_holds_the_contact(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['bb:0', 'f20'], {'type': 'end', 'at': 'f60'}, hit_stop={'at': 'bb:0', 'frames': 2})])
    s = tl.shots[0]; h = s.take.ev('bb', 0)['f']
    assert s.reel(h) == pytest.approx(20) and s.reel(h + 1) == pytest.approx(23)            # 2 held frames after the contact
    assert s.held() == [21, 22] and s.tf(21) == h and s.tf(22) == h and s.tf(23) == pytest.approx(h + 1)
    with pytest.raises(ValueError, match='hit-stop'):
        tl_of(take_dir, [shot('s1', 't1', ['bb:0', 'f20'], {'type': 'end', 'at': 'f60'}, hit_stop={'at': 'bb:0', 'frames': 4})])


def test_cut_rules(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'b2'], {'type': 'whip', 'at': 'rest+1.5f'}),
                          shot('s2', 't2', ['pocket:1', 'b6'], {'type': 'beat', 'at': 'b8'}),
                          shot('s3', 't3', ['pocket:1', 'b10'], {'type': 'end', 'at': 'b12'})])
    s1 = tl.shots[0]
    assert s1.cut == math.ceil(s1.reel(s1.take.rest) + 1.5) and tl.shots[1].start == s1.cut
    assert tl.shots[1].cut == bf(8, BPM) and tl.END == bf(12, BPM) and tl.N == tl.END + 62      # beat cut on bf
    assert tl.shot_at(s1.cut - 1) == 0 and tl.shot_at(s1.cut) == 1 and tl.take_at(tl.END - 1)[0] == 2
    with pytest.raises(ValueError, match='end'):
        tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'b2'], {'type': 'whip', 'at': 'b4'})])
    with pytest.raises(ValueError, match='before its start'):                              # overlap: a cut before its start
        tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'b4'], {'type': 'beat', 'at': 'b6'}),
                         shot('s2', 't2', ['pocket:1', 'b8'], {'type': 'end', 'at': 'b5'})])


def test_whip_pulls_before_an_app_banner(take_dir):
    # banner 1 f before the cut and the balls at rest: the cut moves to the banner frame
    sh = [shot('s1', 't1', ['pocket:1', 'f30'], {'type': 'whip', 'at': 'rest+2f'}), shot('s2', 't2', ['pocket:1', 'f90'], {'type': 'end', 'at': 'f100'})]
    tk = Take(make_take(take_dir, 't1')); cut = math.ceil(30 + tk.rest - tk.ev('pocket', 1)['f'] + 2)
    ui = round(cut - 1 - 30 + tk.ev('pocket', 1)['f'])
    tl = tl_of(take_dir, sh, t1={'ui': [ui]}); assert tl.shots[0].cut <= cut - 1
    with pytest.raises(ValueError, match='banner'):                                          # more than 2 f: fail
        tl_of(take_dir, sh, t1={'ui': [ui - 4]})


def test_points(take_dir):
    tl = tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'f40'], {'type': 'end', 'at': 'f60'})])
    tk = tl.shots[0].take
    assert tl.pt([10, 20]) == (10, 20) and tl.pt({'pocket': 4}) == tk.hole(4)
    assert tl.pt({'ball': 1}) == tk.m2w(1.0, 0.3) and tl.pt({'ball': 0, 'take': 't1'}) == tk.m2w(1.0, 0.33)
    assert tl.pt({'ev': 'bb:0', 'off': [5, 0]}) == pytest.approx((tk.m2w(1.0, 0.33)[0] + 5, tk.m2w(1.0, 0.33)[1]))
    assert len(tl.pts({'path': 0, 'every': 5})) == 13                                      # 61 samples
    with pytest.raises(ValueError): tl.pt({'ball': 1, 'take': 't1'})                    # potted: not on the table


def test_sync_on_another_shot(take_dir):
    """a sync time may name an earlier shot; a later one is a clear error, not an AttributeError (A10)"""
    tl = tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 'b4'], {'type': 'beat', 'at': 'b8'}),
                          shot('s2', 't2', ['pocket:1', 's1.pocket:1+64f'], {'type': 'end', 'at': 'b12'})])
    assert tl.frame('s2.pocket:1') == pytest.approx(bf(4, BPM) + 64)
    with pytest.raises(ValueError, match='earlier shot'):
        tl_of(take_dir, [shot('s1', 't1', ['pocket:1', 's2.pocket:1'], {'type': 'beat', 'at': 'b8'}),
                         shot('s2', 't2', ['pocket:1', 'b10'], {'type': 'end', 'at': 'b12'})])
