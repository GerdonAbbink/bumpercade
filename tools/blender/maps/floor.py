# A profile for turn() goes from the back to the front on the outside, else its faces look inward.
# The things that lie, stand and roll on the floor of every map: power-up signs, coin, crown, flag and the big ball. Same rules as fair.py.
# A sign is a rim and a face with a raised picture; the game puts the two together and gives each its own color (kit() in cart-power-look.js). It always looks at the camera, so it has no back.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from fair import place, highs, round_, polar, ball, dome, TAU
from kit import mat, mesh, grid, tube, turn, box, mix, step

P24 = lambda l: [((x - 12) * .0425, (12 - y) * .0425) for x, y in l]  # the pictures are drawn on a field of 24 x 24, like ICON in cart-power-look.js
arc = lambda x, y, r, a=0, b=360, n=40, s=1: [(x + r * math.cos(math.radians(a + (b - a) * i / n)), y + r * s * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + (abs(b - a) < 360))]


def puff(lines, m, z=.03, deep=.025, soft=.045, center=True):
    """a raised picture with round edges. lines: outlines on the 24 x 24 field, an outline in another one is a hole"""
    c = bpy.data.curves.new('p', 'CURVE')
    c.dimensions, c.fill_mode, c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = '2D', 'BOTH', deep, soft, 4, -soft * .8
    for l in lines:
        s = c.splines.new('POLY')
        l = P24(l) if center else l
        s.points.add(len(l) - 1)
        for p, (x, y) in zip(s.points, l):
            p.co = (x, y, 0, 1)
        s.use_cyclic_u = True
    return solid(bpy.data.objects.new('p', c), m, 0, 0, z)


