"""The lag for the break, on a table with no rack: Ned's ball lies one inch off the head rail. Yours touches the foot rail once, comes back, touches the head rail and stops half an inch off it: legal, and closer.
WPA 1.2: closest to the head rail wins and may touch it; the foot rail more than once, a side rail, the long string or a pocket lose the lag. The app has no lag: Ned's ball is the 3, placed where his lag stopped.
Engine: power 0.420 to 0.4285 beats one inch (the middle 1% either way), 0.4255 stops at 0.49 inch."""
B = {0: [0.5588, 0.66], 3: [0.054, 0.455]}; IN = 0.0254
def gap(y, g, a, b): return [((0, y - 0.0345), (g, y - 0.0345), 'yellow', a, b), ((g, y - 0.008), (g, y - 0.046), 'yellow', a, b)]      # the gap from the rail's nose to the ball's edge, beside the ball
NED = gap(0.455, IN, 0, 6); C = dict(at=(745, 560), size=190, name='INCHES'); W = (745, 850)
n = lambda s, x: (f'@strike+{s}', x)        # the take's own positions: s after the strike when the gap passes x inches
LAST = (445, 1360, 3.0); CLOSE = (462, 1488, 5.0)
R = dict(takes={'lag': dict(mode='pass', settings={'names': ['You', 'Ned']}, balls=B, aim=0, power=0.4255, rules={'solids': -1}, pre=0.3, pull_s=0.5, dt=16, frameMs=16, post=0.1, max=19)},
    film=[
        dict(t='lag', T=[(0, 'strike-0.5'), (0.5, 'strike'), (1.92, 'rail0')], beat='tick', dashes=NED, rings=[(3, 'yellow', 0, None)], labels=[('1 in', (IN / 2, 0.31), 'yellow', 0, None, 46), ("Ned's lag", (0.1514, 0.19), 'white', 0, None, 46)], say=[(0, None, 'Closest to the rail breaks.\n*Beat one inch.*', 'hook', dict(at=(440, 1390), size=56))]),
        dict(t='lag', T=[(0, 'rail0'), (4.6, 'strike+12.5')], loose=True, cam=[(0, 540, 960, 1.0), (0.35, 540, 960, 1.0), (0.85, 431, 912, 1.25), (3.0, 440, 1098, 1.65), (4.6, *LAST)], beat='low', dashes=NED, rings=[((2.2352, 0.66), 'yellow', 0, 0.7)],
             count=dict(C, keys=[n(3.4, '80'), n(4.37, '70'), n(5.4, '60'), n(6.53, '50'), n(7.77, '40'), n(9.17, '30'), n(10.83, '20'), n(11.83, '15')]), say=[(-0.5, 0.3, 'Closest to the rail breaks.\n*Beat one inch.*', 'hook', dict(at=(440, 1390), size=56)), (0.3, 1.6, 'Foot rail: *once.*', 'mid', dict(at=(440, 1180), size=80)), (2.0, None, 'Ned left\n*one inch.*', 'mid', dict(at=W, size=80))]),
        dict(t='lag', T=[(0, 'strike+12.5'), (2.0, 'strike+15.3'), (3.8, 'rail0#2')], loose=True, hud=False, cam=[(0, *LAST), (2.2, *CLOSE), (3.8, *CLOSE)], beat='tick', dashes=NED, labels=[('1 in', (IN / 2, 0.398), 'yellow', 1.6, None, 56)],
             count=dict(C, keys=[(-0.5, '15'), n(13.0, '10'), n(13.23, '9'), n(13.53, '8'), n(13.83, '7'), n(14.13, '6'), n(14.47, '5'), n(14.83, '4'), n(15.27, '3'), n(15.73, '2'), n(16.3, '1')])),
        dict(t='lag', T=[(0, 'rail0#2'), (1.3, 'rest-0.02'), (3.4, 'rest+0.1')], loose=True, hud=False, cam=[(0, *CLOSE), (3.4, 462, 1492, 5.1)], beat='full', dashes=NED + gap(0.66, IN * 0.49, 1.3, 6) + [((0, 0.69), (0, 0.638), 'white', 0, 16)], labels=[('1 in', (IN / 2, 0.398), 'yellow', -0.5, None, 56), ('½ in', (IN * 0.3, 0.592), 'yellow', 1.3, None, 56)],
             count=dict(C, keys=[(0, '0'), (1.3, '½')]), say=[(0, 1.25, 'It touched.\n*Legal.*', 'mid', dict(at=W, size=84)), (1.3, None, '*Closer.*\nYour break.', 'mid', dict(at=W, size=84))]),
        dict(t='lag', T=[(0, 'rest-0.1'), (2.4, 'rest+0.1')], loose=True, cam=[(0, 540, 960, 1.0), (2.4, 540, 960, 1.05)], beat='full', rings=[(0, 'yellow', 0, None)], say=[(0, None, 'Who always lags\n*two feet long?*', 'hook', dict(at=(430, 800), size=74))])],
    line=(14.1, 1250), cover=dict(shot=2, at=3.0, text='Beat\n*one inch*', xy=(640, 620), size=130),
    caption='Lag for the break: closest to the head rail wins.\nHis stopped an inch short. Yours touched the rail and came back half an inch.\nTouching the head rail is legal. A side rail, or the foot rail twice, loses it.\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #poolrules #poolleague', comment='Who loses the lag on your team?')
