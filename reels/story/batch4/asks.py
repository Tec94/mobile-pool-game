"""Writes the batch 4 "does it drop" and house-rule specs (reels/specs/drop-*, rule-*) from shots.json. python3 -m reels.story.batch4.asks [stem ...]"""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); SPECS = os.path.join(HERE, '..', '..', 'specs')
SHOTS = json.load(open(os.path.join(HERE, 'shots.json'), encoding='utf8'))
MUSIC = {'file': 'C:/Users/caoda/Downloads/runout-music_quiz-tick_4.mp3', 'bpm': 100.029, 'in': 4.804, 'beat_locked': True, 'duck_db': -34}
TAKE = dict(game=8, shooter='you', tier='Pro', hires=True, url='http://127.0.0.1:8766/', guide=False, tip=[0, 0])
UI = 'ui#1-1f'                                                     # hold the rest from just before the app's next banner


def take(shot, **k):
    s = {x: SHOTS[shot][x] for x in ('balls', 'aim', 'power', 'speed') if x in SHOTS[shot]}
    if shot in ('drop-rattle', 'drop-long-way'): s['balls'] = {k: v for k, v in s['balls'].items() if k != '3'}   # the stroke never reaches the 3; without it the 8 is your ball
    return dict(TAKE, rules={'solids': 0}, pre=0.5, pull_s=0.3, post=1.0, max=14, **s) | k


def text(s, at, t0, t1, shot, size=110, **k): return dict(type='text', text=s, at=at, t0=t0, t1=t1, shot=shot, size=size, pop=True, **k)
def count(at, *beats): return [[f'b{b:g}', f'b{b + 1:g}-4f', [[str(3 - i), 'w']], {'tick': True, 'at': at, 'size': 150}] for i, b in enumerate(beats)]
def ring(at, t0, t1, shot, color='chalk', r=52): return dict(type='ring', at=at, t0=t0, t1=t1, shot=shot, color=color, r=r)
def close(k, pts, shift=(0, 0), s=1.45): return dict(smin=s, smax=s, pts=[{'m': p} for p in pts], shift=list(shift))
def vo(*rows): return [dict(n=i + 1, start=a, text=t, **(dict(gain_db=g[0]) if g else {})) for i, (a, t, *g) in enumerate(rows)]


def base(stem, hook, at, exit_, clean, shots, slab, marks, caps, voice, cover, notes, takes):
    return {'kit': 1, 'stem': stem, 'template': 'ask', 'notes': notes, 'series': 'call', 'takes': {t: f'takes/{t}' for t in takes}, 'music': MUSIC,
            'hook': {'lines': hook, 'at': at, 'open': 'wide', 'exit': exit_}, 'shots': shots, 'slab': slab, 'marks': marks, 'caps': caps, 'vo': voice, 'sfx': [], 'end': None, 'clean': clean, 'cover': cover}