def solid(o, m, x, y, z):
    """a curve or a text that lies in x and y becomes a mesh that looks along z"""
    from mathutils import Matrix
    if o.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.object
    o.data.transform(Matrix.Translation((x, -z, y)) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    o.data.materials.clear()
    o.data.materials.append(m)
    return o


def letter(t, size, m, x, y, z, deep=.03, fat=.02):
    c = bpy.data.curves.new('t', 'FONT')
    c.body, c.size, c.extrude, c.bevel_depth, c.bevel_resolution, c.offset, c.align_x, c.align_y = t, size, deep, .014, 3, fat, 'CENTER', 'CENTER'
    return solid(bpy.data.objects.new('t', c), m, x, y, z)


def build(bpy_):
    tint = mat('tint', '#ffffff', 0, .22, team=1, glow=.32)  # the picture, in the color of the power-up
    line = mat('line', '#ffffff', 0, .2, team=1, glow=.8)
    steel = mat('steel', '#ffffff', 1, .2, team=1)  # silver or gold
    face, deep, ink = mat('face', '#1d1a3c', 0, .28), mat('deep', '#0d0b1e', 0, .5), mat('ink', '#12102a', 0, .35)
    white, gold, dull = mat('white', '#fff6e6', 0, .25, glow=.35), mat('gold', '#ffc038', 1, .2), mat('dull', '#d98a14', 1, .42)
    red, cream, pearl = mat('red', '#c4123f', 0, .55), mat('cream', '#fff0d2', 0, .35), mat('pearl', '#fff6e0', .15, .12)
    Z = (0, 0, 1)

    # ---------- rim of a sign: a polished ring with studs. rimq: the one of the race, with all colors in it
    def rim(name, extra):
        parts = [turn('r', [(.66, -.06), (.655, .07), (.67, .105), (.70, .12), (.73, .115), (.75, .10)][::-1], 128, (0, 0, 0), Z, [steel], soft=3),
                 turn('r', [(.79 + .062 * math.cos(i / 24 * TAU), .062 * math.sin(i / 24 * TAU) + .05) for i in range(25)], 128, (0, 0, 0), Z, [steel]),
                 turn('r', [(.73, .09), (.80, .05), (.84, -.10)][::-1], 96, (0, 0, 0), Z, [deep])]
        highs(name, parts + extra)
        turn(name + '_low', [(.655, 0), (.665, .10), (.71, .125), (.80, .115), (.852, .05), (.835, -.08)][::-1], 32, (0, 0, 0), Z)
        place(name, cage=.06)
    rim('rim', round_(8, lambda a, i: dome(.034, (math.sin(a) * .703, math.cos(a) * .703, .112), Z, [steel], .8)))
    HUES = ['#22f0ff', '#d9ff00', '#6fa8ff', '#ff7a1a', '#b06bff', '#ff4a5e', '#ff5ad0']  # COL of all that can be in a box
    gems = []
    for i, c in enumerate(HUES):
        a, b = (i + .07) / 7 * 360, (i + .93) / 7 * 360
        gems.append(tube('g', [(x, y, .088) for x, y in arc(0, 0, .775, a, b, 10)], .055, 20, 4, [mat('hue%d' % i, c, 0, .2, glow=.8)]))
    rim('rimq', gems)

    # ---------- faces
    def sign(name, parts):
        highs(name, [turn('f', [(0, .03), (.50, .03), (.56, .025), (.575, .005), (.60, .005), (.72, .02)][::-1], 96, (0, 0, 0), Z, [face], soft=2),
                     turn('f', [(.60 + .020 * math.cos(i / 12 * TAU), .012 + .020 * math.sin(i / 12 * TAU)) for i in range(13)], 128, (0, 0, 0), Z, [line])] + parts)
        turn(name + '_low', [(.69, .015), (.36, .045), (.001, .05)], 20, (0, 0, 0), Z)
        place(name, cage=.18)
    chev = lambda x: [(x, 4.5), (x + 4.2, 4.5), (x + 10.2, 12), (x + 4.2, 19.5), (x, 19.5), (x + 6, 12)]
    sign('boost', [puff([chev(2.2)], tint), puff([chev(9.6)], tint)])
    sign('charge', [puff([[(14.2, 1.6), (4.6, 13.4), (10.6, 13.4), (8.8, 22.4), (19.4, 9.8), (13, 9.8)]], tint)])
    crest = lambda k: [(12 + (x - 12) * k, 11.8 + (y - 11.8) * k) for x, y in [(12, 2), (14.6, 3.6), (17.6, 4.7), (20.4, 5)] + [(12 + 8.4 * math.cos(t) ** .8, 11.5 + 10.8 * math.sin(t)) for t in [i / 20 * math.pi / 2 for i in range(20)]] + [(12, 22.4)] + [(12 - 8.4 * math.cos(t) ** .8, 11.5 + 10.8 * math.sin(t)) for t in [i / 20 * math.pi / 2 for i in range(19, -1, -1)]] + [(3.6, 5), (6.4, 4.7), (9.4, 3.6)]]
    sign('shield', [puff([crest(1), crest(.74)], tint), puff([crest(.56)], tint, deep=.045)])
    sign('heavy', [puff([[(7.4, 8.6), (16.6, 8.6), (20.6, 21.4), (3.4, 21.4)]], tint), puff([arc(12, 6, 3.9), arc(12, 6, 1.7)], tint, deep=.02), puff([[(8, 16.4), (16, 16.4), (16.6, 18.6), (7.4, 18.6)]], ink, z=.10, deep=.012, soft=.012)])
    drop = lambda k: [(12 + (x - 12) * k, 14.5 + (y - 14.5) * k) for x, y in [(12, 1.8), (13.4, 4.4), (15.6, 7.6)] + arc(12, 14.8, 6.9, -30, 210, 40) + [(8.4, 7.6), (10.6, 4.4)]]
    sign('oil', [puff([drop(1)], tint, soft=.05, deep=.02), puff([arc(12, 14.8, 4.9, 60, 150, 12) + arc(12, 14.8, 3.5, 150, 60, 12)], white, z=.10, deep=.012, soft=.012)])
    sign('shock', [puff([arc(12, 12, 10.6, n=64), arc(12, 12, 8.8, n=64)], tint, deep=.015), puff([arc(12, 12, 7, n=64), arc(12, 12, 4.9, n=64)], tint), ball(.125, (0, 0, .05), [tint], .9, 32)])
    star = lambda r, q, n=5: [(12 + math.sin(i * math.pi / n) * (q if i % 2 else r), 12.4 - math.cos(i * math.pi / n) * (q if i % 2 else r)) for i in range(2 * n)]
    sign('golden', [puff([star(11, 5)], tint, soft=.035), puff([star(5.6, 2.6)], white, z=.10, deep=.012, soft=.012)])
    fist = [(8.6, 15.4), (7.6, 12.6), (7, 9.4)] + arc(11.6, 7.4, 4.7, 180, 270, 12) + arc(15, 7.9, 5.2, 270, 360, 12) + [(20, 10.6), (18.6, 13.4), (17.4, 15.4)]
    thumb = lambda k: [(7.2 + math.cos(t) * 2.5 * k * .83 - math.sin(t) * 3.9 * k * .56, 11 + math.cos(t) * 2.5 * k * .56 + math.sin(t) * 3.9 * k * .83) for t in [i / 32 * TAU for i in range(32)]]
    sign('glove', [puff([[(13 + (x - 13) * .9, y) for x, y in fist]], tint, soft=.07, deep=.03), puff([thumb(1.25)], ink, z=.10, soft=.02, deep=.03), puff([thumb(1)], tint, z=.11, soft=.06, deep=.02), puff([[(8, 17), (18, 17), (18.5, 21.8), (7.5, 21.8)]], white, soft=.04)])
    sign('turbo', [puff([[(12, 1.4), (14.6, 4), (16.3, 7.4), (16.8, 11), (16.2, 15.6), (7.8, 15.6), (7.2, 11), (7.7, 7.4), (9.4, 4)]], tint, soft=.05), puff([[(6.6, 10.6), (6.9, 16.4), (2.6, 18)]], tint), puff([[(17.4, 10.6), (17.1, 16.4), (21.4, 18)]], tint), puff([arc(12, 8.6, 2.2)], white, z=.10, deep=.012, soft=.012), puff([[(9.4, 17), (14.6, 17), (13.4, 19.6), (12, 22.8), (10.6, 19.6)]], white)])
    sign('roller', [puff([[(3.4, 3.6), (17.6, 3.6), (17.6, 10.4), (3.4, 10.4)]], tint, soft=.055), tube('h', [(*p, .05) for p in P24([(17.8, 7), (21, 7.2), (20.8, 12.4), (12, 12.8), (12, 15.4)])], .026, 16, 6, [white]), puff([[(10.2, 15), (13.8, 15), (14, 22.4), (10, 22.4)]], white, soft=.035)])
    TALL = [4.6, 2.2, 3.9, 1.6, 4.2, 2.6, 3.4, 1.8, 3]  # a splat with nine arms, no two the same, and loose drops
    blot = [(12 + math.sin(t) * q, 12 - math.cos(t) * q) for i in range(180) for t in [i / 180 * TAU] for q in [5.4 + TALL[round(i / 20) % 9] * max(0, math.cos(t * 9)) ** 1.5]]
    sign('splash', [puff([blot], tint, soft=.055), ball(.04, (.36, .24, .05), [tint], .8), ball(.05, (-.20, .40, .05), [tint], .8), ball(.045, (-.34, -.28, .05), [tint], .8), puff([arc(12, 12, 4, 190, 265, 12) + arc(12, 12, 2.9, 265, 190, 12)], ink, z=.10, deep=.01, soft=.01)])
    sign('ask', [tube('q', [(*p, .06) for p in P24([(7.3, 8.4), (8, 5.4), (11, 3.5), (14.6, 4.1), (16.6, 7), (15.6, 10.2), (12.9, 12.2), (12.1, 15.6)])], .078, 24, 10, [white]), ball(.088, (*P24([(12.1, 20.1)])[0], .05), [white], .9, 32)]
         + [dome(.075, (*P24([p])[0], .06), (x, y, 0), [white]) for p, x, y in (((7.3, 8.4), -.3, -1), ((12.1, 15.6), 0, -1))])

    # ---------- coin: both sides the same. A bright letter and edge on a darker field
    shiny, field = mat('shiny', '#ffcf4a', 1, .24, glow=.3), mat('field', '#c96f0c', .7, .45, glow=.15)
    parts = [turn('c', [(0, s * .045), (.44, s * .045), (.47, s * .05), (.49, s * .085), (.55, s * .09), (.60, s * .075), (.62, s * .04), (.62, 0)][::-s], 96, (0, 0, 0), Z, [shiny, field], lambda u, v, s=s: int(v > 5 / 7 if s > 0 else v < 2 / 7), soft=2) for s in (1, -1)]
    parts += round_(40, lambda a, i: box('k', (.03, .03, .13), (math.sin(a) * .615, math.cos(a) * .615, 0), [dull], .008, 2, tilt=(0, 0, -a)))
    for s in (1, -1):
        parts += round_(20, lambda a, i: dome(.022, (math.sin(a) * .425, math.cos(a) * .425, s * .045), (0, 0, s), [shiny], .9, 10))
        b = letter('B', .78, shiny, 0, 0, .05, .03, .045)
        if s < 0:
            b.data.transform(__import__('mathutils').Matrix.Rotation(math.pi, 4, 'Z'))
        parts.append(b)
    highs('coin', parts)
    turn('coin_low', [(.001, .06), (.53, .088), (.624, .05), (.624, -.05), (.53, -.088), (.001, -.06)][::-1], 20, (0, 0, 0), Z)
    place('coin', cage=.06)

    # ---------- crown: a flared wall with six points, a rim with stones, a velvet cap and a pearl on each point
    royal = mat('royal', '#ffca48', 1, .22, glow=.2)
    wide = lambda y: .56 + max(0, y + .26) * .2
    tip = lambda a: abs((a / TAU * 6 + 6) % 1 - .5) * 2
    def wall(u, rows, v, thick):
        a = u * TAU
        side, h, out = rows[round(v * (len(rows) - 1))]
        y = h if h < .07 else mix(.06, .12 + .50 * tip(a) ** 1.5, (h - .06) / .94)
        r = wide(y) + out if side else wide(y) - thick
        return math.sin(a) * r, y, math.cos(a) * r
    rows = [(0, -.28, 0)] + [(1, -.26 + .075 * math.sin(i / 12 * math.pi - math.pi / 2), .075 * math.cos(i / 12 * math.pi - math.pi / 2)) for i in range(13)] + [(1, .01, 0)] + [(1, .055 + .04 * math.sin(i / 8 * math.pi - math.pi / 2), .04 * math.cos(i / 8 * math.pi - math.pi / 2)) for i in range(1, 8)] + [(1, h, 0) for h in (.12, .3, .5, .7, .85, .93)] + [(1, .98, -.012), (1, 1, -.03), (0, .98, -.01)] + [(0, h, 0) for h in (.8, .5, .2, 0)]
    gem = [mat('ruby', '#ff2a85', 0, .1, glow=.3), mat('ice', '#22f0ff', 0, .1, glow=.3), mat('lime', '#5dff2e', 0, .1, glow=.3)]
    parts = [grid('w', lambda u, v: wall(u, rows, v, .05), 240, len(rows) - 1, [royal])]
    at = lambda a, y, o=0: polar(a, wide(y) + o, y)
    for i in range(6):
        a, b = i / 6 * TAU, (i + .5) / 6 * TAU
        parts += [dome(.098, at(a, -.10), polar(a, 1, 0), [gem[i % 3]], .75, 8), turn('b', [(.105 + .018 * math.cos(q / 10 * TAU), .015 + .018 * math.sin(q / 10 * TAU)) for q in range(11)], 32, at(a, -.10), polar(a, 1, 0), [royal])]
        parts += [dome(.05, at(b, -.10), polar(b, 1, 0), [pearl], .9), dome(.045, at(a, .30), polar(a, 1, 0), [gem[(i + 1) % 3]], .9, 20)]
        for s in (1, -1):  # a line that follows the edge of each point
            parts.append(tube('l', [at(a + s * k * TAU / 12, mix(.11, .07 + .50 * (1 - k) ** 1.5, .86), .004) for k in (.04, .2, .4, .6, .8, 1)], .013, 10, 6, [royal]))
    highs('crown', parts)
    lows = [(0, -.25, 0), (1, -.325, .03), (1, -.26, .078), (1, -.185, .012), (1, .0, .012), (1, .055, .04), (1, .12, .01), (1, 1, 0), (0, 1, 0), (0, .0, 0)]
    grid('crown_low', lambda u, v: wall(u, lows, v, .05), 36, len(lows) - 1)
    place('crown', cage=.07)
    cap = lambda u, v, n=1: (lambda a, q: (lambda r: (math.sin(a) * r, -.18 + .42 * math.sin(q) ** .8 - n * .02 * abs(math.sin(a * 3)) ** .3 * 0, math.cos(a) * r))(.535 * math.cos(q) * (1 - n * .05 * (1 - abs(math.sin(a * 3)) ** .5) * math.sin(q * 2))))(u * TAU, v * math.pi / 2 * .995)
    highs('cap', [grid('c', cap, 144, 32, [red])] + [tube('g', [cap(i / 6, k / 8) for k in range(8)], .016, 10, 4, [royal]) for i in range(6)] + [ball(.10, (0, .30, 0), [royal], 1, 32), turn('b', [(.15, .21), (.14, .25), (.06, .26)], 32, (0, 0, 0), (0, 1, 0), [royal])])
    low = grid('k', lambda u, v: cap(u, v, 0), 18, 4)
    knob = turn('k', [(.13, .20), (.10, .27), (.095, .34), (.001, .405)], 10, (0, 0, 0), (0, 1, 0))
    from kit import join
    join('cap_low', [low, knob])
    place('cap', cage=.05)
    highs('pearls', round_(6, lambda a, i: ball(.095, polar(a, wide(.62) - .02, .66), [pearl], 1, 24), 0))
    join('pearls_low', round_(6, lambda a, i: turn('k', [(.098 * math.sin(k / 4 * math.pi) + .0005, -.098 * math.cos(k / 4 * math.pi)) for k in range(5)], 10, polar(a, wide(.62) - .02, .66), (0, 1, 0)), 0))
    place('pearls', dense=.5, cage=.03)

    # ---------- flag: the pole, and one side of the cloth (the game makes the other side and the wind)
    Y = (0, 1, 0)
    parts = [turn('p', [(.088, 0), (.068, 3.36)], 32, (0, 0, 0), Y, [cream], soft=8), turn('p', [(0, -.02), (.13, 0), (.135, .09), (.10, .15), (.085, .20)], 32, (0, 0, 0), Y, [gold], soft=2)]
    for y in (.42, 1.9, 2.24, 3.34):
        parts.append(turn('p', [(.07, -.06), (.103, -.045), (.108, 0), (.103, .045), (.07, .06)], 32, (0, y, 0), Y, [gold], soft=2))
    parts.append(tube('s', [(math.sin(t * .9) * .078, .5 + t * .1, math.cos(t * .9) * .078) for t in range(14)], .018, 10, 4, [red]))
    parts += [ball(.155, (0, 3.47, 0), [gold], 1, 32), ball(.05, (0, 3.65, 0), [gold], 1, 16)]
    highs('pole', parts)
    turn('pole_low', [(.001, -.02), (.137, .01), (.137, .09), (.088, .2), (.078, 1.9), (.07, 3.25), (.11, 3.34), (.10, 3.36), (.157, 3.44), (.157, 3.50), (.06, 3.62), (.001, 3.70)], 10, (0, 0, 0), Y)
    place('pole', cage=.05)
    tone = mat('cloth', '#ffffff', 0, .5, team=1, glow=.55)
    fold = lambda x, y: .012 * math.sin(x * 7 + y * 2.2) + .008 * math.sin(x * 15 - y * 5)
    sheet = lambda u, v: (lambda x, y: (x, y, fold(x, y)))(.03 + 1.72 * u, 2.27 + 1.06 * v)
    hem = lambda u, v: (min(u * 1.72, (1 - u) * 1.72, v * 1.06, (1 - v) * 1.06))
    parts = [grid('c', lambda u, v: (lambda p: (p[0], p[1], p[2] + .022 * step(.095, .075, hem(u, v)) * step(0, .012, hem(u, v) + .004)))(sheet(u, v)), 200, 130, [tone], ring=False)]
    parts += [box('s', (.05, .012, .012), (x, y, fold(x, y) + .024), [cream], .004, 2) for i in range(18) for x in [.11 + i * .0915] for y in (2.325, 3.275)] + [box('s', (.012, .05, .012), (x, y, fold(x, y) + .024), [cream], .004, 2) for i in range(10) for y in [2.39 + i * .091] for x in (.085, 1.695)]
    parts.append(puff([[(.89 + math.sin(i * math.pi / 5) * r, 2.79 + math.cos(i * math.pi / 5) * r) for i in range(10) for r in [.15 if i % 2 else .345]]], white, z=.02, deep=.012, soft=.018, center=False))
    highs('cloth', parts)
    grid('cloth_low', lambda u, v: (.03 + 1.72 * u, 2.27 + 1.06 * v, 0), 10, 2, ring=False)
    place('cloth', cage=.06)

    # ---------- the big ball: 12 dark and 20 white panels of leather with seams
    def round_ball(name, n):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n, radius=2.4)
        o = bpy.context.object
        o.name = name
        return o
    g = (1 + 5 ** .5) / 2
    V = np.array([(a * 1., b * g, 0) for a in (1, -1) for b in (1, -1)])
    V = np.concatenate([V, np.roll(V, 1, 1), np.roll(V, 2, 1)])
    V /= np.linalg.norm(V[0])
    D = V @ V.T
    H = np.array([V[i] + V[j] + V[k] for i in range(12) for j in range(i) for k in range(j) if min(D[i, j], D[j, k], D[i, k]) > .4])
    H /= np.linalg.norm(H, axis=1)[:, None]
    N = np.concatenate([V / 2.3274, H / 2.2673])
    o = round_ball('ball_high', 7)
    me = o.data
    p = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', p)
    p = p.reshape(-1, 3)
    q = p / np.linalg.norm(p, axis=1)[:, None]
    near = q @ N.T
    who = near.argmax(1)
    two = np.sort(near, 1)[:, -2:]
    gap = (two[:, 1] - two[:, 0]) * 2.4 / .31  # about how far the seam is
    s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
    high = -.05 * (1 - s(0, .09, gap)) + .018 * s(.02, .5, gap)
    dark = who < 12
    high += np.where(dark, -.014 * s(.20, .22, gap) * (1 - s(.27, .29, gap)), 0)
    p = q * (2.4 + high)[:, None]
    me.vertices.foreach_set('co', p.ravel())
    lin = lambda h: np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)])
    col = np.where(dark[:, None], lin('#20244e'), lin('#f6f2ea'))
    ringed, seam = (dark * s(.17, .22, gap) * (1 - s(.28, .33, gap)))[:, None], (1 - s(.025, .075, gap))[:, None]  # soft edges: a hard one follows the corners of the mesh and looks like a saw
    col = col + (lin('#ffc038') - col) * ringed
    col = col + (lin('#2c2848') - col) * seam
    a = me.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype('f').ravel())
    skin = mat('leather', '#ffffff', 0, .3)
    skin['paint'] = 1
    me.materials.append(skin)
    me.shade_smooth()
    round_ball('ball_low', 4)
    place('ball', dense=.42, cage=.12)
