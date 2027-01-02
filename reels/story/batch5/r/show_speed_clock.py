"""Nine balls in order on a nine second clock: nine real strokes, each from where the last one came to rest (hunt/show-speed-clock.mjs). The clock is the film's own time: real speed, only the waits between strokes are cut."""
import json, os
N = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'show-speed-clock.json')))
TK = {f's{s["id"]}': dict(game=9, mode='pass', settings={'names': ['You', 'Sam']}, balls={int(k): v for k, v in s['balls'].items()}, aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.5 if s['id'] == 1 else 0.1, pull_s=0.3, post=2.0, max=s['t'] + 0.5 if s['id'] < 9 else 14) for s in N}
PRE, END, GO = 0.25, 0.13, 0.5                       # film s shown before each stroke and after each drop; the clock starts with the first stroke
ALL = (445, 969, 1.3)                                # the 9-ball table, edge to edge
BOX = {2: (467, 328, 752, 790), 3: (320, 987, 774, 1188), 4: (116, 927, 746, 1501), 5: (352, 1136, 757, 1617), 6: (247, 1279, 762, 1614), 7: (126, 1075, 364, 1612), 8: (397, 1087, 766, 1610), 9: (135, 973, 341, 1626)}      # screen px the cue ball and the ball cross until the drop


def near(n):
    """the closest view that keeps the cue ball, the ball and its pocket in frame, never past the table"""
    x0, y0, x1, y1 = BOX[n]; z = max(1.3, min(2.1, 1080 / (x1 - x0 + 170), 1920 / (y1 - y0 + 300))); w, h = 540 / z, 960 / z
    return min(max((x0 + x1) / 2, 30 + w), 861 - w), min(max((y0 + y1) / 2, 232 + h), 1706 - h), z


F = []; at = -GO                                      # at: the clock's time at the start of a shot
for s in N:
    n = s['id']; X = 170 if n < 4 else 330; pre = GO if n == 1 else PRE; pot = round(pre + s['t'] / 0.96 + 0.1, 2); dur = round((pot + END) * 30) / 30; left = lambda x: str(max(0, 9 - int(x)))      # 0.96: the film's speed; 0.1: the app draws a drop 86 ms late
    keys = [(-0.5, left(max(at, 0)))] + [(k - at, left(k)) for k in range(1, 10) if at < k < at + dur]
    F.append(dict(t=f's{n}', T=[(0, f'strike-{pre}'), (pre, 'strike'), (pot, f'pot{n}'), (dur, f'pot{n}+{END}')], hud=False, loose=True, cam=near(n) if n > 1 else ALL, beat='full', trails=[(n, f'b{n}')], rings=[(n, 'yellow', 0, pre + 0.1)], count=dict(at=(X, 440), size=170, name='SEC', keys=keys),
        say=[(-0.5, f'@pot{n}', f'{n - 1} / 9', 'big', dict(at=(X, 600), size=72)), (f'@pot{n}', None, f'*{n} / 9*', 'big', dict(at=(X, 600), size=80))])); at += dur
LEFT = f'{9 - (at - END):.1f}'                       # what was left when the 9 dropped
F[0]['say'].append((0, None, 'Nine balls.\n*Nine seconds.*', 'hook', dict(at=(650, 445), size=80)))
for f in F[1:3]: f['say'].append((-0.5, None, 'Real speed.\nOnly the *walking*\nis cut.', 'hook', dict(at=(650, 670), size=66)))
F[8]['count']['keys'].append(('@pot9', LEFT))
F.append(dict(t='s9', T=[(0, f'pot9+{END}'), (1.87, 'pot9+2.6')], hud=False, loose=True, cam=[(0, *near(9)), (0.5, *ALL), (1.87, *ALL)], beat='full', trails=[(9, 'b9')], say=[(0, None, f"*{LEFT} seconds left.*\nWho'd still be\nchalking up?", 'hook', dict(at=(540, 800), size=88))]))
R = dict(takes=TK, film=F,
    line=(at, 1340), cover=dict(shot=0, at=0.4, text='9 balls.\n*9 seconds*', xy=(650, 445), size=96),
    caption='Nine balls in order, nine seconds on the clock.\nEvery stroke is at real speed. Only the walking is cut.\nWho do you know that would still be chalking up?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague #runout', comment='How long does your slowest friend take on one shot?')
