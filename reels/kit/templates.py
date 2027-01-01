"""Templates (MOTION-SYSTEM.md 5): a short parameter block -> a full reel spec (plain data), using only the primitives.
`kit new <template> <stem>` writes reel.json with the template's parameter block; the kit expands it when it loads the
spec. Any top-level key the spec sets beside "params" replaces the template's value (shots by id: only the keys given).
Music is a parameter: any audio file (a path, or a name under RUNOUT_MUSIC) with bpm and in from `kit beats`."""
import copy, math
from .tokens import CREEP_PLAYED, CREEP_QUIZ, HOOK_AT, RAMP_AT, RAMP_RATE, STAGGER_WORDS

MUSIC = {'file': None, 'bpm': None, 'in': 0.0, 'beat_locked': True}
END_LINES = ['Play free: runout.win/play', 'Also on the App Store']
# shot type -> (framing pts beyond the default, trail) (5.1); b = the potted ball, x = the blocker
TYPES = {
    'stop': (lambda b, x: [], lambda b, x: None),
    'draw': (lambda b, x: [], lambda b, x: {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'hold'}),
    'position': (lambda b, x: [], lambda b, x: {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'hold'}),
    'follow': (lambda b, x: [], lambda b, x: {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'hold'}),
    'bank': (lambda b, x: [{'path': b, 'every': 5}], lambda b, x: {'ball': str(b), 'from': 'bb:0', 'to': f'pocket:{b}', 'fade': 'hold'}),
    'kick': (lambda b, x: [{'path': 0, 'every': 5}], lambda b, x: {'ball': '0', 'from': 'strike', 'to': 'bb:0', 'fade': 'hold'}),
    'jump': (lambda b, x: [{'ball': x}], lambda b, x: {'ball': '0', 'from': 'strike', 'to': 'bb:0', 'fade': 'tail', 'gap_over': [str(x)]}),
    'two_rails': (lambda b, x: [{'path': 0, 'every': 5}], lambda b, x: {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'tail'}),
    'masse': (lambda b, x: [{'path': 0, 'every': 5}], lambda b, x: {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'tail'}),
}

DEFAULTS = {
    'runout': {'shots': [{'take': f't{k}', 'ball': k, 'type': 'stop', 'name': 'Stop shot.'} for k in range(1, 4)],
               'pots': [2.5, 6.5, 11], 'deal': False, 'hook': None, 'music': MUSIC, 'end_lines': END_LINES, 'cover_hook': None},
    'quiz': {'series': 'call', 'episode': 1, 'question': ['Which', 'pocket?'], 'task': 'Call the pocket.', 'options': [],
             'answer': {'take': 'A', 'ball': 1, 'option': 0, 'h': 'B. The side.', 'sub': ''}, 'answer_beat': 19, 'answer_cut': 21,
             'trap': {'take': 'T', 'event': 'rail:0', 'beat': 29, 'h': 'Too thin.', 'tease': 'Picked A?', 'tease_sub': 'It goes in…'},
             'count': None, 'countdown': True, 'countdown_at': [516, 1056], 'countdown_size': 63, 'badge': '?', 'tease_at': 'b25', 'tag': None, 'aids': [], 'vo': 'vo.json', 'music': MUSIC, 'end_lines': END_LINES, 'cover_hook': None},
    'tip': {'series': 'how', 'episode': 1, 'title': 'Stop the cue ball.', 'hook': ['Why does', 'the white', 'follow it in?'],
            'slam_beat': 4, 'mistake': {'take': 'B', 'sync': 'strike', 'beat': 5, 'event': 'rail:0', 'h': 'Too much follow.'},
            'reset_beat': 12, 'fix': {'take': 'A', 'ball': 1, 'beat': 20, 'face': 'Hit it low.', 'h': 'Stop shot.', 'sub': ''},
            'aids': [], 'count': None, 'end_beat': 28, 'tag': None, 'vo': 'vo.json', 'music': MUSIC, 'end_lines': END_LINES, 'cover_hook': 'Stop the white.'},
    'hook': {'base': 'runout', 'base_params': {}, 'hook': {'kind': 'question', 'text': ['5 balls.', '1 turn.'], 'open': 'wide', 'slam_tag': None}},
}


