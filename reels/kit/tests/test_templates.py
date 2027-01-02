"""One render + QA per template on synthetic takes (S3): quiz (with VO, at its defaults), tip, and a close_pull hook on
the synthetic runout. Each must pass every check; a WARN is allowed and printed."""
import json, os, shutil
from reels.kit import qa as Q
from reels.kit.__main__ import main
from reels.kit.render import Reel
from reels.kit.templates import expand
from conftest import make_quiz, make_tip


def render_qa(sp, w, o):
    main(['render', sp, '--work', w, '--out', o]); main(['cover', sp, '--work', w, '--out', o])
    res = Q.run(Reel(expand(json.load(open(os.path.join(sp, 'reel.json')))), sp, w), o)
    print([x for x in res if x[2] != 'PASS'])
    return [x for x in res if x[2] == 'FAIL']


def test_quiz_with_vo_passes(tmp_path):
    d = str(tmp_path); sp = make_quiz(d)
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))


def test_tip_passes(tmp_path):
    d = str(tmp_path); sp = make_tip(d)
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))


def test_close_pull_hook_passes(synth, tmp_path):
    sp0, w, o = synth; base = json.load(open(os.path.join(sp0, 'reel.json')))
    sp = str(tmp_path / 'spec'); os.makedirs(sp)
    spec = {'kit': 1, 'stem': 'hook', 'template': 'hook', 'params': {'base': 'runout', 'base_params': base['params'],
            'hook': {'kind': 'question', 'text': ['Three pots.', 'One turn.'], 'open': 'close_pull', 'at': [444, 400]}}}
    json.dump(spec, open(os.path.join(sp, 'reel.json'), 'w'))
    assert not render_qa(sp, w, str(tmp_path / 'out'))


def test_quiz_badges():
    """Pilot 1 review: the CALL IT series ball (the 1) was the answer ball, and the answer face showed an empty ring.
    The series faces carry a neutral "?" and the answer face carries the answer letter."""
    opts = [{'type': 'letter', 'text': L, 'at': {'ball': b}} for L, b in (('A', 2), ('B', 3), ('C', 1))]
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'options': opts, 'answer': {'take': 'A', 'ball': 1, 'option': 2, 'h': 'C. The 1.'}}})
    faces = {e['face']['h']: e['face'] for e in x['slab']}
    assert faces['Call the pocket.']['badge'] == '?' and faces['Picked A?']['badge'] == '?' and faces['C. The 1.']['badge'] == 'C'
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'badge': None}})
    assert all('badge' not in e['face'] for e in x['slab'])


def test_quiz_answer_line_tease_and_aids():
    """Pilot 1 review: no blue answer line (5.2 Q5), the tease flipped 36 f after the cut, and no pocket mark or blocked
    mark could be added without replacing the template's marks"""
    ring = {'type': 'ring', 'at': {'pocket': 4}, 't0': 'f0', 't1': 'b24'}
    x = expand({'stem': 'q', 'template': 'quiz', 'params': {'answer_cut': 14, 'tease_at': 'b14', 'aids': [ring]}})
    ans = [m for m in x['marks'] if m['type'] == 'answer']
    assert ans == [{'type': 'answer', 'pts': [{'ball': 1}, {'ev': 'pocket:1'}], 't0': 'A.pocket:1+5f', 't1': 'b14', 'shot': 'A'}] and ring in x['marks']
    assert [e['at'] for e in x['slab'] if e['face'].get('h') == 'Picked A?'] == ['b14']


def test_tag_names_the_series_faces():
    """`tag` replaces the series tag ("CALL IT #N", "HOW TO #N") on the quiz series and tease faces and the tip title and
    reset faces; without it the faces carry no tag key and the series default shows"""
    from reels.kit.draw import Face
    series = lambda x: [e['face'] for e in x['slab'] if e['face'].get('kind') == 'series']
    for t, n in (('quiz', 2), ('tip', 2)):
        x = expand({'stem': 'x', 'template': t, 'params': {'tag': 'NEW #3'}}); fs = series(x)
        assert len(fs) == n and all(f['tag'] == 'NEW #3' for f in fs), t
        assert Face(fs[0], x['series'], x['episode']).tag == 'NEW #3'
        fs = series(expand({'stem': 'x', 'template': t, 'params': {}}))
        assert all('tag' not in f for f in fs), t
    assert Face(series(expand({'stem': 'x', 'template': 'quiz', 'params': {}}))[0], 'call', 1).tag == 'CALL IT #1'


def test_tip_without_end_card_passes(tmp_path):
    d = str(tmp_path); sp = make_tip(d); p = os.path.join(sp, 'reel.json'); spec = json.load(open(p)); spec['end'] = None; json.dump(spec, open(p, 'w'))
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))


def test_tip_with_close_card_passes(tmp_path):
    d = str(tmp_path); sp = make_tip(d); p = os.path.join(sp, 'reel.json'); spec = json.load(open(p))
    spec.update(end=None, close={'lines': ['Play it on iPhone.', 'Link in bio.'], 'dur': 1.5}); json.dump(spec, open(p, 'w'))
    assert not render_qa(sp, os.path.join(d, 'work'), os.path.join(d, 'out'))
