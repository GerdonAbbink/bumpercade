# The things on and around the Fairground. Every part stands on its own spot while it is baked (see place()), and is written as if it stood at 0.
# Round and long things are only one piece here: the game puts the pieces together (kit.ring and the walls in map-look.js). So the picture can stay small.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'carts'))
import bpy
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix, outward

TAU = 2 * math.pi
spot = [0]


def place(name, **set):
    """moves all meshes of one part to a free spot. set: cage, hard, dense, see bake.py"""
    x = spot[0] = spot[0] + 16
    for o in bpy.data.objects:
        if o.type == 'MESH' and (o.name == name + '_low' or o.name == name + '_high' or o.name.startswith(name + '_high.')):
            o.data.transform(__import__('mathutils').Matrix.Translation((x, 0, 0)))
            if o.name.endswith('_low'):
                o['at'] = (float(x), 0., 0.)
                for k, v in set.items():
                    o[k] = v


def highs(name, objs):
    """many shapes, one mesh: they keep their own materials"""
    o = join(name + '_high', [q for q in objs if q])
    return o


def wedge(name, prof, sides, n):
    """one of n equal pieces of a round thing, with so many sides. prof: (how far from the middle, height). The middle of the piece looks along z"""
    return grid(name + '_low', lambda u, v: (lambda a, p: (math.sin(a) * p[0], p[1], math.cos(a) * p[0]))((u - .5) * TAU / n, prof[round(v * (len(prof) - 1))]), sides, len(prof) - 1, ring=False)


def long(name, prof, wide, cuts=1):
    """a piece of a wall: prof = (how far out, height), from the floor to the middle of the top. It looks along z"""
    return grid(name + '_low', lambda u, v: (lambda p: ((u - .5) * wide, p[1], p[0]))(prof[round(v * (len(prof) - 1))]), cuts, len(prof) - 1, ring=False)


def round_(n, f, half=.5):
    return [f((i + half) / n * TAU, i) for i in range(n)]


polar = lambda a, r, y: (math.sin(a) * r, y, math.cos(a) * r)


def ball(r, at, mats, flat=1, n=20):
    return turn('b', [(r * math.sin(i / 10 * math.pi), -r * flat * math.cos(i / 10 * math.pi)) for i in range(11)], n, at, (0, 1, 0), mats)


def dome(r, at, way, mats, high=.6, n=16):
    return turn('d', [(r * math.cos(i / 6 * math.pi / 2), r * high * math.sin(i / 6 * math.pi / 2)) for i in range(7)], n, at, way, mats)


def frame(w, h, at, m, t=.05, deep=.05):
    """a frame that looks along z"""
    x, y, z = at
    return [box('f', (w, t, deep), (x, y + s * (h - t) / 2, z), [m], .018, 3) for s in (1, -1)] + [box('f', (t, h, deep), (x + s * (w - t) / 2, y, z), [m], .018, 3) for s in (1, -1)]


