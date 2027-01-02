# The things on and around the Stadium of Bumper Ball. Made like fair.py and ice.py (which have the helpers): every part stands on its own spot while it is baked, and is written as if it stood at 0. Front = z.
import math
import bpy
from fair import TAU, place, highs, wedge, long, round_, polar, ball, dome, frame, star
from ice import up, text, lows, shell
from kit import mat, mesh, grid, tube, turn, box, join, mix


def crisp(name):
    """flat sides stay flat in the light"""
    o = bpy.data.objects[name + '_high']
    o.modifiers.new('m', 'WEIGHTED_NORMAL').weight = 100
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='m')


def steps(name, prof, wide):
    """a long low: prof = (z, y), from the front at the bottom to the back at the top"""
    return grid(name, lambda u, v: (lambda p: ((u - .5) * wide, p[1], p[0]))(prof[round(v * (len(prof) - 1))]), 1, len(prof) - 1, ring=False)


def sheet(prof, wide, m):
    """a flat thing bent along z, see steps(). Looks to the side where up is, when it runs away from you"""
    return grid('s', lambda u, v: (lambda p: ((u - .5) * wide, p[1], p[0]))(prof[round(v * (len(prof) - 1))]), 1, len(prof) - 1, [m], ring=False)


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .3, team=1)
    white, grey, navy, deep = mat('white', '#f6f8ff', 0, .3), mat('grey', '#b9c3d8', 0, .4), mat('navy', '#26325f', 0, .38), mat('deep', '#141b38', 0, .5)
    yellow, red, rubber, sand = mat('yellow', '#ffce2e', 0, .32), mat('red', '#e8203e', 0, .28), mat('rubber', '#1c2034', 0, .7), mat('sand', '#7c86a6', 0, .75)
    chrome, steel = mat('chrome', '#e8ecf4', 1, .12), mat('steel', '#a4aec2', 1, .34)
    lamp, glass = mat('lamp', '#fff6d8', 0, .3, glow=1), mat('glass', '#8fb4e6', 0, .1)
    skin, tan, hair = mat('skin', '#bd7546', 0, .75), mat('tan', '#6b3d26', 0, .75), mat('hair', '#2a1a1c', 0, .6)

    # ---------- the wall round the field: half of it (inside and outside are the same), 2 long. Soft white pads, a line in the color of the team, a yellow roll on top
    parts = [box('b', (2, .62, 1.12), (0, .0, 0), [navy], .04), box('b', (2, 1.1, .90), (0, .72, 0), [navy], 0), box('b', (2, .22, .80), (0, 1.37, 0), [yellow], .04)]
    for s in (1, -1):
        parts += [box('b', (.965, .62, .16), (x, .67, s * .45), [white], .075, 5) for x in (-.5, .5)] + [dome(.045, (x + a * .30, .67 + b * .17, s * .525), (0, 0, s), [grey], .35) for x in (-.5, .5) for a in (1, -1) for b in (1, -1)]
        parts += [turn('t', [(.085, -1), (.085, 1)], 20, (0, 1.085, s * .47), (1, 0, 0), [paint], soft=2), turn('t', [(.17, -1), (.17, 1)], 32, (0, 1.34, s * .41), (1, 0, 0), [yellow], soft=2)]
        parts += [turn('t', [(.17, -.05), (.186, -.035), (.186, .035), (.17, .05)], 32, (x, 1.34, s * .41), (1, 0, 0), [white]) for x in (-.5, .5)] + [dome(.04, (x, .16, s * .56), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.53, .37), (.53, 1.14), (.58, 1.25), (.57, 1.42), (.44, 1.51), (0, 1.51)], 2)
    place('wall', hard=1, cage=.06)

    # ---------- a board with an advert: the game puts the picture in it
    parts = [box('b', (3.84, .88, .10), (0, .74, .56), [deep], .02)] + frame(3.90, .94, (0, .74, .60), chrome, .07, .07) + [dome(.03, (x, y, .64), (0, 0, 1), [deep]) for x in (-1.915, 1.915) for y in (.38, .74, 1.10)]
    highs('ad', parts)
    lows('ad', [shell((3.91, .95, .14), (0, .74, .57), 'b')])
    place('ad', hard=1, cage=.05, dense=.6)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [navy], .06)]
    for s in (1, -1):
        for i in range(4):
            x = (i - 2) * .5
            parts.append(mesh('c', [(x + a, y, s * .505) for a, y in ((.02, -.1), (.27, -.1), (.42, .28), (.17, .28))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, .34, s * .5), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .06, .3), (0, .41, 0), [chrome], .02)])
    long('kerb', [(.51, -.3), (.51, .36), (.46, .41), (0, .42)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [deep], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [deep], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- the joint on every corner of the wall, and the tall pole where a red wall starts
    parts = [up([(.68, -.3), (.68, .32), (.62, .38), (.58, .42)], 64, [navy], 3), up([(.57, .38), (.57, 1.02)], 64, [white], 2), up([(.58, .98), (.63, 1.02), (.63, 1.14), (.58, 1.18)], 64, [navy], 2), up([(.57, 1.16), (.67, 1.26), (.67, 1.42), (.58, 1.50), (.30, 1.55), (0, 1.56)], 64, [yellow], 4)]
    highs('pillar', parts + round_(8, lambda a, i: tube('r', [polar(a, .565, .42), polar(a, .565, 1.0)], .03, 10, 2, [grey])))
    wedge('pillar', [(.68, -.3), (.68, .32), (.60, .42), (.60, 1.14), (.67, 1.28), (.66, 1.44), (.02, 1.57)], 2, 4)
    place('pillar', cage=.08)
    parts = [up([(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, [chrome], 3), up([(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, [chrome], 3), up([(.53, 2.4), (.72, 2.44)], 64, [navy])]
    parts += [up([(.53, .42 + i * .336), (.585, .46 + i * .336), (.585, .72 + i * .336), (.53, .756 + i * .336)], 64, [white if i % 2 else red], 2) for i in range(6)]
    highs('end', parts + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', cage=.07)

    # ---------- the goal: a post of 5.6 with a soft pad round its foot, a piece of the bar on top (5.3 long, along x), and a piece of thin pipe (3 long, along x)
    parts = [up([(.30, 0), (.30, 5.5)], 48, [paint], 6), ball(.40, (0, 5.6, 0), [chrome], 1, 40), up([(.30, 5.06), (.37, 5.1), (.37, 5.2), (.30, 5.24)], 48, [chrome], 2), up([(.0, 0), (.62, 0), (.66, .05), (.66, .12), (.58, .16)], 48, [navy], 2)]
    for i in range(3):
        parts.append(up([(.34 + .10 * math.sin(k / 10 * math.pi) ** .5, .16 + i * .56 + k / 10 * .54) for k in range(11)], 48, [white if i % 2 == 0 else yellow], 2))
    parts += [up([(.30, y), (.335, y + .03), (.335, y + .27), (.30, y + .30)], 48, [white], 2) for y in (2.7, 3.9)]
    highs('gpost', parts)
    low = up([(.67, 0), (.66, .13), (.46, .20), (.46, 1.80), (.31, 1.90), (.33, 5.10), (.37, 5.22), (.41, 5.6), (.24, 5.95), (.01, 6.01)], 10, [])
    low.name = 'gpost_low'
    place('gpost', cage=.16)
    parts = [turn('t', [(.30, -2.65), (.30, 2.65)], 48, (0, 0, 0), (1, 0, 0), [paint], soft=6), turn('t', [(.30, -.55), (.335, -.52), (.335, .52), (.30, .55)], 48, (0, 0, 0), (1, 0, 0), [white], soft=3)]
    parts += [turn('t', [(.30, x - .10), (.36, x - .07), (.36, x + .07), (.30, x + .10)], 48, (0, 0, 0), (1, 0, 0), [chrome], soft=2) for x in (-2.55, 2.55)]
    highs('gbar', parts)
    turn('gbar_low', [(.33, -2.65), (.33, 0), (.33, 2.65)], 8, (0, 0, 0), (1, 0, 0))
    place('gbar', cage=.08, dense=.8)
    parts = [turn('t', [(.15, -1.5), (.15, 1.5)], 32, (0, 0, 0), (1, 0, 0), [paint], soft=4)] + [turn('t', [(.15, x - .09), (.19, x - .06), (.19, x + .06), (.15, x + .09)], 32, (0, 0, 0), (1, 0, 0), [chrome], soft=2) for x in (-1.41, 1.41)]
    highs('gpipe', parts)
    turn('gpipe_low', [(.17, -1.5), (.17, 1.5)], 6, (0, 0, 0), (1, 0, 0))
    place('gpipe', cage=.07, dense=.8)

    # ---------- two seats in the stands, and the stairs between them. 3.5 wide, the floor of this row is at 0, the row below is 1.75 lower
    parts = [box('b', (3.5, 1.9, .3), (0, -.95, 1.20), [navy], .02), box('b', (3.5, .12, 2.7), (0, -.06, 0), [sand], .02), box('b', (3.5, .12, .12), (0, -.05, 1.34), [paint], .03)]
    for x in (-.875, .875):
        # a round shell: back and seat in one, on two legs
        def cup(u, v, x=x):
            w = mix(.66, .56, max(0, v - .5) * 2)
            q = [(.56, .46), (.30, .36), (-.12, .36), (-.34, .50), (-.44, .84), (-.50, 1.16)]
            k = v * 5
            i = min(4, int(k))
            a = u * 2 - 1
            z, y = mix(q[i][0], q[i + 1][0], k - i), mix(q[i][1], q[i + 1][1], k - i)
            return x + a * w, y + (.10 * abs(a) ** 3 if v < .6 else 0), z + (.14 * abs(a) ** 3 if v > .45 else 0)
        s = grid('c', cup, 24, 30, [paint], ring=False)
        m = s.modifiers.new('m', 'SOLIDIFY')
        m.thickness, m.offset = .07, -1
        b = s.modifiers.new('b', 'BEVEL')
        b.width, b.segments = .03, 3
        bpy.context.view_layer.objects.active = s
        bpy.ops.object.select_all(action='DESELECT')
        s.select_set(True)
        bpy.ops.object.modifier_apply(modifier='m')
        bpy.ops.object.modifier_apply(modifier='b')
        parts += [s, box('n', (.30, .17, .03), (x, .98, -.41), [white], .01, 2, tilt=(-.18, 0, 0)), box('l', (1.0, .28, .10), (x, .15, .20), [deep], .02)]
        parts.append(box('l', (1.45, .62, .04), (x, -.90, 1.35), [deep], .01, 2))
        parts.append(box('l', (1.25, .10, .05), (x, -.90, 1.36), [paint], .015, 2))
    highs('seats', parts + [sheet([(-.46, 1.06), (-.62, .5), (-1.34, 0)], 3.5, navy), box('u', (3.5, .60, .5), (0, .05, .06), [deep], .02)])
    steps('seats_low', [(1.38, -1.75), (1.38, .0), (.56, .01), (.56, .44), (-.24, .46), (-.44, 1.16), (-.54, 1.18), (-1.35, 0)], 3.5)
    place('seats', hard=1, cage=.16, dense=.55)
    parts = []
    for i in range(3):
        y, z = -1.75 + .583 * (i + 1), 1.35 - .9 * i
        parts += [box('b', (3.5, 2, .92), (0, y - 1, z - .45), [sand], .03), box('b', (3.5, .06, .12), (0, y - .01, z - .06), [yellow], .02)] + [box('b', (.16, .64, .90), (s * 1.66, y + .0, z - .45), [navy], .04) for s in (1, -1)]
    highs('stairs', parts)
    steps('stairs_low', [(1.37, -1.75), (1.37, -1.16), (.47, -1.16), (.47, -.58), (-.43, -.58), (-.43, .01), (-1.35, .01)], 3.5)
    place('stairs', hard=1, cage=.30, dense=.3)

    # ---------- the wall under the light band in front of the stands, 4 long
    parts = [box('b', (4, 2.6, .5), (0, -.5, 0), [navy], .03), box('b', (4, .16, .62), (0, .70, 0), [steel], .05), box('b', (4, .22, .62), (0, 2.34, 0), [steel], .07), box('b', (4, .12, .60), (0, -.62, 0), [paint], .03)]
    parts += [o for x in (-1, 1) for o in frame(1.84, .94, (x, .08, .25), steel, .05, .06)] + [dome(.035, (x, y, .31), (0, 0, 1), [deep]) for x in (-1.5, -.5, .5, 1.5) for y in (.70, 2.34)]
    for x in (-1, 1):  # a small ball
        parts += [turn('o', [(.30, 0), (.29, .05), (.20, .10), (0, .13)], 32, (x, .08, .24), (0, 0, 1), [white]), turn('o', [(.10, .115), (.09, .135), (0, .14)], 5, (x, .08, .24), (0, 0, 1), [deep])] + [dome(.065, (x + math.sin(a) * .225, .08 + math.cos(a) * .225, .30), (0, 0, 1), [deep], .3, 5) for a in [i / 5 * TAU for i in range(5)]]
    highs('ledge', parts)
    join('ledge_low', [steps('l', [(.32, -1.75), (.27, -.5), (.27, .62), (.32, .78), (.0, .79)], 4), steps('l', [(.0, 2.22), (.32, 2.23), (.32, 2.45), (-.31, 2.45)], 4)])
    place('ledge', hard=1, cage=.09, dense=.5)

    # ---------- the side of one row of the stands: looks along x, 2.7 deep, 1.75 more than the row below. From -6 up to 0
    parts = [box('b', (.30, 12, 2.7), (0, -6, 0), [navy], .02), box('b', (.42, .26, 2.72), (0, .0, 0), [paint], .05)] + [box('b', (.08, 5.2, 1.05), (.15, -3.1, z), [deep], .03) for z in (-.66, .66)]
    highs('flank', parts)
    join('flank_low', [mesh('l', [(.16, y, z) for y, z in ((-12, 1.36), (-12, -1.36), (-.13, -1.36), (-.13, 1.36))], [(0, 1, 2, 3)]), mesh('l', [(x, y, z) for x, y in ((.16, -.13), (.22, -.10), (.22, .13), (-.22, .13)) for z in (1.36, -1.36)], [(i, i + 1, i + 3, i + 2) for i in (0, 2, 4)])])
    place('flank', hard=1, cage=.09, dense=.3)

    # ---------- a piece of roof over the stands, 6.5 wide. 0 is the floor below its back; it reaches forward along z
    tin = mat('tin', '#55659a', 0, .35)
    def arc(k, lift=0):  # from the back to the front. No longer than this, or it hides the near side of the field on a TV
        return (-.3 + 9.4 * k, 14.6 + 3.4 * math.sin(k * 1.9) ** .8 + lift)
    P = [arc(i / 24) for i in range(25)]
    parts = [grid('r', lambda u, v: ((u - .5) * 6.5, arc(v)[1] + .05 * abs(math.cos(u * 4 * math.pi)), arc(v)[0]), 64, 24, [tin], ring=False, flip=True), grid('r', lambda u, v: ((u - .5) * 6.5, arc(v)[1] - .22, arc(v)[0]), 2, 24, [navy], ring=False)]
    parts += [tube('t', [(x, arc(k)[1] - .24, arc(k)[0]) for k in (0, .25, .5, .75, 1)], .13, 14, 5, [steel]) for x in (-3.2, 0, 3.2)] + [turn('t', [(.10, -3.25), (.10, 3.25)], 14, (0, arc(k)[1] - .36, arc(k)[0]), (1, 0, 0), [steel]) for k in (.2, .4, .6, .8)]
    parts += [box('b', (6.5, .62, .34), (0, arc(1)[1] - .10, arc(1)[0] + .05), [paint], .12, 4), box('b', (6.5, .10, .04), (0, arc(1)[1] - .10, arc(1)[0] + .23), [white], .015, 2)]
    for x in (-1.6, 1.6):  # round lamps in the underside
        parts += [turn('h', [(.52, 0), (.52, .10), (.42, .14), (.40, .06)], 32, (x, arc(.78)[1] - .22, arc(.78)[0]), (0, -1, -.1), [chrome]), dome(.40, (x, arc(.78)[1] - .24, arc(.78)[0]), (0, -1, -.1), [lamp], .3, 28)]
    highs('roof', parts)
    K = (0, .22, .5, .78, 1)
    join('roof_low', [grid('l', lambda u, v: ((u - .5) * 6.5, arc(K[round(v * 4)])[1] + .07, arc(K[round(v * 4)])[0]), 1, 4, ring=False, flip=True), grid('l', lambda u, v: ((u - .5) * 6.5, arc(K[round(v * 4)])[1] - .34, arc(K[round(v * 4)])[0]), 1, 4, ring=False),
                     mesh('l', [(s * 3.25, arc(1)[1] + y, arc(1)[0] + .24) for s in (-1, 1) for y in (-.42, .22)], [(0, 2, 3, 1)])])
    place('roof', hard=1, cage=.3, dense=.34)
    # the column under its back, 15 high
    parts = [box('c', (.9, 15, .55), (0, 7.5, 0), [navy], .08, 3), box('c', (.16, 14.4, .10), (0, 7.5, .27), [paint], .04)] + [box('c', (1.0, .26, .66), (0, y, 0), [steel], .05) for y in (.13, 5, 10, 14.8)]
    highs('column', parts)
    lows('column', [shell((.98, 15, .64), (0, 7.5, 0), 'dub')])
    place('column', hard=1, cage=.1, dense=.25)

    # ---------- a mast with lights: a piece of the mast, 6 high, and the head with 12 round lamps
    parts = [tube('m', [(x, 0, z), (x, 6, z)], .13, 16, 2, [grey]) for x in (-.62, .62) for z in (-.62, .62)]
    for a, b in ((0, 1), (1, 0)):
        for s in (1, -1):
            for i in range(3):
                e = lambda k, y: (k * .62 if a else s * .62, y, s * .62 if a else k * .62)
                parts += [tube('m', [e(-1, i * 2), e(1, i * 2 + 1)], .06, 10, 1, [steel]), tube('m', [e(1, i * 2 + 1), e(-1, i * 2 + 2)], .06, 10, 1, [steel])]
    highs('mast', parts + [box('m', (1.0, 6, 1.0), (0, 3, 0), [deep], 0)])
    lows('mast', [shell((1.5, 6, 1.5), (0, 3, 0), 'ud')])
    place('mast', hard=1, cage=.3, dense=.35)
    parts = [box('h', (9.4, 5.2, .6), (0, 0, 0), [navy], .16, 4)] + frame(9.4, 5.2, (0, 0, .30), steel, .18, .22) + [box('h', (.14, 4.9, .14), (x, 0, .32), [steel], .03) for x in (-2.25, 0, 2.25)]
    for i in range(4):
        for j in range(3):
            x, y = (i - 1.5) * 2.24, (j - 1) * 1.58
            parts += [turn('h', [(.72, 0), (.72, .16), (.62, .22), (.58, .10)], 40, (x, y, .30), (0, 0, 1), [chrome], soft=2), dome(.58, (x, y, .36), (0, 0, 1), [lamp], .22, 36)]
    highs('head', parts)
    lows('head', [shell((9.42, 5.22, .78), (0, 0, .08))])
    place('head', hard=1, cage=.2, dense=.42)

    # ---------- half of the big screen behind a goal (the other half is the same turned round). The game puts the picture on it. Its middle is at x = 6.25
    parts = [box('s', (12.6, 9.9, .8), (.05, 0, -.4), [navy], 0)] + [box('s', (12.5, .56, .30), (0, s * 4.67, .06), [paint], .10, 4) for s in (1, -1)] + [box('s', (.56, 9.9, .30), (-5.97, 0, .06), [paint], .10, 4), box('s', (12, 9, .04), (.25, 0, .02), [deep], 0)]
    for s in (1, -1):
        for i in range(12):
            x = -5.45 + i * 1.02
            parts += [turn('r', [(.17, 0), (.17, .05), (.13, .07), (.12, .02)], 20, (x, s * 4.67, .20), (0, 0, 1), [chrome]), dome(.13, (x, s * 4.67, .21), (0, 0, 1), [lamp], .5)]
    for i in range(9):
        y = (i - 4) * .98
        parts += [turn('r', [(.17, 0), (.17, .05), (.13, .07), (.12, .02)], 20, (-5.97, y, .20), (0, 0, 1), [chrome]), dome(.13, (-5.97, y, .21), (0, 0, 1), [lamp], .5)]
    highs('screen', parts)
    lows('screen', [shell((12.5, 9.92, 1.02), (0, 0, -.28), 'rb')])
    place('screen', hard=1, cage=.14, dense=.42)

    # ---------- where the team sits: a bench under a round glass roof, 7 wide, looks along z
    def hood(k, r=0):  # from the front of the roof to the floor behind
        a = mix(-.35, 1.0, min(1, k * 1.5)) * math.pi / 2
        return (-.1 - math.sin(a) * (1.25 - r), 1.35 + math.cos(a) * (1.25 - r)) if k < .667 else (-1.35 + r, mix(1.35, 0, (k - .667) * 3))
    bend = lambda u, v, r=0: (lambda p: ((u - .5) * 7, p[1], p[0]))(hood(v, r))
    parts = [grid('g', lambda u, v: bend(u, v), 8, 30, [glass], ring=False), grid('g', lambda u, v: bend(u, v, .06), 8, 30, [glass], ring=False, flip=True), box('b', (7.1, .24, 2.6), (0, .10, -.1), [navy], .05)]
    parts += [tube('r', [(x, hood(k)[1], hood(k)[0]) for k in (0, .12, .24, .36, .48, .60, .667, .85, 1)], .09, 14, 5, [paint]) for x in (-3.45, -1.15, 1.15, 3.45)] + [turn('r', [(.10, -3.5), (.10, 3.5)], 16, (0, hood(0)[1], hood(0)[0]), (1, 0, 0), [paint], soft=3)]
    for i in range(6):
        x = (i - 2.5) * 1.08
        parts += [box('s', (.92, .16, .80), (x, .72, -.45), [paint], .07, 4), box('s', (.92, .86, .14), (x, 1.15, -.90), [paint], .07, 4, tilt=(-.12, 0, 0)), box('s', (.2, .5, .3), (x, .42, -.5), [deep], .02)]
    def side(s, x, l, m=()):  # the glass at the end of the bench
        n = len(l)
        return mesh('l', [(s * x, y, z) for z, y in l] + [(s * x, 0, .5)], [(n, i + 1, i) if s > 0 else (i, i + 1, n) for i in range(n - 1)], m, smooth=False)
    highs('bench', parts + [side(s, 3.47, [hood(i / 30) for i in range(31)], [glass]) for s in (1, -1)])
    Q = (0, .2, .42, .667, 1)
    lows('bench', [grid('l', lambda u, v: bend(u, Q[round(v * 4)]), 1, 4, ring=False), shell((7.1, .26, 2.6), (0, .11, -.1), 'db'), steps('l', [(-.03, .2), (-.03, .80), (-.80, .80), (-.95, 1.6)], 6.5), grid('l', lambda u, v: bend(u, Q[round(v * 4)], .1), 1, 4, ring=False, flip=True)]
         + [side(s, 3.5, [hood(k) for k in Q]) for s in (1, -1)])
    place('bench', hard=1, cage=.12, dense=.5)

    # ---------- people who watch: only the front half, they look to the field. In the shirt of their team, with a number
    number = lambda t, y: text(t, .46, (0, y, .50), white, .04)
    def person(face, top):
        l = [turn('b', [(0, 0), (.44, 0), (.50, .20), (.50, .70), (.40, 1.0), (.20, 1.16), (.16, 1.25)], 40, (0, 0, 0), (0, 1, 0), [paint], soft=4), ball(.36, (0, 1.55, .02), [face], 1, 36), up([(.17, 1.14), (.23, 1.15), (.20, 1.20)], 32, [white])]
        l += [ball(.05, (s * .13, 1.58, .35), [hair]) for s in (1, -1)] + [ball(.06, (0, 1.50, .38), [face])]
        if top:  # a cap in the color of the team
            l += [up([(.38, 0), (.38, .10), (.33, .26), (.20, .36), (0, .40)], 36, [paint], 4, (0, 1.66, .0)), box('c', (.52, .05, .34), (0, 1.69, .44), [white], .02, 3), ball(.05, (0, 2.06, 0), [white])]
        else:
            l += [turn('h', [(.375, -.02), (.39, .05), (.36, .22), (.22, .36), (0, .41)], 36, (0, 1.62, -.06), (0, 1, -.22), [hair], soft=4)]
        return l
    body = [(.47, 0), (.53, .60), (.24, 1.22), (.38, 1.50), (.40, 1.88), (.02, 2.16)]
    half = lambda p, n: [grid('l', lambda u, v: (lambda a, q: (math.sin(a) * q[0], q[1], math.cos(a) * q[0]))((u - .5) * math.pi * 1.08, p[round(v * (len(p) - 1))]), n, len(p) - 1, ring=False)]
    parts = person(skin, 1) + [number('7', .74), tube('m', [(-.14, 1.43, .32), (0, 1.37, .345), (.14, 1.43, .32)], .028, 8, 6, [hair])] + [tube('a', [(s * .44, .92, .06), (s * .58, .52, .16), (s * .34, .22, .46)], .115, 16, 6, [paint]) for s in (1, -1)] + [ball(.11, (s * .32, .20, .50), [skin]) for s in (1, -1)]
    highs('fan', parts)
    lows('fan', half(body, 3))
    place('fan', cage=.2, dense=.75)
    # the second one has both arms up, a big foam hand on one of them, and shouts
    parts = person(tan, 0) + [number('10', .78), ball(.09, (0, 1.41, .33), [deep], 1.1)] + [tube('a', [(s * .42, .95, .05), (s * .70, 1.35, .12), (s * .74, 2.0, .12)], .11, 16, 6, [paint]) for s in (1, -1)] + [ball(.12, (-.74, 2.1, .14), [tan])]
    parts += [box('s', (.56, .66, .20), (.74, 2.36, .14), [yellow], .09, 4), box('s', (.17, .62, .17), (.66, 2.84, .14), [yellow], .08, 4), box('s', (.16, .34, .17), (.44, 2.44, .14), [yellow], .07, 4, tilt=(0, 0, .5)), star(.17, (.76, 2.36, .24), white, .03)]
    highs('fanb', parts)
    lows('fanb', half(body, 3) + [mesh('l', [(x, y, .25) for x, y in ((.45, 2.02), (1.03, 2.02), (1.03, 2.70), (.77, 2.70), (.74, 3.16), (.57, 3.16), (.55, 2.64), (.30, 2.66))], [(0, 1, 2, 3), (0, 3, 6, 7), (6, 3, 4, 5)])] + [mesh('l', [(s * a, y, z) for a, y, z in ((.34, .90, .24), (.60, .86, .24), (.85, 1.35, .22), (.85, 2.05 if s > 0 else 2.22, .22), (.63, 2.05 if s > 0 else 2.22, .22), (.62, 1.42, .22))], [(0, 1, 2, 5), (5, 2, 3, 4)] if s > 0 else [(5, 2, 1, 0), (4, 3, 2, 5)]) for s in (1, -1)])
    place('fanb', cage=.2, dense=.75)
