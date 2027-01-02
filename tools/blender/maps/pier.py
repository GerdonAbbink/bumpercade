# The things on and around the Broken Pier. Same way of working as fair.py, and the same helpers.
# New here: plank() and log(), wood with grain. The grain is in the shape and in the color of the corners.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector, noise
from fair import place, highs, wedge, long, round_, polar, ball, dome, frame, TAU
from kit import mat, mesh, grid, tube, turn, box, join, mix, step

WOOD = ['#a9774e', '#b98558', '#99683f', '#c09062', '#8d6142']  # planks in the sun
OLD = ['#6b4632', '#7a523a', '#5d3c2b']  # beams and piles
seed = [0]
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
rgb = lambda h: [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]


def dyed(o, cols):
    a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    for i, c in enumerate(cols):
        a.data[i].color = (*[lin(min(1, max(0, q))) for q in c], 1)
    return o


def plank(a, b, wide, thick, face, m, tone=None, coat=None, worn=.0, jag=None, nu=28, per=14):
    """a board from a to b. face: where its broad side looks. tone: color of the wood. coat: a paint over it, worn: how much of that is gone. jag(x): how far it runs, x from -1 to 1, for a broken end"""
    s = seed[0] = seed[0] + 1
    a, b, face = Vector(a), Vector(b), Vector(face).normalized()
    size, way = (b - a).length, (b - a).normalized()
    side, base, cols = face.cross(way), rgb(tone or WOOD[s * 7 % 5]), []
    nv = max(4, round(size * per))
    at = lambda x, l: noise.noise(Vector((x * wide * 7 + s * 3.7, l * .55, s * 1.3)))
    fine = lambda x, l: noise.noise(Vector((x * wide * 22 + s, l * .9, s * 2.1)))
    def f(u, v):
        q = u * TAU
        c, d = math.cos(q), math.sin(q)
        r = (abs(c) ** 9 + abs(d) ** 9) ** (-1 / 9)
        x, y = c * r, d * r
        l = v * size * (jag(x) if jag else 1)
        g, h = at(x, l), fine(x, l)
        end = min(l, size - l)
        k = 1 + .26 * g + .20 * h - .25 * step(.10, 0, end)
        cols.append([n * k for n in base])
        cut = 1 - .5 * min(.012, wide * .05) / (wide / 2) * step(.03, 0, end)
        p = a + way * l + side * x * wide / 2 * cut + face * y * (thick / 2 + (.010 * g + .007 * h if abs(y) > .9 else 0))
        return tuple(p)
    bare = lambda u, v: int(not (fine(math.cos(u * TAU) * 1.1, v * size * 1.6) + .8 * at(math.cos(u * TAU), v * size) + .25 * step(.12, 0, min(v, 1 - v) * size) > .60 - worn))
    o = grid('p', f, nu, nv, [m, coat] if coat else [m], bare if coat else None, cap=(not jag, not jag))
    if not jag:
        cols += [[n * .7 for n in base]] * 2
    dyed(o, cols)
    return o


def log(r, y0, y1, m, tone, at=(0, 0), foot=None, sides=48):
    """a round pole. foot: (height, color): what it looks like below that height, where the water comes"""
    s = seed[0] = seed[0] + 1
    base, cols = rgb(tone), []
    def f(u, v):
        q, y = u * TAU, mix(y0, y1, v)
        g, h = [noise.noise(Vector((math.cos(q) * k + s, math.sin(q) * k, y * .35))) for k in (2.2, 7)]
        c = [n * (1 + .28 * g + .24 * h) for n in base]
        if foot:
            w = step(foot[0] + .5, foot[0] - .5, y + g * 1.2)
            c = [mix(a, b * (1 + .3 * h), w) for a, b in zip(c, rgb(foot[1]))]
        cols.append(c)
        R = (r(y) if callable(r) else r) + .016 * g + .012 * h
        return at[0] + math.sin(q) * R, y, at[1] + math.cos(q) * R
    return dyed(grid('l', f, sides, max(4, round((y1 - y0) * 8)), [m]), cols)


def cord(f, n, r, turns, mats):
    """a rope along the line f(u), as strands"""
    def g(u, v):
        p, way = Vector(f(v)), (Vector(f(v + .001)) - Vector(f(v - .001))).normalized()
        a = way.cross(Vector((0, 1, 0)) if abs(way.y) < .9 else Vector((1, 0, 0))).normalized()
        b = way.cross(a)
        q = u * TAU
        k = r * (.80 + .26 * abs(math.sin(1.5 * q + v * turns * math.pi)))
        return tuple(p + a * math.cos(q) * k + b * math.sin(q) * k)
    return grid('c', g, 30, n, mats)


def coil(R, y, r, rows, mats):  # rope wound round a pole
    return [cord(lambda u, k=k: (math.sin(u * TAU) * R, y + k * r * 1.75, math.cos(u * TAU) * R), 160, r, 40, mats) for k in range(rows)]


