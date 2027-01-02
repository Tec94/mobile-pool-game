"""You jump his 10 and make the 3 in the bottom left corner: legal in BCA and world rules when the cue hits down on the cue ball, a foul when it scoops under it, banned in plenty of bars. APA: legal with the regular shooting cue, no jump cues outside Masters divisions (team manual 2026, Equipment); the host's house rules win."""
B = {0: [1.1018, 0.7398], 2: [2.0167, 0.6014], 3: [0.1164, 1.0325], 6: [1.0566, 0.138], 8: [1.1102, 0.4901], 9: [0.7979, 0.2192], 10: [0.7946, 0.8239], 11: [1.0721, 0.984], 15: [0.5469, 0.2564]}   # hunt/easy.mjs: no plain shot on the 2, 3 or 6
S = dict(mode='pass', balls=B, aim=164.0947, power=0.9, elev=40, rules={'solids': 0}, pre=0.3, pull_s=0.3)
BCA, BA = 'BCA rules: legal\nif you *hit down.*', dict(at=(735, 1430), size=66)
R = dict(takes={'slow': dict(S, dt=8, frameMs=8, post=0.1, max=3.2), 'turn': dict(S, post=1.2)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.25'), (0.7, 'strike'), (1.1, 'strike+0.3'), (2.0, 'strike+0.7'), (2.9, 'hit3-0.05'), (3.4, 'pot3'), (4.45, 'pot3+1.1')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.1, 320, 1250, 2.0), (4.45, 320, 1250, 2.05)], beat='tick', rings=[(3, 'yellow', 0, '@pot3'), ('P2', 'yellow', 0, 2.2)], say=[(0, 2.5, 'Jump shot. *Legal*\nin your bar?', 'hook', dict(at=(600, 1400), size=56)), ('@pot3', None, 'Over. *And in.*', 'mid', dict(at=(680, 1250), size=92))]),
        dict(t='slow', T=[(0, 'pot3+1.1'), (0.45, 'strike+0.03')], cam=(320, 1250, 2.05), beat='hold', say=[(0, None, '<<', 'big', dict(at=(640, 620), size=150)), (0, None, BCA, 'mid', BA)]),
        dict(t='slow', T=[(0, 'strike+0.03'), (2.6, 'strike+0.83')], cam=[(0, 320, 1250, 2.05), (2.6, 318, 1255, 2.12)], beat='low', say=[(-1, None, BCA, 'mid', BA)]),
        dict(t='turn', T=[(0, 'pot3+0.3'), (7.0, 'rest-0.05')], loose=True, dim=[(0, 1.0), (0.25, 0.35)], cam=[(0, 444, 930, 1.4), (7.0, 444, 930, 1.48)], beat='full', say=[
            (0.1, None, 'BCA: *legal,* hit down.', 'mid', dict(at=(520, 400), size=76)), (1.3, None, 'APA: *legal,* no jump cue.', 'mid', dict(at=(520, 545), size=76)), (2.7, None, 'Your bar: *?*', 'mid', dict(at=(520, 690), size=76)),
            (3.5, None, 'Legal or *thrown out?*\nYour bar\'s rule?', 'hook', dict(at=(520, 1108), size=76))])],
    line=(12.5, 1445), cover=dict(shot=0, at=1.55, text='Legal in\nyour bar?', xy=(690, 1330), size=100),
    caption='The cue ball went over his ball and made mine.\nBCA and world rules: legal if you hit down on it. Scoop it up from under and it is a foul.\nPlenty of bars ban both.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #barpool #poolleague', comment='Are jump shots allowed where you play?')
