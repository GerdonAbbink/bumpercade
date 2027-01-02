# The things on and around Canyon Jump. Same way of working as fair.py, and the same helpers.
# New here: stone(), rock in layers with cracks, whose ends fit onto each other, so that one small piece makes a long cliff or a round table.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, noise
from fair import spot, place, highs, wedge, long, round_, polar, ball, dome, frame, TAU
from kit import mat, mesh, grid, tube, turn, box, join, mix, step, melt

WOOD = ['#9c6840', '#ad774a', '#8b5935', '#b98453', '#7f5233']
OLD = ['#5f3c2a', '#6e4833', '#523325']
# the layers of the rock, from the top down; they come back every LAYER units
BANDS = ['#e6ab70', '#cf7440', '#bd5a30', '#d98450', '#a94c2a', '#c8683a', '#efc08a', '#b9562f', '#d07a45', '#9c4327']
seed = [0]
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
rgb = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
N = lambda x, y, z: noise.noise(Vector((x, y, z)))


def dyed(o, cols):
    a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols):
        a.data[i].color = (*[lin(min(1, max(0, q))) for q in c], 1)
    return o


def plank(a, b, wide, thick, face, m, tone=None, coat=None, worn=.0, nu=28, per=14):
    """a board from a to b. face: where its broad side looks. coat: a paint over it, worn: how much of that is gone"""
    s = seed[0] = seed[0] + 1
    a, b, face = Vector(a), Vector(b), Vector(face).normalized()
    size, way = (b - a).length, (b - a).normalized()
    side, base, cols = face.cross(way), rgb(tone or WOOD[s * 7 % 5]), []
    nv = max(4, round(size * per))
    at = lambda x, l: N(x * wide * 7 + s * 3.7, l * .55, s * 1.3)
    fine = lambda x, l: N(x * wide * 22 + s, l * .9, s * 2.1)
    def f(u, v):
        q = u * TAU
        c, d = math.cos(q), math.sin(q)
        r = (abs(c) ** 9 + abs(d) ** 9) ** (-1 / 9)
        x, y, l = c * r, d * r, v * size
        g, h, end = at(x, l), fine(x, l), min(l, size - l)
        k = 1 + .26 * g + .20 * h - .25 * step(.10, 0, end)
        cols.append([n * k for n in base])
        cut = 1 - .5 * min(.012, wide * .05) / (wide / 2) * step(.03, 0, end)
        return tuple(a + way * l + side * x * wide / 2 * cut + face * y * (thick / 2 + (.010 * g + .007 * h if abs(y) > .9 else 0)))
    bare = lambda u, v: int(not (fine(math.cos(u * TAU) * 1.1, v * size * 1.6) + .8 * at(math.cos(u * TAU), v * size) + .25 * step(.12, 0, min(v, 1 - v) * size) > .60 - worn))
    o = grid('p', f, nu, nv, [m, coat] if coat else [m], bare if coat else None, cap=(True, True))
    return dyed(o, cols + [[n * .7 for n in base]] * 2)


def log(r, y0, y1, m, tone, sides=48):
    """a round pole that stands"""
    s = seed[0] = seed[0] + 1
    base, cols = rgb(tone), []
    def f(u, v):
        q, y = u * TAU, mix(y0, y1, v)
        g, h = [N(math.cos(q) * k + s, math.sin(q) * k, y * .35) for k in (2.2, 7)]
        cols.append([n * (1 + .28 * g + .24 * h) for n in base])
        R = (r(y) if callable(r) else r) + .016 * g + .012 * h
        return math.sin(q) * R, y, math.cos(q) * R
    return dyed(grid('l', f, sides, max(4, round((y1 - y0) * 8)), [m]), cols)


