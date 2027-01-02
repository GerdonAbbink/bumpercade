# The things on and around the Ice Rink. Made like fair.py (which has the helpers): every part stands on its own spot while it is baked, and is written as if it stood at 0. Front = z.
import math
import bpy
from fair import TAU, place, highs, wedge, long, round_, polar, ball, dome, frame, star
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix


def up(prof, sides, mats, soft=1, at=(0, 0, 0), pick=None):
    """a round thing that stands up"""
    return turn('t', prof, sides, at, (0, 1, 0), mats, pick, soft)


def text(t, size, at, ink, deep=.02):
    """flat letters that look along z"""
    from mathutils import Matrix
    bpy.ops.object.text_add()
    o = bpy.context.object
    o.data.body, o.data.size, o.data.extrude, o.data.align_x, o.data.align_y = t, size, deep, 'CENTER', 'CENTER'
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    o.data.transform(Matrix.Translation((at[0], -at[2], at[1])) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    o.data.materials.clear()
    o.data.materials.append(ink)
    return o


def lows(name, objs):
    for o in objs:
        o.data.materials.clear()
    return join(name + '_low', objs)


def shell(size, at, skip=''):
    """a box without the sides that nobody sees. skip: letters of l r (x), d u (y), b f (z)"""
    c = [(at[0] + x * size[0] / 2, at[1] + y * size[1] / 2, at[2] + z * size[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = {'l': (0, 1, 3, 2), 'r': (4, 6, 7, 5), 'd': (0, 4, 5, 1), 'u': (2, 3, 7, 6), 'b': (0, 2, 6, 4), 'f': (1, 5, 7, 3)}
    return mesh('l', c, [v for k, v in f.items() if k not in skip])


def rounded(w, d, r, n, y):
    """the corners of a flat square with round corners, turning so that its face looks up"""
    out = []
    for i, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, -1), (-1, 1))):
        for k in range(n + 1):
            a = (i + k / n) * math.pi / 2
            out.append((sx * (w / 2 - r) + math.sin(a) * r, y, sz * (d / 2 - r) + math.cos(a) * r))
    return out


def slab(w, d, r, y0, y1, m, lip=.0):
    a, b, c = rounded(w, d, r, 8, y0), rounded(w, d, r, 8, y1 - lip), rounded(w - 2 * lip, d - 2 * lip, max(.01, r - lip), 8, y1)
    n = len(a)
    return mesh('s', a + b + c, [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)] + [(i + n, (i + 1) % n + n, (i + 1) % n + 2 * n, i + 2 * n) for i in range(n)] + [tuple(range(2 * n, 3 * n))], [m], smooth=False)


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .3, team=1)
    white, frost, blue, navy = mat('white', '#f4f8ff', 0, .22), mat('frost', '#eaf5ff', 0, .75), mat('blue', '#1f63d8', 0, .28), mat('navy', '#16305e', 0, .4)
    red, yellow, dark, rubber = mat('red', '#e0243f', 0, .26), mat('yellow', '#ffc424', 0, .32), mat('dark', '#1a2034', 0, .5), mat('rubber', '#20243a', 0, .7)
    chrome, steel, ice = mat('chrome', '#e8eef8', 1, .12), mat('steel', '#a9b8cc', 1, .32), mat('ice', '#9fe2ff', 0, .1)
    lamp, tail, sand = mat('lamp', '#fff3cf', 0, .3, glow=1), mat('tail', '#ff3a4a', 0, .3, glow=1), mat('sand', '#8593ac', 0, .7)
    skin, tan, hair = mat('skin', '#bd7546', 0, .75), mat('tan', '#6b3d26', 0, .75), mat('hair', '#2a1a1c', 0, .6)

    # ---------- the post on the middle spot: a big puck for a foot, and snow on its cap
    parts = [up([(0, 0), (1.33, 0), (1.35, .03), (1.35, .24), (1.32, .28), (1.08, .31)], 96, [rubber], 2), up([(1.355, .07), (1.365, .09), (1.365, .18), (1.355, .20)], 96, [chrome]),
             up([(1.06, .28), (1.03, .9), (1.0, 1.5)], 96, [white], 3), up([(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, [paint]),
             up([(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, [chrome]), up([(1.03, 1.14), (1.055, 1.16), (1.05, 1.26), (1.02, 1.28)], 96, [red]),
             up([(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, [chrome], 3), up([(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.60, 2.05), (.44, 2.08)], 96, [blue], 4),
             up([(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17)], 48, [chrome], 3), ball(.33, (0, 2.28, 0), [lamp], .9, 32)]
    parts += round_(16, lambda a, i: dome(.05, polar(a, 1.335, .135), polar(a, 1, 0), [steel]))
    parts += round_(16, lambda a, i: dome(.055, polar(a, 1.30, 1.58), polar(a, 1, 0), [lamp]), 0)
    parts += round_(8, lambda a, i: tube('r', [polar(a, 1.20, 1.70), polar(a, 1.07, 1.845), polar(a, .84, 1.98), polar(a, .5, 2.085)], .05, 12, 6, [white]))
    parts.append(grid('snow', lambda u, v: (lambda r, y: polar(u * TAU, r, y))(*((lambda e: (mix(.40, e, v), mix(2.13, 2.0 - (e - .62) * .42, v) + .07 * math.sin(math.pi * v)))(.80 + .10 * math.sin(u * TAU * 4 + .6) + .05 * math.sin(u * TAU * 12)))), 192, 8, [frost], flip=True))
    highs('post', parts)
    wedge('post', [(1.36, 0), (1.36, .25), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.10), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.09, 1.86), (.50, 2.15), (.36, 2.18), (.33, 2.32), (.20, 2.53), (.02, 2.59)], 4, 4)
    place('post', cage=.09)

    # ---------- the boards round the rink: half of a wall (inside and outside are the same), 2 long
    parts = [box('b', (2, .62, 1.10), (0, .0, 0), [yellow], .03), box('b', (2, 1.1, .98), (0, .72, 0), [paint], 0), box('b', (2, .10, 1.06), (0, 1.19, 0), [blue], .02), box('b', (2, .20, .80), (0, 1.37, 0), [white], .04)]
    for s in (1, -1):
        parts += [box('b', (.025, .80, .02), (x, .75, s * .49), [steel], .006, 2) for x in (-1, 1)] + [turn('t', [(.15, -1), (.15, 1)], 32, (0, 1.36, s * .42), (1, 0, 0), [blue], soft=2), box('b', (2, .025, .03), (0, .38, s * .49), [blue], .006, 2)]
        parts += [dome(.032, (x, y, s * .49), (0, 0, s), [steel]) for x in (-.9, .9) for y in (.48, 1.06)] + [dome(.035, (x, .16, s * .55), (0, 0, s), [dark]) for x in (-.75, -.25, .25, .75)]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.51, .35), (.51, 1.14), (.57, 1.25), (.56, 1.42), (.44, 1.51), (0, 1.51)], 2)
    place('wall', hard=1, cage=.06)

    # ---------- a board with an advert: a frame, the game puts the picture in it
    parts = [box('b', (3.84, .88, .10), (0, .76, .52), [dark], .02)] + frame(3.88, .92, (0, .76, .565), chrome, .07, .07) + [dome(.03, (x, y, .60), (0, 0, 1), [dark]) for x in (-1.905, 1.905) for y in (.40, .76, 1.12)]
    highs('ad', parts)
    lows('ad', [shell((3.89, .93, .14), (0, .76, .535), 'b')])
    place('ad', hard=1, cage=.05, dense=.6)

    # ---------- what holds the glass
    parts = [box('b', (.13, 2.04, .17), (0, 2.45, 0), [steel], .03, 3), box('b', (.24, .22, .34), (0, 1.52, 0), [navy], .04), box('b', (.20, .12, .24), (0, 3.44, 0), [navy], .03)]
    highs('stake', parts + [dome(.035, (x, 1.55, s * .17), (0, 0, s), [chrome]) for s in (1, -1) for x in (-.06, .06)] + [box('b', (.20, .09, .20), (0, y, 0), [chrome], .02) for y in (1.9, 2.5, 3.1)])
    lows('stake', [shell((.20, 2.02, .22), (0, 2.49, 0), 'd')])
    place('stake', hard=1, cage=.1, dense=.6)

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
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [dark], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- the joint on every corner of the boards, and the tall pole where a red wall starts
    parts = [up([(.66, -.3), (.66, .28), (.62, .34), (.58, .36)], 64, [yellow], 3), up([(.58, .34), (.58, 1.16)], 64, [white], 2), up([(.58, 1.13), (.61, 1.15), (.61, 1.25), (.58, 1.27)], 64, [blue]), up([(.58, 1.25), (.64, 1.34), (.64, 1.44), (.56, 1.50), (.30, 1.54), (0, 1.55)], 64, [blue], 4)]
    highs('pillar', parts + round_(4, lambda a, i: dome(.04, polar(a, .575, .75), polar(a, 1, 0), [steel])))
    wedge('pillar', [(.66, -.3), (.66, .30), (.59, .37), (.59, 1.16), (.64, 1.42), (.02, 1.55)], 2, 4)
    place('pillar', cage=.08)
    parts = [up([(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, [chrome], 3), up([(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, [chrome], 3), up([(.53, 2.4), (.72, 2.44)], 64, [navy])]
    parts += [up([(.53, .42 + i * .336), (.585, .46 + i * .336), (.585, .72 + i * .336), (.53, .756 + i * .336)], 64, [white if i % 2 else red], 2) for i in range(6)]
    highs('end', parts + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', cage=.07)

    # ---------- a goal: 6 wide, 2 deep, open to the front. The game hangs the net in it
    def pipes(sides, per, grow=1):
        l = []
        for s in (1, -1):
            l += [([(s * 3, 0, 1), (s * 3, 2.3, 1)], .16), ([(s * 3, 2.28, 1), (s * 3, 1.5, -1)], .11), ([(s * 3, .12, 1), (s * 3, .12, -1)], .10), ([(s * 3, .1, -1), (s * 3, 1.56, -1)], .11)]
        l += [([(-3.14, 2.3, 1), (3.14, 2.3, 1)], .16), ([(-3.1, 1.5, -1), (3.1, 1.5, -1)], .11)]
        return [tube('p', p, r * grow, sides, per, [red] if grow == 1 else [], (grow == 1, grow == 1)) for p, r in l]
    parts = pipes(24, 2) + [ball(.19, (s * 3, 2.3, 1), [red]) for s in (1, -1)]
    for s in (1, -1):
        parts += [up([(.17, 0), (.215, .02), (.215, .22), (.17, .24)], 24, [white], 2, (s * 3, 0, 1)), turn('c', [(.16, 0), (.20, .02), (.20, .14), (.16, .16)], 24, (s * 2.72, 2.3, 1), (-s, 0, 0), [white], soft=2)]
        parts += [turn('c', [(.16, 0), (.19, .01), (.19, .08), (.16, .09)], 24, (s * 1.0, 2.3, 1), (s, 0, 0), [chrome], soft=2)] + [up([(.11, 0), (.14, .01), (.14, .08), (.11, .09)], 20, [chrome], 1, (s * 3, 1.3, -1))]
    parts += [box('b', (6.1, .36, .26), (0, .18, -1), [white], .09, 4), box('b', (1.3, .20, .03), (0, .19, -1.135), [blue], .01, 2)] + [box('b', (.07, .38, .28), (x, .18, -1), [red], .02, 2) for x in (-2, -1, 1, 2)]
    parts += [up([(0, 0), (.10, 0), (.10, .26), (.05, .31), (.045, .36), (0, .37)], 20, [ice], 2, (.9, 2.45, .96)), up([(.055, .30), (.055, .38), (0, .40)], 20, [red], 1, (.9, 2.45, .96))]
    highs('goal', parts)
    lows('goal', pipes(6, 1, 1.12) + [shell((6.14, .38, .28), (0, .19, -1), 'dlr'), turn('l', [(.11, 0), (.11, .26), (.01, .40)], 6, (.9, 2.44, .96), (0, 1, 0))])
    place('goal', cage=.07, dense=.55)

    # ---------- a dry mat of rubber with a yellow edge, 5 x 5. As good as flat: carts drive over it
    parts = [slab(5, 5, .4, -.05, .0, yellow, .02), slab(4.5, 4.5, .28, -.05, .014, dark, .01), slab(4.34, 4.34, .24, -.05, .022, rubber, .01)]
    for i in range(15):
        for j in range(15):
            parts.append(turn('k', [(.085, 0), (.075, .025), (0, .03)], 12, ((i - 7) * .285, .02, (j - 7) * .285), (0, 1, 0), [steel if (i - 7) % 7 == 0 and (j - 7) % 7 == 0 else dark]))
    for s in (1, -1):  # black marks in the yellow, like on a danger line
        for k in range(12):
            x = (k - 5.5) * .36
            for f in (lambda p, q: (p, .003, s * q), lambda p, q: (s * q, .003, p)):
                parts.append(mesh('m', [f(x + a, q) for a, q in ((-.11, 2.28), (.07, 2.28), (.15, 2.46), (-.03, 2.46))], [(0, 1, 2, 3)], [dark], smooth=False))
    for o in parts:  # all faces up
        if len(o.data.polygons) == 1 and o.data.polygons[0].normal.z < 0:
            o.data.flip_normals()
    highs('mat', parts)
    l = mesh('mat_low', rounded(4.99, 4.99, .39, 2, .01), [(0, i, i + 1, i + 2) for i in range(1, 11, 2)])
    if l.data.polygons[0].normal.z < 0:
        l.data.flip_normals()
    place('mat', cage=.12, dense=.9)

    # ---------- the puck, .85 wide to each side
    parts = [up([(0, 0), (.80, 0), (.85, .04), (.85, .24), (.80, .28), (.66, .285), (.64, .27), (0, .27)], 96, [rubber], 2), up([(.56, .268), (.585, .285), (.61, .268)], 96, [white]), up([(.852, .10), (.862, .12), (.862, .16), (.852, .18)], 96, [white])]
    parts += round_(48, lambda a, i: box('b', (.03, .20, .02), polar(a, .852, .14), [dark], .006, 2, tilt=(0, a, 0)))
    s = star(.46, (0, 0, 0), yellow, .03)
    s.data.transform(__import__('mathutils').Matrix.Translation((0, 0, .268)) @ __import__('mathutils').Matrix.Rotation(-math.pi / 2, 4, 'X'))
    highs('puck', parts + [s])
    turn('puck_low', [(.855, 0), (.865, .05), (.865, .23), (.80, .285), (.005, .285)], 14, (0, 0, 0), (0, 1, 0))
    place('puck', cage=.06, dense=1.5)

    # ---------- a pile of snow in a corner, 4.2 wide to each side
    def heap(big=0):
        l = [turn('s', [(0, -.5), (4.0, -.5), (4.16, -.05), (3.75, .14), (2.9, .30), (1.8, .42), (.8, .47), (0, .48)], 48, (0, 0, 0), (0, 1, 0), soft=2)]
        for i in range(19 if not big else 11):
            a, r = i * 2.39996, 4.2 * (.18 + .68 * math.sqrt(i / 19))
            q = .42 + .24 * ((i * 7) % 5) / 4
            l.append(ball(q * 1.25, (math.sin(a) * r, .30 * (1 - r / 5) + .05, math.cos(a) * r), [], .78, 24))
        return l
    melt('snow', heap(), 300, frost, .05, 5, cut=lambda x, y, z: y < -.03, cage=.22)
    bpy.data.objects['snow_low']['up'] = (0, 0, 1)
    place('snow', dense=.42)

    # ---------- the ice machine: 3 wide, 5 long, drives to the front
    def side(s):
        l = [box('b', (.06, .62, 2.0), (s * 1.42, 2.06, 1.0), [blue], .02), box('b', (.05, .10, 2.3), (s * 1.44, 1.64, 1.0), [red], .015)]
        t = text('ICE', .62, (0, 0, 0), white)
        t.data.transform(__import__('mathutils').Matrix.Translation((s * 1.45, -1.0, 2.05)) @ __import__('mathutils').Matrix.Rotation(s * math.pi / 2, 4, 'Z'))
        return l + [t]
    parts = [box('b', (3.0, .78, 4.9), (0, 1.14, 0), [blue], .07, 4), box('b', (3.06, .26, 4.98), (0, .66, 0), [yellow], .05, 3), box('b', (2.78, 1.24, 2.44), (0, 2.11, 1.0), [white], .05, 4), box('b', (2.3, .10, 1.9), (0, 2.72, 1.0), [frost], .05),
             box('b', (1.5, .62, .72), (0, 1.80, -.55), [navy], .10, 4), box('b', (1.1, .44, .22), (0, 2.0, -2.0), [dark], .10, 4), box('b', (1.1, .18, .9), (0, 1.60, -1.5), [dark], .07, 4)]
    parts += [tube('f', [(x, 2.76, .2), (x, 2.84, 1.8)], .045, 12, 2, [chrome]) for x in (-.9, 0, .9)] + [o for s in (1, -1) for o in side(s)]
    parts += frame(1.5, .5, (0, 1.16, 2.45), chrome, .07, .08) + [box('b', (1.4, .045, .06), (0, .99 + i * .085, 2.45), [chrome], .015, 2) for i in range(5)] + [box('b', (1.4, .42, .03), (0, 1.16, 2.43), [dark], .01, 2)]
    for s in (1, -1):
        parts += [turn('h', [(.27, 0), (.27, .06), (.22, .09), (.19, .05)], 32, (s * 1.08, 1.16, 2.40), (0, 0, 1), [chrome], soft=2), dome(.20, (s * 1.08, 1.16, 2.43), (0, 0, 1), [lamp], .45, 28)]
        parts += [turn('h', [(.15, 0), (.15, .04), (.11, .06)], 24, (s * 1.18, 1.22, -2.42), (0, 0, -1), [chrome]), dome(.11, (s * 1.18, 1.22, -2.44), (0, 0, -1), [tail], .5)]
        parts += [tube('g', [(s * 1.3, 1.5, -.5), (s * 1.3, 2.1, -.6), (s * 1.3, 2.1, -2.1), (s * 1.3, 1.5, -2.25)], .05, 14, 8, [chrome])]
        parts += [turn('a', [(.72, -.03), (.72, .03)], 40, (s * 1.50, .62, z), (1, 0, 0), [dark]) for z in (1.5, -1.3)]
    parts += [star(.42, (0, 2.1, 2.22), red, .06), up([(.20, 0), (.20, .10), (.14, .13), (0, .135)], 24, [dark], 1, (0, 2.74, 1.4))]
    parts += [box('b', (3.5, .5, .74), (0, .42, -2.5), [steel], .10, 4), turn('r', [(.19, -1.72), (.19, 1.72)], 32, (0, .24, -2.95), (1, 0, 0), [blue], soft=8), box('b', (3.5, .10, .5), (0, .50, -2.9), [yellow], .03)] + [dome(.045, (x, .55, -2.875), (0, 0, -1), [dark]) for x in (-1.5, -.9, -.3, .3, .9, 1.5)]
    highs('machine', parts)
    l = [shell((3.06, .98, 4.98), (0, 1.02, 0), 'd'), shell((2.80, 1.22, 2.46), (0, 2.13, 1.0), 'd'), shell((1.52, .62, .74), (0, 1.81, -.57), 'df'), shell((1.1, .72, .24), (0, 1.86, -2.0), 'd'), shell((3.52, .58, 1.06), (0, .40, -2.62), 'd')]
    # soft edges on the tank
    lows('machine', l + [tube('l', [(s * 1.3, 1.5, -.5), (s * 1.3, 2.1, -.6), (s * 1.3, 2.1, -2.1), (s * 1.3, 1.5, -2.25)], .06, 5, 2, [], (False, False)) for s in (1, -1)])
    place('machine', hard=1, cage=.13, dense=1.35)
    parts = [turn('w', [(0, -.21), (.52, -.21), (.58, -.18), (.60, -.10), (.60, .10), (.58, .18), (.52, .21), (.34, .20)], 48, (0, 0, 0), (1, 0, 0), [rubber]), turn('w', [(.35, .17), (.33, .215), (.27, .19), (.24, .14), (0, .15)], 40, (0, 0, 0), (1, 0, 0), [white], soft=2), dome(.11, (.13, 0, 0), (1, 0, 0), [chrome], .9)]
    parts += [dome(.032, (.15, math.sin(i / 6 * TAU) * .18, math.cos(i / 6 * TAU) * .18), (1, 0, 0), [chrome]) for i in range(6)] + [box('t', (.38, .035, .07), (0, math.sin(a) * .598, math.cos(a) * .598), [dark], .01, 2, tilt=(-a, 0, 0)) for a in [i / 26 * TAU for i in range(26)]]
    highs('wheel', parts)
    turn('wheel_low', [(.50, -.20), (.615, -.12), (.615, .12), (.58, .20), (.34, .215), (.02, .20)], 12, (0, 0, 0), (1, 0, 0))
    place('wheel', cage=.1)

    # ---------- the driver of the machine: coat, scarf, warm hat, hands on the wheel. Stands on its seat
    def arm(s, r, n, per, m=()):
        return tube('a', [(s * .30, .62, 0), (s * .46, .40, .16), (s * .24, .44, .58)], r, n, per, m, (bool(m), bool(m)))
    parts = [up([(0, 0), (.36, 0), (.40, .12), (.39, .50), (.30, .72), (.14, .80)], 48, [red], 4), up([(.20 + .09 * math.cos(i / 12 * TAU), .80 + .075 * math.sin(i / 12 * TAU)) for i in range(13)], 40, [yellow]), ball(.33, (0, 1.14, 0), [skin], 1, 40)]
    parts += [up([(.345, 0), (.375, .03), (.375, .11), (.345, .14)], 40, [white], 2, (0, 1.20, 0)), up([(.35, .12), (.33, .26), (.22, .38), (0, .43)], 40, [blue], 4, (0, 1.20, 0)), ball(.10, (0, 1.68, 0), [white])]
    parts += [arm(s, .105, 20, 8, [red]) for s in (1, -1)] + [ball(.12, (s * .22, .45, .60), [dark]) for s in (1, -1)] + [ball(.045, (s * .11, 1.15, .31), [dark]) for s in (1, -1)] + [ball(.06, (0, 1.07, .33), [skin]), tube('m', [(-.10, .99, .285), (0, .955, .30), (.10, .99, .285)], .018, 8, 6, [dark])]
    parts += [box('z', (.03, .66, .03), (0, .40, .385), [yellow], .01, 2), turn('w', [(.27 + .035 * math.cos(i / 10 * TAU), .035 * math.sin(i / 10 * TAU)) for i in range(11)], 32, (0, .47, .70), (0, .7, -.7), [dark])]
    highs('driver', parts)
    lows('driver', [up([(.37, 0), (.42, .12), (.40, .55), (.28, .76), (.29, .86), (.34, 1.14), (.385, 1.22), (.37, 1.34), (.22, 1.60), (.10, 1.77), (.01, 1.79)], 10, []), *[arm(s, .12, 5, 2) for s in (1, -1)], turn('l', [(.235, -.02), (.31, .0), (.235, .02)], 10, (0, .47, .70), (0, .7, -.7))])
    place('driver', cage=.09)

    # ---------- two seats in the stands, and the stairs between them. 3.5 wide, the floor of this row is at 0, the row below is 1.75 lower
    parts = [box('b', (3.5, 1.9, .3), (0, -.95, 1.20), [navy], .02), box('b', (3.5, .12, 2.7), (0, -.06, 0), [sand], .02), box('b', (3.5, .09, .10), (0, -.05, 1.34), [steel], .02)]
    for x in (-.875, .875):
        parts += [box('s', (1.42, .16, .86), (x, .40, .12), [paint], .07, 4), box('s', (1.42, .74, .14), (x, .76, -.38), [paint], .07, 4, tilt=(-.12, 0, 0)), box('s', (.9, .36, .06), (x, .15, .46), [dark], .02), box('p', (.34, .20, .03), (x, .93, -.30), [white], .01, 2, tilt=(-.12, 0, 0)), box('l', (1.3, .30, .03), (x, -.95, 1.35), [blue], .01, 2)]
    parts += [box('s', (.10, .10, .74), (x, .62, .02), [dark], .03) for x in (-1.71, 0, 1.71)]
    parts.append(mesh('w', [(s * 1.75, y, z) for s in (1, -1) for y, z in ((1.11, -.47), (0, -1.34), (0, -.47))], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3)], [navy], smooth=False))
    highs('seats', parts)
    grid('seats_low', lambda u, v: (lambda p: ((u - .5) * 3.5, p[1], p[0]))([(1.37, -1.75), (1.37, 0), (.53, .01), (.56, .49), (-.27, .50), (-.36, 1.13), (-.50, 1.13), (-1.35, 0)][round(v * 7)]), 1, 7, ring=False)
    place('seats', hard=1, cage=.14, dense=.5)
    parts = []
    for i in range(3):
        y, z = -1.75 + .583 * (i + 1), 1.35 - .9 * i
        parts += [box('b', (3.5, 2, .92), (0, y - 1, z - .45), [sand], .03), box('b', (3.5, .06, .12), (0, y - .01, z - .06), [yellow], .02)] + [box('b', (.16, .64, .90), (s * 1.66, y + .0, z - .45), [navy], .04) for s in (1, -1)]
    highs('stairs', parts)
    grid('stairs_low', lambda u, v: (lambda p: ((u - .5) * 3.5, p[1], p[0]))([(1.37, -1.75), (1.37, -1.16), (.47, -1.16), (.47, -.58), (-.43, -.58), (-.43, .01), (-1.35, .01)][round(v * 6)]), 1, 6, ring=False)
    place('stairs', hard=1, cage=.30, dense=.3)

    # ---------- people who watch: only the front half, they look to the ice
    def person(face, top, wide=1):
        l = [turn('b', [(0, 0), (.44, 0), (.50, .20), (.50, .70), (.40, 1.0), (.20, 1.16), (.16, 1.25)], 40, (0, 0, 0), (0, 1, 0), [paint], soft=4), ball(.36, (0, 1.55, .02), [face], 1, 36)]
        l += [ball(.05, (s * .13, 1.58, .35), [hair]) for s in (1, -1)] + [ball(.06, (0, 1.50, .38), [face]), tube('m', [(-.14, 1.43, .32), (0, 1.37, .345), (.14, 1.43, .32)], .028, 8, 6, [hair])]
        if top:  # hat in the color of the team
            l += [up([(.37, 0), (.41, .03), (.41, .13), (.37, .16)], 36, [white], 2, (0, 1.68, .02)), up([(.38, .14), (.34, .28), (.20, .38), (0, .42)], 36, [paint], 4, (0, 1.68, .02)), ball(.10, (0, 2.10, .02), [white])]
        else:
            l += [turn('h', [(.375, -.02), (.39, .05), (.36, .22), (.22, .36), (0, .41)], 36, (0, 1.62, -.06), (0, 1, -.22), [hair], soft=4)]
        return l
    body = [(.47, 0), (.53, .60), (.24, 1.22), (.38, 1.50), (.40, 1.88), (.02, 2.16)]
    half = lambda p, n: [grid('l', lambda u, v: (lambda a, q: (math.sin(a) * q[0], q[1], math.cos(a) * q[0]))((u - .5) * math.pi * 1.08, p[round(v * (len(p) - 1))]), n, len(p) - 1, ring=False)]
    parts = person(skin, 1) + [tube('a', [(s * .44, .92, .10), (s * .56, .52, .22), (s * .20, .48, .50)], .115, 16, 6, [paint]) for s in (1, -1)] + [ball(.12, (s * .14, .48, .50), [skin]) for s in (1, -1)]
    parts += [up([(.23 + .09 * math.cos(i / 12 * TAU), 1.20 + .085 * math.sin(i / 12 * TAU)) for i in range(13)], 36, [white]), box('s', (.17, .55, .08), (.10, .92, .46), [white], .03, 3)]
    highs('fan', parts)
    lows('fan', half(body, 3))
    place('fan', cage=.2, dense=.75)
    # the second one holds a scarf up
    parts = person(tan, 0) + [box('j', (.9, .16, .9), (0, .62, .08), [white], .08, 3)] + [tube('a', [(s * .42, .95, .05), (s * .70, 1.35, .12), (s * .74, 2.14, .12)], .11, 16, 6, [paint]) for s in (1, -1)] + [ball(.12, (s * .74, 2.2, .14), [tan]) for s in (1, -1)]
    parts += [box('s', (1.90, .34, .05), (0, 2.28, .14), [paint], .02, 2)] + [box('s', (.16, .345, .06), (x, 2.28, .14), [white], .02, 2) for x in (-.80, -.48, .48, .80)] + [star(.15, (0, 2.28, .165), white, .02)]
    highs('fanb', parts)
    lows('fanb', half(body, 3) + [mesh('l', [(-.95, 2.11, .19), (.95, 2.11, .19), (.95, 2.45, .19), (-.95, 2.45, .19)], [(0, 1, 2, 3)])] + [mesh('l', [(s * a, y, z) for a, y, z in ((.34, .90, .24), (.60, .86, .24), (.85, 1.35, .22), (.85, 2.11, .22), (.63, 2.11, .22), (.62, 1.42, .22))], [(0, 1, 2, 5), (5, 2, 3, 4)] if s > 0 else [(5, 2, 1, 0), (4, 3, 2, 5)]) for s in (1, -1)])
    place('fanb', cage=.2, dense=.75)

    # ---------- the wall under the light band that runs round the stands, 4 long
    parts = [box('b', (4, 1.6, .5), (0, 0, 0), [navy], .03), box('b', (4, .16, .62), (0, .70, 0), [steel], .05), box('b', (4, .22, .62), (0, 2.34, 0), [steel], .07), box('b', (4, .10, .66), (0, -.56, 0), [yellow], .02)]
    parts += frame(1.84, .94, (-1, .08, .25), steel, .05, .06) + frame(1.84, .94, (1, .08, .25), steel, .05, .06) + [star(.28, (x, .08, .25), m, .05) for x, m in ((-1, red), (1, white))] + [dome(.035, (x, y, .31), (0, 0, 1), [dark]) for x in (-1.5, -.5, .5, 1.5) for y in (.70, 2.34)]
    highs('ledge', parts)
    join('ledge_low', [grid('l', lambda u, v: (lambda p: ((u - .5) * 4, p[1], p[0]))(p[round(v * (len(p) - 1))]), 1, len(p) - 1, ring=False) for p in ([(.33, -.7), (.28, -.5), (.27, .62), (.32, .78), (.0, .79)], [(.0, 2.22), (.32, 2.23), (.32, 2.45), (-.31, 2.45)])])
    place('ledge', hard=1, cage=.07, dense=.45)

    # ---------- a round lamp under the roof, one of 4 pieces, seen from below
    parts = [up([(1.02, 0), (1.10, -.04), (1.18, 0), (1.18, .05), (1.05, .30), (.50, .62), (.42, .95), (.35, 1.0)], 64, [navy], 3), up([(0, .10), (.98, .08), (1.03, .0)], 64, [lamp], 2)]
    highs('lamp', parts + round_(16, lambda a, i: box('f', (.05, .34, .26), polar(a, .78, .52), [steel], .01, 2, tilt=(0, a, 0))))
    wedge('lamp', [(.02, .10), (1.0, .09), (1.05, -.03), (1.18, .0), (1.12, .30), (.50, .68), (.36, 1.02)], 2, 4)
    place('lamp', cage=.12, dense=.5)

    # ---------- one of four sides of the cube with the score. The game puts the picture on the front. 0 is the middle of the cube
    parts = [box('b', (8.3, 4.9, .3), (0, 0, 4.0), [navy], .08)] + frame(8.24, 4.84, (0, 0, 4.16), chrome, .17, .22) + [dome(.06, (x, s * 2.335, 4.26), (0, 0, 1), [dark]) for x in (-3, -1, 1, 3) for s in (1, -1)]
    for s in (1, -1):
        parts += [turn('t', [(6.0, s * 2.46), (6.10, s * 2.52), (6.10, s * 2.98), (5.9, s * 3.08)][::s], 192, (0, 0, 0), (0, 1, 0), [navy], soft=2), turn('t', [(5.95, s * 3.06), (.0, s * 3.07)][::s], 96, (0, 0, 0), (0, 1, 0), [dark], soft=6), turn('t', [(6.02, s * 2.47), (3.6, s * 2.46)][::-s], 96, (0, 0, 0), (0, 1, 0), [dark], soft=2)]
    parts += round_(32, lambda a, i: turn('o', [(.26, 0), (.26, .06), (.20, .07), (.18, .03)], 20, polar(a, 5.3, -3.05), (0, -1, 0), [chrome])) + round_(32, lambda a, i: dome(.19, polar(a, 5.3, -3.06), (0, -1, 0), [lamp], .35, 20)) + [turn('t', [(4.1, -3.09), (4.3, -3.12), (4.5, -3.09)], 96, (0, 0, 0), (0, 1, 0), [red], soft=2)]
    parts += round_(48, lambda a, i: box('b', (.5, .30, .05), polar(a, 6.10, 2.75), [red if i % 2 else white], .01, 2, tilt=(0, a, 0))) + round_(48, lambda a, i: box('b', (.5, .30, .05), polar(a, 6.10, -2.75), [blue if i % 2 else white], .01, 2, tilt=(0, a, 0)))
    highs('cube', parts)
    def ring(prof):
        return grid('l', lambda u, v: (lambda p: polar((u - .5) * TAU / 4, *p))(prof[round(v * (len(prof) - 1))]), 6, len(prof) - 1, ring=False)
    lows('cube', [mesh('l', [(-4.13, -2.43, 4.24), (4.13, -2.43, 4.24), (4.13, 2.43, 4.24), (-4.13, 2.43, 4.24)], [(0, 1, 2, 3)]), ring([(.002, -3.10), (6.0, -3.09), (6.14, -2.98), (6.14, -2.50), (3.9, -2.46)]), ring([(3.9, 2.46), (6.14, 2.50), (6.14, 2.98), (6.0, 3.09)])])
    place('cube', hard=1, cage=.16, dense=.35)
