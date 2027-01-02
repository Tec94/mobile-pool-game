"""Your last ball hangs by the left side pocket, his 12 and 10 stand in the straight line. Cue up at 71 degrees, low left: the cue ball leaves almost straight up the table, turns 64 degrees left in the first 25 cm and makes the 3. Not "no rail": a kick reaches the 3 too (hunt/show-bends-rail.mjs).
hunt/show-bends-around.mjs; the curve still makes the 3 half a degree off line either way at 98 to 102% power (15 of 15)."""
B = {0: [0.8997, 0.2053], 3: [1.1347, 0.9961], 8: [1.68, 0.53], 9: [1.95, 0.87], 10: [0.9975, 0.5518], 12: [0.9367, 0.3299], 14: [1.5, 0.16], 15: [0.27, 0.2]}
M = dict(mode='pass', settings={'names': ['You', 'Sam']}, balls=B, aim=9.498, power=0.9537, elev=71, tip=[-0.2218, -0.2823], rules={'solids': 0})
LINE = ((0.8997, 0.2053), (1.1347, 0.9961))      # straight at the 3: through the 12 and the 10
R = dict(takes={'slow': dict(M, pre=0.9, pull_s=0.6, dt=8, frameMs=8, post=0.1, max=12.5), 'real': dict(M, pre=0.8, pull_s=0.5, post=1.0)},
    film=[
        dict(t='slow', T=[(0, 'strike-0.5'), (0.6, 'strike'), (2.8, 'strike+1.9'), (4.0, 'hit3-1.0'), (4.9, 'hit3+0.1'), (5.6, 'pot3'), (6.4, 'pot3+0.5')], loose=True, cam=[(0, 540, 960, 1.0), (0.6, 540, 960, 1.0), (1.2, 385, 965, 1.5), (4.3, 375, 960, 1.52), (5.4, 300, 930, 1.9), (6.4, 300, 930, 1.95)], beat='tick', dashes=[(*LINE, 'red')], trails=[(0, 'white')], rings=[(3, 'yellow', 0, 1.2)],
             say=[(0, 2.3, 'Hooked.\n*Go around.*', 'hook', dict(at=(335, 1300), size=92)), ('@pot3', None, '*Around. In.*', 'mid', dict(at=(560, 1330), size=110))]),
        dict(t='slow', T=[(0, 'pot3+0.5'), (0.5, 'strike-0.6')], beat='hold', say=[(0, None, '<<', 'big', dict(at=(444, 700), size=150))]),
        dict(t='slow', T=[(0, 'strike-0.6'), (1.9, 'strike')], loose=True, hud='keep', cam=[(0, 820, 1560, 1.8), (1.2, 930, 1690, 3.0), (1.9, 930, 1690, 3.0)], beat='hold', say=[(0, None, 'Cue up *high.*\nHit *low left.*', 'hook', dict(at=(380, 560), size=84))]),
        dict(t='real', T=[(0, 'strike-0.15'), (0.15, 'strike'), (1.9, 'hit3-0.3'), (2.4, 'pot3'), (2.8, 'pot3+0.4')], loose=True, cam=(431, 900, 1.25), beat='full', dashes=[(*LINE, 'red')], trails=[(0, 'white')], say=[(0.15, None, 'The spin\n*grips the cloth.*', 'mid', dict(at=(500, 1400), size=84))]),
        dict(t='real', T=[(0, 'pot3+0.4'), (2.2, 'end-0.1')], loose=True, hud='keep', cam=[(0, 540, 960, 1.0), (2.2, 520, 950, 1.05)], beat='full', trails=[(0, 'white')], say=[(0, None, 'Who *tore the cloth*\ntrying this?', 'hook', dict(at=(444, 1242), size=76))])],
    line=(11.6, 1420), cover=dict(shot=0, at='@hit3~-0.3', text='It turns\n*left*', xy=(560, 1330)),
    caption='His 12 and 10 are dead in the way.\nCue up high, hit low and left, and the cue ball turns the corner by itself.\nWho do you know that tore the cloth trying this?\nRunout: play it on iPhone. Link in bio.\n#pool #billiards #8ball #masse #poolleague', comment='Ever made one of these in a real game?')