def runout(p, stem):
    sh, pots, n = p['shots'], p['pots'], len(p['shots'])
    if not 3 <= n <= 5 or len(pots) != n: raise ValueError('runout: 3-5 shots, one pot beat each')
    lp = pots[-1]; END = lp + (8 if p['deal'] else 4); shots = []
    for k, s in enumerate(sh):
        b, x = s['ball'], s.get('blocker'); add, trail = TYPES[s.get('type', 'stop')]
        d = {'id': f's{k + 1}', 'take': s['take'], 'sync': [f'pocket:{b}', f'b{pots[k]:g}']}
        extra = add(b, x)
        d['frame'] = 'wide' if k == 0 else (s['frame'] if 'frame' in s else ({'add': extra} if extra else 'auto'))
        if k: d['creep'] = CREEP_PLAYED
        if trail(b, x): d['trail'] = trail(b, x)
        if k < n - 1:
            d['ramp'] = {'from': f'pocket:{b}+{RAMP_AT}f', 'rate': RAMP_RATE}; d['cut'] = {'type': s.get('cut_type', 'whip'), 'at': s.get('cut', 'rest+1f')}
        else:
            d['hit_stop'] = {'at': 'bb:0', 'frames': 2}; d['pull_out'] = f'pocket:{b}+5f'
            d['cut'] = {'type': 'end', 'at': f'b{END:g}', 'dive': {'ev': f'pocket:{b}'}}
        if s.get('follow'): d['follow'] = s['follow']
        shots.append(d)
    face = lambda k: {'ball': sh[k]['ball'], 'tag': f'{k + 1} OF {n}', 'h': sh[k]['name']}
    slab = [{'at': f's1.pocket:{sh[0]["ball"]}', 'in': 'slam', 'face': face(0)}]
    slab += [{'at': f's{k + 1}.pocket:{sh[k]["ball"]}', 'in': 'flip', 'face': face(k)} for k in range(1, n - 1)]
    slab.append({'at': f's{n}.pocket:{sh[-1]["ball"]}', 'in': 'flip', 'face': {'kind': 'eight', 'tag': f'{n} OF {n}', 'h': "That's a runout."}})
    marks, sfx = [], []
    if p['deal']:
        slab.append({'at': f'b{lp + 3:g}', 'in': 'flip', 'face': {'kind': 'eight', 'tag': 'NO CATCH', 'h': 'Free to play.'}})
        for j, (w, y) in enumerate(zip(p.get('deal_words', ['ads', 'pay-to-win', 'subscriptions']), (800, 1000, 1200))):
            marks.append({'id': f'deal{j}', 'type': 'text', 'text': w, 'at': [435, y], 'size': 96, 'pop': True, 't0': f'b{lp + 3:g}+{STAGGER_WORDS * j}f'})
            marks.append({'type': 'strike', 'word': f'deal{j}', 't0': f'b{lp + 4 + j:g}'})
        sfx.append([f'b{lp + 3:g}', 'tap', 1.0])
    slab.append({'at': f'b{END - 1:g}-1f', 'in': 'out'})
    hook = p['hook'] or [f'{n} balls.', '1 turn.']
    return dict(series='runout', takes={s['take']: f'takes/{s["take"]}' for s in sh}, music=p['music'], hook={'lines': hook, 'at': list(HOOK_AT), 'open': 'wide'},
                shots=shots, slab=slab, marks=marks, caps=[], vo=None, sfx=sfx, end={'lines': p['end_lines']},
                cover={'shot': f's{n}', 'at': f'pocket:{sh[-1]["ball"]}-1f', 'hook': p['cover_hook'] or ' '.join(hook)})


