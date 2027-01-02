"""You jump his 10 and make the 3 in the bottom left corner: legal in BCA and world rules when the cue hits down on the cue ball, a foul when it scoops under it, banned in plenty of bars. APA: legal with the regular shooting cue, no jump cues outside Masters divisions (team manual 2026, Equipment); the host's house rules win."""
from math import cos, radians, sin
B = {0: [1.1018, 0.7398], 2: [2.0167, 0.6014], 3: [0.1164, 1.0325], 6: [1.0566, 0.138], 8: [1.1102, 0.4901], 9: [0.7979, 0.2192], 10: [0.7946, 0.8239], 11: [1.0721, 0.984], 15: [0.5469, 0.2564]}   # hunt/easy.mjs: no plain shot on the 2, 3 or 6
S = dict(mode='pass', balls=B, aim=164.0947, power=0.9, elev=40, rules={'solids': 0}, pre=0.3, pull_s=0.3)
CL = (400, 960, 3.0)                                                        # the strike, close
def at(x, y): return ((2393.4 - 1.5 * (CL[1] + (y - 960) / CL[2])) / 901.55, (1169.8 - 1.5 * (CL[0] + (x - 540) / CL[2])) / 901.55)     # screen px of that shot -> table metres
def up(d, r, c=(480, 1230)): return at(c[0] + r * cos(radians(d)), c[1] - r * sin(radians(d)))
SIDE = [(at(400, 1283), at(900, 1283), 'white', 0, 6), (up(0, 52), up(0, 360), 'white', 0, 3), (up(40, 56), up(40, 385), 'yellow', 0, 16)] + [(up(d, 220), up(d + 5, 220), 'yellow', 0, 6) for d in range(0, 40, 5)]     # the cue seen from the side: cloth, level, cue at its true 40 degrees, the angle
R = dict(takes={'slow': dict(S, dt=8, frameMs=8, post=0.1, max=3.2), 'turn': dict(S, post=1.2)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.25'), (0.7, 'strike'), (1.1, 'strike+0.3'), (2.0, 'strike+0.7'), (2.9, 'hit3-0.05'), (3.4, 'pot3'), (4.4, 'pot3+1.0')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.1, 320, 1250, 2.0), (4.4, 320, 1250, 2.05)], beat='tick', rings=[(3, 'yellow', 0, '@pot3'), ('P2', 'yellow', 0, 2.2)], say=[(0, 2.5, 'Jump shot. *Legal*\nin your bar?', 'hook', dict(at=(600, 1400), size=56)), ('@pot3', None, 'Over. *And in.*', 'mid', dict(at=(680, 1250), size=92))]),
        dict(t='slow', T=[(0, 'pot3+1.0'), (0.5, 'strike')], cam=(320, 1250, 2.05), beat='low', say=[(0, None, '<<', 'big', dict(at=(640, 620), size=150))]),
        dict(t='slow', T=[(0, 'strike'), (2.4, 'strike')], cam=[(0, *CL), (2.4, 400, 955, 3.1)], beat='tick', marks=[(at(480, 1230), 'white', 0)], dashes=SIDE, labels=[('40°', up(17, 300), 'yellow', 0, None, 72), ('side view', at(660, 1312), 'white', 0, None, 40)], say=[(0.1, None, 'Hit down on it: *legal.*', 'mid', dict(at=(540, 650), size=72)), (1.1, None, 'Scoop under it: *foul.*', 'mid', dict(at=(652, 1432), size=70))]),
        dict(t='slow', T=[(0, 'strike'), (1.4, 'strike+0.8'), (1.95, 'pot3+0.1')], cam=[(0, 400, 955, 3.1), (0.5, 320, 1250, 2.05), (1.95, 320, 1250, 2.1)], beat='low', rings=[(3, 'yellow', 0.3, '@pot3')]),
        dict(t='turn', T=[(0, 'pot3+0.3'), (4.7, 'rest-0.05')], loose=True, dim=[(0, 1.0), (0.2, 0.35)], cam=[(0, 444, 930, 1.4), (4.7, 444, 930, 1.48)], beat='full', say=[
            (0.05, None, 'BCA: *legal,* hit down.', 'mid', dict(at=(520, 400), size=76)), (0.7, None, 'APA: *legal,* no jump cue.', 'mid', dict(at=(520, 545), size=76)), (1.4, None, 'Your bar: *?*', 'mid', dict(at=(520, 690), size=76)),
            (1.8, None, 'Legal or *thrown out?*\nYour bar\'s rule?', 'hook', dict(at=(520, 1108), size=76))])],
    line=(11.85, 1445), cover=dict(shot=0, at=1.55, text='Legal in\nyour bar?', xy=(690, 1330), size=100),
    caption='The cue ball went over his ball and made mine.\nBCA and world rules: legal if you hit down on it. Scoop it up from under and it is a foul.\nPlenty of bars ban both.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Are jump shots allowed where you play?')