def stone(p, y, s=0, size=1, layer=6.0):
    """how rock looks at a spot: (how far it sticks out, its color). p: two numbers that say where along the wall (a circle: then the ends fit). size: of everything"""
    a, b = p
    y = y / size
    wave = .30 * N(a * .5 + s, b * .5, y * .15) + .10 * N(a * 1.6, b * 1.6 + s, y * .3)
    t = (y + wave + .5 * math.sin(y * 1.15 + 1) + .22 * math.sin(y * 2.9)) / layer * len(BANDS)  # some layers are thick, some thin
    i, k = math.floor(t), t - math.floor(t)
    hard = [.9, .1, .55, 0, .7, .25, 1, .15, .6, .35]  # hard layers stick out, soft ones are worn away
    edge = step(.80, 1, k)
    out = mix(hard[i % 10], hard[(i + 1) % 10], edge) * .34 + .10 * math.sin(k * math.pi)
    crack = 0
    for q, w, deep in ((.50, .16, .50), (1.5, .10, .13)):  # from top to bottom, not straight
        g = abs(N(a * q + s * 2.3, b * q, y * .22 * q))
        crack += deep * step(w, 0, g) * (.55 + .45 * N(a * .9, b * .9 + 2, y * .6))
    lump, fine = N(a * .8 + s, b * .8 + 4, y * .5), N(a * 4, b * 4 + s, y * 5)
    grain = N(a * 1.2, b * 1.2, y * 14 + s)
    c0, c1 = rgb(BANDS[i % 10]), rgb(BANDS[(i + 1) % 10])
    shade = 1 + .16 * lump + .13 * fine + .12 * grain - .34 * min(1, crack * 1.6)
    return (out + .42 * lump + .06 * fine + .025 * grain - crack) * size, [mix(m, n, edge) * shade for m, n in zip(c0, c1)]


def sand(x, z, s=0):
    g, h = N(x * .7, z * .7, s), N(x * 5, z * 5, s * 5 + 3)
    return .05 * g + .02 * h, [q * (1 + .10 * g + .10 * h) for q in rgb('#eab478')]


def cliff(name, wide, prof, m, nx, ny, s=0, top=None, rim=0):
    """a wall of rock that looks along z, with ends that fit onto each other. prof: [(how far out, height)] from the top down. rim: so much of it, from the top, is sand"""
    R, cols = wide / TAU, []
    size = [0]
    for (a, b), (c, d) in zip(prof, prof[1:]):
        size.append(size[-1] + math.hypot(a - c, b - d))
    def f(u, v):
        l = v * size[-1]
        i = next(i for i in range(len(prof) - 1) if l <= size[i + 1] + 1e-6)
        k = (l - size[i]) / (size[i + 1] - size[i])
        z, y = mix(prof[i][0], prof[i + 1][0], k), mix(prof[i][1], prof[i + 1][1], k)
        p = (math.cos(u * TAU) * R, math.sin(u * TAU) * R)
        d, c = stone(p, y, s)
        w = step(rim + .15, rim - .25, l + .25 * N(p[0] * 2, p[1] * 2, 7)) if rim else 0
        e, g = sand(p[0] * 2, p[1] * 2 + z, 2)
        cols.append([mix(a, b, w) for a, b in zip(c, g)])
        far = step(0, .5, l - rim)
        return (u - .5) * wide, y + e * w, z + d * far
    return dyed(grid(name, f, nx, ny, [m], ring=False, flip=True), cols)


def around(name, low, rows, wide, m, s, n=4, sides=640, high=200, size=1):
    """a round table of rock out of n equal pieces. rows: (how far from the middle, height) from the bottom to the middle of the top; the last `low` rows are sand"""
    cols, l = [], [0]
    for (a, b), (c, d) in zip(rows, rows[1:]):
        l.append(l[-1] + math.hypot(a - c, b - d))
    flat = l[len(rows) - 1 - low]
    def f(u, v):
        q = v * l[-1]
        i = next(i for i in range(len(rows) - 1) if q <= l[i + 1] + 1e-6)
        k = (q - l[i]) / (l[i + 1] - l[i])
        r, y = mix(rows[i][0], rows[i + 1][0], k), mix(rows[i][1], rows[i + 1][1], k)
        p = (math.cos(u * TAU * n) * wide / n, math.sin(u * TAU * n) * wide / n)
        d, c = stone(p, y, s, size)
        t = r / wide
        w = step(flat - .05, flat + .30, q + .3 * N(p[0] * 2, p[1] * 2, 9))
        e, g = sand(p[0] * t, p[1] * t, r * .5)
        cols.append([mix(a, b, w) for a, b in zip(c, g)])
        a, R = u * TAU, r + d * (1 - w) * min(1, r / wide * 1.2)
        return math.sin(a) * R, y + e * w, math.cos(a) * R
    return dyed(grid(name, f, sides, high, [m]), cols)


