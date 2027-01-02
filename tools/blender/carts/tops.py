# The things that hang on the pole of a cart (Garage: Extras). All in one set of pictures. y = 0 is where the cart code puts them, see HANG in cart-body.js.
import math
import os
from kit import *

spot = [0]


def place(name, **set):
    """moves all meshes of one part to a free spot, so that they do not shade each other. set: cage, dense, see bake.py"""
    from mathutils import Matrix
    x = spot[0] = spot[0] + 3
    for o in bpy.data.objects:
        if o.type == 'MESH' and (o.name == name + '_low' or o.name == name + '_high' or o.name.startswith(name + '_high.')):
            o.data.transform(Matrix.Translation((x, 0, 0)))
            if o.name.endswith('_low'):
                o['at'] = (float(x), 0., 0.)
                for k, v in set.items():
                    o[k] = v


def shift(name, by):
    from mathutils import Matrix
    for o in bpy.data.objects:
        if o.type == 'MESH' and o.name.startswith(name + '_'):
            o.data.transform(Matrix.Translation((by[0], -by[2], by[1])))


hexa = lambda c: tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5))
fade = lambda a, b, k: tuple(mix(p, q, k) for p, q in zip(a, b))
apart = lambda p, c, r: math.sqrt(sum(((a - b) / q) ** 2 for a, b, q in zip(p, c, r)))  # 1 = on the skin of this egg


def egg(at, r, tip=0, nu=64, nv=48):
    """tip: turned round x"""
    c, s = math.cos(tip), math.sin(tip)
    def f(u, v):
        a, b = u * 2 * math.pi, (v - .5) * math.pi * .998
        x, y, z = math.sin(a) * math.cos(b) * r[0], math.sin(b) * r[1], math.cos(a) * math.cos(b) * r[2]
        return at[0] + x, at[1] + y * c - z * s, at[2] + y * s + z * c
    return grid('egg', f, nu, nv, cap=(True, True))


def puff(line, deep, at, side=.62):
    """a flat outline blown up like a cushion. line(u) = (x, y). v goes from the middle of the front, over the edge, to the middle of the back"""
    def f(u, v, grow=0):
        q = v * math.pi
        k = math.sin(q) ** side
        x, y = line(u)
        n = math.hypot(x, y)
        return at[0] + x * k * (1 + grow / n), at[1] + y * k * (1 + grow / n), (deep + grow * .6) * math.copysign(abs(math.cos(q)) ** .9, math.cos(q))
    return f


def ring(name, at, big, thin, mats=(), n=48, m=16, way='z'):
    def f(u, v):
        a, b = u * 2 * math.pi, v * 2 * math.pi
        r = big + math.cos(b) * thin
        p = (math.sin(a) * r, math.cos(a) * r, math.sin(b) * thin)
        return tuple(a + b for a, b in zip(at, p if way == 'z' else (p[2], p[1], p[0])))
    return grid(name, f, n, m, mats)