def build(bpy_):
    random.seed(4)
    paint, wood = mat('paint', '#ffffff', 0, .38, team=1), mat('wood', '#a9774e', 0, .62)
    wood['paint'] = 1  # its color is on the corners
    cream, red, teal = mat('cream', '#fff0d2', 0, .36), mat('red', '#e0392f', 0, .32), mat('teal', '#15888e', 0, .34)
    iron, brass, chrome, dark = mat('iron', '#5f5750', .55, .5), mat('brass', '#ffc356', 1, .24), mat('chrome', '#e8ecf4', 1, .14), mat('dark', '#2b1a16', 0, .7)
    lamp, rope, yellow, wine = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('rope', '#d9b077', 0, .7), mat('yellow', '#ffb637', 0, .38), mat('wine', '#5a1c36', 0, .4)
    ice, silver, coral, blue = mat('ice', '#d8f1fb', 0, .12), mat('silver', '#b9cede', .55, .24), mat('coral', '#ff8b66', 0, .26), mat('blue', '#4a86b8', .35, .25)
    warm, glass, leaf, weed = mat('warm', '#ffcf7a', 0, .4, glow=.55), mat('glass', '#29424f', .2, .1), mat('leaf', '#4f9a52', 0, .5), mat('weed', '#5d8a5a', 0, .7)

    # ---------- bumper post: a big buoy with a rope round it and a ship's lamp on top
    parts = [turn('t', [(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, (0, 0, 0), (0, 1, 0), [iron], soft=2),
             turn('t', [(1.06, .28), (1.05, .6), (1.01, 1.2), (1.0, 1.5)], 96, (0, 0, 0), (0, 1, 0), [cream], soft=3),
             turn('t', [(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, (0, 0, 0), (0, 1, 0), [paint]),
             turn('t', [(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, (0, 0, 0), (0, 1, 0), [brass], soft=3),
             turn('t', [(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.60, 2.05), (.44, 2.08)], 96, (0, 0, 0), (0, 1, 0), [red, cream], lambda u, v: int(u * 8) % 2, soft=4),
             turn('t', [(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17), (.30, 2.10), (0, 2.10)], 48, (0, 0, 0), (0, 1, 0), [brass], soft=3)]
    parts += round_(8, lambda a, i: turn('w', [(.285 + .03 * math.cos(j / 8 * TAU), .11 * math.sin(j / 8 * TAU)) for j in range(9)], 40, polar(a, 1.17, .80), polar(a + TAU / 4, 1, 0), [cream]))  # bands round the fender
    parts += round_(8, lambda a, i: cord(lambda u, a=a: polar(a + (u - .5) * TAU / 8, 1.43, .80 - .10 * math.sin(math.pi * min(1, max(0, u)))), 40, .035, 10, [rope]), 1)
    parts += round_(8, lambda a, i: tube('r', [polar(a, 1.055, 1.10), polar(a, 1.02, 1.42)], .03, 10, 2, [red]))
    parts += round_(12, lambda a, i: dome(.05, polar(a, 1.335, .12), polar(a, 1, 0), [brass]))
    highs('post', parts)
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.45, .70), (1.45, .90), (1.24, 1.05), (1.05, 1.08), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.09, 1.84), (.50, 2.10), (.40, 2.17), (.02, 2.13)], 4, 4)
    place('post', cage=.09)

    # ---------- fish crates: one long side and the top up to the middle, the other half is the same turned round. 7 long, 1.8 wide
    parts = [box('b', (6.9, 1.2, 1.6), (0, .66, 0), [dark])]
    for s in (1, -1):
        parts += [plank((-3.5, y, s * .84), (3.5, y, s * .84), .31, .09, (0, 0, s), wood, WOOD[(i * 2 + (s > 0)) % 5]) for i, y in enumerate((.20, .54, .88, 1.22))]
        parts += [plank((x, .02, s * .875), (x, 1.44, s * .875), .24, .07, (0, 0, s), wood, WOOD[3]) for x in (-3.36, -1.75, 0, 1.75, 3.36)]
        parts += [dome(.032, (x + a * .06, y, s * .91), (0, 0, s), [iron]) for x in (-3.36, -1.75, 0, 1.75, 3.36) for y in (.20, .54, .88, 1.22) for a in (1, -1)]
        parts += [plank((-3.5, 1.40, s * .80), (3.5, 1.40, s * .80), .18, .12, (0, 1, 0), wood, WOOD[1])]
        parts += [plank((s * 3.44, y, .9 * -s), (s * 3.44, y, .9 * s), .31, .09, (s, 0, 0), wood, WOOD[(i * 3 + 1) % 5]) for i, y in enumerate((.20, .54, .88, 1.22))]
        parts += [plank((s * 3.475, .02, z), (s * 3.475, 1.44, z), .22, .07, (s, 0, 0), wood, WOOD[3]) for z in (-.76, .76)]
        parts += [plank((s * 3.42, 1.40, -.88), (s * 3.42, 1.40, .88), .18, .12, (0, 1, 0), wood, WOOD[4])]
        for i in range(4):  # a name plate with a fish on every crate
            x = (i - 1.5) * 1.72
            parts += [box('f', (.86, .46, .05), (x, .74, s * .90), [cream if i % 2 else teal], .02)]
            m = teal if i % 2 else cream
            fish = mesh('k', [(x + s * math.cos(t) * .22 - s * .04, .74 + math.sin(t) * .10, s * .935) for t in [k / 20 * TAU for k in range(20)]], [tuple(range(20))], [m], smooth=False)
            tail = mesh('k', [(x - s * .22, .74, s * .935), (x - s * .36, .86, s * .935), (x - s * .36, .62, s * .935)], [(0, 1, 2)], [m], smooth=False)
            parts += [fish, tail]
    parts += [plank((-3.4, 1.41, 0), (3.4, 1.41, 0), .16, .14, (0, 1, 0), wood, WOOD[2])]
    parts += [plank((x, 1.40, -.8), (x, 1.40, .8), .13, .12, (0, 1, 0), wood, WOOD[0]) for x in (-1.75, 0, 1.75)]
    parts += [box('i', (6.8, .1, 1.6), (0, 1.28, 0), [ice])]
    def fish(x, y, z, a, size, m):
        c, s = math.cos(a), math.sin(a)
        put = lambda l, h, w: (x + c * l * size - s * w * size, y + h * size, z + s * l * size + c * w * size)
        r = lambda v: .17 * math.sin(math.pi * min(1, v * .95 + .05)) ** .7
        b = grid('f', lambda u, v: put(mix(.48, -.42, v), math.sin(u * TAU) * r(v) * .6, math.cos(u * TAU) * r(v) + .03 * math.sin(v * 5)), 20, 16, [m], cap=(True, True))
        t = mesh('t', [put(-.38, .03, .02), put(-.66, .05, .20), put(-.56, .05, 0), put(-.66, .05, -.18), put(-.50, .09, 0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)], [m], smooth=False)
        fin = mesh('t', [put(.08, .06, .10), put(-.12, .08, .27), put(-.14, .07, .12)], [(0, 1, 2)], [m], smooth=False)
        return [b, t, fin, ball(.028 * size, put(.34, .075, .055), [dark]), tube('g', [put(.24, .09, .10), put(.20, .11, 0), put(.24, .09, -.10)], .008, 6, 4, [dark])]
    for i in range(4):
        x = (i - 1.5) * 1.72
        for s in (1, -1):
            for _ in range(70):
                k = random.uniform(.05, .11)
                parts.append(box('i', (k, k, k), (x + random.uniform(-.72, .72), 1.34, s * random.uniform(.13, .68)), [ice], .012, 2, tilt=[random.uniform(0, 3) for _ in 'xyz']))
            for j in range(4):
                parts += fish(x + (j - 1.5) * .37, 1.42, s * (.41 + (j % 2 - .5) * .08), s * (1.35 + random.uniform(-.25, .25)) + (math.pi if j % 2 else 0), .66, [silver, coral, blue][(i + (j % 3 == 1)) % 3])
    highs('crate', parts)
    prof = [(0, 0), (0, 1.42), (-.03, 1.46), (-.16, 1.46), (-.2, 1.42)]
    way = [(1, 0), (1, .92), (.98, 1), (-.98, 1), (-1, .92), (-1, 0)]
    grid('crate_low', lambda u, v: (lambda w, p: (w[0] * (3.52 + p[0]), p[1], w[1] * (.915 + p[0])))(way[5 - round(u * 5)], (prof + [(-.915, 1.42)])[round(v * 5)]), 5, 5, ring=False)
    place('crate', hard=1, cage=.10)

    # ---------- ramp: goes up along z, from 0 to 1, 4.6 wide and 1.8 long. Painted boards, worn by the carts
    tilt, n = math.atan2(1, 1.8), Vector((0, 1.8, -1)).normalized()
    parts = [mesh('w', [(s * 2.2, y, z) for s in (1, -1) for y, z in ((-.05, -.86), (-.05, .84), (.88, .84))], [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], [dark], smooth=False)]
    for i in range(7):
        k = (i + .5) / 7
        parts.append(plank((-2.27, k - .04, (k - .5) * 1.8), (2.27, k - .04, (k - .5) * 1.8), .285, .08, n, wood, WOOD[i % 5], [yellow, cream][i % 2], -.06, nu=44, per=30))
    for s in (1, -1):
        parts += [plank((s * 2.24, .01, -.84), (s * 2.24, .93, .84), .15, .09, (s, 0, 0), wood, OLD[1]), plank((s * 2.24, .06, -.6), (s * 2.24, .06, .88), .14, .09, (s, 0, 0), wood, OLD[0]), plank((s * 2.235, .05, .30), (s * 2.235, .60, .30), .14, .09, (s, 0, 0), wood, OLD[2])]
        parts += [dome(.035, (s * 2.05, (i + .5) / 7 + .01, ((i + .5) / 7 - .5) * 1.8), n, [iron]) for i in range(7)]
    parts += [plank((-2.28, y, .87), (2.28, y, .87), .25, .07, (0, 0, 1), wood, OLD[i]) for i, y in enumerate((.14, .42, .70))] + [plank((x, 0, .90), (x, .9, .90), .2, .05, (0, 0, 1), wood, OLD[1]) for x in (-2.1, 0, 2.1)]
    parts += [tube('e', [(-2.3, .965, .88), (2.3, .965, .88)], .045, 16, 2, [brass])]
    highs('ramp', parts)
    c = [(s * 2.3, y, z) for s in (1, -1) for y, z in ((0, -.93), (0, .92), (1.01, .92))]
    mesh('ramp_low', c, [(2, 1, 0), (3, 4, 5), (2, 5, 4, 1), (0, 3, 5, 2)])
    place('ramp', hard=1, cage=.08)

    # ---------- wall: half of it, 2 long. Painted boards that stand up, a beam below and a rail on top
    parts = [box('b', (2, 1.5, .84), (0, .6, 0), [dark])]
    for s in (1, -1):
        parts += [plank(((i - 1.5) * .5, .2, s * .47), ((i - 1.5) * .5, 1.27, s * .47), .47, .10, (0, 0, s), wood, WOOD[i], paint, -9, nu=40) for i in range(4)]
        parts += [plank((-1, .02, s * .50), (1, .02, s * .50), .56, .12, (0, 0, s), wood, OLD[1], nu=40)]
        parts += [plank((-1, 1.30, s * .525), (1, 1.30, s * .525), .15, .05, (0, 0, s), wood, WOOD[1])]
        parts += [dome(.035, ((i - 1.5) * .5 + a * .15, y, s * .525), (0, 0, s), [iron]) for i in range(4) for a in (1, -1) for y in (.42, 1.08)]
        parts += [dome(.055, (x, .06, s * .56), (0, 0, s), [iron]) for x in (-.5, .5)]
    parts += [plank((-1, 1.43, z), (1, 1.43, z), .37, .13, (0, 1, 0), wood, WOOD[i + 1], nu=36) for i, z in enumerate((-.385, 0, .385))]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.53, .32), (.53, 1.22), (.575, 1.25), (.575, 1.50), (0, 1.50)], 2)
    place('wall', hard=1, cage=.06)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.0, .9), (0, -.12, 0), [dark], .04)]
    for s in (1, -1):
        parts += [plank((-1, y, s * .46), (1, y, s * .46), w, .1, (0, 0, s), wood, OLD[i], wine, .02) for i, (y, w) in enumerate(((.21, .38), (-.16, .32)))]
        for i in range(4):
            parts.append(mesh('c', [(x, y, s * .522) for x, y in (((i - 2) * .5 + .02, .04), ((i - 2) * .5 + .27, .04), ((i - 2) * .5 + .42, .38), ((i - 2) * .5 + .17, .38))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, -.16, s * .51), (0, 0, s), [iron]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [plank((-1, .37, z), (1, .37, z), .48, .1, (0, 1, 0), wood, OLD[1]) for z in (-.245, .245)])
    long('kerb', [(.525, -.3), (.525, .40), (.49, .425), (0, .425)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [brass], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [iron], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- mooring piles: on every corner of the wall, tall ones where a red wall starts, and small ones that carry the rope. Whole ones, not pieces
    cap = lambda r, y, m: turn('t', [(r - .02, 0), (r + .05, .03), (r + .06, .10), (r + .02, .15), (r * .6, .20), (0, .22)], 48, (0, y, 0), (0, 1, 0), [m], soft=3)
    highs('pillar', [log(.60, -.3, 2.06, wood, OLD[1]), cap(.60, 2.02, teal)] + coil(.60, .62, .075, 4, [rope]) + [turn('t', [(.60, 0), (.64, .01), (.64, .13), (.60, .14)], 48, (0, 1.62, 0), (0, 1, 0), [iron])])
    wedge('pillar', [(.61, -.3), (.61, .54), (.69, .60), (.69, 1.04), (.61, 1.10), (.65, 2.03), (.64, 2.16), (.02, 2.25)], 8, 1)
    place('pillar', cage=.09, dense=.8)
    parts = [log(.60, -.6, 2.8, wood, OLD[0]), turn('t', [(.58, 0), (.74, .03), (.77, .12), (.74, .22), (.42, .28), (.38, .40)], 64, (0, 2.60, 0), (0, 1, 0), [brass], soft=3)] + coil(.60, .5, .075, 3, [rope])
    parts += [turn('t', [(.59, 0), (.635, .02), (.635, .36), (.59, .38)], 64, (0, 1.06 + i * .38, 0), (0, 1, 0), [cream if i % 2 else red], soft=2) for i in range(4)]
    highs('end', parts + round_(8, lambda a, i: dome(.045, polar(a, .765, 2.73), polar(a, 1, 0), [brass])))
    wedge('end', [(.62, -.6), (.62, .42), (.69, .48), (.69, .80), (.64, .88), (.64, 2.56), (.77, 2.66), (.75, 2.82), (.38, 3.00)], 8, 1)
    place('end', cage=.08, dense=.8)
    highs('bollard', [log(.23, 1.40, 2.42, wood, OLD[2]), cap(.23, 2.36, teal)] + coil(.235, 2.02, .05, 3, [rope]))
    wedge('bollard', [(.25, 1.40), (.29, 1.96), (.28, 2.30), (.29, 2.47), (.01, 2.58)], 5, 1)
    place('bollard', cage=.08, dense=.8)
    highs('rope', [cord(lambda u: (u - .5, 0, 0), 120, .085, 14, [rope])])
    grid('rope_low', lambda u, v: (v - .5, .078 * math.cos(u * TAU), .078 * math.sin(u * TAU)), 5, 1)
    place('rope', cage=.05)

    # ---------- life buoy: looks along z, only the front half
    parts = [turn('t', [(.55 + .17 * math.cos(i / 24 * TAU), .17 * math.sin(i / 24 * TAU)) for i in range(25)], 96, (0, 0, 0), (0, 0, 1), [cream])]
    parts += round_(4, lambda a, i: grid('b', lambda u, v, a=a: (lambda q, w: (math.sin(w) * (.55 + .18 * math.cos(q)), math.cos(w) * (.55 + .18 * math.cos(q)), .18 * math.sin(q)))(u * TAU, a + (v - .5) * .62), 40, 12, [red]))
    parts += round_(4, lambda a, i: cord(lambda u, a=a: (math.sin(a + (u - .5) * 1.05) * (.735 - .05 * math.sin(math.pi * u)), math.cos(a + (u - .5) * 1.05) * (.735 - .05 * math.sin(math.pi * u)), .06), 50, .03, 12, [rope]), 0)
    highs('ring', parts)
    grid('ring_low', lambda u, v: (lambda p: (math.sin(-u * TAU) * p[0], math.cos(-u * TAU) * p[0], p[1]))([(.76, -.02), (.69, .13), (.55, .185), (.41, .13), (.37, -.02)][round(v * 4)]), 14, 4)
    place('ring', cage=.07)

    # ---------- where the floor stops. lost: the side of the gap, drop: the wall down to a low deck. 2 long, both look along z
    parts = [box('b', (2, 1.45, .1), (0, -.7, -.08), [dark]), plank((-1, -.30, .06), (1, -.30, .06), .46, .22, (0, 0, 1), wood, OLD[1], nu=40), plank((-1, -1.22, .02), (1, -1.22, .02), .30, .14, (0, 0, 1), wood, OLD[2])]
    parts += [plank((x, -1.36, .0), (x, -.5, .0), .34, .12, (0, 0, 1), wood, OLD[i % 3]) for i, x in enumerate((-.75, -.25, .25, .75))]
    parts += [turn('b', [(.075, 0), (.075, .03), (.05, .035), (.045, .06), (0, .065)], 6, (x, -.30, .17), (0, 0, 1), [iron]) for x in (-.7, .7)] + [box('b', (.16, .5, .03), (0, -.30, .18), [iron], .01), dome(.035, (0, -.16, .19), (0, 0, 1), [iron]), dome(.035, (0, -.44, .19), (0, 0, 1), [iron])]
    highs('lost', parts)
    grid('lost_low', lambda u, v: (lambda p: ((u - .5) * 2, p[1], p[0]))([(.07, -1.4), (.07, -.54), (.175, -.52), (.175, -.08), (.12, -.05)][round(v * 4)]), 1, 4, ring=False)
    place('lost', hard=1, cage=.10, dense=.8)
    parts = [box('b', (2, 2.5, .1), (0, -1.2, -.09), [dark])] + [plank((-1, -.24 - i * .48, .0), (1, -.24 - i * .48, .0), .45, .10, (0, 0, 1), wood, OLD[i % 3], nu=36) for i in range(5)]
    parts += [plank((0, -2.4, .07), (0, -.02, .07), .28, .10, (0, 0, 1), wood, OLD[1])] + [dome(.04, (x, -.24 - i * .48, .06 if x else .125), (0, 0, 1), [iron]) for i in range(5) for x in (-.85, 0, .85)]
    highs('drop', parts)
    grid('drop_low', lambda u, v: ((u - .5) * 2, -2.4 + v * 2.4, .06), 1, 1, ring=False)
    place('drop', cage=.12, dense=.7)

    # ---------- a broken board: 0.8 wide, sticks out along z, up to 1
    J = [(-1, .88), (-.55, .70), (-.42, .96), (.05, .60), (.16, .84), (.66, 1.0), (1, .72)]
    def jag(x):
        for (a, p), (b, q) in zip(J, J[1:]):
            if x <= b:
                return mix(p, q, (x - a) / (b - a))
        return J[-1][1]
    a = plank((0, -.06, -.3), (0, -.06, 1), .8, .12, (0, 1, 0), wood, WOOD[2], jag=lambda x: (jag(x) + .3) / 1.3, nu=80, per=30)
    z = lambda x: (x * -.4, jag(x))
    edge = grid('e', lambda u, v: (lambda q: (q[0], mix(-.12, 0, v), q[1]))(z(u * 2 - 1)), 48, 2, [wood], ring=False)
    highs('stub', [a, dyed(edge, [[.80, .60, .40]] * 147), dome(.04, (.2, 0, .18), (0, 1, 0), [iron]), dome(.04, (-.2, 0, .18), (0, 1, 0), [iron])])
    top = [(*z(x), ) for x, _ in J]
    p = [(x, y, q) for y in (0, -.12) for x, q in [(.4, -.05)] + top + [(-.4, -.05)]]
    n = len(J) + 2
    mesh('stub_low', p, [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, i + 1, i + 1 + n, i + n) for i in range(n - 1)])
    place('stub', hard=1, cage=.07, dense=.9)

    # ---------- below the pier: a pile in the sea, 10 long, green where the water comes
    parts = [log(lambda y: .47 - .004 * y, -10.6, -.5, wood, OLD[1], foot=(-8.1, '#4f7a4c'))] + coil(.49, -2.2, .09, 4, [rope]) + [turn('t', [(.50, 0), (.56, .02), (.56, .26), (.50, .28)], 48, (0, y, 0), (0, 1, 0), [iron]) for y in (-1.2, -5.6)]
    for _ in range(70):
        a, y = random.uniform(0, TAU), random.uniform(-9.9, -8.5)
        parts.append(dome(random.uniform(.05, .11), polar(a, .50, y), polar(a, 1, 0), [random.choice([cream, weed, weed])], .7, 8))
    highs('pile', parts)
    wedge('pile', [(.55, -10.6), (.56, -5.5), (.55, -1.7), (.50, -.6)], 6, 1)
    place('pile', cage=.16, dense=.3)

    # ---------- a pole for the lights, from -.7 to 8.7
    parts = [log(lambda y: .19 - .006 * y, -.7, 8.5, wood, OLD[1], sides=32), turn('t', [(.13, 0), (.19, .02), (.19, .14), (.13, .18), (.10, .26)], 32, (0, 8.4, 0), (0, 1, 0), [brass], soft=2)] + coil(.17, 3.0, .05, 6, [rope]) + [turn('t', [(.19, 0), (.235, .01), (.235, .4), (.19, .41)], 32, (0, y, 0), (0, 1, 0), [m]) for y, m in ((1.0, red), (1.42, cream), (1.84, red))]
    highs('mast', parts)
    wedge('mast', [(.22, -.7), (.24, 2.26), (.21, 3.4), (.17, 8.5), (.10, 8.68)], 4, 1)
    place('mast', cage=.10, dense=.4)

    # ---------- a house on the water: 16 wide, 9 deep, walls 6.5 high, looks along z. The roof has its own color
    W, D, H = 8, 4.5, 6.5
    parts = [box('b', (15.8, 6.5, 8.8), (0, 3.25, 0), [dark])]
    row, i = .46, 0
    while i * row < H + 3.2:
        y = (i + .5) * row
        deep = D if y < H else D * (1 - (y - H) / 3.35)
        if y < H:
            parts += [box('c', (16, row * .98, .12), (0, y, s * 4.44), [paint], .03, 2, tilt=(s * -.10, 0, 0)) for s in (1, -1)]
        if deep > .2:
            parts += [box('c', (.12, row * .98, deep * 2), (s * 7.94, y, 0), [paint], .03, 2, tilt=(0, 0, s * .10)) for s in (1, -1)]
        i += 1
    for s in (1, -1):
        parts += [box('p', (.5, 6.5, .5), (a * 7.85, 3.25, s * 4.35), [cream], .06) for a in (1, -1)] + [box('p', (16.1, .5, .35), (0, .2, s * 4.45), [cream], .05), box('p', (16.1, .4, .3), (0, 6.3, s * 4.45), [cream], .05)]
        parts += [box('p', (.3, .5, 9), (s * 7.95, .2, 0), [cream], .05), turn('w', [(0, 0), (.62, 0)], 32, (s * 8.02, 7.6, 0), (s, 0, 0), [warm]), turn('w', [(.60, -.05), (.60, .12), (.80, .12), (.80, -.05)], 32, (s * 8.0, 7.6, 0), (s, 0, 0), [cream])]
        parts += [box('m', (.1, 1.2, .08), (s * 8.05, 7.6, 0), [cream]), box('m', (.1, .08, 1.2), (s * 8.05, 7.6, 0), [cream])]
    def window(x, y, w, h, z, s=1):
        out = [box('g', (w, h, .06), (x, y, z), [warm])] + frame(w + .36, h + .36, (x, y, z + s * .08), cream, .2, .2) + [box('m', (.09, h, .1), (x + k * w / 4, y, z + s * .05), [cream], .02) for k in (-1, 0, 1)] + [box('m', (w, .09, .1), (x, y + .12 * h, z + s * .05), [cream], .02)]
        out += [box('s', (w + .7, .22, .5), (x, y - h / 2 - .2, z + s * .2), [cream], .05), box('s', (w + .2, .32, .36), (x, y - h / 2 + .06, z + s * .28), [teal], .05)]
        for k in range(9):
            q = x + (k - 4) * w / 9
            out += [ball(.17, (q, y - h / 2 + .28 + .05 * (k % 2), z + s * .30), [leaf], 1, 10), ball(.10, (q, y - h / 2 + .42 + .06 * (k % 3), z + s * .36), [[red, yellow, coral][k % 3]], 1, 10)]
        for a in (1, -1):
            out.append(box('s', (.62, h + .3, .1), (x + a * (w / 2 + .55), y, z + s * .06), [teal], .03))
            out += [box('s', (.44, .1, .06), (x + a * (w / 2 + .55), y - h * .42 + j * h * .12, z + s * .13), [teal], .02, 2, tilt=(s * .5, 0, 0)) for j in range(8)]
        return out
    for x in (-4.6, 4.6):
        parts += window(x, 2.75, 2.7, 1.9, 4.5) + window(x, 2.75, 2.7, 1.9, -4.5, -1)
    parts += [plank((x, .45, 4.52), (x, 3.9, 4.52), .50, .1, (0, 0, 1), wood, OLD[i % 3]) for i, x in enumerate((-.78, -.26, .26, .78))] + frame(2.5, 3.9, (0, 2.2, 4.60), cream, .24, .22)
    parts += [turn('w', [(0, 0), (.42, 0)], 32, (0, 3.0, 4.62), (0, 0, 1), [warm]), turn('w', [(.40, -.03), (.42, .06), (.52, .06), (.54, -.03)], 32, (0, 3.0, 4.62), (0, 0, 1), [brass], soft=2), ball(.09, (.75, 2.0, 4.66), [brass])]
    for a in (1, -1):  # ship's lamps beside the door
        parts += [box('l', (.2, .5, .2), (a * 1.75, 3.1, 4.6), [brass], .03), ball(.19, (a * 1.75, 3.1, 4.74), [lamp]), box('l', (.3, .08, .34), (a * 1.75, 3.38, 4.7), [brass], .03)]
    highs('house', parts)
    p = [(s * 8.06, y, z) for s in (1, -1) for y, z in ((-.06, 4.62), (-.06, -4.62), (6.5, -4.62), (9.75, 0), (6.5, 4.62))]
    mesh('house_low', p, [(0, 1, 2, 3, 4), (9, 8, 7, 6, 5), (0, 4, 9, 5), (1, 6, 7, 2)])
    place('house', hard=1, cage=.55, dense=.28)

    slope = math.atan2(4.0, 5.9)
    parts = []
    for s in (1, -1):
        out = Vector((0, math.cos(slope), s * math.sin(slope)))
        for r in range(13):
            k = (r + .5) / 13
            y, z = mix(5.95, 9.95, k), s * mix(5.9, 0, k)
            for c in range(25):
                x = (c - 12 + (r % 2) * .5 - .25) * .715
                q = .97 + .05 * random.random()
                parts.append(box('t', (.69, .10, .74), (x, y + .09 * q, z), [paint], .04, 2, tilt=(s * (slope - .10), 0, 0)))
        parts.append(mesh('u', [(a * 9.0, y, s * z) for y, z in ((5.9, 5.95), (9.9, 0)) for a in (-1, 1)], [(0, 1, 3, 2) if s > 0 else (2, 3, 1, 0)], [dark], smooth=False))
        parts += [box('g', (.22, .5, 7.1), (a * 9.0, 7.93, s * 2.95), [cream], .05, tilt=(s * slope, 0, 0)) for a in (1, -1)] + [box('g', (18.2, .42, .2), (0, 5.86, s * 5.98), [cream], .05)]
        parts.append(mesh('u', [(a * 9.0, y - .3, s * z) for y, z in ((5.9, 5.95), (9.9, 0)) for a in (-1, 1)], [(2, 3, 1, 0) if s > 0 else (0, 1, 3, 2)], [cream], smooth=False))
    parts.append(turn('r', [(.24, -9.05), (.24, 9.05)], 20, (0, 10.06, 0), (1, 0, 0), [cream], soft=2))
    highs('roof', parts)
    mesh('roof_low', [(a * 9.1, y, z) for y, z in ((6.04, 6.08), (10.26, .0), (6.04, -6.08), (5.62, 6.08), (9.58, 0), (5.62, -6.08)) for a in (-1, 1)],
         [(0, 1, 3, 2), (2, 3, 5, 4), (6, 7, 1, 0), (4, 5, 11, 10), (8, 9, 7, 6), (10, 11, 9, 8), (1, 7, 9, 3), (3, 9, 11, 5), (2, 8, 6, 0), (4, 10, 8, 2)])
    place('roof', hard=1, cage=.3, dense=.28)

    # ---------- name board of a house: the letters are neon, made in the game
    parts = [plank((-6.5, y, 0), (6.5, y, 0), .72, .2, (0, 0, 1), wood, '#4a2a22', per=5) for y in (-.72, 0, .72)] + frame(13.4, 2.5, (0, 0, .14), brass, .2, .24)
    parts += [dome(.09, ((i - 9.5) * .67, s * 1.15, .25), (0, 0, 1), [lamp], .7) for i in range(20) for s in (1, -1)]
    highs('sign', parts)
    mesh('sign_low', [(x * 6.7, y * 1.25, z) for z in (.24, -.1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 1, 2, 3)] + [((i + 1) % 4, i, i + 4, (i + 1) % 4 + 4) for i in range(4)])
    place('sign', hard=1, cage=.16, dense=.36)

    # ---------- lighthouse: one of 4 pieces, 42 high
    wide = lambda y: mix(4.7, 2.85, (y - 4) / 31.6)
    parts = [turn('t', [(wide(4 + i * 5.27) + .05, 4 + i * 5.27), (wide(9.27 + i * 5.27) + .05, 9.27 + i * 5.27)], 64, (0, 0, 0), (0, 1, 0), [cream if i % 2 else red], soft=8) for i in range(6)]
    parts += [turn('t', [(wide(4 + i * 5.27) + .05, -.2), (wide(4 + i * 5.27) + .28, -.1), (wide(4 + i * 5.27) + .28, .1), (wide(4 + i * 5.27) + .03, .2)], 64, (0, 4 + i * 5.27, 0), (0, 1, 0), [cream]) for i in range(1, 6)]
    for i in range(1, 6):
        y = 6.7 + i * 5.27
        parts += round_(4, lambda a, k: box('w', (1.0, 1.8, .3), polar(a, wide(y), y), [warm], .05, tilt=(0, a, 0))) + round_(4, lambda a, k: box('w', (1.5, .3, .6), polar(a, wide(y) + .05, y - 1.05), [iron], .05, tilt=(0, a, 0))) + round_(4, lambda a, k: box('w', (1.5, .3, .6), polar(a, wide(y) + .05, y + 1.05), [iron], .05, tilt=(0, a, 0)))
    parts += [turn('t', [(2.8, 34.6), (4.1, 35.5), (4.2, 35.7), (4.2, 36.3), (4.05, 36.4), (2, 36.4)], 64, (0, 0, 0), (0, 1, 0), [iron], soft=3), turn('t', [(1.9, 36.3), (1.9, 39.8)], 48, (0, 0, 0), (0, 1, 0), [lamp], soft=3)]
    parts += round_(8, lambda a, i: tube('r', [polar(a, 2.0, 36.4), polar(a, 2.0, 39.8)], .12, 8, 1, [iron])) + [turn('t', [(3.1, 39.6), (3.25, 39.8), (2.2, 40.9), (.9, 42.0), (.35, 42.7), (0, 43)], 48, (0, 0, 0), (0, 1, 0), [red], soft=4)]
    highs('tower', parts)
    wedge('tower', [(4.85, 4), (2.95, 35.0), (4.2, 35.6), (4.2, 36.35), (2.05, 36.42), (2.05, 39.7), (3.25, 39.75), (2.2, 40.95), (.02, 43)], 3, 4)
    place('tower', cage=.35, dense=.11)

    # ---------- a rowing boat: 5 long, points along z. What it floats on is at 0
    half = lambda t: 1.1 * (1 - max(0, (t - .45) / .55) ** 2.4) * (1 - .22 * max(0, (.25 - t) / .25) ** 2)  # how wide, t from back to front
    def hull(u, v, grow=0):  # v: from one edge over the bottom to the other
        t, q = u, (v - .5) * math.pi
        w, up = half(t) + grow, .82 + .22 * (2 * t - 1) ** 2
        x = math.sin(q) * w * (1 - .10 * math.cos(q))
        lap = .022 * (1 - (abs(q) / (math.pi / 2) * 5) % 1) if grow == 0 else 0  # boards that lie over each other
        return x * (1 + lap), mix(up, -.34, abs(math.cos(q)) ** .8), mix(-2.5, 2.5, t) + .25 * math.cos(q) * -max(0, 2 * t - 1)
    parts = [grid('h', hull, 60, 100, [paint, cream], lambda u, v: int(.10 < min(v, 1 - v) < .19), ring=False, flip=True)]
    parts += [grid('i', lambda u, v: (mix(-1, 1, v) * half(u) * .95, .34, mix(-2.42, 2.4, u)), 30, 4, [dark], ring=False)]
    parts += [plank((x * .26, .38, -2.3), (x * .26, .38, 2.5 - abs(x) * .36), .245, .06, (0, 1, 0), wood, WOOD[(x + 9) % 5]) for x in range(-3, 4)]
    parts += [plank((-half(t) * .96, .72, -2.5 + t * 5), (half(t) * .96, .72, -2.5 + t * 5), .46, .08, (0, 1, 0), wood, WOOD[3]) for t in (.16, .48, .76)]
    parts += [tube('e', [(s * half(k / 10), .84 + .22 * (k / 5 - 1) ** 2, -2.5 + k * .5) for k in range(11)], .075, 12, 4, [brass]) for s in (1, -1)]
    parts += [box('b', (1.8, .9, .12), (0, .45, -2.47), [cream], .04)]
    parts += [plank((s * .55, .86, -1.9), (s * .42, .86, 1.3), .10, .08, (0, 1, 0), wood, WOOD[3]) for s in (1, -1)] + [plank((s * .42, .86, 1.2), (s * .38, .86, 1.95), .28, .05, (0, 1, 0), wood, WOOD[1], red, 0) for s in (1, -1)]
    parts += [cord(lambda u, k=k: (math.sin(u * TAU) * (.14 + k * .1), .45, .9 + math.cos(u * TAU) * (.14 + k * .1)), 80, .055, 20, [rope]) for k in range(3)]
    highs('boat', parts)
    rows = [0, .2, .45, .7, .88, 1]
    rim = [(s * (half(t) + .05), .86 + .22 * (2 * t - 1) ** 2, -2.5 + 5 * t) for s in (1, -1) for t in rows]
    low = [grid('h', lambda u, v: hull(rows[round(u * 5)], v, .03), 5, 4, ring=False, flip=True)]
    m = len(rows)
    low.append(mesh('d', rim, [(i, i + m, i + m + 1, i + 1) for i in range(m - 1)]))
    low.append(mesh('b', [(-.9, -.2, -2.55), (.9, -.2, -2.55), (.9, 1.0, -2.55), (-.9, 1.0, -2.55)], [(3, 2, 1, 0)]))
    join('boat_low', low)
    place('boat', hard=1, cage=.55, dense=.42)
    for o in bpy.data.objects:  # bake.py wants triangles
        if o.name.endswith('_low'):
            import bmesh
            b = bmesh.new()
            b.from_mesh(o.data)
            bmesh.ops.triangulate(b, faces=[f for f in b.faces if len(f.verts) > 4])
            b.to_mesh(o.data)
            b.free()