def quiz(p, stem):
    a, t = p['answer'], p['trap']; e = math.ceil(p['answer_beat']) - 10; END = 24 + e     # e: beats of lock-in before the countdown, over the first version's
    shots = [{'id': 'A', 'take': a['take'], 'sync': [f'pocket:{a["ball"]}', f'b{p["answer_beat"]:g}'], 'frame': 'wide',
              'follow': {'at': 'b4'}, 'creep': CREEP_QUIZ, 'hit_stop': {'at': 'bb:0', 'frames': 2}, 'answer': True, 'cut': {'type': 'beat', 'at': f'b{p["answer_cut"]:g}'}},
             {'id': 'T', 'take': t['take'], 'sync': [t['event'], f'b{t["beat"]:g}'], 'frame': {'same': 'A'}, 'cut': {'type': 'end', 'at': f'b{END}'}}]
    bd = {'badge': p['badge']} if p['badge'] else {}           # a neutral badge: the series ball may be the answer ball
    if p['tag']: bd['tag'] = p['tag']                          # in place of the series tag (CALL IT #N)
    ab = p['options'][a['option']].get('text') if a['option'] < len(p['options']) else None   # the answer face shows the answer letter
    series = {'kind': 'series', 'h': p['task'], 'sub': 'A, B or C?', **bd}
    slab = [{'at': 'b4', 'in': 'slam', 'face': series},
            {'at': f'A.pocket:{a["ball"]}', 'in': 'flip', 'face': {'kind': 'answer', 'h': a['h'], 'sub': a.get('sub', ''), **({'badge': ab} if ab else {})}},
            {'at': p['tease_at'], 'in': 'flip', 'face': {'kind': 'series', 'h': t['tease'], 'sub': t['tease_sub'], **bd}},
            {'at': f'T.{t["event"]}', 'in': 'flip', 'face': {'kind': 'trap', 'h': t['h'], 'reserve_sub': True}}]
    if p['count']: slab.append({'at': f'b{21 + e}', 'in': 'swap', 'face': {'kind': 'trap', 'h': t['h'], 'sub': p['count'], 'sub_style': 'count'}})
    pa = f'A.pocket:{a["ball"]}'     # Q5: the blue answer line, the answer ball's path into its pocket, from Pa + 5 to the cut
    marks = [{'type': 'answer', 'pts': [{'ball': a['ball']}, {'ev': f'pocket:{a["ball"]}'}], 't0': f'{pa}+5f', 't1': f'b{p["answer_cut"]:g}', 'shot': 'A'}]
    marks += list(p['aids'])
    for j, m in enumerate(p['options']):
        trap = j == t.get('option')                              # the trap's letter stays up to END and turns red on its trouble
        m = dict(m, t0=m.get('t0', 'f0'), t1=m.get('t1', f'b{END}' if trap else f'b{16 + e}'))
        if j == a['option']: m['answer_at'] = f'A.pocket:{a["ball"]}'
        else: m['dim_at'] = f'A.pocket:{a["ball"]}'
        if trap: m['trap_at'] = f'T.{t["event"]}'
        marks.append(m)
    cd = {'tick': True, 'at': p['countdown_at'], 'size': p['countdown_size']}   # place it in clear felt, away from numbered balls
    # the "1" leaves 6 f before the strike beat: on screen at the strike it can read as a hint at the 1-ball
    caps = [[f'b{5 + e + j}', f'b{6 + e + j}' if j < 2 else f'b{8 + e}-6f', [[str(3 - j), 'w']], cd] for j in range(3)] if p['countdown'] else []
    return dict(series=p['series'], episode=p['episode'], takes={a['take']: f'takes/{a["take"]}', t['take']: f'takes/{t["take"]}'},
                music=p['music'], hook={'lines': p['question'], 'at': list(HOOK_AT), 'open': 'wide'}, shots=shots, slab=slab, marks=marks,
                caps=caps, vo=p['vo'], sfx=[], end={'lines': p['end_lines']},
                cover={'shot': 'A', 'at': f'pocket:{a["ball"]}-1f', 'hook': p['cover_hook'] or ' '.join(p['question'])})


