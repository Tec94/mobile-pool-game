"""The launch reel as a runout spec (reels/specs/launch-runout) on the 5 launch takes in RUNOUT_TAKES. The engine paths
come from tools/sweep.mjs on this repo (node). QA 18 is not run: these takes carry the capture judder."""
import json, os, shutil, subprocess
import pytest
from reels.kit import qa as Q
from reels.kit.render import Reel, load_spec, encode

TAKES = os.environ.get('RUNOUT_TAKES')
pytestmark = pytest.mark.skipif(not TAKES, reason='set RUNOUT_TAKES to the launch takes (t1..t5 .mp4/.json/.spec.json)')
HERE = os.path.dirname(os.path.abspath(__file__)); KIT = os.path.dirname(HERE); REELS = os.path.dirname(KIT)


@pytest.fixture(scope='module')
def launch(tmp_path_factory):
    w = tmp_path_factory.mktemp('launch'); tk = w / 'takes'; tk.mkdir()
    for t in ('t1', 't2', 't3', 't4', 't5'):
        os.symlink(os.path.join(TAKES, t + '.mp4'), tk / f'{t}.mp4')
        for x in ('.json', '.spec.json'): shutil.copy(os.path.join(TAKES, t + x), tk / f'{t}{x}')
        subprocess.run(['node', os.path.join(REELS, 'tools', 'sweep.mjs'), 'paths', str(tk / f'{t}.spec.json'), '--take', str(tk / f'{t}.json'),
                        '--json', str(tk / f'{t}.paths.json')], check=True, capture_output=True,
                       env=dict(os.environ, REPO=os.environ.get('REPO', os.path.dirname(REELS))))
    spec, base = load_spec(os.path.join(REELS, 'specs', 'launch-runout')); return Reel(spec, base, str(w))


def test_frames(launch):
    tl = launch.tl
    assert [round(f) for f, _, _ in tl.pots()] == [40, 104, 176, 224, 288]
    assert [s.cut for s in tl.shots[:-1]] == [50, 123, 189, 234]
    assert (launch.END, launch.N) == (417, 479)


def test_qa_19_to_21_and_24(launch):
    od = os.path.join(launch.work, 'out'); os.makedirs(od); encode(launch, os.path.join(od, 'launch-runout.mp4'))
    res = Q.run(launch, od, only={19, 20, 21, 24})
    aim = lambda r: r[0] == 20 and r[2] == 'WARN' and all('aim hold' in x for x in r[3].split('; '))   # the launch's short aim holds: a WARN, CHANGES.md
    bad = [r for r in res if r[2] != 'PASS' and not aim(r)]
    assert not bad, bad

def test_qa_7_is_a_known_fail(launch):
    """the launch grid is the table's 112.345 BPM, not the track's: QA 7 fails on the tempo by design (reel.json notes)"""
    st, note = Q.c7(Q.Ctx(launch, '/nonexistent')); assert st == 'FAIL' and 'spec 112.345 BPM vs track' in note, note
