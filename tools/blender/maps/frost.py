# The things on and around Frost Pass. Made like fair.py (which has the helpers): every part stands on its own spot while it is baked, and is written as if it stood at 0. Front = z.
import math
import bpy
from fair import TAU, place, highs, wedge, long, round_, polar, ball, dome, frame
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix, step


def up(prof, sides, mats, soft=1, at=(0, 0, 0), pick=None):
    """a round thing that stands up"""
    return turn('t', prof, sides, at, (0, 1, 0), mats, pick, soft)


def lows(name, objs):
    for o in objs:
        o.data.materials.clear()
    return join(name + '_low', objs)


def shell(size, at, skip=''):
    """a box without the sides that nobody sees. skip: letters of l r (x), d u (y), b f (z)"""
    c = [(at[0] + x * size[0] / 2, at[1] + y * size[1] / 2, at[2] + z * size[2] / 2) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    f = {'l': (0, 1, 3, 2), 'r': (4, 6, 7, 5), 'd': (0, 4, 5, 1), 'u': (2, 3, 7, 6), 'b': (0, 2, 6, 4), 'f': (1, 5, 7, 3)}
    return mesh('l', c, [v for k, v in f.items() if k not in skip])


def noise(x, y, z, n=4):
    """soft bumps, about -1 to 1, in n sizes"""
    from mathutils import noise as q, Vector
    return sum(q.noise(Vector((x, y, z)) * 2 ** i) / 2 ** i for i in range(n))


def log(a, b, r, m, n=28, seed=0.):
    """a tree trunk with a rough skin, and a light cut at both ends. m: bark, cut"""
    from mathutils import Vector
    A, B = Vector(a), Vector(b)
    w = (B - A).normalized()
    s = w.cross(Vector((0, 1, 0)) if abs(w.y) < .9 else Vector((1, 0, 0))).normalized()
    t = w.cross(s)
    L = (B - A).length
    def f(u, v):
        q = u * TAU
        k = r * (1 + .035 * math.sin(q * 9 + 2.2 * math.sin(v * L * 1.3 + seed)) + .03 * noise(math.cos(q) * 2, math.sin(q) * 2, v * L * .5 + seed))
        return tuple(A + (B - A) * v + (s * math.cos(q) + t * math.sin(q)) * k)
    return join('log', [grid('g', f, n * 3, max(4, int(L * 7)), [m[0]])] + [turn('c', [(r * .97, 0), (r * .9, .03), (r * .55, .03), (r * .5, .018), (r * .45, .03), (0, .03)], n, e, d, [m[1]]) for e, d in ((A, -w), (B, w))])


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .34, team=1)
    snow, shade, ice = mat('snow', '#d6e9ff', 0, .62), mat('shade', '#bcd6f2', 0, .7), mat('ice', '#a6e4ff', 0, .08)
    bark, cut, wood, plank = mat('bark', '#7c4a2e', 0, .62), mat('cut', '#d99a5c', 0, .6), mat('wood', '#9a5f38', 0, .55), mat('plank', '#5e3524', 0, .6)
    rocks = [mat('rock' + str(i), c, 0, .6) for i, c in enumerate(('#62749c', '#52638a', '#7486ad', '#465678'))]
    needle, deep = mat('needle', '#ffffff', 0, .6, team=1), mat('deep', '#16504e', 0, .8)
    navy, dark, red, white = mat('navy', '#22315c', 0, .4), mat('dark', '#1a2036', 0, .5), mat('red', '#e0283c', 0, .28), mat('white', '#f4f8ff', 0, .25)
    chrome, steel, rope = mat('chrome', '#e8eef8', 1, .12), mat('steel', '#55648c', 1, .34), mat('rope', '#e2c48c', 0, .7)
    lamp, warm, carrot, green = mat('lamp', '#ffe2a0', 0, .3, glow=1), mat('warm', '#ffc060', 0, .4, glow=.9), mat('carrot', '#ff7f2a', 0, .5), mat('green', '#2c8a55', 0, .6)
    bulbs = [mat('bulb' + str(i), c, 0, .3, glow=1) for i, c in enumerate(('#ff4a4a', '#ffd23a', '#4ae08a', '#5ac8ff'))]

    def stones(wide, y0, y1, z, n, seed=0, d=.3):
        """a row of stones along x, looking along z"""
        w = wide / n
        return [box('b', (w * .95, (y1 - y0) * .96, d), ((i + .5) * w - wide / 2, (y0 + y1) / 2, z - d / 2 + .018 * ((i * 7 + seed) % 3)), [rocks[(i * 3 + seed) % 4]], .07, 4, tilt=(0, 0, .035 * ((i + seed) % 3 - 1))) for i in range(n)]

    # ---------- the post on the road: stone foot, a ring in ice blue, and a thick cap of snow
    parts = [up([(0, 0), (1.28, 0), (1.28, .22), (1.06, .30)], 64, [dark], 2)] + round_(14, lambda a, i: box('s', (.56, .27, .30), polar(a, 1.22, .15), [rocks[i * 3 % 4]], .07, 4, tilt=(0, a, 0)))
    parts += [up([(1.06, .28), (1.03, .9), (1.0, 1.5)], 96, [white], 3), up([(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, [paint]),
              up([(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, [chrome]), up([(1.03, 1.12), (1.055, 1.14), (1.05, 1.24), (1.02, 1.26)], 96, [red]),
              up([(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, [chrome], 3), up([(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.4, 2.05)], 96, [navy], 4),
              up([(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17)], 48, [chrome], 3), ball(.33, (0, 2.28, 0), [lamp], .9, 32)]
    parts += round_(16, lambda a, i: dome(.055, polar(a, 1.30, 1.58), polar(a, 1, 0), [lamp]), 0)
    parts.append(grid('snow', lambda u, v: (lambda e: polar(u * TAU, mix(.42, e, v), mix(2.10, 2.02 - (e - .62) * .46, v) + .10 * math.sin(math.pi * v) ** .6))(1.02 + .11 * math.sin(u * TAU * 4 + .6) + .05 * math.sin(u * TAU * 12)), 192, 10, [snow], flip=True))
    highs('post', parts)
    wedge('post', [(1.36, 0), (1.36, .25), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.10), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.10, 1.90), (.50, 2.18), (.36, 2.19), (.33, 2.32), (.20, 2.53), (.02, 2.59)], 4, 4)
    place('post', cage=.1)

    # ---------- the wall along the road: stones, a soft band in the color of the wall, a tree trunk, and snow on top. Half of it, 2 long. Left and right must fit on each other
    wave = lambda x, a, b: .5 * math.sin(math.pi * x + a) + .3 * math.sin(2 * math.pi * x + b) + .2 * math.sin(4 * math.pi * x + a * 2)
    def cap(u, v):
        x, a = 2 * u - 1, v * math.pi
        side = abs(math.cos(a)) ** .7 * (1 if a < math.pi / 2 else -1)
        drip = .10 * max(0, wave(x, .4, 2)) + .05
        return x, 1.17 + (.36 + .05 * wave(x, 1, .3)) * math.sin(a) ** .75 - drip * (1 - math.sin(a)) ** 2, (.55 + .045 * wave(x, 2, 1)) * side
    def skin(y, z, r):  # a trunk that repeats
        return grid('g', lambda u, v: (lambda q, x, k: (x, y + math.sin(q) * k, z + math.cos(q) * k))(u * TAU, 2 * v - 1, r * (1 + .04 * math.sin(u * TAU * 9 + .9 * math.sin(math.pi * (2 * v - 1))) + .02 * math.sin(math.pi * 2 * (2 * v - 1) + u * TAU * 3))), 84, 20, [bark])
    parts = [box('b', (2, 1.5, .8), (0, .45, 0), [dark], 0), grid('s', cap, 64, 40, [snow], ring=False)]
    for s in (1, -1):
        q = stones(2, -.32, .02, .57, 3, 1) + stones(2, .02, .40, .57, 4) if s > 0 else []
        parts += q + [skin(1.0, s * .36, .19), turn('p', [(.22 + .0 * i, -1 + i) for i in range(3)], 40, (0, .62, s * .32), (1, 0, 0), [paint], soft=8)]
        parts += [turn('r', [(.225, -.03), (.24, -.02), (.24, .02), (.225, .03)], 40, (x, .62, s * .32), (1, 0, 0), [chrome]) for x in (-.5, .5)]
    highs('wall', parts)
    long('wall', [(.58, -.3), (.58, .38), (.54, .48), (.55, 1.06), (.61, 1.17), (.56, 1.37), (.34, 1.52), (0, 1.54)], 2, 1)
    place('wall', hard=1, cage=.09)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [navy], .06)]
    for s in (1, -1):
        for i in range(4):
            x = (i - 2) * .5
            parts.append(mesh('c', [(x + a, y, s * .505) for a, y in ((.02, -.1), (.27, -.1), (.42, .28), (.17, .28))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, .34, s * .5), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    parts.append(grid('s', lambda u, v: (2 * u - 1, .38 + (.10 + .03 * wave(2 * u - 1, 1, 2)) * math.sin(v * math.pi) ** .7, (.33 + .06 * wave(2 * u - 1, 0, 1)) * math.cos(v * math.pi)), 64, 24, [snow], ring=False))
    highs('kerb', parts)
    long('kerb', [(.51, -.3), (.51, .36), (.42, .43), (0, .48)], 2)
    place('kerb', hard=1, cage=.07)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [dark], .04), dome(.14, (0, 2.34, 0), (0, 1, 0), [snow], .9)]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- a trunk with a hat of snow on every corner of the wall, and the tall pole where a red wall starts
    def hat(r, y, h, n=4):
        return grid('s', lambda u, v: polar(u * TAU, (r + .03 * math.sin(u * TAU * n)) * math.cos(v * math.pi / 2) ** .6, y + h * math.sin(v * math.pi / 2) - (.05 + .05 * math.sin(u * TAU * n + 1)) * (1 - v) ** 3), 96, 16, [snow])
    parts = [grid('g', lambda u, v: polar(u * TAU, .57 * (1 + .03 * math.sin(u * TAU * 16 + 1.5 * math.sin(v * 5))), mix(.3, 1.45, v)), 192, 24, [bark]), hat(.66, 1.42, .34)]
    parts += round_(8, lambda a, i: box('s', (.50, .34, .3), polar(a, .54, .20), [rocks[i % 4]], .07, 4, tilt=(0, a, 0))) + round_(8, lambda a, i: box('s', (.50, .34, .3), polar(a, .54, -.15), [rocks[(i + 2) % 4]], .07, 4, tilt=(0, a, 0)), 0)
    highs('pillar', parts + [up([(.585 + .045 * math.cos(i / 10 * TAU), y + .045 * math.sin(i / 10 * TAU)) for i in range(11)], 64, [rope]) for y in (.86, .95, 1.04)])
    wedge('pillar', [(.70, -.3), (.69, .34), (.60, .42), (.61, 1.32), (.69, 1.42), (.54, 1.68), (.02, 1.77)], 2, 4)
    place('pillar', cage=.09)
    parts = [up([(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, [chrome], 3), up([(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, [chrome], 3), up([(.53, 2.4), (.72, 2.44)], 64, [navy])]
    parts += [up([(.53, .42 + i * .336), (.585, .46 + i * .336), (.585, .72 + i * .336), (.53, .756 + i * .336)], 64, [white if i % 2 else red], 2) for i in range(6)]
    parts.append(grid('s', lambda u, v: polar(u * TAU, mix(.40, .74 + .03 * math.sin(u * TAU * 4), v), 2.74 + .14 * math.sin(math.pi * min(1, v * 1.02)) ** .6 + .08 * (1 - v)), 96, 12, [snow], flip=True))
    highs('end', parts + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.74), (.42, 2.90), (.38, 3.02)], 3, 4)
    place('end', cage=.08)

    # ---------- a pine: one of 5 pieces. 7 high, 2.5 wide to each side. Three skirts of branches, each with snow on it
    skirts = [(1.0, 2.45, 3.1), (2.75, 1.95, 2.7), (4.35, 1.4, 2.5)]  # where the tips hang, how wide, how high it goes up from there
    parts = [log((0, -.6, 0), (0, 1.6, 0), .34, (bark, cut)), up([(1.5, 1.35), (.9, 2.9), (1.15, 3.0), (.6, 4.5), (.8, 4.6), (.1, 6.8)], 40, [deep], 2), up([(0, 1.5), (1.5, 1.35)], 40, [deep])]
    for k, (y, r, h) in enumerate(skirts):
        for row in range(3):  # a skirt is three rows of branches, the lowest is the widest
            n, R, Y = (20, 15, 10)[row], r * (1 - .27 * row), y + h * .25 * row
            for i in range(n):
                a = (i + .5 * (row % 2)) / n * TAU
                R2 = R * (.90 + .12 * math.cos(a * 5) * (row == 0))  # five wide branches, like the light one has
                p = [polar(a, R2 * q, Y + h * .34 * (1 - q) ** 1.1 + .05 * math.sin(q * 9)) for q in (.15, .5, .8, 1)]
                parts.append(tube('b', p, lambda v, w=R2 / n * 3.0: w * (1 - .72 * v ** 3) + .02, 10, 4, [needle]))
                if (i + row + k) % 3 != 2:
                    c = .30 + .10 * ((i * 7 + row) % 3)
                    p = [polar(a, R2 * q, Y + h * .34 * (1 - q) ** 1.1 + .05 * math.sin(q * 9) + R2 / n * 2.0) for q in (c, .65, .95)]
                    parts.append(tube('s', p, lambda v, w=R2 / n * 2.7: w * math.sin(math.pi * mix(.16, .93, v)) ** .6, 10, 4, [snow]))
    highs('pine', parts + [turn('s', [(.34, 6.0), (.30, 6.2), (.14, 6.7), (0, 7.05)], 20, (0, 0, 0), (0, 1, 0), [snow], soft=3)])
    def tree(pieces, prof):
        def f(u, v):
            r, y, star = prof[round(v * (len(prof) - 1))]
            a = (u - .5) * TAU / pieces
            return polar(a, r * (1 + star * math.cos(a * 5)), y - star * .5 * math.cos(a * 5))
        return f
    near = [(.36, -.6, 0), (.36, 1.2, 0), (2.28, .93, .12), (1.05, 2.85, 0), (1.80, 2.62, .12), (.72, 4.4, 0), (1.28, 4.2, .12), (.01, 7.1, 0)]
    grid('pine_low', tree(5, near), 2, len(near) - 1, ring=False)
    place('pine', cage=.5, dense=.9)
    # the same pine with less corners, for the wood far away: one of 3 pieces
    far = bpy.data.objects.new('pinefar_high', bpy.data.objects['pine_high'].data.copy())
    bpy.context.scene.collection.objects.link(far)
    far.data.transform(__import__('mathutils').Matrix.Translation((-bpy.data.objects['pine_low']['at'][0], 0, 0)))
    flat = [(2.2, .9, 0), (1.05, 2.9, 0), (1.72, 2.62, 0), (.72, 4.4, 0), (1.2, 4.2, 0), (.01, 7.1, 0)]
    grid('pinefar_low', tree(3, flat), 2, len(flat) - 1, ring=False)
    place('pinefar', cage=.55, dense=.45)

    # ---------- a rock with snow on it, about 1.3 wide to each side
    def stone(seed, grow=0):
        def f(u, v):
            a, b = u * TAU, (v - .5) * math.pi
            x, y, z = math.cos(b) * math.sin(a), math.sin(b), math.cos(b) * math.cos(a)
            k = 1.15 + .42 * noise(x * .9 + seed, y * .9, z * .9, 2) + .05 * noise(x * 4 + seed, y * 4, z * 4, 3) * (1 - grow)
            k *= 1 - .12 * step(.1, .9, abs(noise(x * 1.7 + seed, y * 1.7, z * 1.7, 1)))
            return x * k * 1.15, y * k * .78 + .25 + grow * .03, z * k
        return f
    for n, seed in (('rock', 3.1), ('rockb', 8.7)):
        f = stone(seed)
        def who(u, v, f=f, seed=seed):
            p = f(u, v)
            return 0 if p[1] > .62 + .22 * noise(p[0] * 1.5, seed, p[2] * 1.5, 3) else 1 + int(2.99 * min(1, max(0, .5 + .6 * noise(p[0], p[1] * 3, p[2] + seed, 2))))
        o = grid(n + '_high', f, 160, 80, [snow, *rocks[:3]], who)
        m = o.modifiers.new('d', 'SMOOTH')
        m.iterations = 2
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='d')
        grid(n + '_low', stone(seed, 1), 8, 0, vs=[.30, .46, .62, .80, .995])
        place(n, cage=.36, dense=.8)

    # ---------- the snow on the road, 2.4 wide to each side. Carts drive through it
    def heap():
        l = [turn('s', [(0, -.4), (2.2, -.4), (2.36, -.04), (2.0, .09), (1.3, .17), (.6, .21), (0, .22)], 48, (0, 0, 0), (0, 1, 0), soft=2)]
        for i in range(17):
            a, r, q = i * 2.39996, 2.3 * (.2 + .74 * math.sqrt(i / 17)), .30 + .18 * ((i * 7) % 5) / 4
            l.append(ball(q * 1.2, (math.sin(a) * r, .10 * (1 - r / 3), math.cos(a) * r), [], .62, 24))
        return l
    melt('snow', heap(), 170, snow, .03, 5, cut=lambda x, y, z: y < -.03, cage=.14)
    o = bpy.data.objects['snow_low']
    o['up'] = (0, 0, 1)
    import bmesh
    b = bmesh.new()  # the cut can leave edges without a face
    b.from_mesh(o.data)
    bmesh.ops.delete(b, geom=[e for e in b.edges if not e.link_faces], context='EDGES')
    b.to_mesh(o.data)
    place('snow', dense=.8)

    # ---------- a snowman with a hat and a scarf. Looks along z, its foot is at 0
    parts = [up([(.55 * 1, 0), (.86, .18), (.95, .52), (.84, .92), (.52, 1.22)], 64, [snow], 1), ball(.95, (0, .62, 0), [snow], .92, 48), ball(.66, (0, 1.62, 0), [snow], .95, 48), ball(.47, (0, 2.38, 0), [snow], 1, 48)]
    parts += [up([(.44 + .11 * math.cos(i / 12 * TAU), 2.03 + .10 * math.sin(i / 12 * TAU)) for i in range(13)], 48, [paint]), box('s', (.22, .74, .10), (.24, 1.70, .60), [paint], .04, 3, tilt=(-.12, 0, .10))] + [box('s', (.235, .05, .11), (.24 + (.0 if y > 1.6 else .02), y, .605 + (1.7 - y) * .1), [white], .015, 2, tilt=(-.12, 0, .10)) for y in (1.42, 1.52)]
    parts += [up([(0, 2.66), (.66, 2.66), (.68, 2.69), (.66, 2.73), (.43, 2.74)], 48, [dark], 2), up([(.42, 2.72), (.40, 3.18), (.43, 3.24), (.36, 3.26), (0, 3.26)], 48, [dark], 2), up([(.425, 2.75), (.435, 2.76), (.43, 2.88), (.42, 2.89)], 48, [red]), dome(.38, (0, 3.25, 0), (0, 1, 0), [snow], .28, 32)]
    parts += [turn('n', [(.095, 0), (.08, .12), (.045, .34), (0, .48)], 20, (0, 2.36, .42), (0, -.06, 1), [carrot], soft=3)] + [ball(.062, (s * .17, 2.50, .41), [dark]) for s in (1, -1)] + [ball(.035, (math.sin(a) * .26, 2.34 - math.cos(a) * .17 + .02, .405 - .02 * abs(a)), [dark]) for a in (-.95, -.5, 0, .5, .95)] + [ball(.07, (0, y, z), [dark]) for y, z in ((1.68, .655), (1.44, .64), (.95, .90), (.62, .945))]
    parts += [tube('a', [(s * .5, 1.72, 0), (s * .95, 1.98, .05), (s * 1.34, 2.32, .08)], .05, 12, 5, [bark]) for s in (1, -1)] + [tube('a', [(s * 1.12, 2.13, .06), (s * 1.34, 2.10, .12)], .035, 10, 4, [bark]) for s in (1, -1)]
    highs('snowman', parts)
    lows('snowman', [up([(.72, 0), (.96, .52), (.80, 1.06), (.68, 1.62), (.54, 1.98), (.50, 2.38), (.47, 2.62), (.69, 2.69), (.44, 2.76), (.43, 3.24), (.02, 3.37)], 10, []), turn('l', [(.10, 0), (.01, .49)], 5, (0, 2.36, .42), (0, -.06, 1))] + [tube('l', [(s * .5, 1.72, 0), (s * 1.34, 2.32, .08)], .06, 3, 1, [], (False, True)) for s in (1, -1)])
    place('snowman', cage=.12, dense=1.2)

    # ---------- a lantern on a pole beside the road. The game puts the light in it: a round glass, .2 wide to each side, from 3.5 to 4.1
    def bars(r, n, m=()):
        return [tube('b', [(math.sin(a) * .27, 3.46, math.cos(a) * .27), (math.sin(a) * .31, 4.10, math.cos(a) * .31)], r, n, 1, m, (False, False)) for a in [(i + .5) * TAU / 4 for i in range(4)]]
    parts = [up([(.34, 0), (.36, .08), (.34, .22), (.20, .34), (.13, .50)], 40, [steel], 3), up([(.105, .4), (.09, 3.2)], 32, [steel], 4), up([(.10, .96), (.15, 1.0), (.15, 1.08), (.10, 1.12)], 32, [chrome], 2), up([(.10, 3.0), (.16, 3.10), (.12, 3.22), (.34, 3.38), (.36, 3.44), (.33, 3.48), (0, 3.49)], 40, [steel], 3)]
    parts += bars(.028, 12, [steel]) + [up([(0, 4.07), (.40, 4.06), (.44, 4.10), (.40, 4.16), (.16, 4.40), (.0, 4.42)], 40, [steel], 3), up([(.43, 4.125), (.455, 4.16), (.43, 4.24), (.30, 4.38), (.15, 4.50), (0, 4.54)], 40, [snow], 3)]
    highs('lamp', parts)
    lows('lamp', [up([(.37, 0), (.33, .24), (.11, .52), (.10, 3.1), (.36, 3.42), (.34, 3.49), (.0, 3.50)], 6, []), up([(.0, 4.06), (.45, 4.08), (.45, 4.20), (.17, 4.50), (.01, 4.55)], 6, [])] + bars(.035, 3))
    place('lamp', cage=.07)

    # ---------- a log hut: 8 wide, 6.4 deep, looks along z. Warm windows, colored lights, snow on the roof
    R = .29
    parts = [box('b', (7.6, 4.6, 6.0), (0, 2.3, 0), [plank], 0), mesh('g', [(s * 3.8, y, z) for s in (1, -1) for y, z in ((4.5, -3.1), (4.5, 3.1), (7.4, 0))], [(0, 2, 1), (3, 4, 5)], [plank], smooth=False)]
    for i in range(8):
        y = .55 + i * .56
        parts += [log((-4.15, y, s * 3.0), (4.15, y, s * 3.0), R, (wood if i % 2 else bark, cut), 20, i * 3.3 + s) for s in (1, -1)] + [log((s * 3.8, y + .28, -3.3), (s * 3.8, y + .28, 3.3), R, (bark if i % 2 else wood, cut), 20, i * 1.7 + s) for s in (1, -1)]
    parts += [log((s * 3.8, 5.3 + i * .55, -(2.45 - i * .62)), (s * 3.8, 5.3 + i * .55, 2.45 - i * .62), R, (wood if i % 2 else bark, cut), 20, i + s) for s in (1, -1) for i in range(4)]
    parts += stones(8.3, -.1, .36, 3.34, 10) + [box('b', (.3, .5, 6.6), (s * 4.02, .1, 0), [rocks[1]], .06) for s in (1, -1)]
    for x in (-2.35, 2.35):  # windows
        parts += [box('w', (1.55, 1.55, .1), (x, 2.6, 3.26), [warm], 0)] + frame(1.85, 1.85, (x, 2.6, 3.34), white, .17, .18) + [box('m', (.09, 1.6, .1), (x, 2.6, 3.34), [white], .02), box('m', (1.6, .09, .1), (x, 2.6, 3.34), [white], .02)]
        parts += [box('p', (.62, 1.85, .12), (x + s * 1.28, 2.6, 3.34), [paint], .03) for s in (1, -1)] + [box('p', (.46, .09, .04), (x + s * 1.28, y, 3.41), [white], .015, 2) for s in (1, -1) for y in (2.0, 2.6, 3.2)]
        parts += [box('p', (2.0, .2, .36), (x, 1.58, 3.40), [plank], .03), box('p', (1.96, .24, .36), (x, 1.76, 3.42), [snow], .11, 5)]
    parts += [box('d', (1.55, 2.75, .14), (0, 1.5, 3.28), [paint], .03)] + [box('d', (.03, 2.7, .02), (x, 1.5, 3.36), [plank], 0) for x in (-.5, -.17, .17, .5)] + [box('d', (.2, 3.0, .22), (s * .86, 1.6, 3.34), [white], .04) for s in (1, -1)] + [box('d', (1.95, .22, .24), (0, 3.05, 3.34), [white], .04), ball(.08, (.55, 1.4, 3.42), [chrome])]
    parts += [turn('k', [(.33 + .09 * math.cos(i / 10 * TAU), .09 * math.sin(i / 10 * TAU)) for i in range(11)], 40, (0, 2.1, 3.42), (0, 0, 1), [green])] + [ball(.05, (math.sin(i * .9) * .34, 2.1 + math.cos(i * .9) * .34, 3.51), [red]) for i in range(7)] + [box('s', (1.9, .3, .5), (0, .1, 3.45), [rocks[2]], .06)]
    def roof(x, k, lift=0):  # k: from the front edge (-1) over the top (0) to the back edge (1)
        e = abs(k)
        return x, 7.95 - 3.25 * e ** 1.12 + .03 * math.sin(x * 1.1 + k) * (1 - e) + lift, 4.25 * -k
    def sheet(u, v):  # round: top side, and back under it
        x = (u - .5) * 9.6
        pinch = 1 - .02 * abs(2 * u - 1) ** 8
        k = mix(-1.02, 1.02, v) 
        p = roof(x, k)
        edge = max(0, (abs(k) - .88) / .14)
        return x, p[1] * pinch + .05 * noise(x * .8, k * 3, 1, 2) - .18 * edge ** 2, p[2]
    parts += [grid('r', sheet, 120, 90, [snow], ring=False)]
    parts += [grid('r', lambda u, v: (lambda p: (p[0] * .985, p[1] - .62, p[2] * .97))(roof((u - .5) * 9.6, mix(-1, 1, v))), 40, 40, [plank], ring=False, flip=True)]
    for s in (1, -1):  # the end of the snow and of the boards under it
        parts.append(grid('r', lambda u, v, s=s: (lambda a, b: (s * 4.8 + s * .10 * math.sin(v * math.pi), mix(b[1] - .30, a[1], v), a[2]))(sheet(1 if s > 0 else 0, u), roof(s * 4.8, mix(-1.02, 1.02, u))), 90, 8, [snow], ring=False, flip=s < 0))
        parts.append(grid('r', lambda u, v, s=s: (s * 4.72, roof(0, mix(-1, 1, u))[1] - mix(.66, .28, v), roof(0, mix(-1, 1, u))[2]), 60, 2, [cut], ring=False, flip=s < 0))
        y, z = roof(0, 1)[1], s * 4.25
        parts.append(box('e', (9.6, .36, .16), (0, y - .62, z), [plank], .03))
    parts += [ball(.11, ((i - 7.5) * .6, roof(0, 1)[1] - .60 - .05 * (i % 2), 4.35), [bulbs[i % 4]]) for i in range(16)]
    for i in range(7):  # chimney
        parts += [box('c', (.52, .40, 1.06), (2.5 + s * .27, 6.3 + i * .42, -1.2), [rocks[(i + (s > 0)) % 4]], .05, 3) for s in (1, -1)]
    parts += [box('c', (1.3, .2, 1.3), (2.5, 9.15, -1.2), [rocks[3]], .05), box('c', (1.32, .30, 1.32), (2.5, 9.36, -1.2), [snow], .14, 5)]
    parts.append(ball(1.05, (2.5, roof(2.5, .28)[1] - .05, -1.2), [snow], .46, 32))
    highs('hut', parts)
    # from the front edge over the top to the back edge: the snow as one bent sheet, and its thick rim
    ks = [-1.02, -.9, -.5, 0, .5, .9, 1.02]
    top = grid('l', lambda u, v: (lambda p: (p[0], p[1] + .04, p[2]))(sheet(u, v)), 2, 0, ring=False, vs=[(k + 1.02) / 2.04 for k in ks])
    rim = [grid('l', lambda u, v, s=s: (s * 4.86, *(lambda p: (p[1] - (.70 if v < .5 else 0) + (.04 if v > .5 else 0) + (.15 * (abs(ks[round(u * 6)]) > 1) if v < .5 else 0), p[2]))(sheet(1 if s > 0 else 0, (ks[round(u * 6)] + 1.02) / 2.04))), 6, 1, ring=False, flip=s < 0) for s in (1, -1)]
    y = sheet(.5, 0)[1]
    eave = [mesh('l', [(-4.86, y - .55, s * 4.36), (4.86, y - .55, s * 4.36), (4.86, y + .06, s * 4.36), (-4.86, y + .06, s * 4.36)], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)]) for s in (1, -1)]
    gable = [mesh('l', [(s * 4.12, 4.9, -3.2), (s * 4.12, 4.9, 3.2), (s * 4.12, 7.4, 0)], [(0, 2, 1) if s > 0 else (0, 1, 2)]) for s in (1, -1)]
    under = lambda x0, x1, k0, k1, n: grid('l', lambda u, v: (lambda p: (p[0], p[1] - .66, p[2]))(roof(mix(x0, x1, v), mix(k0, k1, u))), n, 1, ring=False)  # the boards below the edge of the roof
    soffit = [under(4.0, 4.86, 0, k, 2) for k in (1, -1)] + [under(-4.86, -4.0, 0, k, 2) for k in (1, -1)] + [under(-4.86, 4.86, .76 * k, 1.02 * k, 1) for k in (1, -1)]
    for o in soffit:
        if o.data.polygons[0].normal.z > 0:
            o.data.flip_normals()
    lows('hut', [*soffit, shell((8.24, 5.0, 6.72), (0, 2.4, 0), 'ud'), top, *rim, *eave, *gable, shell((1.34, 3.3, 1.34), (2.5, 7.88, -1.2), 'd')])
    place('hut', hard=1, cage=.28, dense=.5)

    # ---------- a mountain, 3 wide to each side and 5 high. The game makes it ten times as big
    def peak(u, v):
        a, r = u * TAU, 1 - v
        x, z = math.sin(a), math.cos(a)
        ridge = 1 + .16 * math.sin(a * 5 + 1) + .09 * math.sin(a * 3 + v * 2.5)
        k = r * 3 * mix(1, ridge, min(1, 4 * v * r + .3))
        n = noise(x * r * 2.2, v * 3, z * r * 2.2, 5)
        return x * k * (1 + .10 * n), 5 * (v ** 1.12) + .22 * n * min(1, r * 3), z * k * (1 + .10 * n)
    def face(u, v):
        p = peak(u, v)
        line = p[1] - 2.5 + .55 * math.sin(u * TAU * 5 + 2.6) + .9 * noise(p[0] * 1.3, p[1] * .7, p[2] * 1.3, 4)
        return 0 if line > 0 else 1 if line > -.10 else 2 + int(2.99 * min(1, max(0, .5 + .7 * noise(p[0] * .7, p[1] * 2.6, p[2] * .7, 3))))
    grid('mount_high', lambda u, v: peak(u, v * .997), 480, 220, [snow, shade, *rocks[:2], rocks[3]], face)
    grid('mount_low', lambda u, v: peak(u, v * .997), 15, 0, vs=[0, .25, .5, .75, 1])
    place('mount', cage=.35, dense=1.3)