def drop_rattle():
    """The 8 rolls from f0, stops just before the jaws, 3-2-1, plays on, rattles out; then the jaws again, close."""
    shots = [{'id': 'D', 'take': 'D', 'sync': ['bb:0', 'f0'], 'frame': 'wide', 'freeze': [{'at': 'bb:0+41f', 'frames': 130}, {'at': UI, 'frames': 60}], 'follow': {'at': 'b5', 'smin': 1.2, 'smax': 1.2, 'pts': [{'m': [2.2, 0.95]}, {'m': [1.5, 0.75]}]}, 'cut': {'type': 'beat', 'at': 'b15'}},
             {'id': 'R', 'take': 'D', 'sync': ['rail:8#1', 'b16.5'], 'frame': close(3, [[2.2, 1.0]]), 'freeze': [{'at': UI, 'frames': 120}], 'cut': {'type': 'end', 'at': 'b23'}}]
    slab = [{'at': 'D.rail:8#3+4f', 'in': 'slam', 'face': {'kind': 'trap', 'tag': 'DOES IT DROP?', 'h': 'No.', 'sub': 'Off both jaws.'}},
            {'at': 'b15', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'ONE MORE TIME', 'h': 'Watch the jaws.', 'badge': '8'}},
            {'at': 'b19', 'in': 'flip', 'face': {'kind': 'trap', 'tag': 'DOES IT DROP?', 'h': 'No.', 'sub': 'Did you call it?'}}]
    marks = [text('YES', [225, 600], 'b3.2', 'b15', 'D', id='yes'), text('NO', [455, 600], 'b4', 'b15', 'D', trap_at='D.rail:8#3+4f'), dict(type='strike', word='yes', t0='D.rail:8#3+58f', t1='b15', shot='D'), ring({'pocket': 3}, 'b5.5', 'D.rail:8#1', 'D'), ring({'pocket': 3}, 'D.rail:8#3+47f', 'b15', 'D', 'red'),
             ring({'pocket': 3}, 'b19.5', 'b23', 'R', 'red'), text('Be honest:', [290, 396], 'b20', 'b23', 'R', 66), text('you said', [290, 464], 'b21', 'b23', 'R', 66), text('yes.', [290, 532], 'b22', 'b23', 'R', 66)]
    return base('drop-rattle', ['Does it', 'drop?'], [545, 560], 'b2.5', 'b5', shots, slab, marks, count([600, 1330], 6, 7, 8),
                vo(('f0', 'Does it drop?', 8), ('b3+3f', 'Yes, or no?'), ('D.rail:8#3+16f', 'No! It rattles out.'), ('b19.5+2f', 'Be honest. Did you call it?')),
                {'shot': 'D', 'at': 'bb:0+30f', 'hook': 'Does it\ndrop?', 'hook_top': 610, 'tag': 'Yes or no?', 'badge': '8'}, 'The real stroke of shots.json: it rattles both jaws and stays up.', 'D'), {'D': take('drop-rattle', post=0.1, rules={'solids': 0, 'call': 3}, hideCall=True)}