def star(r, at, m, deep=.05, n=5, inner=.45):
    """a star with a ridge, looks along z"""
    x, y, z = at
    ring = [(x + math.sin(i / n * math.pi) * r * (inner if i % 2 else 1), y + math.cos(i / n * math.pi) * r * (inner if i % 2 else 1), z) for i in range(n * 2)]
    return mesh('s', ring + [(x, y, z + deep)], [(i, 2 * n, (i + 1) % (2 * n)) for i in range(2 * n)], [m], smooth=False)


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .28, team=1)
    cream, red, teal, orange = mat('cream', '#fff0d2', 0, .35), mat('red', '#e3262f', 0, .3), mat('teal', '#0f8f96', 0, .3), mat('orange', '#ee8426', 0, .38)
    wine, dark, gold, chrome = mat('wine', '#5a1c36', 0, .4), mat('dark', '#241a30', 0, .5), mat('gold', '#ffc24a', 1, .24), mat('chrome', '#e8ecf4', 1, .12)
    lamp, wood, plank = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('wood', '#a8683a', 0, .55), mat('plank', '#8a4f2c', 0, .6)
    leather, cushion, mirror = mat('leather', '#d7283a', 0, .42), mat('cushion', '#fff1d8', 0, .42), mat('mirror', '#bfe6ee', 1, .1)
    pink, sky, brown = mat('pink', '#ff86b8', 0, .4), mat('sky', '#63cdf2', 0, .35), mat('brown', '#8a5630', 0, .5)
    board, warm = mat('board', '#4a2140', 0, .5), mat('warm', '#ffb45e', 0, .6, glow=.35)

    # ---------- bumper post: kicks carts away
    parts = [turn('t', [(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, (0, 0, 0), (0, 1, 0), [chrome], soft=2),
             turn('t', [(1.06, .28), (1.05, .6), (1.01, 1.2), (1.0, 1.5)], 96, (0, 0, 0), (0, 1, 0), [cream], soft=3),
             turn('t', [(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, (0, 0, 0), (0, 1, 0), [paint]),
             turn('t', [(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, (0, 0, 0), (0, 1, 0), [chrome]),
             turn('t', [(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, (0, 0, 0), (0, 1, 0), [gold], soft=3),
             turn('t', [(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.60, 2.05), (.44, 2.08)], 96, (0, 0, 0), (0, 1, 0), [paint], soft=4),
             turn('t', [(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17)], 48, (0, 0, 0), (0, 1, 0), [chrome], soft=3), ball(.33, (0, 2.28, 0), [lamp], .9, 32)]
    parts += round_(16, lambda a, i: tube('r', [polar(a, 1.20, 1.70), polar(a, 1.07, 1.845), polar(a, .84, 1.98), polar(a, .5, 2.085)], .028, 10, 6, [gold]))
    parts += round_(16, lambda a, i: dome(.055, polar(a, 1.30, 1.58), polar(a, 1, 0), [lamp]), 0)
    parts += round_(24, lambda a, i: tube('r', [polar(a, 1.045, 1.06), polar(a, 1.02, 1.42)], .035, 10, 2, [gold if i % 2 else red]))
    parts += round_(8, lambda a, i: dome(.05, polar(a, 1.335, .12), polar(a, 1, 0), [dark]))
    highs('post', parts)
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.08), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.09, 1.84), (.50, 2.10), (.36, 2.17), (.33, 2.32), (.20, 2.53), (.02, 2.59)], 4, 4)
    place('post', cage=.09)

    # ---------- circus stage: a long box. One half, the other is the same turned round
    parts = [box('b', (7.98, .22, 1.8), (0, .11, 0), [wine], .05), box('b', (7.72, 1.1, 1.6), (0, .74, 0), [teal], .07), box('b', (8.04, .2, 1.84), (0, 1.33, 0), [gold], .07, 4)]
    for i in range(8):
        parts.append(box('b', (.945, .24, 1.56), ((i - 3.5) * .955, 1.49, 0), [leather if i % 2 else cushion], .10, 5))
    for s in (1, -1):
        for i in range(5):
            x, z = (i - 2) * 1.5, s * .80
            parts += frame(1.34, .84, (x, .74, z), gold)
            parts.append(box('b', (.50, .50, .05), (x, .74, z), [red], .015, 2, tilt=(0, 0, math.pi / 4)))
            parts.append(box('b', (.62, .62, .03), (x, .74, z), [cream], .012, 2, tilt=(0, 0, math.pi / 4)))
            parts.append(dome(.10, (x, .74, z + s * .02), (0, 0, s), [gold]))
            parts += [dome(.035, (x + a * .55, .74 + b * .31, z), (0, 0, s), [gold]) for a in (1, -1) for b in (1, -1)]
        parts += [dome(.055, ((i - 7.5) * .5, 1.33, s * .91), (0, 0, s), [lamp]) for i in range(16)]
        x = s * 3.86
        for a in (1, -1):
            parts.append(tube('c', [(s * 3.83, .2, a * .77), (s * 3.83, 1.26, a * .77)], .085, 20, 2, [gold]))
        parts += [box('b', (.05, .84, 1.24), (x, .74, 0), [gold], .018), box('b', (.07, .74, 1.14), (x, .74, 0), [red], .02)]
        parts += [dome(.14, (x + s * .03, .74, 0), (s, 0, 0), [gold])] + [dome(.055, (s * 4.01, 1.33, z), (s, 0, 0), [lamp]) for z in (-.6, 0, .6)]
    highs('stage', parts)
    prof = [(0, 0), (0, .22), (-.11, .25), (-.11, 1.2), (.01, 1.25), (.01, 1.41), (-.13, 1.45), (-.16, 1.58), (-.22, 1.62)]
    way = [(1, 0), (1, .92), (.98, 1), (-.98, 1), (-1, .92), (-1, 0)]
    grid('stage_low', lambda u, v: (lambda w, p: (w[0] * (4 + p[0]), p[1], w[1] * (.9 + p[0])))(way[5 - round(u * 5)], (prof + [(-.9, 1.62)])[round(v * 9)]), 5, 9, ring=False)
    place('stage', hard=1, cage=.07)

    # ---------- ramp: goes up along z, from 0 to 1, 4.6 wide and 1.8 long
    tilt = math.atan2(1, 1.8)
    parts = [mesh('w', [(s * 2.24, y, z) for s in (1, -1) for y, z in ((-.05, -.86), (-.05, .84), (.90, .84))], [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], [wine], smooth=False)]
    for i in range(7):
        k = (i + .5) / 7
        parts.append(box('p', (4.5, .07, .283), (0, k - .035, (k - .5) * 1.8), [orange if i % 2 else cream], .02, 3, tilt=(-tilt, 0, 0)))
    for s in (1, -1):
        parts += [box('p', (.10, .13, 2.05), (s * 2.25, .48, 0), [gold], .03, 3, tilt=(-tilt, 0, 0))] + [dome(.035, (s * 2.05, (i + .5) / 7, ((i + .5) / 7 - .5) * 1.8), (0, 1, -.55), [gold]) for i in range(7)]
        parts += [star(.17, (s * 1.45, .46, .86), gold)]
    parts += frame(4.4, .86, (0, .46, .86), gold, .06) + [star(.26, (0, .46, .86), cream), tube('e', [(-2.3, .965, .88), (2.3, .965, .88)], .045, 16, 2, [lamp])]
    highs('ramp', parts)
    c = [(s * 2.3, y, z) for s in (1, -1) for y, z in ((0, -.93), (0, .9), (1.01, .9))]
    mesh('ramp_low', c, [(2, 1, 0), (3, 4, 5), (2, 5, 4, 1), (0, 3, 5, 2)])
    place('ramp', hard=1, cage=.07)

    # ---------- wall: half of it (inside and outside are the same), 2 long
    def rail(parts):
        return parts + [turn('t', [(.17, -1), (.17, 1)], 32, (0, 1.34, s * .41), (1, 0, 0), [gold], soft=2) for s in (1, -1)] + [box('b', (2, .22, .80), (0, 1.37, 0), [cream], .04)]
    parts = [box('b', (2, .62, 1.12), (0, .0, 0), [wine], .04), box('b', (2, 1.1, .94), (0, .72, 0), [cream], 0)]
    for s in (1, -1):
        parts += [box('b', (.90, .72, .14), (x, .75, s * .46), [paint], .065, 5) for x in (-.5, .5)]
        parts += [dome(.075, (x, .75, s * .53), (0, 0, s), [gold]) for x in (-.5, .5)]
        parts += [box('b', (.05, .8, .12), (x, .75, s * .46), [gold], .02) for x in (-1, 0, 1)] + [dome(.04, (x, .16, s * .56), (0, 0, s), [gold]) for x in (-.75, -.25, .25, .75)]
    highs('wall', rail(parts))
    long('wall', [(.56, -.3), (.56, .30), (.53, .36), (.53, 1.14), (.58, 1.25), (.57, 1.42), (.44, 1.51), (0, 1.51)], 2)
    place('wall', hard=1, cage=.06)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [wine], .06)]
    for s in (1, -1):
        for i in range(4):
            parts.append(mesh('c', [(x + d, y, s * .505) for x, y in (((i - 2) * .5 + .02, -.1), ((i - 2) * .5 + .27, -.1), ((i - 2) * .5 + .42, .28), ((i - 2) * .5 + .17, .28)) for d in (0,)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, .34, s * .5), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .06, .3), (0, .41, 0), [chrome], .02)])
    long('kerb', [(.51, -.3), (.51, .36), (.46, .41), (0, .42)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [dark], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- the pillar on every corner of the wall, and the tall one where a red wall starts
    parts = [turn('t', [(.70, -.3), (.70, .32), (.64, .38), (.58, .42)], 64, (0, 0, 0), (0, 1, 0), [wine], soft=3), turn('t', [(.57, .38), (.57, 1.36)], 64, (0, 0, 0), (0, 1, 0), [red], soft=2),
             turn('t', [(.57, 1.34), (.68, 1.42), (.70, 1.52), (.64, 1.60), (.40, 1.66), (.24, 1.68), (0, 1.69)], 64, (0, 0, 0), (0, 1, 0), [gold], soft=4)]
    highs('pillar', parts + round_(8, lambda a, i: tube('r', [polar(a, .565, .42), polar(a, .565, 1.36)], .055, 12, 2, [cream])))
    wedge('pillar', [(.70, -.3), (.70, .32), (.60, .42), (.59, 1.34), (.69, 1.45), (.64, 1.60), (.02, 1.69)], 2, 4)
    place('pillar', cage=.09)
    parts = [turn('t', [(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, (0, 0, 0), (0, 1, 0), [chrome], soft=3), turn('t', [(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, (0, 0, 0), (0, 1, 0), [gold], soft=3)]
    parts += [turn('t', [(.53, .42 + i * .336), (.585, .46 + i * .336), (.585, .72 + i * .336), (.53, .756 + i * .336)], 64, (0, 0, 0), (0, 1, 0), [cream if i % 2 else red], soft=2) for i in range(6)]
    highs('end', parts + [turn('t', [(.53, 2.4), (.72, 2.44)], 64, (0, 0, 0), (0, 1, 0), [gold])] + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', cage=.07)

    # ---------- a piece of the poles that hold the tent, 2 high
    parts = [turn('t', [(.27, 0), (.27, 2)], 48, (0, 0, 0), (0, 1, 0), [cream], soft=4), turn('t', [(.28, 0), (.35, .06), (.35, .16), (.28, .22)], 48, (0, 0, 0), (0, 1, 0), [gold], soft=3), turn('t', [(.28, .78), (.315, .82), (.315, 1.5), (.28, 1.54)], 48, (0, 0, 0), (0, 1, 0), [red], soft=3)]
    highs('pole', parts)
    wedge('pole', [(.29, 0), (.35, .06), (.35, .16), (.31, .24), (.31, 2)], 2, 3)
    place('pole', cage=.08, dense=.8)

    # ---------- the merry-go-round: the floor it stands on (one of 8 pieces), and what turns: pole and roof (one of 8)
    parts = [turn('t', [(0, 0), (2.60, 0), (2.62, .04), (2.62, .10), (2.52, .15)], 128, (0, 0, 0), (0, 1, 0), [gold], soft=2), turn('t', [(2.48, .12), (2.48, .48)], 128, (0, 0, 0), (0, 1, 0), [teal], soft=2), turn('t', [(2.50, .44), (2.64, .48), (2.66, .55), (2.60, .61), (2.40, .62)], 128, (0, 0, 0), (0, 1, 0), [gold], soft=4)]
    parts += round_(24, lambda a, i: box('b', (.50, .22, .06), polar(a, 2.48, .30), [cream if i % 2 else red], .02, 2, tilt=(0, a, 0)))
    parts += round_(16, lambda a, i: dome(.055, polar(a, 2.65, .54), polar(a, 1, 0), [lamp]))
    def board_(a, i):  # wooden floor in rings of planks
        out = []
        for r, w in ((2.12, .52), (1.58, .52), (1.05, .5)):
            h = TAU / 32 / 2 * .97
            out.append(mesh('p', [polar(a + s * h, r + t * w / 2, y) for y in (.56, .61) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3), (7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], [wood if (i + round(r * 2)) % 2 else plank], smooth=False))
        return join('p', out)
    parts += round_(32, board_)
    highs('carousel', parts + [turn('t', [(2.4, .57), (.5, .57)], 64, (0, 0, 0), (0, 1, 0), [dark])])
    wedge('carousel', [(2.62, 0), (2.62, .11), (2.50, .16), (2.50, .44), (2.66, .51), (2.62, .61), (2.38, .62), (.6, .615)], 3, 8)
    place('carousel', hard=1, cage=.07)

    def puff(u, v):  # the cloth: 16 stripes that hang a little between the ribs
        r, y = mix(3.02, .30, v), mix(3.62, 4.74, v ** .86)
        return polar(u * TAU, r, y - .07 * abs(math.sin(u * 16 * math.pi)) * math.sin(math.pi * min(1, v * 1.15 + .05)) * 1.2)
    parts = [grid('g', puff, 256, 24, [red, cream], lambda u, v: int(u * 16) % 2), turn('t', [(.9, 3.12), (3.0, 3.24)], 96, (0, 0, 0), (0, 1, 0), [wine], soft=3)]
    parts += round_(16, lambda a, i: tube('r', [puff(i / 16, k / 4) for k in range(5)], .035, 10, 5, [gold]), 0)
    parts += [turn('t', [(2.98, 3.22), (3.06, 3.22), (3.06, 3.56), (3.10, 3.60), (3.10, 3.67), (3.0, 3.70)], 128, (0, 0, 0), (0, 1, 0), [gold], soft=2)]
    parts += round_(16, lambda a, i: turn('t', [(.16, 0), (.13, .025), (0, .03)], 24, polar(a, 3.06, 3.40), polar(a, 1, 0), [teal if i % 2 else red]))
    parts += round_(16, lambda a, i: turn('t', [(.105, 0), (.10, .045), (.085, .05), (.075, .03)], 24, polar(a, 3.07, 3.40), polar(a, 1, 0), [gold]))  # the holder of a lamp, the lamp itself sits in it
    parts += round_(16, lambda a, i: dome(.075, polar(a, 3.07, 3.40), polar(a, 1, 0), [lamp], .4))
    parts += round_(16, lambda a, i: dome(.05, polar(a, 3.07, 3.40), polar(a, 1, 0), [gold], .5), 0)
    parts += [turn('t', [(.95, .58), (.95, .74), (.86, .80), (.72, .86), (.68, .92)], 64, (0, 0, 0), (0, 1, 0), [gold], soft=3), turn('t', [(.66, .85), (.66, 2.7)], 64, (0, 0, 0), (0, 1, 0), [teal], soft=3), turn('t', [(.67, 2.62), (.74, 2.7), (.95, 2.98), (1.0, 3.10), (.95, 3.2)], 64, (0, 0, 0), (0, 1, 0), [gold], soft=4)]
    parts += round_(8, lambda a, i: box('m', (.34, 1.42, .05), polar(a, .655, 1.78), [mirror], .02, 3, tilt=(0, a, 0)), .5)
    parts += round_(8, lambda a, i: tube('r', [polar(a, .68, .9), polar(a, .68, 2.66)], .05, 12, 2, [gold]), 0)
    parts += round_(8, lambda a, i: dome(.045, polar(a, .69, 2.78), polar(a, 1, 0), [lamp]), .5)
    highs('roof', parts + [turn('t', [(.34, 4.70), (.38, 4.76), (.30, 4.84), (.16, 4.88)], 48, (0, 0, 0), (0, 1, 0), [gold], soft=3), ball(.24, (0, 5.06, 0), [lamp], 1, 32)])
    wedge('roof', [(.95, .60), (.95, .76), (.69, .90), (.69, 2.66), (.97, 3.02), (.95, 3.14), (2.98, 3.23), (3.09, 3.24), (3.10, 3.68), (2.98, 3.68), (1.60, 4.26), (.38, 4.76), (.18, 4.88), (.25, 5.06), (.14, 5.25), (.01, 5.31)], 2, 8)
    place('roof', cage=.08)

    # ---------- a horse: looks along x, like it did
    # every shape must be closed, or melt() leaves half of the horse out
    def coat():
        l = [turn('t', [(0, -.50), (.17, -.46), (.235, -.32), (.215, -.05), (.235, .22), (.19, .38), (0, .46)], 24, (0, .02, 0), (1, 0, 0), soft=4),
             tube('n', [(.30, .06, 0), (.42, .30, 0), (.52, .56, 0), (.56, .68, 0)], lambda v: mix(.19, .105, v), 16, 6), tube('h', [(.49, .71, 0), (.64, .66, 0), (.80, .53, 0), (.86, .49, 0)], lambda v: mix(.125, .075, v), 16, 6)]
        for s in (1, -1):
            l += [turn('e', [(0, 0), (.045, 0), (.035, .07), (0, .14)], 10, (.50, .79, s * .065), (0, 1, 0)), tube('l', [(.34, -.06, s * .12), (.54, -.20, s * .13), (.50, -.42, s * .13), (.38, -.52, s * .13)], lambda v: mix(.085, .05, v), 12, 6), tube('l', [(-.36, -.04, s * .12), (-.52, -.24, s * .13), (-.62, -.42, s * .13), (-.76, -.54, s * .13)], lambda v: mix(.10, .05, v), 12, 6)]
        return l
    def hair():
        return [tube('m', [(.60, .84, 0), (.46, .76, 0), (.36, .56, 0), (.26, .34, 0), (.16, .22, 0)], lambda v: .045 + .05 * math.sin(math.pi * v), 12, 6), tube('m', [(-.46, .12, 0), (-.64, .16, 0), (-.76, 0, 0), (-.80, -.22, 0)], lambda v: .05 + .05 * math.sin(math.pi * v), 12, 6)]
    def ride():
        return [turn('q', [(0, -.20), (.245, -.20), (.262, -.16), (.262, .16), (.245, .20), (0, .20)], 32, (0, .03, 0), (1, 0, 0), soft=2)]
    def hooves(grow=0):  # round the end of each leg, a bit wider at the bottom
        l = []
        for s in (1, -1):
            for x, y, way in ((.38, -.52, (-.75, -.66, 0)), (-.76, -.54, (-.76, -.65, 0))):
                l.append(turn('o', [(0, -.085), (.062 + grow, -.085), (.070 + grow, -.07), (.088 + grow, .035), (.080 + grow, .05), (0, .05)], 24, (x, y, s * .13), way, soft=2))
        return l
    melt('horse', coat(), 400, paint, .018, 6, up=(0, 0, 1), plain=coat() + hair() + ride() + hooves(), cage=.05)
    a = [o for o in hair() if not o.data.materials.append(gold)]
    b = [o for o in ride() if not o.data.materials.append(red)]
    c = [turn('q', [(.262, -.02), (.268, 0), (.262, .02)], 32, (x, .03, 0), (1, 0, 0), [gold]) for x in (-.18, .18)] + [turn('q', [(.193 + .032 * math.cos(i / 10 * TAU), .03 * math.sin(i / 10 * TAU)) for i in range(11)], 32, (.43, .34, 0), (.4, 1, 0), [teal])]
    c += [turn('q', [(.10, 0), (.122, .01), (.122, .035), (.10, .045)], 20, (.70, .605, 0), (.75, -.62, 0), [red])]
    for s in (1, -1):
        c += [ball(.028, (.60, .73, s * .10), [dark])]
    d = [o for o in hooves() if not o.data.materials.append(dark)]
    join('horse_high.001', a + b + c + d)
    place('horse', dense=1.6, legs=0.)

    # ---------- a stall: looks along z. First the box you stand before, then the wall with prizes behind it, then the cloth on top
    parts = [box('b', (9, 1.9, 4.3), (0, .95, 0), [paint], .05), box('b', (9.2, .3, 4.6), (0, .15, 0), [wine], .05), box('b', (9.5, .28, 5.0), (0, 2.1, 0), [cream], .1, 4), box('b', (9.52, .08, 5.04), (0, 1.98, 0), [gold], .03)]
    for i in range(4):
        parts += frame(1.95, 1.25, ((i - 1.5) * 2.16, 1.08, 2.16), gold, .09, .09) + [star(.42, ((i - 1.5) * 2.16, 1.08, 2.18), cream, .12)]
    for s in (1, -1):
        parts += [tube('p', [(s * 4.3, 2.2, z), (s * 4.3, 6.3, z)], .17, 20, 2, [cream]) for z in (2.1, -2.1)] + [turn('r', [(.18, 0), (.22, .03), (.22, .27), (.18, .3)], 20, (s * 4.3, y, 2.1), (0, 1, 0), [red]) for y in (3.0, 4.0, 5.0)]
        parts += [box('b', (.07, 1.2, 3.0), (s * 4.5, 1.08, 0), [cream], .03)]
    highs('stall', parts)
    def bare(w, h, d, at, top=0):  # a box without the sides that nobody sees
        x, y, z = at
        p = [(x + a * w / 2, y + b * h / 2, z + c * d / 2) for b in (-1, 1) for a, c in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        return mesh('l', p, [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)] + ([(4, 5, 6, 7)] if top else []))
    low = [bare(9.06, 1.96, 4.4, (0, .98, 0)), bare(9.52, .32, 5.04, (0, 2.1, 0), 1)] + [bare(.36, 4.1, .36, (s * 4.3, 4.25, z)) for s in (1, -1) for z in (2.1, -2.1)]
    join('stall_low', low)
    place('stall', hard=1, cage=.12, dense=.42)

    parts = [box('b', (9, 4.4, .2), (0, 4.4, -2.15), [warm], .02)] + [box('b', (8.5, .12, .7), (0, y, -1.75), [cream], .03) for y in (2.55, 3.75, 4.95)] + frame(8.7, 4.2, (0, 4.4, -2.0), gold, .12, .3)
    toys = [red, teal, pink, sky, orange, gold]
    for r, y in enumerate((2.61, 3.81, 5.01)):
        for i in range(11):
            x, m = (i - 5) * .74, toys[(i * 2 + r * 3) % 6]
            if (i + r) % 3 == 0:  # a bear
                b = brown if i % 2 else pink
                parts += [ball(.20, (x, y + .2, -1.7), [b]), ball(.17, (x, y + .50, -1.68), [b]), ball(.07, (x, y + .46, -1.52), [cream])] + [ball(.06, (x + s * .13, y + .64, -1.68), [b]) for s in (1, -1)]
            elif (i + r) % 3 == 1:
                parts.append(turn('v', [(0, 0), (.17, .0), (.19, .1), (.15, .38), (.07, .52), (.07, .68), (.10, .72), (0, .72)], 20, (x, y, -1.7), (0, 1, 0), [m], soft=2))
            else:
                parts += [ball(.25, (x, y + .25, -1.7), [m]), turn('v', [(.255, -.03), (.262, 0), (.255, .03)], 24, (x, y + .25, -1.7), (.5, 1, 0), [cream])]
    highs('prizes', parts)
    grid('prizes_low', lambda u, v: ((u - .5) * 8.9, 2.25 + v * 4.35, -1.95), 1, 1, ring=False)
    place('prizes', cage=.75, dense=.5)

    def cloth(u, v, grow=0):  # 10 stripes, each a bit round
        x = (u - .5) * 10.2
        return x, mix(5.55, 7.5, v) + .10 * abs(math.sin(u * 10 * math.pi)) + grow, mix(3.1, -2.4, v)
    def flap(u, v):
        return (u - .5) * 10.2, 5.58 - v * (.34 + .42 * abs(math.sin(u * 10 * math.pi))), 3.12 + .05 * abs(math.sin(u * 10 * math.pi))
    who = lambda u, v: int(u * 10) % 2
    parts = [grid('g', cloth, 120, 8, [paint, cream], who, ring=False), grid('g', lambda u, v: (lambda p: (p[0], p[1] - .16, p[2]))(cloth(u, v)), 120, 8, [wine], ring=False, flip=True), grid('g', flap, 200, 8, [paint, cream], who, ring=False, flip=True), box('b', (10.25, .12, .12), (0, 5.60, 3.12), [gold], .05)]
    highs('awning', parts)
    a, b, c, d, e, f = [(s * 5.1, y, z) for y, z in ((7.56, -2.4), (5.66, 3.16), (4.95, 3.17)) for s in (-1, 1)]
    g, h = (-5.1, 7.34, -2.4), (5.1, 7.34, -2.4)
    i, j = (-5.1, 5.42, 3.06), (5.1, 5.42, 3.06)
    mesh('awning_low', [a, b, c, d, e, f, g, h, i, j], [(0, 2, 3, 1), (2, 4, 5, 3), (6, 7, 9, 8)])
    place('awning', hard=1, cage=.14, dense=.42)

    parts = [box('b', (7.8, 2.3, .22), (0, 8.1, 2.2), [board], .06)] + frame(8.0, 2.45, (0, 8.1, 2.33), gold, .2, .2)
    for i in range(14):
        parts += [dome(.075, ((i - 6.5) * .57, 8.1 + s * 1.13, 2.43), (0, 0, 1), [lamp], 1) for s in (1, -1)]
    highs('sign', parts)
    grid('sign_low', lambda u, v: ((u - .5) * 8.0, 6.88 + v * 2.44, 2.44), 1, 1, ring=False)
    place('sign', cage=.2, dense=.42)
