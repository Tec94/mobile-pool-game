"""Writes the eight batch 4 quiz specs (reels/specs/quiz-*/) from shots.json: the quiz-pocket-2 edit, with the aim line swinging
through A, B and C from the first frame. python3 -m reels.story.batch4.quizzes [stem ...]"""
import json, math, os, sys
from reels.kit.tokens import HOLES, BALL_RM

HERE = os.path.dirname(os.path.abspath(__file__)); SPECS = os.path.join(HERE, '..', '..', 'specs')
SHOTS = json.load(open(os.path.join(HERE, 'shots.json'), encoding='utf8'))
BEAT = 60 / 100.029
NAME = {0: 'bottom right', 1: 'top right', 2: 'bottom left', 3: 'top left', 4: 'the side', 5: 'the side'}
OFF = {0: [-150, -215], 1: [-150, 140], 2: [150, -215], 3: [150, 140], 4: [-90, -110], 5: [90, -110]}
TABLE = [{'pocket': 3}, {'pocket': 1}, {'pocket': 4}, {'pocket': 5}]
# hook: its lines; hy, ny, cy: the hook, the pocket names and the 3-2-1 (clear felt); pot: s from the strike to the pot; rest: s to rest
# event, dt: what fails in the trap, and s from the strike to it; end: beats from there to END; whole: the whole table under the slab in the trap
Q = {
 'quiz-w-goes-too': dict(cover={'hook': 'Which pocket?', 'hook_top': 340}, hook=['Which pocket?', 'A, B or C'], pot=1.43, rest=6.27, sub='White stays up.', side_x=608, side_y=1325, event='pocket:0', dt=0.85, end=7, ask=[500, 690],
    tease=['Picked B?', 'The 3 goes in…'], trap=['The white drops too.', '500 tries. {n} scratches.', 'Scratch. Ball in hand.'],
    vo3='A! The white stays up.', vo4='Ball in hand.'),
 'quiz-eleven-first': dict(hook=['One is a foul.', 'Which goes?'], hy=600, side_x=612, pot=3.22, rest=3.65, dy=10, sub='Clean. It goes.', event='bb:11', dt=0.16, end=7, whole=True, swap=4,
    tease=['Picked A?', 'The side looks open…'], trap=['White hits the 11.', '500 tries. {n} fouls.', 'Foul. Ball in hand.'],
    vo3='C! Top left.', vo4="The 11's first. Ball in hand."),
 'quiz-hanger': dict(hook=['Which pocket?', 'A, B or C'], hy=1190, ny=1190, cy=1190, side_x=330, side_y=1300, off={'A': [90, 85], 'C': [-228, -228]}, offT=[62, -212], pot=2.89, rest=3.6, sub='The long way.', event='pocket:10', dt=0.25, end=7,
    tease=['Picked A?', "It's right there…"], trap=['You sank his 10.', '500 tries. The 10 fell {n}.', 'Yours stays up.'],
    vo3='B! The long way.', vo4='You just made his ball.'),
 'quiz-eight-game': dict(cover={'hook': 'Call it.', 'hook_top': 335}, side_x=244, side_y=1460, hook=['8 for the game.', 'Which pocket?'], hy=505, ny=505, cy=600, pot=0.72, rest=8.02, sub='You win.', event='pocket:0', dt=0.79, end=7, eight=True, ask=[470, 790],
    tease=['Picked A?', 'The 8 goes in…'], trap=['The white drops too.', '500 tries. {n} scratches.', 'Scratch. You lose.'],
    vo3='C! The side.', vo4='You lose.'),
 'quiz-hanger-2': dict(ask_x=550, cover={'hook': 'Which pocket?', 'hook_top': 340}, side_x=330, off={'A': [192, 140]}, hook=['Which pocket?', 'A, B or C'], pot=3.13, rest=3.7, dy=10, sub='The long way.', event='pocket:10', dt=0.73, end=7,
    tease=['Picked B?', "It's right there…"], trap=['You sank his 10.', '500 tries. The 10 fell {n}.', 'Yours stays up.'],
    vo3='A! All the way up.', vo4='You just made his ball.'),
 'quiz-eleven-back': dict(low_s=0.88, low_dy=-110, hook=['One is a foul.', 'Which goes?'], hy=1030, ny=1030, cy=1030, side_y=1230, off={'A': [-85, -232], 'C': [102, -222]}, pot=2.81, rest=3.21, sub='Clean. It goes.', event='bb:11', dt=0.12, end=7, whole=True,
    tease=['Picked A?', 'The side looks open…'], trap=['White hits the 11.', '500 tries. {n} fouls.', 'Foul. Ball in hand.'],
    vo3='B! Bottom right.', vo4="The 11's first. Ball in hand."),
 'quiz-eleven-corner': dict(cover={'hook': 'Straight\nor thin?', 'hook_top': 800}, hook=['Straight', 'or thin?'], hy=1185, ny=1185, cy=1185, side_x=280, side_y=400, off={'A': [95, -235], 'B': [86, -100], 'C': [-95, -235]}, pot=1.41, pot_beat=18, tr_gap=8, rest=8.17, vo_db=5.0, low=True, low_s=0.88, low_dy=-145, sub='Clean. It goes.', event='bb:11', dt=0.17, end=7, trap_shift=[-40, -145], ask=[535, 1080], ask_x=545,
    tease=['Picked A?', 'It looks straight…'], trap=['White hits the 11.', '500 tries. {n} fouls.', 'Foul. Ball in hand.'],
    vo1='Straight or thin? Which pocket?', vo3='B! The side.', vo_tease='Picked A? Watch the 11.', vo4='Foul. Ball in hand.'),
 'quiz-looks-easy': dict(cover={'hook': 'Looks\neasy.', 'hook_top': 800}, hook=['Looks easy.', 'A, B, C?'], hy=1185, ny=1185, cy=1185, side_x=330, side_y=640, off={'A': [-95, -235], 'B': [95, -235], 'C': [-86, 88]}, pot=0.66, rest=7.75, low=True, low_s=0.88, low_dy=-145, off_f=3, sub='White stays up.', event='pocket:0', dt=0.71, end=7, ask=[470, 1010],
    tease=['Picked A?', 'The 3 goes in…'], trap=['The white drops too.', '500 tries. {n} scratches.', 'Scratch. Ball in hand.'],
    vo1='Looks easy. Which pocket?', vo3='C! The white stays up.', vo4='Ball in hand.'),
}