def drop_long_way():
    """The 8 leaves the top rail, stops half way down the table, 3-2-1, plays on over the right rail and drops."""
    shots = [{'id': 'D', 'take': 'D', 'sync': ['pocket:8', 'b14'], 'frame': 'wide', 'freeze': [{'at': 'bb:0+45f', 'frames': 130}, {'at': UI, 'frames': 90}], 'follow': {'at': 'b5', 'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (0, 2, 4, 5)], 'shift': [0, -75]}, 'cut': {'type': 'beat', 'at': 'b18'}},
             {'id': 'R', 'take': 'D', 'sync': ['pocket:8', 'b21'], 'frame': close(0, [[0.35, 0.3]]), 'freeze': [{'at': UI, 'frames': 120}], 'cut': {'type': 'end', 'at': 'b26'}}]
    slab = [{'at': 'D.pocket:8+3f', 'in': 'slam', 'face': {'kind': 'answer', 'tag': 'DOES IT DROP?', 'h': 'Yes.', 'sub': 'The whole table.', 'badge': '8'}},
            {'at': 'b16', 'in': 'swap', 'face': {'kind': 'answer', 'tag': 'DOES IT DROP?', 'h': 'Yes.', 'sub': 'Two rails, in.', 'badge': '8'}},
            {'at': 'b18', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'ONE MORE TIME', 'h': 'One last rail.', 'badge': '8'}},
            {'at': 'b22', 'in': 'flip', 'face': {'kind': 'answer', 'tag': 'DOES IT DROP?', 'h': 'Yes.', 'sub': 'Did you call it?', 'badge': '8'}}]
    marks = [text('YES', [290, 1010], 'b3.2', 'b18', 'D', answer_at='D.pocket:8'), text('NO', [530, 1010], 'b4', 'b18', 'D', dim_at='D.pocket:8', id='no'), dict(type='strike', word='no', t0='D.pocket:8+53f', t1='b18', shot='D'), ring({'pocket': 0}, 'b6', 'D.pocket:8', 'D'), ring({'pocket': 0}, 'D.pocket:8+26f', 'b18', 'D', 'blue'),
             text('Be honest:', [525, 1180], 'b22.5', 'b26', 'R', 80), text('you said', [525, 1270], 'b23.3', 'b26', 'R', 80), text('no.', [525, 1360], 'b24.1', 'b26', 'R', 80), ring({'pocket': 0}, 'b25.3', 'b26', 'R', 'blue')]
    return base('drop-long-way', ['Does it', 'drop?'], [396, 1000], 'b2.5', 'b5', shots, slab, marks, count([410, 1230], 6, 7, 8),
                vo(('f0', 'Does it drop?', 8), ('b3+3f', 'Yes, or no?'), ('D.pocket:8+19f', 'Yes! The whole table.'), ('b22.5+2f', 'Be honest. Did you call it?')),
                {'shot': 'D', 'at': 'bb:0+30f', 'hook': 'Does it\ndrop?', 'hook_top': 610, 'tag': 'Yes or no?', 'badge': '8'}, 'The real stroke of shots.json: top rail, the whole table, right rail, bottom right corner.', 'D'), {'D': take('drop-long-way', post=0.35, rules={'solids': 0, 'call': 0}, hideCall=True)}

BREAK = dict(TAKE, rules={'phase': 'break', 'solids': -1, 'hand': False})


def rule_8_on_break():
    """A real break drops the 8 in the side: win or re-rack, 3-2-1, then the two rules and the scratch, each over its own stroke."""
    b, x = SHOTS['rule-8-on-break'], SHOTS['rule-8-and-scratch']; sweep = [[0, 2], [1.2, 9], [2.4, 1], [3.6, 8.5], [4.8, 2], [6, 7.5], [6.6, 5.2]]
    takes = {'B': dict(BREAK, balls=b['balls'], aim=b['aim'], speed=b['speed'], pre=2.0, aims=[[0, 4], [1, 7.5], [2, b['aim']]], pull=0.9, pull_s=0.5, post=1.0, max=14),
             'K': dict(BREAK, balls=b['balls'], aim=5.2, speed=9.9, pre=6.6, pull=0.9, pull_s=0.5, post=0.1, max=14, aims=sweep),
             'X': dict(BREAK, balls=x['balls'], aim=x['aim'], speed=x['speed'], pre=0.3, pull=0.9, pull_s=0.3, post=0.4, max=14)}
    shots = [{'id': 'B', 'take': 'B', 'sync': ['pocket:8', 'b11'], 'frame': 'wide', 'freeze': [{'at': UI, 'frames': 60}], 'follow': {'at': 'pocket:8+4f', 'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (3, 1, 4, 5)], 'shift': [-40, 0]}, 'cut': {'type': 'beat', 'at': 'b17'}},
             {'id': 'R', 'take': 'B', 'mute': True, 'sync': ['pocket:8', 'b19.5'], 'frame': close(5, [[1.1, 0.85]]), 'freeze': [{'at': 'pocket:8+7f', 'frames': 60}], 'cut': {'type': 'beat', 'at': 'b21'}},
             {'id': 'K', 'take': 'K', 'sync': ['strike', 'b32.5'], 'frame': {'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (3, 1, 4, 5)], 'shift': [-40, 0]}, 'cut': {'type': 'beat', 'at': 'b29'}},
             {'id': 'X', 'take': 'X', 'mute': True, 'sync': ['pocket:0', 'b32'], 'frame': {'smin': 0.85, 'smax': 0.85, 'pts': [{'pocket': k} for k in (0, 2, 4, 5)], 'shift': [20, -75]}, 'freeze': [{'at': 'pocket:0+7f', 'frames': 90}], 'cut': {'type': 'end', 'at': 'b38'}}]
    bar, world = 'MOST BAR LEAGUES', 'WORLD RULES'
    slab = [{'at': 'B.pocket:8', 'in': 'slam', 'face': {'kind': 'answer', 'tag': '8 on the break', 'h': 'Win, or re-rack?', 'badge': '8'}},
            {'at': 'b17', 'in': 'flip', 'face': {'kind': 'answer', 'tag': bar, 'h': 'You win.', 'badge': '\u2713'}},
            {'at': 'b21', 'in': 'flip', 'face': {'kind': 'trap', 'tag': world, 'h': 'Not yet.', 'sub': 'The 8 comes back up.'}},
            {'at': 'b25.5', 'in': 'swap', 'face': {'kind': 'trap', 'tag': world, 'h': 'Not yet.', 'sub': 'Or you break again.'}},
            {'at': 'b29', 'in': 'flip', 'face': {'kind': 'trap', 'tag': bar, 'h': 'Scratch? You lose.', 'reserve_sub': True}},
            {'at': 'b34.5', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'YOUR BAR', 'h': 'Which do you play?', 'badge': '?'}}]
    marks = [ring({'ball': 8, 'follow': True}, 'B.bb:0', 'B.pocket:8', 'B', r=34),
             ring({'ball': 8, 'follow': True}, 'b17', 'R.pocket:8', 'R', r=46), ring({'ball': 8, 'follow': True}, 'b29', 'X.pocket:8', 'X', r=34), ring({'pocket': 4}, 'X.pocket:0+3f', 'b34.5', 'X', r=46), text('SCRATCH', [510, 870], 'X.pocket:0+17f', 'b34.5', 'X', 90),
             text('You win?', [520, 870], 'b35', 'b38', 'X', 76), text('Spot the 8?', [520, 965], 'b35.8', 'b38', 'X', 76), text('Break again?', [520, 1060], 'b36.6', 'b38', 'X', 76)]
    return base('rule-8-on-break', ['8 on the break.', 'Did you win?'], [444, 1000], 'B.strike-1f', 'B.pocket:8+4f', shots, slab, marks, count([444, 1130], 13.5, 14.5, 15.5),
                vo(('f0', 'You break. The 8 drops.', 8), ('b17+4f', "In most bar leagues, that's the game."), ('b21+4f', "Under world rules, it isn't. The 8 comes back up, or you break again.", 2),
                   ('b29+4f', 'Scratch on it, and bar rules say you lost.'), ('b34.5+4f', 'Which does your bar play?'), ('B.pocket:8+20f', 'Did you win?', 8)),
                {'shot': 'B', 'at': 'pocket:8-6f', 'hook': '8 on the break.\nDid you win?', 'hook_top': 610, 'tag': 'House rules'}, 'Real breaks: break8.mjs (the 8 alone, left side) and scratch8.mjs (the 8, then the white).', 'BKX'), takes


def rule_scratch_on_8():
    """You miss the 8 and the white drops: GAME OVER or BALL IN HAND, 3-2-1, then the two rules."""
    s = SHOTS['rule-scratch-on-8']; w = SHOTS['rule-scratch-hand']
    takes = {'S': dict(TAKE, balls=s['balls'], aim=s['aim'], power=s['power'], rules={'solids': 0, 'call': 5}, hideCall=True, pre=0.5, pull_s=0.3, post=1.0, max=14),
             'W': dict(TAKE, balls=w['balls'], aim=w['aim'], power=w['power'], tip=w['tip'], rules={'solids': 0, 'call': w['pocket']}, aimRules={'solids': -1}, hideCall=True, pre=5.2, pull_s=0.4, post=0.5, max=14, aims=[[0, w['aim'] - 9], [1.4, w['aim'] + 6], [2.6, w['aim'] - 3], [3.6, w['aim'] + 1], [4.4, w['aim'] - 0.5], [5.2, w['aim']]])}
    shots = [{'id': 'S', 'take': 'S', 'sync': ['strike+4f', 'f0'], 'frame': 'wide', 'freeze': [{'at': UI, 'frames': 60}], 'cut': {'type': 'beat', 'at': 'b11'}},
             {'id': 'R', 'take': 'S', 'mute': True, 'sync': ['pocket:0', 'b14'], 'frame': close(4, [[1.1, 0.25]]), 'freeze': [{'at': 'pocket:0+7f', 'frames': 60}], 'cut': {'type': 'beat', 'at': 'b16'}},
             {'id': 'W', 'take': 'W', 'sync': ['pocket:8', 'b25'], 'frame': {'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (0, 2, 4, 5)], 'shift': [-40, -75]}, 'freeze': [{'at': 'pocket:8+66f', 'frames': 60}], 'cut': {'type': 'beat', 'at': 'b29'}},
             {'id': 'Q', 'take': 'S', 'mute': True, 'sync': ['pocket:0', 'b34.5'], 'frame': close(4, [[1.1, 0.5]], s=1.2), 'freeze': [{'at': 'pocket:0+7f', 'frames': 60}], 'cut': {'type': 'end', 'at': 'b36'}}]
    slab = [{'at': 'S.pocket:0+4f', 'in': 'slam', 'face': {'kind': 'answer', 'tag': 'You missed the 8', 'h': 'Is it over?', 'badge': '8'}},
            {'at': 'b11', 'in': 'flip', 'face': {'kind': 'trap', 'tag': 'A LOT OF BAR LEAGUES', 'h': 'You lose.', 'sub': 'Right there.'}},
            {'at': 'b16', 'in': 'flip', 'face': {'kind': 'answer', 'tag': 'WORLD RULES', 'h': "The 8's still up.", 'sub': 'He gets ball in hand.', 'badge': '8'}},
            {'at': 'W.pocket:8+9f', 'in': 'flip', 'face': {'kind': 'answer', 'tag': 'WORLD RULES', 'h': 'Now he wins.', 'badge': '8'}},
            {'at': 'b29', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'YOUR BAR', 'h': 'Which do you play?', 'badge': '?'}}]
    marks = [ring({'pocket': 4}, 'S.pocket:0+3f', 'b11', 'S', 'red', 46), text('GAME OVER', [444, 700], 'b7.5', 'b11', 'S', 100), text('BALL IN HAND', [444, 840], 'b8', 'b11', 'S', 92), ring({'pocket': 4}, 'R.pocket:0+3f', 'b16', 'R', 'red', 60), text('GAME OVER', [584, 760], 'b14.8', 'b16', 'R', 76),
             text('You lose?', [444, 1130], 'b32', 'b36', 'Q', 92), text('Ball in hand?', [444, 1235], 'b34.9', 'b36', 'Q', 92)]
    return base('rule-scratch-on-8', ['You miss the 8', 'and scratch.', 'Is it over?'], [444, 430], 'b6', 'b11', shots, slab, marks, count([444, 1080], 8.4, 9.2, 10),
                vo(('f0', 'You miss the 8. And the white goes in. Is it over?', 6), ('b11+4f', 'In a lot of bar leagues, yes. You lose.'), ('b16+4f', "World rules? The 8's still up. So he gets ball in hand."), ('b29+4f', 'Which does your bar play?')),
                {'shot': 'S', 'at': 'pocket:0-6f', 'hook': 'Miss the 8\nand scratch?', 'hook_top': 610, 'tag': 'House rules'}, 'One real stroke; the ball in hand shot is a second one from its end (runout.mjs).', 'SW'), takes


def drop_count():
    """How many drop: the 3 is down by b2, stop, 1-2-3, then the 5 goes two rails into the other end."""
    shots = [{'id': 'D', 'take': 'D', 'sync': ['pocket:3', 'b1'], 'frame': 'wide', 'freeze': [{'at': 'pocket:3+5f', 'frames': 141}, {'at': 'rest-2f', 'frames': 90}], 'follow': {'at': 'b9', 'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (0, 2, 4, 5)], 'shift': [0, -75]}, 'cut': {'type': 'beat', 'at': 'b18'}},
             {'id': 'R', 'take': 'D', 'sync': ['pocket:5', 'b21'], 'frame': close(0, [[0.35, 0.3]]), 'freeze': [{'at': 'rest-2f', 'frames': 120}], 'cut': {'type': 'end', 'at': 'b26'}}]
    slab = [{'at': 'D.pocket:5+3f', 'in': 'slam', 'face': {'kind': 'answer', 'tag': 'HOW MANY DROP?', 'h': 'Two.', 'sub': 'The 5 sneaks in.', 'badge': '2'}},
            {'at': 'b18', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'ONE MORE TIME', 'h': 'Watch the 5.', 'badge': '?'}},
            {'at': 'b22', 'in': 'flip', 'face': {'kind': 'answer', 'tag': 'HOW MANY DROP?', 'h': 'Two.', 'sub': 'Did you see it?', 'badge': '2'}}]
    marks = [text('ONE', [190, 1010], 'b3.5', 'b18', 'D', 74, dim_at='D.pocket:5', id='one'), text('TWO', [410, 1010], 'b4', 'b18', 'D', 74, answer_at='D.pocket:5'), text('THREE', [665, 1010], 'b4.5', 'b18', 'D', 74, dim_at='D.pocket:5', id='three'),
             ring({'ball': 5, 'follow': True}, 'b9', 'D.pocket:5', 'D', r=40), ring({'pocket': 0}, 'D.pocket:5+26f', 'b18', 'D', 'blue'), dict(type='strike', word='one', t0='D.pocket:5+48f', t1='b18', shot='D'),
             text('Be honest:', [525, 1180], 'b22.5', 'b26', 'R', 80), text('you said', [525, 1270], 'b23.3', 'b26', 'R', 80), text('one.', [525, 1360], 'b24.1', 'b26', 'R', 80), ring({'pocket': 0}, 'b25', 'b26', 'R', 'blue')]
    return base('drop-count', ['How many', 'drop?'], [444, 1000], 'b3.2', 'b9', shots, slab, marks, count([444, 1230], 6, 7, 8),
                vo(('f0', 'How many drop?', 8), ('b3.5+3f', 'One, two, or three?'), ('D.pocket:5+14f', 'Two! The five sneaks in.'), ('b22.5+2f', 'Be honest. Did you see the second one?')),
                {'shot': 'D', 'at': 'b1', 'hook': 'How many\ndrop?', 'hook_top': 610, 'tag': 'One, two or three?', 'badge': '?'}, 'The real stroke of shots.json: the 3 top left, the 5 bottom right.', 'D'), {'D': take('drop-count', post=0.35)}


def rule_one_solid():
    """A real break drops only the 4: are you solids? 3-2-1, then the two rules over the open table it leaves."""
    b = SHOTS['rule-one-solid']; end = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import {run,table,shotOf} from './reels/tools/sweep.mjs';import{readFileSync}from'node:fs';const s=JSON.parse(readFileSync('reels/story/batch4/shots.json'))['rule-one-solid'],sp={tip:[0,0],...s},t=table(sp),r=run(t.B,t.ids,shotOf(sp));console.log(JSON.stringify(Object.fromEntries(t.ids.map((i,k)=>[i,r.balls[k]]).filter(([,q])=>q.on).map(([i,q])=>[i,[+q.x.toFixed(4),+q.y.toFixed(4)]]))))"], capture_output=True, text=True, check=True).stdout)
    takes = {'B': dict(BREAK, balls=b['balls'], aim=b['aim'], speed=b['speed'], pre=2.2, pull=0.9, pull_s=0.5, post=1.0, max=14, aims=[[0, b['aim'] - 5], [1.1, b['aim'] + 4], [2.2, b['aim']]]),
             'K': dict(TAKE, balls=end, aim=0, power=0.3, rules={'solids': -1}, pre=5.6, pull_s=0.4, post=0.1, max=10, aims=[[0, -70], [1.4, 60], [2.8, -40], [4.2, 80], [5.6, 0]])}
    top = {'smin': 1, 'smax': 1, 'pts': [{'pocket': k} for k in (3, 1, 4, 5)], 'shift': [-40, 0]}
    shots = [{'id': 'B', 'take': 'B', 'sync': ['pocket:4', 'b8'], 'frame': 'wide', 'freeze': [{'at': UI, 'frames': 60}], 'follow': {'at': 'pocket:4+4f', **top}, 'cut': {'type': 'beat', 'at': 'b15'}},
             {'id': 'R', 'take': 'B', 'mute': True, 'sync': ['pocket:4', 'b17.5'], 'frame': close(5, [[1.1, 0.85]]), 'freeze': [{'at': 'pocket:4+7f', 'frames': 60}], 'cut': {'type': 'beat', 'at': 'b19'}},
             {'id': 'K', 'take': 'K', 'sync': ['strike', 'b33'], 'frame': top, 'cut': {'type': 'end', 'at': 'b31'}}]
    slab = [{'at': 'B.pocket:4+4f', 'in': 'slam', 'face': {'kind': 'answer', 'tag': 'One solid on the break', 'h': 'Are you solids?', 'badge': '4'}},
            {'at': 'b15', 'in': 'flip', 'face': {'kind': 'answer', 'tag': 'SOME LEAGUES', 'h': "You're solids.", 'badge': '\u2713'}},
            {'at': 'b19', 'in': 'flip', 'face': {'kind': 'trap', 'tag': 'WORLD RULES', 'h': 'Still open.', 'sub': 'Take the easy ones.'}},
            {'at': 'b26.5', 'in': 'flip', 'face': {'kind': 'series', 'tag': 'YOUR BAR', 'h': 'Which do you play?', 'badge': '?'}}]
    marks = [ring({'ball': 4, 'follow': True}, 'B.bb:0', 'B.pocket:4', 'B', r=34), ring({'ball': 4, 'follow': True}, 'b15', 'R.pocket:4', 'R', r=46)]
    return base('rule-one-solid', ['You make a solid', 'on the break.', 'Are you solids?'], [444, 900], 'B.strike-1f', 'B.pocket:4+4f', shots, slab, marks, count([444, 1130], 11.5, 12.5, 13.5),
                vo(('f0', 'One solid drops on the break.', 8), ('b15+4f', "In some leagues, yes. That's your group."), ('b19+4f', "World rules say no. The table's still open. Take the easy ones."), ('b26.5+4f', 'Which does your bar play?'), ('B.pocket:4+16f', "So you're solids, right?", 8)),
                {'shot': 'B', 'at': 'pocket:4-6f', 'hook': 'One solid\non the break?', 'hook_top': 610, 'tag': 'House rules'}, 'A real break that drops only the 4; the open table is where that break stopped.', 'BK'), takes


ALL = {'drop-rattle': drop_rattle, 'drop-long-way': drop_long_way, 'rule-8-on-break': rule_8_on_break, 'rule-scratch-on-8': rule_scratch_on_8, 'drop-count': drop_count, 'rule-one-solid': rule_one_solid}
if __name__ == '__main__':
    for stem in sys.argv[1:] or ALL:
        reel, takes = ALL[stem](); d = os.path.join(SPECS, stem); os.makedirs(os.path.join(d, 'takes'), exist_ok=True)
        for n, x in [('reel.json', reel)] + [(f'takes/{t}.spec.json', s) for t, s in takes.items()]:
            with open(os.path.join(d, n), 'w', encoding='utf8', newline='\n') as f: json.dump(x, f, indent=1, ensure_ascii=False); f.write('\n')
        print(stem)