def build(bpy):
    chrome = mat('chrome', '#e6eaf4', 1, .12)
    steel = mat('steel', '#9aa3ba', 1, .3)
    gold = mat('gold', '#ffc53a', 1, .16)
    deep = mat('deep', '#f2a51e', 1, .34)
    rope = mat('rope', '#f6ead2', 0, .7)
    pink = mat('pink', '#f5145f', 0, .12, glow=.05)
    white = mat('white', '#f8f4ea', 0, .25)
    black = mat('black', '#15131d', 0, .3)
    shiny = mat('shiny', '#14121c', 0, .1)
    own = mat('own', '#ffffff', 0, .2)
    bone = mat('bone', '#ffffff', 0, .36)
    cubes = mat('cubes', '#ffffff', 0, .18)
    for m in (own, bone, cubes):
        m['paint'] = 1  # colors from the corners
    S = (1, -1)

    # ---------- the cord: three strands, and a ring that goes through the thing
    def twist(a, b, r, turns):
        from mathutils import Vector
        A, B = Vector(a), Vector(b)
        w = (B - A).normalized()
        p = w.cross(Vector((0, 0, 1))).normalized()
        q = w.cross(p)
        def f(u, v):
            t = u * 2 * math.pi
            k = r * (.78 + .22 * abs(math.cos(1.5 * (t - v * turns * 2 * math.pi))))
            return tuple(A + (B - A) * v + (p * math.cos(t) + q * math.sin(t)) * k)
        return f
    def cord(name, a, b, r, turns, to=''):
        grid(name + '_high' + to, twist(a, b, r, turns), 72, 90, [rope], cap=(True, True))
        grid(name + '_low' + to, twist(a, b, r * .96, 0), 5, 1, cap=(False, False))
    cord('cord', (0, .01, 0), (0, -.125, 0), .021, 1.3)
    ring('cord_high.001', (0, -.148, 0), .034, .0105, [chrome])
    join('cord_low', [bpy.data.objects['cord_low'], ring('q', (0, -.148, 0), .034, .0115, n=10, m=4)])
    turn('cord_high.002', [(.024, -.012), (.029, -.006), (.029, .006), (.024, .012)], 40, (0, -.112, 0), (0, 1, 0), [gold], soft=4)
    place('cord')

    # two cords of different length for the dice, out of one golden bead
    ends = [(.26, -.12, 0), (-.26, -.30, 0)]
    for i, e in enumerate(ends):
        cord('cords', (0, .09, 0), e, .021, 3 + i, '' if i == 0 else '.001')
    for to in ('', '.001'):
        bpy.data.objects['cords_low' + to].name = 'c' + to
    bead = [(.012, -.05), (.040, -.032), (.050, 0), (.040, .032), (.012, .05)]
    turn('cords_high.002', bead, 48, (0, .085, 0), (0, 1, 0), [gold], soft=5)
    join('cords_low', [bpy.data.objects['c'], bpy.data.objects['c.001'], turn('q', bead, 8, (0, .085, 0), (0, 1, 0))])
    place('cords')

    # ---------- a die, soft corners, dots pressed in
    h, r = .18, .05
    dots = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 4: [(x, y) for x in S for y in S], 5: [(0, 0)] + [(x, y) for x in S for y in S], 6: [(x, y) for x in S for y in (-1, 0, 1)]}
    sides = {1: (0, 1, 1), 6: (0, -1, 6), 2: (1, 1, 2), 5: (1, -1, 5), 3: (2, 1, 3), 4: (2, -1, 4)}
    parts, big = [], .034
    for axis, way, n in sides.values():
        i, j = (axis + 1) % 3, (axis + 2) % 3
        def f(u, v):
            p = [0, 0, 0]
            p[axis], p[i], p[j] = way * h, (u * 2 - 1) * h, (v * 2 - 1) * h
            q = [min(h - r, max(r - h, k)) for k in p]
            d = [a - b for a, b in zip(p, q)]
            l = math.sqrt(sum(k * k for k in d))
            o = [a + b / l * r for a, b in zip(q, d)]
            near = min(math.hypot(p[i] - a * .078, p[j] - b * .078) for a, b in dots[n])
            o[axis] -= way * .014 * math.sqrt(max(0, 1 - (near / big) ** 2))
            return tuple(o)
        parts.append(grid('d', f, 120, 120, [cubes], ring=False))
        def tone(x, y, z):
            p = (x, y, z)
            near = min(math.hypot(p[i] - a * .078, p[j] - b * .078) for a, b in dots[n])
            return fade(hexa('#ff1f6e'), hexa('#fbf6ec'), step(big - .002, big + .002, near)) if abs(p[axis]) > h - .03 else hexa('#fbf6ec')
        dye(parts[-1], tone)
    die = join('die_high', parts)
    import bmesh
    b = bmesh.new()
    b.from_mesh(die.data)
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5)
    b.to_mesh(die.data)
    b.free()
    box('die_low', (h * 2,) * 3, (0, 0, 0), bevel=r, seg=3)
    place('die')

    # ---------- star: a fat golden star with a raised edge
    def star(u):
        q, w, R, n = (u * 5) % 1, math.pi / 5, .375, .215
        t = min(q, 1 - q) * 2 * w
        t = w - math.sqrt((w - t) ** 2 + .004) + math.sqrt(.004 + w * w) - w  # soft valley
        t = math.sqrt(max(0, t) ** 2 + .011)  # soft tip
        k = R * n * math.sin(w) / (R * math.sin(min(w, t)) + n * math.sin(w - min(w, t)))
        a = u * 2 * math.pi
        return math.sin(a) * k * 1.07, math.cos(a) * k * 1.07
    face = puff(star, .105, (0, .2, 0), .8)
    def edge(u, v, grow=0):
        side = math.sin(v * math.pi) ** .8
        up = .016 * step(.70, .76, side)
        x, y, z = face(u, v, grow)
        return x, y, z + math.copysign(up, math.cos(v * math.pi)) * min(1, abs(math.cos(v * math.pi)) * 6)
    grid('star_high', edge, 400, 0, [gold, deep], lambda u, v: int(math.sin(v * math.pi) ** .8 < .71), vs=[i / 240 for i in range(1, 240)], cap=(True, True))
    grid('star_low', lambda u, v: edge(u, v, .004), 40, 0, vs=[.14, .28, .44, .56, .72, .86], cap=(True, True))
    place('star', cage=.03)

    # ---------- heart: shiny candy with a golden band round the edge
    def heart(u):
        a = u * 2 * math.pi
        x, y = .0228 * 16 * math.sin(a) ** 3, .0215 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        return x, y + .03
    body = puff(heart, .15, (0, .11, 0), .7)
    band = lambda v: abs(v - .5) < .055
    grid('heart_high', lambda u, v: body(u, v, .016 * (1 - step(.045, .060, abs(v - .5)))), 360, 0, [pink, gold], lambda u, v: int(band(v)), vs=[i / 300 for i in range(1, 300)], cap=(True, True))
    grid('heart_low', lambda u, v: body(u, v, .016 if band(v) else .004), 40, 0, vs=[.10, .22, .35, .46, .54, .65, .78, .90], cap=(True, True))
    place('heart', cage=.03)

    # ---------- race flag in the wind, on a chrome stick
    def cloth(u, v, fine=1):
        s = u * 2 if u <= .5 else 2 - u * 2
        side = 1 if u < .5 else -1
        if u in (0, .5):
            side = 0
        thin = .011 * (1 - abs(2 * v - 1) ** 30) * (1 if fine else 1.2)
        hem = .004 * fine * (step(.030, .020, s) + step(.970, .980, s) + step(.045, .030, v) + step(.955, .970, v))
        wave = math.sin(s * 5.6 - .5 + .5 * v) * .055 * step(0, .25, s) + fine * .006 * math.sin(s * 19 + v * 7) * step(.05, .3, s)
        return .012 + .70 * s, .215 + .46 * v - .03 * s * s, wave + side * (thin + hem)
    dark = lambda u, v: int((int((u * 2 if u < .5 else 2 - u * 2) * 6) + int(v * 4)) % 2)
    grid('cloth_high', cloth, 480, 160, [white, black], dark)
    along = [0, .02, .12, .24, .36, .48, .60, .72, .84, .98]  # close to the ends too, or the rays there start inside the cloth
    along += [1] + along[:0:-1]
    grid('cloth_low', lambda u, v: cloth(along[round(u * 20)] / 2 if u <= .5 else 1 - along[round(u * 20)] / 2, v, 0), 20, 0, vs=[0, .03, .5, .97, 1])
    place('cloth', cage=.025)
    stick = [(.008, -.06), (.026, -.05), (.026, -.02), (.018, -.012), (.018, .655), (.030, .660), (.030, .672), (.018, .680)]
    turn('stick_high', stick, 48, (0, 0, 0), (0, 1, 0), [chrome], soft=4)
    egg_ = egg((0, .705, 0), (.036, .036, .036))
    egg_.data.materials.append(gold)
    egg_.name = 'stick_high.001'
    for i, y in enumerate((.24, .445, .65)):
        ring(f'stick_high.00{i + 2}', (0, y, 0), .020, .007, [gold], way='x').data.transform(__import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Y'))
    turn('stick_low', [(.020, -.06), (.020, .655), (.039, .690), (.032, .728), (0, .742)], 8, (0, 0, 0), (0, 1, 0))
    place('stick', cage=.02)

    # ---------- little duck: one piece of rubber, the colors are painted on
    beak = [((0, .415, .315), (.088, .022, .095), -.10), ((0, .397, .295), (.066, .020, .072), .0)]
    def wing(s):
        def f(u, v):
            a = u * 2 * math.pi
            q = math.cos(a)
            lift = smooth_rows([.02, .085, .105, .09, .02], v)
            d = smooth_rows([.015, .05, .055, .045, .012], v) + max(0, math.sin(a)) * .020 * ((v * 3.4 + .25 * abs(math.sin(q * 3.6))) % 1) * step(.05, .2, v) * step(.98, .8, v)
            return s * (smooth_rows([.170, .208, .216, .190, .125], v) + math.sin(a) * d), smooth_rows([.155, .16, .175, .205, .265], v) + q * lift, mix(.13, -.25, v)
        return grid('w', f, 96, 120, cap=(True, True))
    tail = tube('t', [(0, .19, -.20), (0, .23, -.29), (0, .31, -.345), (0, .36, -.335)], lambda v: mix(.115, .018, v), 32, 12)
    def belly(u, v):
        a = u * 2 * math.pi
        r = smooth_rows([.45, .86, 1, .95, .72, .40], v)
        return math.sin(a) * r * .225, smooth_rows([-.035, .02, .10, .19, .27, .32], v), math.cos(a) * r * .285 - .01
    duck = melt('duck', [grid('b', belly, 96, 60, cap=(True, True)), tail, egg((0, .30, .10), (.125, .12, .125)), egg((0, .43, .125), (.172, .165, .168)), wing(1), wing(-1), *[egg(*b) for b in beak]], 800, own, .0055, 5, cage=.03)
    duck = bpy.data.objects['duck_high']
    sun, lip, mouth, blush = hexa('#ffbf0a'), hexa('#ff6a00'), hexa('#a82c0c'), hexa('#ff8a1c')
    def tone(x, y, z):
        p = (x, y, z)
        c = fade(blush, sun, step(.6, 1.1, min(apart(p, (s * .125, .385, .225), (.042, .032, .06)) for s in S)))
        on = min(math.hypot(x / r[0], ((y - a[1]) * math.cos(t) + (z - a[2]) * math.sin(t)) / (r[1] + .008), (z - a[2]) / r[2]) for a, r, t in beak)
        if on < 1.1 and z > .262:
            c = fade(lip, c, step(1.03, 1.08, on))
            c = fade(mouth, c, step(.004, .008, abs(y - .398 - (z - .3) * .1)) if z > .285 else 1)
        return c
    dye(duck, tone)
    bits = []
    for s in S:
        way = (s * .44, .22, .87)
        n = math.sqrt(sum(q * q for q in way))
        way = tuple(q / n for q in way)
        at = tuple(a + b * .166 for a, b in zip((0, .43, .125), way))
        bits.append(turn('e', [(.046, -.02), (.046, .003), (.040, .008), (0, .012)], 48, at, way, [white], soft=3))
        bits.append(turn('e', [(.031, 0), (.030, .011), (.018, .016), (0, .017)], 40, at, way, [shiny], soft=3))
        bits.append(turn('e', [(.010, .01), (.009, .019), (0, .021)], 20, (at[0] + .010, at[1] + .012, at[2]), way, [white], soft=2))
    join('duck_high.001', bits)
    shift('duck', (0, -.03, -.11))  # hangs on the top of its head
    place('duck')

    # ---------- skull with a golden tooth
    holes = [((s * .100, .305, .235), (.078, .070, .11)) for s in S]
    nose = [((s * .016, .212, .235), (.020, .034, .08)) for s in S]
    def head(u, v):
        a, b = u * 2 * math.pi, (v - .5) * math.pi * .998
        x, y, z = math.sin(a) * math.cos(b), math.sin(b), math.cos(a) * math.cos(b)
        p = [x * .245, .345 + y * .238, z * .262 - .015]
        p[0] *= 1 - .10 * step(.0, -.9, y)
        p[2] += .012 * math.exp(-((p[1] - .385) / .03) ** 2) * step(.5, .9, z)  # brow
        for at, r in holes:
            k = apart(p, at, r)
            if z > 0 and k < 1:
                p[2] -= .085 * (1 - k ** 3)
        return tuple(p)
    def jaw(u, v):
        a = u * 2 * math.pi
        r = reach(a, 1, 1, 3) * smooth_rows([.80, .95, 1, 1, .9], v)
        return math.sin(a) * r * .135, mix(.0, .20, v), math.cos(a) * r * .115 + .085
    skull = melt('skull', [grid('h', head, 200, 160, cap=(True, True)), grid('j', jaw, 96, 40, cap=(True, True)), *[egg((s * .150, .225, .115), (.050, .042, .085)) for s in S]], 800, bone, .0055, 5, cage=.035, up=(0, 0, 1))
    skull = bpy.data.objects['skull_high']
    ivory, dirt, pit = hexa('#f7efdc'), hexa('#c9ab7c'), hexa('#1d1426')
    def tone(x, y, z):
        p = (x, y, z)
        c = fade(dirt, ivory, step(-.02, .22, y))
        if z > .1:
            c = fade(pit, c, step(.84, .92, min(math.hypot((x - a[0]) / b[0], (y - a[1]) / b[1]) for a, b in holes)))
            c = fade(pit, c, step(.9, 1.05, min(apart(p, *q) for q in nose)))
            c = fade(pit, c, max(step(.112, .117, abs(x)), step(.050, .056, abs(y - .085))))
        # the crack at the back, for who drives behind
        if z < 0 and y > .3:
            line = .03 * math.sin(y * 46) + .018 * math.sin(y * 101 + 1) + .05
            c = fade(pit, c, step(.003, .009, abs(x - line) + .02 * step(.50, .56, y) + .02 * step(.40, .36, y)))
        return c
    dye(skull, tone)
    teeth = []
    for row, y in ((0, .111), (1, .059)):
        for i in range(-2, 3):
            x = i * .0445
            z = .084 + .115 * (1 - (abs(x) / .135) ** 3) ** (1 / 3)
            teeth.append(box('t', (.040, .046, .03), (x, y, z), [gold if (row, i) == (0, 1) else white], .010, 4, tilt=(0, i * .12, 0)))
    join('skull_high.001', teeth)
    shift('skull', (0, -.03, 0))
    place('skull')

    # ---------- big wheel: a fork that hangs on the ring, and the wheel that turns in it round (0, .42)
    Y = .42
    arch = lambda s, k=1: [(0, .845, 0), (0, .84, s * .065), (0, .79, s * .118), (0, .62, s * .122), (0, Y, s * .118)]
    for s in S:
        n = 'a' if s > 0 else 'b'
        tube(f'fork{n}_high', arch(s), .019, 32, 10, [chrome])
        turn(f'fork{n}_high.001', [(.050, -.016), (.054, -.006), (.054, .010), (.040, .020), (.018, .024), (0, .024)], 48, (0, Y, s * .118), (0, 0, s), [gold], soft=4)
        join(f'fork{n}_low', [tube('q', arch(s), .020, 5, 1, cap=(False, False)), turn('q', [(.055, -.014), (.053, .014), (0, .026)], 10, (0, Y, s * .118), (0, 0, s))])
    turn('axle_high', [(.016, -.11), (.016, -.05), (.060, -.045), (.060, .045), (.016, .05), (.016, .11)], 48, (0, Y, 0), (0, 0, 1), [steel], soft=4)
    turn('axle_low', [(.061, -.046), (.061, .046)], 8, (0, Y, 0), (0, 0, 1))
    for n in ('forka', 'forkb', 'axle'):
        place(n, cage=.025)
    for s in S:
        n = 'a' if s > 0 else 'b'
        z = s * .050
        ring(f'rim{n}_high', (0, 0, z), .315, .017, [chrome], 200, 24)
        ring(f'rim{n}_high.001', (0, 0, z), .165, .009, [gold], 120, 16)
        spokes = [tube('s', [(math.sin(i * math.pi / 4) * q, math.cos(i * math.pi / 4) * q, z) for q in (.03, .17, .31)], .010, 20, 4, [steel]) for i in range(8)]
        join(f'rim{n}_high.002', spokes)
        low = [ring('q', (0, 0, z), .315, .018, n=32, m=4), ring('q', (0, 0, z), .165, .010, n=12, m=3)]
        low += [tube('q', [(math.sin(i * math.pi / 4) * q, math.cos(i * math.pi / 4) * q, z) for q in (.03, .31)], .011, 3, 1, cap=(False, False)) for i in range(8)]
        join(f'rim{n}_low', low)
        place(f'rim{n}', cage=.012, dense=.7)
    lamp = [mat('lamp%d' % i, c, 0, .16, glow=.45) for i, c in enumerate(('#ff1f78', '#16d8f2', '#ffc21a', '#a6ee2a'))]
    shape = [(.012, -.080), (.040, -.070), (.056, -.045), (.060, -.018), (.066, -.016), (.066, .016), (.060, .018), (.056, .045), (.040, .070), (.012, .080)]
    bulbs = []
    for i in range(8):
        at = (math.sin(i * math.pi / 4) * .322, math.cos(i * math.pi / 4) * .322, 0)
        bulbs.append(turn('b', shape, 48, at, (0, 0, 1), [lamp[i % 4], chrome], lambda u, v: int(4 / 9 < v < 5 / 9), soft=3))
    join('cabs_high', bulbs)
    join('cabs_low', [turn('q', [(0, -.083), (.050, -.064), (.068, 0), (.050, .064), (0, .083)], 10, (math.sin(i * math.pi / 4) * .322, math.cos(i * math.pi / 4) * .322, 0), (0, 0, 1)) for i in range(8)])
    place('cabs', cage=.02)
    # not the cloth: it is so thin that Blender turns it inside out
    outward('cord', 'die', 'star', 'heart', 'stick', 'duck', 'skull', 'fork', 'axle', 'rim', 'cabs')
    only = os.environ.get('ONLY')  # while trying: ONLY=duck,skull bakes just these
    for o in list(bpy.data.objects) if only else ():
        if o.name.split('_')[0] not in only.split(','):
            bpy.data.objects.remove(o)
