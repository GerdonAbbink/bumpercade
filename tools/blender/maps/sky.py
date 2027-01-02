# The things on and around the Sky Fair: a pastel fair on top of the clouds. Made like fair.py (which has the helpers): every part stands on its own spot while it is baked, and is written as if it stood at 0. Front = z.
import math
import random
import bpy
import mathutils
from fair import TAU, place, highs, wedge, long, round_, spot, polar, ball, dome, frame, star
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix, outward


def up(prof, sides, mats, soft=1, at=(0, 0, 0), pick=None):
    """a round thing that stands up"""
    return turn('t', prof, sides, at, (0, 1, 0), mats, pick, soft)


def lows(name, objs):
    return join(name + '_low', objs)


def shell(size, at, skip=''):
    """a box without the sides that nobody sees. skip: letters of l r (x), d u (y), b f (z)"""
    c = [(at[0] + x * size[0] / 2, at[1] + y * size[1] / 2, at[2] + z * size[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = {'l': (0, 1, 3, 2), 'r': (4, 6, 7, 5), 'd': (0, 4, 5, 1), 'u': (2, 3, 7, 6), 'b': (0, 2, 6, 4), 'f': (1, 5, 7, 3)}
    return mesh('l', c, [v for k, v in f.items() if k not in skip])


def ringed(r, t, y, n=96, m=(), flat=1):
    """a ring that lies down: how far out, how thick"""
    return up([(r + t * math.cos(i / 16 * TAU), y + t * flat * math.sin(i / 16 * TAU)) for i in range(17)], n, m)


def arch(w, y0, y1, z, t, m, n=24, deep=None):
    """a pipe in the shape of a door with a round top, looking along z"""
    r = w / 2
    p = [(-r, y0, z), (-r, mix(y0, y1 - r, .5), z)] + [(-r * math.cos(i / 8 * math.pi), y1 - r + r * math.sin(i / 8 * math.pi), z) for i in range(9)] + [(r, mix(y0, y1 - r, .5), z), (r, y0, z)]
    return tube('a', p, t, 12, 4, [m])


def door(w, y0, y1, z, m):
    """a flat plate in the same shape"""
    r, n = w / 2, 24
    p = [(-r, y0, z)] + [(-r * math.cos(i / n * math.pi), y1 - r + r * math.sin(i / n * math.pi), z) for i in range(n + 1)] + [(r, y0, z)]
    return mesh('d', p, [tuple(range(len(p)))[::-1]], [m], smooth=False)


def swag(x0, x1, y, drop, z, m, r=.05):
    """a cloth that hangs between two spots"""
    return grid('s', lambda u, v: (mix(x0, x1, u), y - drop * (1 - (2 * u - 1) ** 2) * v - .02, z + .03 + r * math.sin(v * math.pi * 5) * math.sin(u * math.pi) * .6 + r * math.sin(v * math.pi)), 32, 30, [m], ring=False, flip=True)


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .28, team=1)
    pearl, cream, pink, lilac = mat('pearl', '#fff6fb', 0, .22), mat('cream', '#fff0d8', 0, .32), mat('pink', '#ff9ccb', 0, .3), mat('lilac', '#a98fe6', 0, .3)
    violet, deep, aqua, gold = mat('violet', '#6f55bd', 0, .36), mat('deep', '#46337f', 0, .45), mat('aqua', '#7fdcf2', 0, .28), mat('gold', '#ffc85a', 1, .2)
    chrome, lamp, red, warm = mat('chrome', '#eef0fa', 1, .12), mat('lamp', '#ffeab0', 0, .3, glow=1), mat('red', '#e3305c', 0, .3), mat('warm', '#ffc878', 0, .5, glow=.75)
    white, wicker, straw, silk = mat('white', '#ffffff', 0, .8, glow=.1), mat('wicker', '#b77a44', 0, .6), mat('straw', '#d9a566', 0, .6), mat('silk', '#ffffff', 0, .42, team=1)

    # ---------- bumper post: a big cup cake of a thing, with a twisted cap like whipped sugar
    parts = [up([(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, [gold], 2), up([(1.06, .28), (1.05, .6), (1.01, 1.2), (1.0, 1.5)], 96, [pearl], 3),
             up([(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, [paint]), up([(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, [chrome]),
             up([(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.20, 1.70)], 96, [gold], 3), up([(.44, 2.05), (.50, 2.11), (.44, 2.17), (.36, 2.18)], 48, [gold], 3), ball(.33, (0, 2.28, 0), [lamp], .9, 32)]
    parts.append(grid('c', lambda u, v: polar(u * TAU + v * 1.2, mix(1.20, .44, v ** .9) * (1 + .035 * math.cos(u * TAU * 12)), 1.69 + .42 * math.sin(v * math.pi / 2)), 288, 24, [paint, pearl], lambda u, v: int(u * 12 + .25) % 2))
    parts += round_(16, lambda a, i: dome(.055, polar(a, 1.30, 1.58), polar(a, 1, 0), [lamp]), 0)
    parts += round_(12, lambda a, i: tube('r', [polar(a - .12, 1.045, 1.30), polar(a, 1.06, 1.15), polar(a + .12, 1.045, 1.30)], .032, 10, 6, [gold])) + round_(12, lambda a, i: dome(.045, polar(a + TAU / 24, 1.03, 1.34), polar(a + TAU / 24, 1, 0), [pink]))
    highs('post', parts)
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.08), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.15, 1.80), (.50, 2.13), (.36, 2.18), (.33, 2.32), (.20, 2.53), (.02, 2.59)], 4, 4)
    place('post', cage=.09)

    # ---------- wall: half of it (inside and outside are the same), 2 long. Soft pads, and a sugar stick on top
    def stick(y, z, r, n=2, turns=2):  # a round bar with a twist of two colors, that repeats
        return grid('g', lambda u, v: (2 * v - 1, y + math.sin(u * TAU) * r, z + math.cos(u * TAU) * r), 48, 96, [pink, pearl], lambda u, v: int((u * n + v * turns) * 2) % 2)
    parts = [box('b', (2, .62, 1.12), (0, 0, 0), [violet], .04), box('b', (2, 1.1, .94), (0, .72, 0), [pearl], 0), box('b', (1.04, .22, .74), (-.5, 1.39, 0), [paint], .09, 5), box('b', (1.04, .22, .74), (.5, 1.39, 0), [paint], .09, 5)]
    for s in (1, -1):
        parts += [box('b', (.92, .70, .16), (x, .74, s * .45), [paint], .075, 6) for x in (-.5, .5)]
        parts += [star(.17, (x, .74, .53), gold) for x in (-.5, .5)] if s > 0 else []
        parts += [dome(.05, (x, .74 + .0, s * .52), (0, 0, s), [gold]) for x in (-1, 0, 1)] + [box('b', (2, .05, .08), (0, .34, s * .53), [gold], .02, 3)] + [dome(.045, ((i - 3.5) * .25, .16, s * .56), (0, 0, s), [pearl]) for i in range(8)]
        parts += [stick(1.34, s * .43, .15)]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.54, .37), (.53, 1.12), (.58, 1.25), (.57, 1.42), (.44, 1.50), (0, 1.50)], 2)
    place('wall', hard=1, cage=.06)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [deep], .06)]
    for s in (1, -1):
        parts += [mesh('c', [((i - 2) * .5 + a, y, s * .505) for a, y in ((.02, -.1), (.27, -.1), (.42, .28), (.17, .28))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False) for i in range(4)]
        parts += [dome(.045, (x, .34, s * .5), (0, 0, s), [gold]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .06, .3), (0, .41, 0), [gold], .02)])
    long('kerb', [(.51, -.3), (.51, .36), (.46, .41), (0, .42)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [gold], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [deep], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [pink])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [deep], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- the pillar on every corner of the wall, and the tall one where a red wall starts. Both repeat every quarter
    parts = [up([(.70, -.3), (.70, .32), (.64, .38), (.58, .42)], 64, [violet], 3), up([(.57, 1.34), (.68, 1.42), (.70, 1.52), (.64, 1.60), (.40, 1.66), (.24, 1.68), (0, 1.69)], 64, [gold], 4), ringed(.585, .04, .44, 64, [gold])]
    parts.append(grid('g', lambda u, v: polar(u * TAU, .55 + .035 * abs(math.sin((u * 8 + v * 1) * math.pi)), mix(.40, 1.36, v)), 192, 24, [pink, pearl], lambda u, v: int(u * 8 + v) % 2))
    highs('pillar', parts)
    wedge('pillar', [(.70, -.3), (.70, .32), (.60, .42), (.59, 1.34), (.69, 1.45), (.64, 1.60), (.02, 1.69)], 2, 4)
    place('pillar', cage=.09)
    parts = [up([(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, [violet], 3), ringed(.62, .05, .46, 64, [gold]), up([(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, [gold], 3), up([(.53, 2.4), (.72, 2.44)], 64, [gold])]
    parts.append(grid('g', lambda u, v: polar(u * TAU, .55 + .035 * abs(math.sin((u * 8 + v * 3) * math.pi)), mix(.42, 2.44, v)), 192, 60, [red, pearl], lambda u, v: int(u * 8 + v * 3) % 2))
    highs('end', parts + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', cage=.07)

    # ---------- the side of the big stage in the middle: 4 wide and 4 high, looks along z. z = 0 is the edge of the stage
    parts = [box('b', (4, 4, .3), (0, 2, -.18), [pearl], 0), box('b', (4, .42, .34), (0, .21, -.07), [violet], .04, 3), box('b', (4, .06, .2), (0, .45, 0), [gold], .025, 3),
             box('b', (4, .34, .34), (0, 3.80, -.07), [lilac], .03, 3), box('b', (4, .07, .36), (0, 3.95, -.055), [gold], .03, 4), box('b', (4, .05, .2), (0, 3.60, 0), [gold], .02, 3)]
    for x in (-1, 1):
        parts += [door(1.46, .62, 3.16, -.02, paint), arch(1.50, .60, 3.18, -.01, .055, gold), door(.98, .62, 2.84, .0, deep), arch(1.0, .60, 2.86, 0, .035, gold)]
        parts += [star(.34, (x * 0, 2.25, .02), gold, .09)]
        for o in parts[-5:]:
            o.data.transform(mathutils.Matrix.Translation((x, 0, 0)))
        parts += [tube('s', [(x - .30 + i * .2, .64, .02), (x - .30 + i * .2, 1.72 + .12 * (1 if i in (1, 2) else 0), .02)], .032, 10, 2, [gold]) for i in range(4)]  # bars in front of the dark
    for x in (-1.93, 0, 1.93):
        parts += [box('b', (.16, 2.95, .10), (x, 2.02, .0), [aqua], .035, 3), box('b', (.24, .12, .14), (x, .58, .0), [gold], .03), box('b', (.24, .12, .14), (x, 3.48, .0), [gold], .03)]
    parts += [swag(a, a + 1, 3.60, .34, .02, pink if i % 2 else paint) for i, a in enumerate((-2, -1, 0, 1))] + [dome(.06, (x, 3.58, .08), (0, 0, 1), [gold]) for x in (-1, 0, 1)]
    highs('panel', parts + [turn('r', [(.10, 0), (.10, .03), (.085, .035), (.075, .01)], 20, ((i - 3.5) * .5, 3.80, .09), (0, 0, 1), [gold]) for i in range(8)] + [dome(.07, ((i - 3.5) * .5, 3.80, .09), (0, 0, 1), [lamp], .4) for i in range(8)])
    grid('panel_low', lambda u, v: (lambda p: ((u - .5) * 4, p[1], p[0]))([(.10, 0), (.10, .42), (.02, .48), (.02, 3.56), (.11, 3.64), (.12, 3.99), (-.25, 3.99)][round(v * 6)]), 1, 6, ring=False)
    place('panel', hard=1, cage=.12, dense=.85)
    # the column on its corners: one quarter
    parts = [up([(.36, 0), (.36, .40), (.31, .46), (.27, .50)], 64, [violet], 3), ringed(.27, .04, .5, 64, [gold]), up([(.25, 3.5), (.33, 3.58), (.35, 3.66), (.35, 3.94), (.30, 3.985), (0, 3.985)], 64, [gold], 3)]
    highs('column', parts + [grid('g', lambda u, v: polar(u * TAU, .25 + .02 * abs(math.sin((u * 8 + v * 4) * math.pi)), mix(.46, 3.54, v)), 160, 80, [pink, pearl], lambda u, v: int(u * 8 + v * 4) % 2)])
    wedge('column', [(.365, 0), (.365, .41), (.28, .50), (.275, 3.50), (.355, 3.62), (.355, 3.95), (.02, 3.99)], 2, 4)
    place('column', cage=.06, dense=.8)

    # ---------- a ramp: 7 wide, 15 long, 4 high, up along z. Only its two sides and the edges: the top is part of the floor, see map-scenes.js
    k, tilt = 4 / 15, math.atan2(4, 15)
    top = lambda z: (z + 7.5) * k
    parts, L = [], math.hypot(15, 4)
    for s in (1, -1):
        def side(x, z0, y0, z1, m, drop=0):  # a plate under the slope
            n = 24
            p = [(x, y0, mix(z0, z1, i / n)) for i in range(n + 1)] + [(x, max(y0, top(mix(z0, z1, i / n)) - drop), mix(z0, z1, i / n)) for i in range(n + 1)]
            return mesh('p', p, [(i, i + n + 1, i + n + 2, i + 1)[::-1 if s < 0 else 1] for i in range(n)], [m], smooth=False)
        parts += [side(s * 3.46, -7.5, 0, 7.5, lilac), box('b', (.14, .12, L), (s * 3.45, 1.95, 0), [gold], .04, 4, tilt=(-tilt, 0, 0)), box('b', (.10, .30, 10.6), (s * 3.45, .15, 2.2), [violet], .03)]
        n = 7  # panels with a soft pad, that grow along the ramp
        for i in range(n):
            a, b = -3.2 + i * 1.52, -3.2 + (i + 1) * 1.52 - .16
            ya, yb = top(a) - .24, top(b) - .24
            q = lambda x, e: [(x, .42 + e, a + e), (x, .42 + e, b - e), (x, yb - e, b - e), (x, ya - e, a + e)]
            p = q(s * 3.46, 0) + q(s * 3.52, .07)
            parts.append(mesh('p', p, [f[::-1] if s < 0 else f for f in ((4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0))], [paint if i % 2 else pearl], smooth=False))
            parts += [tube('e', [q(s * 3.48, 0)[j], q(s * 3.48, 0)[(j + 1) % 4]], .028, 10, 2, [gold]) for j in range(4)]
            if i > 1:
                o = star(.10 + .07 * i, (0, 0, 0), cream if i % 2 else pink, .05)
                o.data.transform(mathutils.Matrix.Translation((s * 3.525, -(a + b) / 2, (.42 + (ya + yb) / 2) / 2)) @ mathutils.Matrix.Rotation(s * math.pi / 2, 4, 'Z'))
                parts.append(o)
        parts += [dome(.055, (s * 3.515, top(z) - .09, z), (s, 0, 0), [lamp]) for z in [-6.6 + j * .75 for j in range(19)]]
    highs('ramp', parts)
    low = []
    for s in (1, -1):
        p = [(s * 3.53, 0, -7.5), (s * 3.53, 0, 7.5), (s * 3.53, 4.03, 7.5), (s * 3.53, .03, -7.5), (s * 3.36, 4.03, 7.5), (s * 3.36, .03, -7.5)]
        low.append(mesh('l', p, [f[::-1] if s < 0 else f for f in ((0, 3, 2, 1), (3, 5, 4, 2))]))
    lows('ramp', low)
    place('ramp', hard=1, cage=.10, dense=.6)

    # ---------- a round tent on a cloud: one of 8 pieces, every piece has a warm door
    def cloth(u, v):
        r, y = mix(5.3, .32, v), mix(4.3, 8.3, v ** .72)
        return polar(u * TAU, r, y - .14 * abs(math.sin(u * 16 * math.pi)) * math.sin(math.pi * min(1, v * 1.1 + .06)))
    def hem(u, v):
        return polar(u * TAU, 5.33 + .06 * math.sin(v * 3), 4.36 - v * (.42 + .40 * abs(math.sin(u * 16 * math.pi))))
    who = lambda u, v: int(u * 16) % 2
    parts = [up([(4.75, -.6), (4.75, .25), (4.5, .35)], 96, [violet], 2), up([(4.4, .3), (4.4, 4.3)], 8 * 12, [pearl], 2), up([(4.76, .2), (4.82, .28), (4.76, .36)], 96, [gold]), up([(4.4, 4.0), (5.25, 4.25)], 96, [deep]),
             grid('g', cloth, 256, 28, [silk, cream], who), grid('g', hem, 256, 8, [silk, cream], who, flip=True), ringed(5.32, .09, 4.34, 128, [gold]), up([(.34, 8.2), (.5, 8.36), (.4, 8.5), (.12, 8.6), (.10, 9.0)], 32, [gold], 3), ball(.42, (0, 9.3, 0), [lamp], 1, 24)]
    def face(a, i):
        o = [door(2.1, .36, 3.5, 4.42, warm), arch(2.15, .36, 3.54, 4.43, .10, gold), tube('r', [(0, .4, 4.5), (0, 3.4, 4.5)], .05, 8, 2, [gold]), tube('r', [(-1, 2.3, 4.5), (1, 2.3, 4.5)], .05, 8, 2, [gold]), tube('p', [(1.68, .3, 4.10), (1.68, 4.1, 4.10)], .17, 16, 2, [pink])]
        o += [grid('v', lambda u, v, s=s: (s * mix(1.05, mix(.22, .85, v ** 1.5), u), mix(3.3, .45, v), 4.5 + .05 * math.sin(u * 14)), 24, 16, [silk], ring=False, flip=s < 0) for s in (1, -1)]
        q = join('f', o)
        q.data.transform(mathutils.Matrix.Rotation(a, 4, 'Z'))
        return q
    highs('tent', parts + round_(8, face, 0) + round_(16, lambda a, i: tube('r', [cloth(i / 16, j / 5) for j in range(6)], .05, 8, 5, [gold]), 0))
    wedge('tent', [(4.80, -.6), (4.80, .34), (4.52, .38), (4.50, 4.0), (5.36, 3.72), (5.42, 4.36), (4.3, 5.62), (2.8, 6.82), (1.3, 7.78), (.44, 8.36), (.14, 8.6), (.42, 9.25), (.02, 9.74)], 2, 8)
    place('tent', cage=.3, dense=.5)

    # ---------- clouds: two kinds, many soft balls that became one
    rnd = random.Random(5)
    for name, seat, tris in (('cloud', [(0, 0, 0, 5), (5, -.8, 1, 3.8), (-5.4, -1, 0, 3.6), (1.5, 2.6, -1, 3.6), (8.8, -1.8, 0, 2.5), (-9, -2, .5, 2.3), (-2.6, 1.4, 1.4, 3)], 400), ('cloudb', [(0, 0, 0, 4), (3.8, .5, .6, 3.4), (-3.6, -.6, .4, 3), (7.2, -.9, 0, 2.3), (-6.6, -1.2, 0, 1.9), (1.4, -.4, 2.2, 2.9)], 300)):
        big = [ball(r, (x, y * .8, z), [white], .78, 28) for x, y, z, r in seat]
        small = []
        for x, y, z, r in seat:
            for _ in range(int(r * 5)):
                a, h = rnd.random() * TAU, rnd.uniform(-.2, .95)
                c = math.sqrt(1 - h * h)
                small.append(ball(r * rnd.uniform(.2, .36), (x + math.sin(a) * c * r * .86, y * .8 + h * r * .68, z + math.cos(a) * c * r * .86), [white], .9, 14))
        melt(name, big + small, tris, white, .16, 4, up=(0, 1, 0), plain=[ball(r, (x, y * .8, z), [white], .82, 28) for x, y, z, r in seat], cage=1.1)
        o = bpy.data.objects[name + '_high']
        white['paint'] = 1  # white where it looks up, lilac and pink where it looks down
        a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(o.data.vertices):
            k = max(0, min(1, .5 + .62 * v.normal.z + .035 * v.co.z))
            a.data[i].color = (mix(.50, 1, k), mix(.44, 1, k ** 1.15), mix(.86, 1, k), 1)
        spot[0] += 16  # wide: keep them away from the others
        place(name, dense=.34)
    spot[0] += 12

    # ---------- a balloon that carries people: one of 8 pieces. And its basket
    def skin(u, v, grow=0):
        a = v * math.pi
        r = 4 * math.sin(a * .93 + .22) ** .9 * (1 if v > .3 else mix(.62, 1, (v / .3) ** .7)) if v < .99 else .05
        return polar(u * TAU, max(.05, r) * (1 + .035 * abs(math.sin(u * 16 * math.pi))) + grow, -4.9 * math.cos(a))
    def dress(u, v):
        return 2 if .44 < v < .56 else int(u * 16) % 2
    parts = [grid('g', skin, 256, 64, [silk, cream, gold], dress), up([(.9, -5.5), (1.2, -5.3), (1.3, -4.9)], 48, [deep], 2), ringed(1.15, .07, -5.35, 48, [gold])] + round_(8, lambda a, i: star(.62, (0, 0, 0), pearl, .10))
    for i, o in enumerate(parts[-8:]):
        o.data.transform(mathutils.Matrix.Rotation((i + .5) / 8 * TAU, 4, 'Z') @ mathutils.Matrix.Translation((0, -4.10, 0)))
    highs('balloon', parts + round_(16, lambda a, i: tube('r', [skin(i / 16, j / 12 * .96 + .02, .01) for j in range(13)], .035, 8, 3, [gold]), 0))
    rows = [0, .1, .2, .32, .44, .56, .68, .80, .91, 1]
    wedge('balloon', [(1.2, -5.4)] + [(max(.02, skin(.5 / 16, v)[2] / math.cos(.5 / 16 * TAU) + .05), skin(0, v)[1]) for v in rows], 2, 8)
    place('balloon', cage=.35, dense=.45)
    def weave(u, v):
        b = (abs(math.sin(u * TAU)) ** 9 + abs(math.cos(u * TAU)) ** 9) ** (-1 / 9)
        return polar(u * TAU, b * mix(.66, .86, v) + .03 * math.sin(u * 40 * math.pi) * (1 if int(v * 12) % 2 else -1), mix(-7.9, -6.6, v))
    parts = [grid('g', weave, 320, 48, [wicker], flip=False, cap=(True, False)), up([(0, -6.9), (.8, -6.9)], 32, [deep]), up([(.6, -5.75), (.16, -5.9), (.0, -5.9)], 16, [gold])]
    rim = lambda u, y, r: polar(u * TAU, r * (abs(math.sin(u * TAU)) ** 9 + abs(math.cos(u * TAU)) ** 9) ** (-1 / 9), y)
    parts += [tube('r', [rim(i / 32, y, r) for i in range(33)], t, 12, 2, [m], (False, False)) for y, r, t, m in ((-6.58, .88, .09, straw), (-7.86, .68, .07, straw), (-7.2, .79, .05, gold))]
    highs('basket', parts + [tube('r', [(a * .82, -6.6, b * .82), (a * .80, -5.35, b * .80)], .05, 8, 2, [straw]) for a in (1, -1) for b in (1, -1)])
    low = [shell((1.62, 1.44, 1.62), (0, -7.22, 0))] + [shell((.12, 1.3, .12), (a * .81, -5.95, b * .81), 'du') for a in (1, -1) for b in (1, -1)]
    lows('basket', low)
    place('basket', hard=1, cage=.2, dense=.6)

    # ---------- a small balloon on a string
    parts = [up([(.02, -1.02), (.16, -1.06), (.06, -.94)] + [(.86 * math.sin(i / 20 * math.pi) * (1 - .10 * math.cos(i / 20 * math.pi)), -.98 * math.cos(i / 20 * math.pi)) for i in range(1, 21)], 48, [paint])]
    highs('loon', parts)
    up([(.10, -1.06)] + [(max(.01, .88 * math.sin(i / 6 * math.pi) * (1 - .10 * math.cos(i / 6 * math.pi))), -1.0 * math.cos(i / 6 * math.pi)) for i in range(1, 7)], 8, []).name = 'loon_low'
    place('loon', cage=.09, dense=.7)

    # ---------- the big wheel: one of 14 pieces (two rims, two spokes, a bar between them), the middle, a cabin, and a leg
    n, R, parts, low = 14, 15, [], []
    h = TAU / n / 2
    at = lambda a, r, z: (math.sin(a) * r, math.cos(a) * r, z)
    for s in (1, -1):
        for r, t, m in ((R, .34, paint), (R * .6, .20, gold)):
            parts.append(tube('r', [at(mix(-h, h, i / 8), r, s * 1.6) for i in range(9)], t, 16, 2, [m], (False, False)))
            e4 = [(1, 1), (-1, 1), (-1, -1), (1, -1)]
            pts = [at(mix(-h, h, i / 2), r + e[0] * t * .92, s * 1.6 + e[1] * t * .92) for i in range(3) for e in e4]
            low.append(mesh('l', pts, [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for i in range(2) for j in range(4)]))
        parts += [tube('s', [(0, 1.2, s * 1.6), (0, R, s * 1.6)], .15, 12, 8, [pearl])] + [turn('k', [(.16, -.12), (.24, 0), (.16, .12)], 16, (0, y, s * 1.6), (0, 1, 0), [gold]) for y in (3, 6, 12)]
        parts += [dome(.17, at(a, R, s * 1.96), (0, 0, s), [lamp]) for a in (-h * .75, -h * .25, h * .25, h * .75)] + [dome(.3, (0, R, s * 1.95), (0, 0, s), [gold])]
        low.append(shell((.30, R - 1.6, .30), (0, (R + 1) / 2, s * 1.6), 'du'))
    parts.append(tube('x', [(0, R, -1.6), (0, R, 1.6)], .16, 12, 4, [gold]))
    highs('wheel', parts)
    lows('wheel', low + [shell((.3, .3, 2.6), (0, R, 0), 'bf')])
    outward('wheel_low')
    place('wheel', hard=1, cage=.2, dense=.5)
    parts = [turn('h', [(0, -2.3), (1.1, -2.3), (1.5, -2.1), (1.7, -1.6), (1.1, -1.2), (1.1, 1.2), (1.7, 1.6), (1.5, 2.1), (1.1, 2.3), (0, 2.3)], 64, (0, 0, 0), (0, 0, 1), [gold], soft=3)] + [turn('h', [(1.05, 0), (1.0, .12), (0, .2)], 48, (0, 0, s * 2.28), (0, 0, s), [paint], soft=2) for s in (1, -1)]
    parts += [turn('k', [(.16, 0), (0, .12)], 12, (math.sin(a) * 1.35, math.cos(a) * 1.35, s * 2.2), (0, 0, s), [lamp]) for s in (1, -1) for a in [i / 14 * TAU for i in range(14)]]
    st = [star(.8, (0, 0, 2.44), pearl, .1), star(.8, (0, 0, 2.44), pearl, .1)]
    st[1].data.transform(mathutils.Matrix.Rotation(math.pi, 4, 'Z'))
    highs('hub', parts + st)
    turn('hub_low', [(.01, -2.5), (1.15, -2.42), (1.72, -1.95), (1.72, -1.5), (1.2, -1.2), (1.2, 1.2), (1.72, 1.5), (1.72, 1.95), (1.15, 2.42), (.01, 2.5)], 14, (0, 0, 0), (0, 0, 1))
    place('hub', cage=.18, dense=.5)
    # a cabin hangs from y = 0: a cup, four posts, and a little roof with a hem
    oval = lambda u, r, y: polar(u * TAU, r * (abs(math.sin(u * TAU)) ** 6 + abs(math.cos(u * TAU)) ** 6) ** (-1 / 6), y)
    parts = [grid('c', lambda u, v: oval(u, [.9, 1.30, 1.52, 1.58, 1.58][round(v * 4)], [-3.35, -3.25, -2.8, -2.2, -1.9][round(v * 4)]), 96, 4, [paint], cap=(True, False)), grid('c', lambda u, v: oval(u, 1.5, mix(-1.9, -2.6, v)), 96, 2, [deep], cap=(False, True)),
             tube('r', [oval(i / 32, 1.58, -1.88) for i in range(33)], .09, 12, 2, [gold], (False, False)), tube('r', [oval(i / 32, 1.58, -2.62) for i in range(33)], .05, 12, 2, [gold], (False, False)),
             grid('c', lambda u, v: oval(u, mix(1.85, .12, v), mix(-.55, .25, v ** .8) - .05 * abs(math.sin(u * 8 * math.pi))), 128, 12, [paint, pearl], lambda u, v: int(u * 8) % 2), grid('c', lambda u, v: oval(u, 1.87, -.52 - v * (.14 + .14 * abs(math.sin(u * 8 * math.pi)))), 128, 4, [pearl, paint], lambda u, v: int(u * 8) % 2, flip=True), ball(.17, (0, .3, 0), [gold])]
    parts += [tube('p', [(a * 1.24, -2, b * 1.24), (a * 1.24, -.5, b * 1.24)], .07, 10, 2, [gold]) for a in (1, -1) for b in (1, -1)]
    parts += [turn('s', [(.34, 0), (.3, .06), (0, .09)], 5, (math.sin(a) * 1.56, -2.28, math.cos(a) * 1.56), (math.sin(a), 0, math.cos(a)), [gold]) for a in (0, TAU / 4, TAU / 2, TAU * .75)]
    highs('cabin', parts)
    q = lambda r, y: [(a * r, y, b * r) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
    hoop = lambda p: mesh('l', p, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(len(p) // 4 - 1) for i in range(4)])
    low = [hoop(q(.9, -3.36) + q(1.46, -2.7) + q(1.50, -1.82)), hoop(q(1.64, -.80) + q(1.64, -.52) + q(.12, .36)), mesh('l', q(1.4, -1.95), [(0, 1, 2, 3)])] + [shell((.14, 1.4, .14), (a * 1.24, -1.3, b * 1.24), 'du') for a in (1, -1) for b in (1, -1)]
    lows('cabin', low)
    place('cabin', hard=1, cage=.25, dense=.45)
    parts = [grid('g', lambda u, v: polar(u * TAU, .62, mix(0, 4, v)), 48, 64, [lilac, pearl], lambda u, v: int((u + v) * 4) % 2), ringed(.64, .08, .08, 48, [gold]), ringed(.64, .08, 3.92, 48, [gold])]
    highs('leg', parts)
    up([(.66, 0), (.66, 4)], 6, []).name = 'leg_low'
    place('leg', cage=.14, dense=.45)

    # ---------- a sign, with a frame of lamps. The letters are made in the game
    parts = [box('b', (11.6, 3.1, .3), (0, 0, 0), [deep], .1, 3)] + frame(12.0, 3.5, (0, 0, .12), gold, .28, .36) + [box('b', (11.5, 3.0, .1), (0, 0, -.14), [violet], .03)]
    parts += [dome(.10, ((i - 11.5) * .5, s * 1.61, .30), (0, 0, 1), [lamp], .7) for i in range(24) for s in (1, -1)] + [dome(.10, (s * 5.86, (i - 2.5) * .5, .30), (0, 0, 1), [lamp], .7) for i in range(6) for s in (1, -1)]
    highs('sign', parts + [star(.5, (s * 5.86, t * 1.61, .30), pink, .12) for s in (1, -1) for t in (1, -1)])
    shell((12.05, 3.55, .44), (0, 0, .08)).name = 'sign_low'
    place('sign', hard=1, cage=.25, dense=.45)