def ghost(balls, b, k):
    c, o, h = balls['0'], balls[str(b)], HOLES[k]; d = math.dist(h, o)
    g = [o[i] - 2 * BALL_RM * (h[i] - o[i]) / d for i in (0, 1)]
    return math.degrees(math.atan2(g[1] - c[1], g[0] - c[0]))


def specs(stem):
    q, s = Q[stem], SHOTS[stem]; ball = 8 if q.get('eight') else 3; balls = s['balls']; L = s['letters']; ans, trap = s['answer'], s['trap']
    aim = {k: ans['aim'] if L[k] == ans['pocket'] else trap['aim'] if L[k] == trap['pocket'] else ghost(balls, ball, L[k]) for k in 'ABC'}
    aim = {k: ans['aim'] + (a - ans['aim'] + 180) % 360 - 180 for k, a in aim.items()}   # the short way round
    slow = q['pot'] > 1; step = 2 if slow else 2.5; slot = {k: (5 + i * step, 5 + (i + 1) * step) for i, k in enumerate('ABC')}; lock = slot['C'][1]
    three = lock if slow else 14                                  # the beat the "3" shows on
    pot = q.get('pot_beat') or (19 if not slow else 20 if q['pot'] < 3.4 else 20.5); top = math.ceil(pot); tease = cut = top + (4 if slow else 5); tr = top + q.get('tr_gap', 9); end = tr + q['end']
    strike = pot * BEAT - q['pot']; lead, pull = 0.2, 0.4; pre = round(strike + lead - pull, 3)   # the take starts 0.2 s before the reel
    t = lambda b: round(b * BEAT + lead, 3); a, b, c = aim['A'], aim['B'], aim['C']
    keys = [[0, a + (a - b) * 0.15], [t(1.6), b], [t(3.1), c + (c - b) * 0.1], [t(4.4), a + (b - a) * 0.4]]   # A, B, C and back before the first name
    for k in 'ABC':
        x, y = slot[k]; n = 4; u0, u1 = t(x) + 0.12, t(y) - 0.22
        keys += [[round(u0 + (u1 - u0) * i / (n - 1), 3), aim[k] + (0.45 if i % 2 else -0.45)] for i in range(n)]
    x, dur = t(lock), pre - t(lock); mid = (max(aim.values()) + min(aim.values())) / 2; w = (max(aim.values()) - min(aim.values())) / 2
    n = max(3, round(dur / 0.55)); sg = 1 if c < mid else -1
    keys += [[round(x + dur * (i + 1) / (n + 1), 3), mid + sg * (-1) ** i * w * 0.9] for i in range(n)] + [[pre, ans['aim']]]
    base = dict(game=8, shooter='you', tier='Pro', hires=True, url='http://127.0.0.1:8766/', guide=False, rules={'solids': 0}, **({} if q.get('eight') else {'aimRules': {'solids': -1}}), balls=balls, tip=[0, 0])
    A = dict(base, aim=ans['aim'], power=ans['power'], pre=pre, pull_s=pull, post=1.0, max=16, aims=[[k, round(v, 4)] for k, v in keys])
    pT = round((tr - cut) * BEAT - q['dt'] + 0.5, 3); z = trap['aim']; sd = 1 if ans['aim'] < z else -1
    T = dict(base, aim=z, power=trap.get('power', ans['power']), pre=max(1.2, pT), pull_s=0.5, post=1.0, max=12)
    T['aims'] = [[0, z - sd * 7], [round(T['pre'] * 0.45, 3), z + sd * 5], [round(T['pre'] * 0.75, 3), z - sd * 3], [T['pre'], z]]
    if q['event'] in ('pocket:0', 'bb:11'): T['post'] = 0.1 if q['event'] == 'bb:11' else 0.5       # after a foul the app moves the cue ball soon after rest
    if q.get('eight'):
        for X, k in ((A, ans['pocket']), (T, trap['pocket'])): X['callLate'] = k; X['hideCall'] = True; X['rules'] = {'solids': 0, 'call': -1}   # the app's red call ring goes at the strike: red marks the scratch only
    oi = 'ABC'.index(next(k for k in 'ABC' if L[k] == ans['pocket'])); ti = 'ABC'.index(next(k for k in 'ABC' if L[k] == trap['pocket']))
    at = {k: {'pocket': L[k], 'off': q.get('off', {}).get(k, OFF[L[k]])} for k in 'ABC'}; ny = q.get('ny', 560); B = lambda v: f'b{v:g}'
    aids = [{'type': 'ring', 'at': {'ball': ball}, 'r': 40, 't0': 'b3.5', 't1': 'b5', 'shot': 'A'}]
    for k in 'ABC':
        m = lambda t0, t1, op, size=129: {'type': 'letter', 'text': k, 'at': at[k], 'size': size, 'op': op, 't0': t0, 't1': t1, 'shot': 'A'}
        x, y = slot[k]; aids.append(m('f0', 'b5', 1.0))
        if x > 5: aids.append(m('b5', B(x), 0.4))
        aids.append(m(B(x), B(y), 1.0, 165))
        if y < lock: aids.append(m(B(y), B(lock), 0.4))
    tx = lambda s_, t0, t1: {'type': 'text', 'text': s_, 'at': [444, ny], 'size': 84, 't0': t0, 't1': t1, 'shot': 'A'}
    aids += [tx(f'The {ball}.', 'b3.5', 'b5')] + [tx(f'{k}, {NAME[L[k]]}', B(slot[k][0]), B(slot[k][1])) for k in 'ABC']
    if slow: aids += [{'type': 'ring', 'at': {'pocket': ans['pocket']}, 'r': 52, 'color': 'blue', 't0': f'A.pocket:{ball}+28f', 't1': B(cut), 'shot': 'A'}, *({'type': 'text', 'text': w, 'at': [q.get('ask_x', 444), ny + 95 * i], 'size': 88, 'pop': True, 't0': f'A.pocket:{ball}+{41 + 13 * i}f', 't1': B(cut), 'shot': 'A'} for i, w in enumerate(('Did you', 'call it?')))]
    aids += [{'type': 'line', 'pts': [{'ball': ball}, {'pocket': trap['pocket']}], 't0': f'{B(tease)}+3f', 't1': f"T.{q['event']}", 'shot': 'T'},
             {'type': 'letter', 'text': 'ABC'[ti], 'at': {**at['ABC'[ti]], **({'off': q['offT']} if q.get('offT') else {})}, 't0': f'{B(tease)}+7f', 't1': B(end), 'shot': 'T'}]
    if q['event'] != 'bb:11':
        gone = 5 if q['event'] == 'pocket:10' or stem == 'quiz-w-goes-too' else 4
        aids += [{'type': 'ring', 'at': {'pocket': gone}, 'r': 52, 'color': 'red', 't0': f"T.{q['event']}+2f", 't1': B(tr + 4.5 if q.get('low') else end), 'shot': 'T'}]
    else: aids += [{'type': 'ring', 'at': {'ball': 11, 'follow': True}, 'r': 46, 'color': 'red', 't0': 'T.bb:11+4f', 't1': 'T.bb:11+36f', 'shot': 'T'}]
    n500 = json.load(open(os.path.join(HERE, 'counts.json')))[stem]
    vo = [{'n': 1, 'start': 'f0', 'text': q.get('vo1', ' '.join(q['hook'])), 'gain_db': 8.0}, {'n': 5, 'start': 'b3.5', 'text': f'The {ball}.'}]
    vo += [{'n': 6 + i, 'start': f'{B(slot[k][0])}+2f', 'text': f'{k}, {NAME[L[k]]}.'} for i, k in enumerate('ABC')]
    if not slow: vo.append({'n': 9, 'start': 'b12.5+2f', 'text': 'Lock it in.'})
    vo += [{'n': 3, 'start': f'A.pocket:{ball}+16f', 'text': q['vo3']}, {'n': 4, 'start': f'T.pocket:{ball}+21f' if q['event'] == 'pocket:0' else f"T.{q['event']}+{22 if q['event'] == 'pocket:10' else 14}f", 'text': q['vo4'], 'gain_db': 6.0}]
    vo[-2]['start'] = f'A.pocket:{ball}+{19 if slow else 22}f'   # after the pot's sound, and never over the cut
    if q.get('vo_tease'): vo.append({'n': 10, 'start': f'{B(tease)}+4f', 'text': q['vo_tease']})
    if q.get('vo_db'):                                            # few words in a long reel: denser lines, so the master limits less
        for v in vo: v.setdefault('gain_db', q['vo_db'])
    O = 'ABC'[oi]; h = f'{O}. {NAME[ans["pocket"]].capitalize()}.'
    low = q.get('low') or ans['pocket'] in (0, 2)                                 # an answer at the foot of the table: frame the lower half, the ball comes down into it
    fol = dict(smin=q.get('low_s', 1), smax=q.get('low_s', 1), shift=[20 if ans['pocket'] == 4 else -40, q.get('low_dy', -75) if low else q.get('dy', 0)], pts=[{'pocket': k} for k in (0, 2, 4, 5)] if low else TABLE + [{'ball': ball}])
    sA = {'id': 'A', 'follow': {'at': 'strike+3f', **fol}, 'trail': {'ball': '0', 'from': 'bb:0', 'to': 'rest', 'fade': 'hold'}}
    if q['rest'] - q['pot'] > (cut - pot) * BEAT - 0.3: sA['ramp'] = {'from': f'pocket:{ball}+5f', 'rate': round(((q['rest'] - q['pot']) * 30 - 5) / ((cut - pot) * BEAT * 30 - 5 - 3), 2)}
    if slow: sA['creep'] = None
    if slow and 'ramp' not in sA: sA['freeze'] = [{'at': 'ui#1-2f', 'frames': 100}]        # before the app calls the next pocket
    sT = {'id': 'T', 'cut': {'type': 'end', 'at': B(end)}}
    if q['event'] == 'pocket:0':                                  # both balls drop: the second one on the beat, then the question over the held table
        sT['sync'] = [f'pocket:{ball}', B(tr + 3)]
        aids += [{'type': 'text', 'text': w, 'at': [q['ask'][0], q['ask'][1] + 95 * i], 'size': 88, 'pop': True, 't0': B(tr + (3.1, 3.55, 5)[i]), 't1': B(end), 'shot': 'T'} for i, w in enumerate(('How would', 'you play', 'it?'))]
        sT['freeze'] = [{'at': 'ui#1-1f', 'frames': 150}]
    if low or q.get('whole'): sT['frame'] = {'smin': 0.88, 'smax': 0.88, 'pts': [{'pocket': 5}, {'pocket': 4}, {'pocket': trap['pocket']} if q.get('low') else {'ball': 0}], 'shift': q.get('trap_shift') or [20, q['low_dy']] if q.get('low') else [-40, -120]}   # the trap is at the side: the balls and both long rails in frame under the slab
    if q['event'] == 'bb:11':
        sT['hit_stop'] = {'at': 'bb:11', 'frames': 3}
        if q.get('ask'): aids += [{'type': 'text', 'text': w, 'at': [q['ask'][0], q['ask'][1] + 95 * i], 'size': 88, 'pop': True, 't0': B(tr + (3.1, 3.55, 5)[i]), 't1': B(end), 'shot': 'T'} for i, w in enumerate(('How would', 'you play', 'it?'))]
    sT['trail'] = {'ball': '0', 'from': 'strike', 'to': q['event'] if q['event'] == 'pocket:0' else 'rest', 'fade': 'hold'}
    mk = lambda s_: {'kind': 'trap', 'h': q['trap'][0], 'sub': s_}
    cd = {'tick': True, 'at': [444, q.get('cy', 760)], 'size': 150}
    reel = {'kit': 1, 'stem': stem, 'template': 'quiz', 'notes': 'Written by reels/story/batch4/quizzes.py. Engine checks: CHECKS.md.',
     'params': {'series': 'call', 'tag': 'LEAGUE NIGHT', 'question': q['hook'], 'countdown': True, 'answer_beat': pot, 'answer_cut': cut, 'tease_at': B(tease), 'task': 'Call it.',
      'options': [{'type': 'letter', 'text': k, 'at': at[k], 't0': B(lock), 't1': B(cut) if k == O else f"A.strike+{q.get('off_f', 12)}f"} for k in 'ABC'],
      'answer': {'take': 'A', 'ball': ball, 'option': oi, 'h': h, 'sub': q['sub']}, 'trap': {'take': 'T', 'event': q['event'], 'beat': tr, 'option': ti, 'h': q['trap'][0], 'tease': q['tease'][0], 'tease_sub': q['tease'][1]},
      'aids': aids, 'vo': vo, 'music': {'file': 'C:/Users/caoda/Downloads/runout-music_quiz-tick_4.mp3', 'bpm': 100.029, 'in': 4.804, 'beat_locked': True, 'duck_db': -34}},
     'shots': [sA, sT], 'end': None, 'clean': 'A.strike+3f',
     'hook': {'lines': q['hook'], 'at': [444, q.get('hy', 540)], 'open': 'wide', 'exit': 'b3.25'},
     'cover': {'at': B(lock + 0.3), 'badge': '?', 'hook': 'Which\npocket?', 'hook_top': 610, 'tag': f'Your {ball}. Call it.' if ball == 3 else '8 for the game.', **q.get('cover', {})},
     'slab': [{'at': f'A.pocket:{ball}' + ('+3f' if slow else ''), 'in': 'slam', 'face': {'kind': 'answer', 'h': h, 'sub': q['sub'], 'badge': O}},
              {'at': B(tease), 'in': 'flip', 'face': {'kind': 'series', 'h': q['tease'][0], 'sub': q['tease'][1], 'tag': 'LEAGUE NIGHT', 'badge': '?'}},
              {'at': f"T.{q['event']}", 'in': 'flip', 'face': mk(q['trap'][2])}, {'at': B(tr + q.get('swap', 4 if q['event'] == 'pocket:0' else 3)), 'in': 'swap', 'face': mk(q['trap'][1].format(n=n500))}],
     'caps': [['b5', B(lock), [['No side spin', 'w']], {'at': [q.get('side_x', 444), q.get('side_y', 1440)], 'size': 50}]] +
             [[B(three + i), B(three + i + 1) if i < 2 else f'{B(three + 3)}-6f', [[str(3 - i), 'w']], cd] for i in range(3)]}
    return A, T, reel


if __name__ == '__main__':
    for stem in sys.argv[1:] or Q:
        A, T, reel = specs(stem); d = os.path.join(SPECS, stem); os.makedirs(os.path.join(d, 'takes'), exist_ok=True)
        for n, x in (('takes/A.spec.json', A), ('takes/T.spec.json', T), ('reel.json', reel)):
            with open(os.path.join(d, n), 'w', encoding='utf8', newline='\n') as f: json.dump(x, f, indent=1, ensure_ascii=False); f.write('\n')
        print(stem, 'pre', A['pre'], T['pre'], 'aims', {k: round(v, 1) for k, v in zip('ABC', (A['aims'][1][1],))})
