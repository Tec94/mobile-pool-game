"""Nine balls in order on a nine second clock: nine real strokes, each from where the last one came to rest (hunt/show-speed-clock.mjs). The clock is the film's own time: real speed, only the waits between strokes are cut."""
import json, os
N = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'hunt', 'show-speed-clock.json')))
TK = {f's{s["id"]}': dict(game=9, mode='pass', settings={'names': ['You', 'Sam']}, balls={int(k): v for k, v in s['balls'].items()}, aim=s['aim'], power=s['power'], tip=s['tip'], pre=0.5 if s['id'] == 1 else 0.1, pull_s=0.3, post=2.0, max=s['t'] + 0.5 if s['id'] < 9 else 14) for s in N}
PRE, END, GO = 0.25, 0.13, 0.5                       # film s shown before each stroke and after each drop; the clock starts with the first stroke
F = []; at = -GO                                      # at: the clock's time at the start of a shot
for s in N:
    n = s['id']; pre = GO if n == 1 else PRE; pot = round(pre + s['t'] / 0.96 + 0.1, 2); dur = round((pot + END) * 30) / 30; left = lambda x: str(max(0, 9 - int(x)))      # 0.96: the film's speed; 0.1: the app draws a drop 86 ms late
    keys = [(-0.5, left(max(at, 0)))] + [(k - at, left(k)) for k in range(1, 10) if at < k < at + dur]
    F.append(dict(t=f's{n}', T=[(0, f'strike-{pre}'), (pre, 'strike'), (pot, f'pot{n}'), (dur, f'pot{n}+{END}')], hud=False, cam=(540, 960, 1.0), beat='full', trails=[(n, f'b{n}')], rings=[(n, 'yellow', 0, pre + 0.1)], count=dict(at=(968, 480), size=130, name='SEC', keys=keys),
        say=[(0, f'@pot{n}', f'{n - 1} / 9', 'big', dict(at=(966, 720), size=62)), (f'@pot{n}', None, f'*{n} / 9*', 'big', dict(at=(966, 720), size=70))])); at += dur
LEFT = f'{9 - (at - END):.1f}'                       # what was left when the 9 dropped
F[0]['say'].append((0, 1.25, 'Nine balls.\n*Nine\nseconds.*', 'hook', dict(at=(640, 1110), size=76))); F[0].update(hud=True); F[0]['count']['keys'] = []; F[0]['say'] = F[0]['say'][2:]
for f in F[1:]: f['say'].append((-0.5, None, 'Real speed. *Walking cut.*', 'hook', dict(at=(610, 190), size=48)))   # also covers the app's row of balls, cut off at the 9 where its controls are hidden
F[8]['cam'] = [(0, 431, 1050, 1.25), (0.3, 431, 1050, 1.25), (1.2, 338, 1105, 1.6)]; F[8]['loose'] = True; F[8]['count']['at'] = (925, 480); F[8]['count']['keys'].append(('@pot9', LEFT))
F.append(dict(t='s9', T=[(0, f'pot9+{END}'), (1.4, 'pot9+1.3')], hud=False, loose=True, cam=[(0, 338, 1105, 1.6), (1.4, 431, 1036, 1.2)], beat='full', trails=[(9, 'b9')], say=[(0, None, f'*{LEFT} seconds left.*', 'mid', dict(at=(560, 900), size=84))]))
F.append(dict(t='s9', T=[(0, 'pot9+1.3'), (2.4, 'pot9+3.05')], hud=False, loose=True, cam=[(0, 431, 1036, 1.2), (2.4, 431, 1062, 1.16)], beat='full', say=[(0, None, "Who'd still be\n*chalking up?*", 'hook', dict(at=(540, 800), size=84))]))
R = dict(takes=TK, film=F,
    line=(at + 1.5, 1340), cover=dict(shot=0, at=0.4, text='9 balls.\n*9 seconds*', xy=(560, 1080), size=96),
    caption='Nine balls in order, nine seconds on the clock.\nEvery stroke is at real speed. Only the walking is cut.\nWho do you know that would still be chalking up?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #9ball #poolleague #runout', comment='How long does your slowest friend take on one shot?')