def tip(p, stem):
    m, x = p['mistake'], p['fix']; tg = {'tag': p['tag']} if p['tag'] else {}   # in place of the series tag (HOW TO #N)
    shots = [{'id': 'B', 'take': m['take'], 'sync': [m['sync'], f'b{m["beat"]:g}'], 'frame': 'wide', 'follow': {'at': f'b{p["slam_beat"]:g}'},
              'trail': {'ball': '0', 'from': 'strike', 'to': m['event'], 'fade': 'hold'}, 'cut': {'type': 'beat', 'at': f'b{p["reset_beat"]:g}'}},
             {'id': 'A', 'take': x['take'], 'sync': [f'pocket:{x["ball"]}', f'b{x["beat"]:g}'], 'frame': {'same': 'B'}, 'creep': CREEP_PLAYED,
              'cut': {'type': 'end', 'at': f'b{p["end_beat"]:g}'}}]
    slab = [{'at': f'b{p["slam_beat"]:g}', 'in': 'slam', 'face': {'kind': 'series', 'h': p['title'], **tg}},
            {'at': f'B.{m["event"]}', 'in': 'flip', 'face': {'kind': 'trap', 'h': m['h']}},
            {'at': f'b{p["reset_beat"]:g}', 'in': 'flip', 'face': {'kind': 'series', 'h': x['face'], **tg}},
            {'at': f'A.pocket:{x["ball"]}', 'in': 'flip', 'face': {'kind': 'answer', 'h': x['h'], 'sub': x.get('sub', ''), 'reserve_sub': bool(p['count'])}}]
    if p['count']: slab.append({'at': f'A.pocket:{x["ball"]}+48f', 'in': 'swap', 'face': {'kind': 'answer', 'h': x['h'], 'sub': p['count'], 'sub_style': 'count_ink'}})
    return dict(series=p['series'], episode=p['episode'], takes={m['take']: f'takes/{m["take"]}', x['take']: f'takes/{x["take"]}'},
                music=p['music'], hook={'lines': p['hook'], 'at': list(HOOK_AT), 'open': 'wide'}, shots=shots, slab=slab, marks=list(p['aids']),
                caps=[], vo=p['vo'], sfx=[], end={'lines': p['end_lines']},
                cover={'shot': 'A', 'at': f'pocket:{x["ball"]}-1f', 'hook': p['cover_hook'] or ' '.join(p['hook'])})


def hook(p, stem):
    """a base template with a different first 3 s: the hook chalk (and open) change, nothing after the base's slam + 17 f"""
    base = expand({'kit': 1, 'stem': stem, 'template': p['base'], 'params': p['base_params']})
    h = p['hook']; base['hook'] = dict(base['hook'], lines=h['text'], open=h.get('open', 'wide'), **({'at': h['at']} if h.get('at') else {}))   # a close open may need the hook clear of the balls
    if h.get('slam_tag'): base['slab'][0]['face'] = dict(base['slab'][0]['face'], tag=h['slam_tag'])
    return {k: v for k, v in base.items() if k not in ('kit', 'stem', 'template', 'params')}


TEMPLATES = {'runout': runout, 'quiz': quiz, 'tip': tip, 'hook': hook}


def params_of(template):
    return copy.deepcopy(DEFAULTS[template])


def expand(spec):
    """the full spec of a template spec: template(params) with every explicit top-level key on top (shots merged by id).
    "ask" (a yes/no or a rule question over one stroke) has no parameter block: its spec is the full spec"""
    t = spec.get('template')
    if t is not None and t not in TEMPLATES and not (t == 'ask' and 'params' not in spec): raise ValueError(f'unknown template {t!r}: one of {sorted(TEMPLATES)}')
    if t is None or 'params' not in spec: return spec
    p = params_of(t); p.update(spec['params']); out = dict(kit=1, stem=spec['stem'], template=t, **TEMPLATES[t](p, spec['stem']))
    for k, v in spec.items():
        if k == 'shots':
            by = {d['id']: d for d in v}; out['shots'] = [dict(d, **by.pop(d['id'], {})) for d in out['shots']] + list(by.values())
        else: out[k] = v
    return out