def build(bpy_):
    random.seed(4)
    paint, wood = mat('paint', '#ffffff', 0, .30, team=1), mat('wood', '#a9774e', 0, .6)
    rock = mat('rock', '#c8683a', 0, .74, team=.16)  # a bit of it takes the tint, so that not all rocks are the same
    wood['paint'] = rock['paint'] = 1  # their color is on the corners
    cream, red, amber, teal = mat('cream', '#fff0d2', 0, .36), mat('red', '#d9382a', 0, .32), mat('amber', '#ffab2e', 0, .34), mat('teal', '#1b8f94', 0, .34)
    iron, brass, chrome, dark = mat('iron', '#5a4c48', .6, .45), mat('brass', '#ffc356', 1, .24), mat('chrome', '#e8ecf4', 1, .14), mat('dark', '#2b1712', 0, .7)
    lamp, board, green, flower = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('board', '#3a1a14', 0, .45), mat('green', '#4f9a58', 0, .46, team=0), mat('flower', '#ff6fa0', 0, .4)
    pebble = mat('pebble', '#c98a5c', 0, .6)

    # ---------- bumper post: a barrel with a fender round it and a miner's lamp on top
    parts = [turn('t', [(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, (0, 0, 0), (0, 1, 0), [iron], soft=2),
             turn('t', [(1.0, .28), (1.0, 1.5)], 96, (0, 0, 0), (0, 1, 0), [dark], soft=3),
             turn('t', [(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, (0, 0, 0), (0, 1, 0), [paint]),
             turn('t', [(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, (0, 0, 0), (0, 1, 0), [chrome]),
             turn('t', [(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, (0, 0, 0), (0, 1, 0), [brass], soft=3),
             turn('t', [(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.60, 2.05), (.44, 2.08)], 96, (0, 0, 0), (0, 1, 0), [red, cream], lambda u, v: int(u * 16) % 2, soft=4),
             turn('t', [(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17), (.30, 2.10), (0, 2.10)], 48, (0, 0, 0), (0, 1, 0), [brass], soft=3)]
    parts += round_(24, lambda a, i: plank(polar(a, 1.03, .28), polar(a, 1.0, 1.48), .25, .06, polar(a, 1, 0), wood, WOOD[i % 3]))
    parts += round_(16, lambda a, i: dome(.05, polar(a, 1.30, 1.58), polar(a, 1, 0), [iron]), 0) + round_(12, lambda a, i: dome(.05, polar(a, 1.335, .12), polar(a, 1, 0), [brass]))
    highs('post', parts)
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.08), (1.03, 1.44), (1.30, 1.53), (1.31, 1.64), (1.09, 1.84), (.50, 2.10), (.40, 2.17), (.02, 2.13)], 4, 4)
    place('post', cage=.09)

    # ---------- wall: half of it, 2 long. Blocks of sandstone, on them a steel rail in the color, and a beam on top
    def block(x, y, z, w, h, d, tone, s):
        cols, base = [], rgb(tone)
        def f(u, v):
            q, t = u * TAU, (v - .5) * math.pi
            e = lambda c: math.copysign(abs(c) ** .16, c)
            X, Y, Z = e(math.cos(q)) * e(math.cos(t)), e(math.sin(t)), e(math.sin(q)) * e(math.cos(t))
            g, h_ = N(X * 1.3 + s, Y * 1.3, Z * 1.3), N(X * 7 + s, Y * 9, Z * 7)
            cols.append([n * (1 + .20 * g + .16 * h_) for n in base])
            k = 1 + .05 * g + .035 * h_
            return x + X * w / 2, y + Y * h / 2 * k, z + Z * d / 2 * k
        o = grid('k', f, 96, 40, [rock], flip=True)
        return dyed(o, cols)
    parts = [box('b', (2, 1.5, .70), (0, .5, 0), [dark])]
    for s in (1, -1):
        for r, l in enumerate((((-.62, .74), (.13, .72), (.76, .46)), ((-.76, .46), (-.13, .78), (.62, .74)))):
            parts += [block(x, [-.02, .40][r], s * .30, w, .43 if r else .40, [.50, .44][r], ['#dc9a62', '#c97f4c', '#e8b27a', '#d08a54'][(i + r * 2 + (s > 0)) % 4], i * 3 + r * 11 + s) for i, (x, w) in enumerate(l)]
        def beam(u, v):  # steel with two bows, like along a road
            y = mix(.66, 1.30, v)
            return (u - .5) * 2, y, s * (.455 + .075 * math.cos((v - .5) * 2 * TAU + math.pi) + (0 if .02 < v < .98 else -.05))
        parts.append(grid('r', beam, 4, 60, [paint], ring=False, flip=s < 0))
        parts += [dome(.045, (x, y, s * .375), (0, 0, s), [chrome]) for x in (-.5, .5) for y in (.98,)]
    parts += [plank((-1, 1.40, z), (1, 1.40, z), .46, .17, (0, 1, 0), wood, WOOD[i * 3], nu=40) for i, z in enumerate((-.235, .235))]
    parts += [dome(.035, (x, 1.48, z), (0, 1, 0), [iron]) for x in (-.9, .9) for z in (-.235, .235)]
    highs('wall', parts)
    long('wall', [(.53, -.3), (.53, .60), (.54, 1.28), (.48, 1.47), (0, 1.49)], 2)
    place('wall', hard=1, cage=.12)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, .9, .8), (0, -.14, 0), [dark], .04)]
    for s in (1, -1):
        parts += [block(x, .06, s * .30, w, .56, .48, t, i * 5 + s * 3) for i, (x, w, t) in enumerate(((-.66, .66, '#c97f4c'), (.0, .64, '#dc9a62'), (.66, .66, '#b96c3e')))]
    parts += [box('b', (2, .10, 1.0), (0, .37, 0), [iron], .02)]
    for s in (1, -1):
        parts += [mesh('c', [(x, y, s * .506) for x, y in (((i - 2) * .5 + .02, .325), ((i - 2) * .5 + .27, .325), ((i - 2) * .5 + .36, .415), ((i - 2) * .5 + .11, .415))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False) for i in range(4)]
    highs('kerb', parts)
    long('kerb', [(.55, -.3), (.54, .30), (.50, .42), (0, .425)], 2)
    place('kerb', hard=1, cage=.07)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [brass], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [iron], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- a thick post (one of 4 pieces) on every corner of the wall, and a tall one where a red wall starts
    cap = lambda r, y, m: turn('t', [(r - .02, 0), (r + .05, .03), (r + .06, .10), (r + .02, .15), (r * .6, .20), (0, .22)], 48, (0, y, 0), (0, 1, 0), [m], soft=3)
    band = lambda r, y, h, m: turn('t', [(r, 0), (r + .045, .015), (r + .045, h - .015), (r, h)], 48, (0, y, 0), (0, 1, 0), [m], soft=2)
    highs('pillar', [log(.58, -.3, 1.72, wood, OLD[1]), cap(.58, 1.68, brass), band(.585, .30, .16, iron), band(.585, 1.28, .16, iron)] + [band(.585, .62, .46, red), band(.60, .78, .14, cream)])
    wedge('pillar', [(.66, -.3), (.65, .62), (.64, 1.66), (.64, 1.80), (.02, 1.91)], 2, 4)
    place('pillar', cage=.10, dense=.9)
    parts = [log(.60, -.6, 2.8, wood, OLD[0]), turn('t', [(.58, 0), (.74, .03), (.77, .12), (.74, .22), (.42, .28), (.38, .40)], 64, (0, 2.60, 0), (0, 1, 0), [brass], soft=3), band(.60, .46, .18, iron)]
    parts += [band(.60, .86 + i * .36, .36, cream if i % 2 else red) for i in range(5)]
    highs('end', parts + round_(8, lambda a, i: dome(.045, polar(a, .765, 2.73), polar(a, 1, 0), [brass])))
    wedge('end', [(.62, -.6), (.65, .5), (.65, 2.54), (.77, 2.66), (.75, 2.82), (.38, 3.00)], 2, 4)
    place('end', cage=.08, dense=.8)

    # ---------- a third of a ramp: goes up along z, from 0 to 1, 5.1 wide and 4 long. Painted boards, worn by the carts
    tilt, up = math.atan2(1, 4), Vector((0, 4, -1)).normalized()
    parts = [mesh('w', [(s * 2.56, y, z) for s in (1, -1) for y, z in ((-.05, -1.9), (-.05, 1.9), (.88, 1.9))], [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], [dark], smooth=False)]
    for i in range(10):
        k = (i + .5) / 10
        parts.append(plank((-2.56, k - .045, (k - .5) * 4), (2.56, k - .045, (k - .5) * 4), .405, .09, up, wood, WOOD[i % 5], [amber, cream][i // 2 % 2], -.06, nu=44, per=24))
        parts += [dome(.045, (x, k + .002, (k - .5) * 4), up, [iron]) for x in (-2.3, 0, 2.3)]
    parts += [box('e', (5.12, .10, .26), (0, .99, 1.88), [chrome], .03, 3, tilt=(-tilt, 0, 0))]
    parts += [plank((-2.56, y, 1.94), (2.56, y, 1.94), .27, .09, (0, 0, 1), wood, OLD[i]) for i, y in enumerate((.14, .44, .74))]
    parts += [plank((x, 0, 1.99), (x, .93, 1.99), .26, .07, (0, 0, 1), wood, OLD[1]) for x in (-2.0, 0, 2.0)] + [dome(.04, (x, y, 2.02), (0, 0, 1), [iron]) for x in (-2.0, 0, 2.0) for y in (.14, .44, .74)]
    highs('ramp', parts)
    mesh('ramp_low', [(s * 2.55, y, z) for s in (1, -1) for y, z in ((0, -2.02), (1.02, 2.0), (0, 2.02))], [(0, 3, 4, 1), (1, 4, 5, 2)])
    place('ramp', hard=1, cage=.10)

    # ---------- the side of a gap: a third of it, 5.1 wide. A beam with a warning on it, and then the rock, 16 deep. Looks along z
    cl = cliff('c', 5.1, [(.0, -.3), (.0, -.8), (.12, -3), (.05, -8), (.2, -16)], rock, 200, 620, 21)
    parts = [cl, box('b', (5.1, .52, .30), (0, -.27, .05), [iron], .03)]
    for i in range(6):
        x = (i - 3) * .85
        parts.append(mesh('c', [(x + a, y, .204) for a, y in ((.05, -.48), (.47, -.48), (.80, -.07), (.38, -.07))], [(0, 1, 2, 3)], [amber], smooth=False))
    parts += [box('b', (.34, .9, .4), (x, -.62, .26), [iron], .03) for x in (-1.7, 0, 1.7)] + [dome(.06, (x, y, .46), (0, 0, 1), [brass]) for x in (-1.7, 0, 1.7) for y in (-.32, -.9)]
    highs('gap', parts)
    grid('gap_low', lambda u, v: (lambda p: ((u - .5) * 5.1, p[1], p[0]))([(.2, -16), (.3, -8), (.32, -3), (.22, -.55), (.21, -.02), (-.08, -.01)][round(v * 5)]), 1, 5, ring=False)
    place('gap', hard=1, cage=.75, dense=.5)

    # ---------- the rock under the road: 5 long and 16 deep, with a rim of sand at the top. Looks along z
    o = cliff('cliff_high', 5, [(-.3, -.22), (.72, -.26), (.92, -.5), (.8, -3.6), (1.25, -4.0), (1.2, -8.2), (1.7, -8.8), (1.7, -13), (2.9, -16)], rock, 220, 700, 3, rim=.9)
    highs('cliff', [o] + [ball(random.uniform(.05, .13), (random.uniform(-2.3, 2.3), -.24, random.uniform(.15, .75)), [pebble], .7, 10) for _ in range(22)])
    grid('cliff_low', lambda u, v: (lambda p: ((u - .5) * 5, p[1], p[0]))([(3.1, -16), (1.95, -13), (1.9, -8.7), (1.4, -8.1), (1.4, -4.0), (1.05, -3.5), (1.05, -.55), (.78, -.22), (-.3, -.2)][round(v * 8)]), 1, 8, ring=False)
    place('cliff', cage=.75, dense=.5)

    # ---------- a round layer of a table of rock: one of 4 pieces, 5 from the middle and 6 high. A table is 2 or 3 of them on top of each other
    rows = [(5.15, 0), (4.95, .6), (4.8, 2.6), (4.95, 3.4), (4.75, 5.2), (4.55, 5.75), (4.15, 6), (2.2, 6.06), (.01, 6.1)]
    highs('mesa', [around('m', 2, rows, 5, rock, 14, size=.85)])
    wedge('mesa', [(5.3, 0), (5.02, 3), (4.85, 5.4), (4.25, 6.03), (.01, 6.12)], 3, 4)
    place('mesa', cage=.7, dense=.62)

    # ---------- an arch over a gap: one half, the other is the same turned round. The feet stand 10.65 from the middle, and reach 4 below the road
    def path(t):  # the middle line of it, and how thick: out, deep
        if t < .5:
            k = t / .5
            return 10.75 - .25 * k * k, mix(-4, 8.9, k), mix(2.35, 1.5, k ** .6), mix(2.3, 1.65, k)
        k = (t - .5) / .5
        a = min(1, k / .42) * math.pi / 2
        return (10.5 - 2.4 * (1 - math.cos(a)) if k < .42 else mix(8.1, 0, (k - .42) / .58)), 8.9 + 2.6 * math.sin(a), mix(1.5, 1.6, k), mix(1.65, 1.5, k)
    def bow(u, v, high=True):
        x, y, a, b = path(v)
        x2, y2 = path(min(1, v + .004))[:2]
        x1, y1 = path(max(0, v - .004))[:2]
        l = math.hypot(x2 - x1, y2 - y1)
        nx, ny = (y2 - y1) / l, -(x2 - x1) / l  # out, away from the road
        q = u * TAU
        c, d = math.cos(q), math.sin(q)
        r = (abs(c) ** 3 + abs(d) ** 3) ** (-1 / 3)
        X, Y, Z = x + nx * c * r * a, y + ny * c * r * a, d * r * b
        if not high:
            return X, Y, Z
        p, k = (math.atan2(Z, X - x) * .9 if v < .5 else X * .55 + Z * .35, Z * .35), Y
        e, col = stone((p[0] + 31, p[1]), k, 8, .8)
        cols.append(col)
        e *= .9 * (1 - step(.97, 1, v) * .7)
        return X + nx * c * r * e, Y + ny * c * r * e, Z + d * r * e
    cols = []
    o = dyed(grid('a', bow, 300, 520, [rock], flip=True), cols)
    highs('arch', [o])
    vs = [0, .22, .5, .605, .71, 1]
    grid('arch_low', lambda u, v: bow(u, v, False), 8, 0, vs=vs, flip=True)
    place('arch', cage=.85, dense=.62)

    # ---------- the name board on an arch: the letters are neon, made in the game
    parts = [plank((-5.1, y, 0), (5.1, y, 0), .68, .2, (0, 0, 1), wood, '#4a2a22', per=6) for y in (-.68, 0, .68)] + frame(10.6, 2.4, (0, 0, .14), brass, .2, .24)
    for s in (1, -1):
        parts += [turn('h', [(.125, -.02), (.125, .03), (.10, .035), (.085, .01)], 16, ((i - 7.5) * .66, s * 1.10, .26), (0, 0, 1), [chrome]) for i in range(16)]
        parts += [dome(.085, ((i - 7.5) * .66, s * 1.10, .265), (0, 0, 1), [lamp], .35) for i in range(16)]
    highs('sign', parts)
    spot[0] += 16  # the arch is long, and would throw a shadow on it
    mesh('sign_low', [(x * 5.3, y * 1.2, z) for z in (.24, -.1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)] + [((i + 1) % 4, i, i + 4, (i + 1) % 4 + 4) for i in range(4)])
    place('sign', hard=1, cage=.16, dense=.5)

    # ---------- cactus, 4.4 high, with ribs, spikes and flowers
    def rib(u, k=10):
        return 1 + .13 * abs(math.cos(u * TAU * k / 2)) - .05
    def arm(pts, r, ribs=True):
        P = [Vector(p) for p in pts]
        o = tube('c', pts, lambda v: r * math.sqrt(max(.02, 1 - max(0, (v - .86) / .14) ** 2)) * (1 if v > .04 else .9), 60, 10)
        if ribs:
            n, m = 60, 10 * (len(pts) - 1)
            vs_ = o.data.vertices
            for j in range(m + 1):
                ring = [vs_[j * n + i] for i in range(n)]
                mid = sum((q.co for q in ring), Vector()) / n
                for i, q in enumerate(ring):
                    q.co = mid + (q.co - mid) * rib(i / n)
        return o
    lines = [([(0, -.1, 0), (.03, 1.2, 0), (-.03, 2.8, 0), (0, 4.35, 0)], .44), ([(.25, 1.55, 0), (.85, 1.55, .05), (1.12, 1.95, .05), (1.12, 3.05, .03)], .28), ([(-.25, 2.0, 0), (-.80, 2.0, -.05), (-1.05, 2.35, -.05), (-1.05, 3.5, 0)], .26)]
    highs('cactus', [join('c', [arm(p, r) for p, r in lines])])
    c = bpy.data.objects['cactus_high']
    c.data.materials.clear(); c.data.materials.append(green)
    low = [tube('q', [p[0], *p[1:]], lambda v, r=r: r * (1.05 if v < .9 else .45), n, 1) for (p, r), n in zip(lines, (7, 6, 6))]
    extra = []
    for (x, y), r in (((0, 4.36), .17), ((1.12, 3.06), .13), ((-1.05, 3.51), .13)):
        extra += [turn('f', [(0, 0), (r * .5, .02), (r * 1.1, .14), (r * .7, .17), (0, .08)], 20, (x + d, y - .06, z), (d * 1.5, 1, z * 1.5), [flower]) for d, z in ((0, 0), (.16, .10), (-.14, .12), (.02, -.17))]
    join('cactus_high.001', extra)
    join('cactus_low', low)
    place('cactus', cage=.2, dense=.55)

    # ---------- a few loose stones with a low, prickly plant
    def lump(x, z, r, s, grow=0, n=40):
        cols = []
        def f(u, v):
            a, b = u * TAU, (v - .5) * math.pi * .98
            X, Y, Z = math.cos(b) * math.sin(a), math.sin(b), math.cos(b) * math.cos(a)
            k = 1 + .34 * N(X * 1.2 + s, Y * 1.2, Z * 1.2) + (.05 * N(X * 6 + s, Y * 6, Z * 6) if n > 20 else 0)
            _, c = stone((X * r * 1.5 + s, Z * r * 1.5), Y * r * 2.4, s, .8)
            cols.append(c)
            return x + X * r * k, r * .42 + Y * r * .72 * k, z + Z * r * k
        o = grid('s', f, n, n // 2, [rock] if n > 20 else [], cap=(True, True))
        return dyed(o, cols + [rgb('#cf7440'), rgb('#e6ab70')]) if n > 20 else o
    st = ((0, 0, .95, 1), (1.25, .35, .55, 5), (-.95, .75, .42, 9))
    highs('stones', [lump(*q, n=72) for q in st])
    join('stones_low', [lump(*q, n=n) for q, n in zip(st, (8, 6, 6))])
    place('stones', cage=.35, dense=.7)

    for o in bpy.data.objects:  # bake.py wants triangles
        if o.name.endswith('_low'):
            import bmesh
            b = bmesh.new()
            b.from_mesh(o.data)
            bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
            if o.name[:-4] in ('mesa', 'pillar', 'post'):
                bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if math.hypot(v.co.x - o['at'][0], v.co.y) < .05], dist=.1)  # the middle of a top is one point
                for v in b.verts:
                    if math.hypot(v.co.x - o['at'][0], v.co.y) < .05:
                        v.co.x, v.co.y = o['at'][0], 0
            b.to_mesh(o.data)
            b.free()
