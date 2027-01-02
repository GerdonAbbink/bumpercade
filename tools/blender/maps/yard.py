# The things on and around the Paint Yard. Same way of working as fair.py, and the same helpers.
# New here: goo(), thick paint that hangs over an edge and runs down. It is made flat, and can then be bent round a can.
import math, os, sys
import bmesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix
from fair import highs, wedge, long, round_, polar, ball, dome, TAU
from wash import place, side, rnd, soap
from kit import mat, mesh, grid, tube, turn, box, join, mix, many

Y = (0, 1, 0)


def bend(o, f):
    for v in o.data.vertices:
        x, y, z = f(v.co.x, v.co.z, -v.co.y)
        v.co = (x, -z, y)
    return o


def goo(parts, m, voxel=.03, soft=6, move=None):
    """closed shapes become one soft lump of paint. move(x, y, z): where each corner goes after that"""
    o = join('goo', parts)
    for kind, set in (('REMESH', dict(mode='VOXEL', voxel_size=voxel)), ('SMOOTH', dict(factor=.5, iterations=soft))):
        q = o.modifiers.new('m', kind)
        for k, v in set.items():
            setattr(q, k, v)
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='m')
    o.data.materials.clear()
    o.data.materials.append(m)
    o.data.shade_smooth()
    return bend(o, move) if move else o


def drop(x, top, low, r, z):
    """one run of paint down a wall, with a fat drop at its end"""
    return tube('d', [(x, mix(top, low, k), z) for k in (0, .25, .5, .75, 1)], lambda v: r * (1.25 - .55 * min(1, v * 2.2) + .42 * max(0, v - .6) / .4 if v < .97 else .62), 14, 5)


def runs(wide, n, top, longest, r, z, seed=0, loop=None):
    """many runs next to each other, over a width that repeats"""
    out = []
    for i in range(n):
        x, l = (i + .5 + .35 * (rnd(i + seed) - .5)) / n * wide - wide / 2, longest * (.22 + .78 * rnd(i * 3 + seed + 1) ** 1.4)
        out += [(x + k * wide, top, top - l, r * (.75 + .5 * rnd(i * 5 + seed + 2)), z) for k in (-1, 0, 1) if abs(x + k * wide) < wide * .72]
    return [drop(*o) for o in out]


def bars(nx, nz, x0, z0, x1, z1, y, mats, size=.17, high=.022):
    """tread plate that looks up: small raised bars, each turned the other way"""
    pts, faces = [], []
    for i in range(nx):
        for j in range(nz):
            x, z, a = mix(x0, x1, (i + .5) / nx), mix(z0, z1, (j + .5) / nz), (1 if (i + j) % 2 else -1) * TAU / 8
            n, c, s = len(pts), math.cos(a), math.sin(a)
            h = y(x, z) if callable(y) else y
            at = lambda u, v, k: (x + u * c - v * s, (y(x + u * c - v * s, z + u * s + v * c) if callable(y) else y) + k, z + u * s + v * c)
            pts += [at(-size, 0, 0), at(0, -size * .3, 0), at(size, 0, 0), at(0, size * .3, 0), at(-size * .5, 0, high), at(size * .5, 0, high)]
            faces += [(n, n + 4, n + 5, n + 1)[::-1], (n + 1, n + 5, n + 2)[::-1], (n + 2, n + 5, n + 4, n + 3)[::-1], (n + 3, n + 4, n)[::-1]]
    return mesh('b', pts, faces, mats)


def stripes(x0, x1, y0, y1, z, step, mats, lean=.5):
    """danger stripes that look along z. mats: two"""
    n = round((x1 - x0) / step)
    out = []
    for i in range(-1, n + 1):
        a, b = x0 + i * step, x0 + (i + .5) * step
        q = [(a, y0), (b, y0), (b + lean * step, y1), (a + lean * step, y1)]
        q = [(min(x1, max(x0, x)), y) for x, y in q]
        if q[1][0] - q[0][0] + q[2][0] - q[3][0] > .01:
            out.append(mesh('s', [(x, y, z + .004) for x, y in q], [(0, 1, 2, 3)], [mats[1]], smooth=False))
    return [mesh('s', [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], [(0, 1, 2, 3)], [mats[0]], smooth=False)] + out


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .14, team=1)  # wet
    coat = mat('coat', '#ffffff', 0, .36, team=1)  # dry
    brick = mat('brick', '#ffffff', 0, .75, team=1)
    brick2 = mat('brick2', '#dcd0cc', 0, .8, team=1)
    white, cream, tinm, chrome = mat('white', '#f6f8fc', 0, .26), mat('cream', '#fff3dc', 0, .35), mat('tin', '#cfd0cf', .55, .36), mat('chrome', '#e8ecf4', 1, .12)
    navy, blue, dark, yellow = mat('navy', '#2b3a5c', 0, .36), mat('blue', '#44598a', 0, .34), mat('dark', '#1b2338', 0, .5), mat('yellow', '#ffc81f', 0, .28)
    red, green, violet, orange = mat('red', '#ec3a3a', 0, .2), mat('green', '#3fbf68', 0, .16), mat('violet', '#8a5cf0', 0, .16), mat('orange', '#ff8a2a', 0, .16)
    slab, slab2, grout = mat('slab', '#bcc4d0', 0, .5), mat('slab2', '#a3adbd', 0, .55), mat('grout', '#8f8a8c', 0, .85)
    lamp, pane, glass = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('pane', '#ffe9b8', 0, .15, glow=.5), mat('glass', '#8fc4e6', .3, .08)
    wood, hair, hair2 = mat('wood', '#c98c50', 0, .42), mat('hair', '#e9c99a', 0, .7), mat('hair2', '#a8764a', 0, .75)

    def can(R, H, label, n=96):  # a tin without its paint: foot, body with ribs, rim. label: from, to
        a, b = label
        return [turn('c', [(R * 1.0, 0), (R * 1.035, .005 * H), (R * 1.04, .025 * H), (R * 1.03, .045 * H), (R, .055 * H)], n, (0, 0, 0), Y, [chrome], soft=2),
                turn('c', [(R, .05 * H), (R, a - .05 * H), (R * 1.018, a - .038 * H), (R * 1.018, a - .022 * H), (R, a - .01 * H), (R, b + .01 * H), (R * 1.018, b + .022 * H), (R * 1.018, b + .038 * H), (R, b + .05 * H), (R, .97 * H)], n, (0, 0, 0), Y, [tinm], soft=2),
                turn('c', [(R * .99, .955 * H), (R * 1.05, .965 * H), (R * 1.07, .98 * H), (R * 1.06, .996 * H), (R * 1.02, H), (R * .96, .995 * H), (R * .94, .97 * H), (R * .94, .9 * H)], n, (0, 0, 0), Y, [chrome], soft=3)]

    # ---------- bumper post: a tin in a fat rubber ring, full to the brim. A quarter
    parts = [turn('t', [(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, (0, 0, 0), Y, [chrome], soft=2), turn('t', [(1.05, .28), (1.03, .6), (1.03, 1.55)], 96, (0, 0, 0), Y, [white], soft=3),
             turn('t', [(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, (0, 0, 0), Y, [coat]), turn('t', [(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, (0, 0, 0), Y, [chrome]),
             turn('t', [(1.02, 1.56), (1.20, 1.60), (1.25, 1.66), (1.25, 1.74), (1.19, 1.79), (1.10, 1.79)], 96, (0, 0, 0), Y, [chrome], soft=3)]
    parts += round_(8, lambda a, i: dome(.05, polar(a, 1.335, .12), polar(a, 1, 0), [dark]))
    L = 1.25 * TAU
    parts.append(goo([box('b', (L * 1.3, .16, .26), (0, 1.79, 1.13), (), .07, 3)] + [d for k in range(-3, 4) for d in [drop(k * L / 4 + x, 1.80, 1.80 - l, r, 1.25) for x, l, r in ((-.72, .50, .10), (-.30, .88, .13), (.16, .36, .09), (.55, .70, .12))] if abs(k * L / 4) < L * .62], paint, .022, 5, lambda x, y, z: polar(x / 1.25, z - (.17 * max(0, min(1, (1.62 - y) / .14))), y)))
    def heap(u, v):  # a swirl of paint
        a, r = u * TAU, 1.16 * (1 - v)
        y = 1.80 + .62 * (1 - (r / 1.16) ** 1.7) + .05 * math.sin(a * 4 + v * 9) * math.sin(math.pi * min(1, v * 1.15))
        return polar(a, r, y)
    parts.append(grid('h', heap, 144, 40, [paint]))
    highs('post', parts + [ball(.10, (0, 2.44, 0), [paint])])
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.11, 1.09), (1.12, 1.54), (1.29, 1.62), (1.27, 1.80), (1.0, 1.97), (.55, 2.29), (.25, 2.40), (.02, 2.48)], 4, 4)
    place('post', 3, cage=.10)

    # ---------- wall: half of it, 2 long. White enamel in a steel frame, with paint that runs over the top
    parts = [box('b', (2, .62, 1.10), (0, 0, 0), [navy], .04), box('b', (2, 1.15, .90), (0, .8, 0), [tinm])]
    for s in (1, -1):
        parts += [box('b', (.94, .92, .12), (x, .78, s * .45), [white], .05, 4) for x in (-.5, .5)]
        parts += [dome(.035, (x + a * .40, y, s * .505), (0, 0, s), [chrome]) for x in (-.5, .5) for a in (1, -1) for y in (.40, 1.16)]
        parts += [dome(.045, (x, .14, s * .55), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    parts.append(goo([box('b', (2.9, .24, 1.14), (0, 1.41, 0), (), .10, 4)] + runs(2, 7, 1.42, 1.0, .068, .50, 3) + runs(2, 7, 1.42, 1.0, .068, -.50, 3), paint, .024, 5))
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.53, .34), (.54, 1.24), (.59, 1.32), (.57, 1.46), (.46, 1.54), (0, 1.54)], 2)
    place('wall', 3, hard=1, cage=.07, dense=1.4)

    # ---------- the steel that stands under a wall on a high floor: 2 long, its top at 0, 3.35 high
    parts = [box('b', (2.1, 3.4, .1), (0, -1.68, -.06), [blue])] + [box('b', (.14, 3.4, .12), (x, -1.68, 0), [navy], .03) for x in (-1, 0, 1)] + [box('b', (2.1, .16, .12), (0, y, .0), [navy], .03) for y in (-.12, -1.7, -3.2)]
    highs('stand', parts + [dome(.04, (x + a, y, .05), (0, 0, 1), [chrome]) for x in (-1, 0) for a in (.14, .86) for y in (-.3, -1.5, -1.9, -3.0)])
    side([(-1, -3.35, .03), (1, -3.35, .03), (1, 0, .03), (-1, 0, .03)], (0, 0, 1)).name = 'stand_low'
    place('stand', 3, hard=1, cage=.07, dense=.7)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [navy], .06)]
    for s in (1, -1):
        for i in range(4):
            parts.append(mesh('c', [(x, y, s * .505) for x, y in (((i - 2) * .5 + .02, -.1), ((i - 2) * .5 + .27, -.1), ((i - 2) * .5 + .42, .28), ((i - 2) * .5 + .17, .28))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, .34, s * .5), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .06, .3), (0, .41, 0), [chrome], .02)])
    long('kerb', [(.51, -.3), (.51, .36), (.46, .41), (0, .42)], 2)
    place('kerb', 3, hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [yellow], .04), dome(.13, (0, 2.34, 0), Y, [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', 3, hard=1, cage=.09)

    # ---------- a small tin with its lid on: on every corner of the wall (a quarter), three on top of each other where a red wall starts (a quarter)
    def lid(R, y):
        return turn('l', [(R * 1.0, y - .02), (R * .96, y + .02), (R * .90, y - .03), (R * .80, y - .03), (R * .76, y + .03), (0, y + .035)], 64, (0, 0, 0), Y, [chrome], soft=2)
    def up(l, y):
        return [bend(o, lambda a, b, c: (a, b + y, c)) for o in l]
    label = lambda R, a, b, m: [turn('l', [(R, a), (R + .012, a + .01), (R + .012, b - .01), (R, b)], 64, (0, 0, 0), Y, [m], soft=2), turn('l', [(R + .013, mix(a, b, .36)), (R + .016, mix(a, b, .37)), (R + .016, mix(a, b, .63)), (R + .013, mix(a, b, .64))], 64, (0, 0, 0), Y, [white], soft=2)]
    highs('pillar', up(can(.62, 2.0, (.55, 1.45)) + label(.62, .55, 1.45, yellow) + [lid(.60, 1.97)], -.3))
    wedge('pillar', [(.65, -.3), (.645, -.2), (.64, 1.62), (.665, 1.68), (.63, 1.71), (.02, 1.71)], 2, 4)
    place('pillar', 3, cage=.06)
    parts = [o for i, m in enumerate((red, yellow, white)) for o in up(can(.66, 1.2, (.3, .88), 64) + label(.66, .3, .88, m) + [lid(.64, 1.18)], -.6 + i * 1.2)]
    highs('end', parts + [turn('t', [(.5, 2.98), (.5, 3.04), (.42, 3.08), (.3, 3.1)], 48, (0, 0, 0), Y, [chrome], soft=2)])
    wedge('end', [(.69, -.6), (.68, .5), (.705, .58), (.69, .66), (.68, 1.70), (.705, 1.78), (.69, 1.86), (.68, 2.9), (.705, 2.98), (.5, 3.04), (.3, 3.1)], 3, 4)
    place('end', 3, cage=.06)

    # ---------- a whole tin, 1 high and .7 wide: on the benches, and in big stacks outside
    parts = can(.68, 1, (.24, .76), 72) + [turn('l', [(.68, .24), (.692, .25), (.692, .75), (.68, .76)], 72, (0, 0, 0), Y, [coat], soft=2), lid(.655, .985)]
    for k in range(3):
        o = turn('o', [(0, 0), (.20, 0), (.20, .004)], 40, (0, 0, 0), (0, 0, 1), [white])
        d = goo([ball(.10, (0, .02, 0), (), .5), *[ball(.05 * q, (math.sin(a) * .11, .02 + math.cos(a) * .11, 0), (), .6) for a, q in ((.3, 1), (1.6, 1.3), (2.9, .9), (4.0, 1.2), (5.2, .8))]], coat, .012, 3)
        for v, y0 in ((o, .5), (d, .5)):
            parts.append(bend(v, lambda x, y, z, y0=y0, t=(.700 if v is d else .695), d=v is d: polar(x / .69 + k * TAU / 3, t + (z * .15 if d else z), y + y0)))
    parts.append(goo([ball(.19, (.18, 1.0, .1), (), .25), ball(.12, (.02, 1.0, .22), (), .3), ball(.09, (.34, 1.0, -.08), (), .3)], paint, .02, 4))
    highs('tin', parts)
    low = [grid('l', lambda u, v: (lambda p: polar(u * TAU, p[0], p[1]))([(.705, 0), (.70, .2), (.70, .8), (.73, .97), (.69, 1.0)][round(v * 4)]), 12, 4)]
    low.append(mesh('l', [polar(i / 12 * TAU, .69, 1.0) for i in range(12)], [(0, i, i + 1) for i in range(1, 11)]))
    join('tin_low', low)
    place('tin', 3, hard=1, cage=.06)

    # ---------- the work benches: half of one, 9 by 2, seen from its long side
    parts = [box('b', (8.7, 1.1, 1.7), (0, .6, 0), [blue], .05), box('b', (8.9, .22, 1.94), (0, .11, 0), [dark], .05), box('b', (9.0, .20, 2.0), (0, 1.26, 0), [tinm], .07, 4)]
    for s in (1, -1):
        for i in range(6):
            x = (i - 2.5) * 1.44
            parts += [box('b', (1.30, .74, .10), (x, .68, s * .85), [navy], .03), box('b', (.5, .06, .07), (x, .90, s * .93), [chrome], .02)]
        parts += [box('b', (.10, .8, 1.5), (s * 4.34, .68, 0), [navy], .03)]
        parts += stripes(-4.42, 4.42, 1.19, 1.33, s * 1.003, .36, (yellow, dark)) if s > 0 else []
    for x, l, m in ((-3.1, 2, green), (.2, 5, orange), (2.9, 8, violet)):  # spilled over the edge
        parts.append(goo([ball(.42, (x, 1.37, .55), (), .14), ball(.3, (x + .5, 1.37, .72), (), .16), box('g', (.95, .10, .5), (x + .1, 1.365, .80), (), .045, 3)] + [drop(x + d, 1.36, 1.36 - q, r, 1.015) for d, q, r in ((-.25, .38, .055), (.02, .80, .07), (.30, .55, .06), (.48, .22, .05))], m, .022, 4))
    highs('bench', parts)
    way, prof = [(1, 0), (1, .9), (.985, 1), (-.985, 1), (-1, .9), (-1, 0)], [(-.05, 0), (-.05, .24), (-.12, .27), (-.12, 1.13), (.02, 1.17), (.02, 1.33), (-.04, 1.385), (-1, 1.385)]
    grid('bench_low', lambda u, v: (lambda w, p: (w[0] * (4.5 + max(-.2, p[0])), p[1], w[1] * (1 + p[0])))(way[5 - round(u * 5)], prof[round(v * 7)]), 5, 7, ring=False)
    place('bench', 6, hard=1, cage=.09, dense=.8)

    # ---------- the high floor: its front (6.5 long), its top (6.5 by 7, the front edge at z = 3.5), and the ramp (7 wide, 12 long, goes up along z)
    parts = [box('b', (6.6, 3.1, .1), (0, 1.5, -.12), [blue]), box('b', (6.6, .34, .2), (0, .17, -.05), [dark], .03), box('b', (6.6, .14, .2), (0, 2.96, -.06), [yellow], .03)]
    parts += stripes(-3.25, 3.25, 2.46, 2.84, .0, .8125, (yellow, dark)) + [box('b', (6.6, .05, .14), (0, y, -.03), [chrome], .015) for y in (2.43, 2.87)]
    for i in range(4):
        x = (i - 1.5) * 1.625
        parts += [box('b', (1.36, 1.78, .1), (x, 1.38, -.06), [navy], .04, 3), box('b', (1.10, 1.50, .06), (x, 1.38, .0), [blue], .03, 3)] + [dome(.05, (x + a * .6, 1.38 + b * .80, -.005), (0, 0, 1), [chrome]) for a in (1, -1) for b in (1, -1)]
        parts += [turn('o', [(.17, 0), (.17, .02), (.13, .035), (.12, .02)], 24, (x, 1.38, .02), (0, 0, 1), [chrome]), turn('o', [(.125, .02), (.08, .03), (0, .034)], 24, (x, 1.38, .02), (0, 0, 1), [lamp])]
    highs('front', parts)
    side([(-3.25, 0, .04), (3.25, 0, .04), (3.25, 3.0, .04), (-3.25, 3.0, .04)], (0, 0, 1)).name = 'front_low'
    place('front', 5, hard=1, cage=.1, dense=.8)
    tread = lambda y, z0, z1, n: [bars(17, n, -3.2, z0, 3.2, z1, y, [slab])]
    parts = [box('b', (6.6, .1, 7.1), (0, -.051, 0), [slab]), *tread(0, -3.4, 3.15, 17), box('b', (6.6, .1, .2), (0, -.045, 3.40), [yellow], .02)] + [box('b', (.05, .1, 7), (x, -.046, 0), [slab2], .01) for x in (-3.25, 3.25)]
    highs('plate', parts)
    mesh('plate_low', [(-3.25, 0, 3.5), (3.25, 0, 3.5), (3.25, 0, -3.5), (-3.25, 0, -3.5)], [(0, 1, 2, 3)])
    place('plate', 5, hard=1, cage=.06, dense=.8)
    h = lambda x, z: (z + 6) / 4
    tilt = -math.atan2(3, 12)
    top = lambda x, z, w, d, lift, m: mesh('q', [(x + a * w / 2, h(x, z + b * d / 2) + lift, z + b * d / 2) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(0, 1, 2, 3)], [m], smooth=False)
    parts = [top(0, 0, 7, 12, 0, slab), *tread(h, -5.9, 5.9, 31)] + [box('e', (.2, .1, 12.4), (s * 3.40, 1.46, 0), [yellow], .02, tilt=(tilt, 0, 0)) for s in (1, -1)]
    for i in range(4):  # arrows
        z = -4.2 + i * 2.7
        parts.append(mesh('a', [(x, h(0, q) + .004, q) for x, q in ((-2.0, z - .9), (0, z + .5), (2.0, z - .9), (2.0, z - .2), (0, z + 1.2), (-2.0, z - .2))], [(1, 0, 5, 4)[::-1], (2, 1, 4, 3)[::-1]], [slab2], smooth=False))
    for s in (1, -1):
        parts.append(mesh('s', [(s * 3.42, 0, -6), (s * 3.42, 0, 6), (s * 3.42, 3, 6)], [(0, 1, 2)[::-s]], [blue], smooth=False))
        parts += [box('r', (.16, .24, 12), (s * 3.42, .12, 0), [dark], .03), box('r', (.16, .26, 12.37), (s * 3.42, 1.34, 0), [navy], .03, tilt=(tilt, 0, 0))]
        parts += [box('r', (.15, h(0, z) - .1, .18), (s * 3.42, h(0, z) / 2 - .05, z), [navy], .03) for z in (-3.2, -.2, 2.8, 5.85)]
        parts += [dome(.06, (s * 3.50, y, z), (s, 0, 0), [chrome]) for z in (-3.2, -.2, 2.8, 5.85) for y in (.12, h(0, z) - .24)]
    highs('ramp', parts)
    low = [mesh('l', [(-3.5, 0, -6), (-3.5, 3, 6), (3.5, 3, 6), (3.5, 0, -6)], [(0, 1, 2, 3)])] + [mesh('l', [(s * 3.5, 0, -6), (s * 3.5, 0, 6), (s * 3.5, 3, 6)], [(0, 1, 2)[::-s]]) for s in (1, -1)]
    join('ramp_low', low)
    place('ramp', 8, hard=1, cage=.12, dense=.7)

    # ---------- a giant tin, 11 high: a third of it, with a label, and paint that runs over the rim
    parts = can(5, 11, (2.0, 7.9), 144) + [turn('l', [(5, 2.0), (5.03, 2.03), (5.03, 3.5)], 144, (0, 0, 0), Y, [coat]), turn('l', [(5.03, 3.5), (5.03, 7.87), (5, 7.9)], 144, (0, 0, 0), Y, [white]), turn('l', [(5.03, 3.62), (5.045, 3.63), (5.045, 3.78), (5.03, 3.79)], 144, (0, 0, 0), Y, [coat])]
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body, t.data.size, t.data.extrude, t.data.offset, t.data.space_character, t.data.align_x, t.data.align_y = 'PAINT', 2.6, .01, .09, 1.12, 'CENTER', 'CENTER'
    bpy.ops.object.convert(target='MESH')
    t = bpy.context.object
    t.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))
    t.data.materials.clear()
    t.data.materials.append(coat)
    b = bmesh.new()
    b.from_mesh(t.data)
    for q in range(-16, 17):  # cut in strips, or a letter sinks into the round side
        bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(q * .25, 0, 0), plane_no=(1, 0, 0))
    b.to_mesh(t.data)
    b.free()
    parts.append(bend(t, lambda x, y, z: polar(x / 5, 5.045 + z, y + 5.6)))
    W = 5 * TAU / 3
    parts.append(goo([box('b', (W * 1.5, .5, .75), (0, 11.0, 5.0), (), .22, 4)] + runs(W, 9, 10.95, 5.2, .30, 5.27, 2), paint, .075, 5, lambda x, y, z: polar(x / 5, z - .12 * max(0, min(1, (10.4 - y) / .5)), y)))
    parts.append(grid('p', lambda u, v: polar(u * TAU, 4.8 * (1 - v), 10.95 + .05 * math.sin(v * 16)), 96, 40, [paint]))
    highs('can', parts)
    wedge('can', [(5.2, 0), (5.1, .6), (5.12, 9.9), (5.42, 10.6), (5.42, 11.05), (5.1, 11.27), (4.5, 10.98), (.02, 10.98)], 8, 3)
    place('can', 7, cage=.42, dense=.5)
    highs('bail', [tube('w', [(math.sin(a) * 5.42, 8.6 - math.cos(a) * 4.6 * .98, 5.42 * math.cos(a)) for a in [(i / 10 - .5) * math.pi for i in range(11)]], .13, 16, 6, [chrome]), tube('g', [(math.sin(a) * 5.42, 8.6 - math.cos(a) * 4.6 * .98, 5.42 * math.cos(a)) for a in (-.35, -.17, 0, .17, .35)], .26, 20, 6, [wood])])
    tube('bail_low', [(math.sin(a) * 5.42, 8.6 - math.cos(a) * 4.6 * .98, 5.42 * math.cos(a)) for a in [(i / 10 - .5) * math.pi for i in range(11)]], .2, 5, 1)
    place('bail', 7, cage=.16, dense=.5)

    # ---------- a giant brush that stands in a tin: 15 high
    def handle(u, v):
        y = mix(6.3, 15, v)
        w = [1.9, 1.45, .95, .78, .82, .98, 1.08, .9, .25]
        i = min(7, int(v * 8))
        q, k = mix(w[i], w[i + 1], v * 8 - i), 1 - .25 * v
        x, z = soap(u * TAU, q, .62 * k * (1 if v < .93 else max(.2, 1 - ((v - .93) / .07) ** 2)), 2.6)
        return x, y, z
    parts = [grid('h', handle, 48, 64, [coat, wood], lambda u, v: int(v < .16), cap=(False, True))]
    parts.append(grid('f', lambda u, v: (lambda p: (p[0], mix(3.9, 6.6, v), p[1]))(soap(u * TAU, 2.35 - .25 * v + .05 * (abs(v - .25) < .05 or abs(v - .75) < .05), .95 - .1 * v + .05 * (abs(v - .25) < .05 or abs(v - .75) < .05), 5)), 64, 40, [chrome], cap=(False, True)))
    parts += [dome(.14, (x, 5.25, s * .92), (0, 0, s), [dark]) for s in (1, -1) for x in (-1.5, 1.5)]
    parts.append(grid('b', lambda u, v: (lambda p: (p[0], mix(-1, 4.1, v), p[1]))(soap(u * TAU, 2.2 + .06 * math.sin(u * 190), .86 + .06 * math.sin(u * 190), 4)), 240, 8, [hair, hair2], lambda u, v: int(rnd(int(u * 60)) > .6)))
    highs('brush', parts)
    rows = [(-1, 2.25, .9, 5), (3.9, 2.25, .9, 5), (3.95, 2.38, .98, 5), (6.6, 2.13, .88, 5), (6.7, 1.8, .6, 3), (7.6, 1.3, .6, 2.6), (8.6, .95, .6, 2.6), (10.6, .84, .55, 2.6), (12.8, 1.1, .5, 2.6), (14.0, .92, .48, 2.6), (15.0, .3, .15, 2.6)]
    grid('brush_low', lambda u, v: (lambda r, p: (p[0], r[0], p[1]))(rows[round(v * 10)], soap(u * TAU, *rows[round(v * 10)][1:])), 10, 10, cap=(False, True))
    place('brush', 4, cage=.16, dense=.55)

    # ---------- pipes that bring the paint: a straight piece (6 long, along z), the bend at its end, and the paint that falls out (4 long, its top at 0)
    ring = lambda z: [turn('r', [(.70, -.16), (1.0, -.15), (1.02, -.1), (1.02, .1), (1.0, .15), (.70, .16)], 40, (0, 0, z), (0, 0, 1), [chrome], soft=2)] + [dome(.08, (math.sin(a) * .86, math.cos(a) * .86, z + s * .15), (0, 0, s), [dark]) for s in (1, -1) for a in [i / 6 * TAU for i in range(6)]]
    highs('pipe', [turn('p', [(.72, -3.1), (.72, 3.1)], 48, (0, 0, 0), (0, 0, 1), [tinm], soft=2), turn('p', [(.73, -.9), (.75, -.88), (.75, .88), (.73, .9)], 48, (0, 0, 0), (0, 0, 1), [coat], soft=2)] + ring(2.7))
    grid('pipe_low', lambda u, v: (lambda r, z: (math.sin(u * TAU) * r, math.cos(u * TAU) * r, z))(*[(.75, -3), (.75, 2.5), (1.02, 2.52), (1.02, 2.88), (.75, 2.9), (.75, 3)][round(v * 5)]), 10, 5, flip=True)
    place('pipe', 3, cage=.1, dense=.6)
    line = [(0, 0, 2.2), (0, 0, 1.2), (0, -.18, .5), (0, -.7, .1), (0, -1.5, 0), (0, -2.3, 0)]
    highs('spout', [tube('s', line, .72, 48, 8, [tinm], (False, False)), turn('n', [(.60, -2.0), (.74, -2.5), (.95, -2.45), (1.0, -2.3), (.95, -2.1), (.72, -2.05)], 48, (0, 0, 0), Y, [chrome], soft=3), turn('k', [(.5, 0), (.5, .1), (.2, .16), (.2, .6), (.3, .62), (.3, .7), (0, .72)], 32, (0, .60, .7), (0, 1, 0), [coat], soft=2), turn('w', [(.65 + .08 * math.cos(i / 8 * TAU), 1.32 + .08 * math.sin(i / 8 * TAU)) for i in range(9)], 48, (0, 0, .7), Y, [red])] + [tube('w', [(0, 1.3, .7), (math.sin(a) * .65, 1.3, .7 + math.cos(a) * .65)], .05, 10, 1, [red]) for a in [i / 5 * TAU for i in range(5)]])
    join('spout_low', [tube('l', line, .75, 10, 1, (), (False, False)), turn('l', [(.62, -2.45), (.98, -2.45), (1.0, -2.1), (.74, -2.05)], 10, (0, 0, 0), Y), turn('l', [(.28, .6), (.28, 1.28), (.72, 1.30), (.70, 1.42), (.01, 1.42)], 10, (0, 0, .7), Y)])
    place('spout', 3, cage=.1, dense=.6)
    pour = lambda u, v: polar(u * TAU, (.52 - .16 * math.sin(min(1, v * 1.3) * math.pi / 2) + .35 * max(0, v - .86) / .14 * (v > .86)) * (1 + .09 * math.sin(u * TAU * 3 + v * 5)), -4 * v)
    grid('pour_high', pour, 72, 60, [paint], flip=True)
    grid('pour_low', pour, 8, 0, vs=[0, .3, .6, .86, 1], flip=True)
    place('pour', 2, cage=.06, dense=.6)

    # ---------- a bay of the factory: 20 wide, its roof goes up from 15 to 21. Bricks, a big window, and glass in the steep side of the roof
    line = lambda x: 18 + x * .3
    l = [((.94, .44, .2), ((i + (j % 2) * .5 - 10) * 1.0, j * .5 + .25, .0), int(rnd(i * 7 + j * 31) > .72)) for j in range(42) for i in range(21) if j * .5 + .5 < line((i + (j % 2) * .5 - 10)) and not (abs((i + (j % 2) * .5 - 10)) < 6.4 and 5.4 < j * .5 + .25 < 11.6)]
    parts = [many('b', l, [brick, brick2], .03, 1), mesh('g', [(-10, 0, .04), (10, 0, .04), (10, 21, .04), (-10, 15, .04)], [(0, 1, 2, 3)], [grout], smooth=False), box('p', (20.2, 1.2, .5), (0, .6, .1), [slab2], .08)]
    parts += [box('w', (12.2, 5.8, .1), (0, 8.5, .06), [pane])] + [box('w', (.22, 5.8, .24), (x, 8.5, .14), [navy], .04) for x in (-6, -4, -2, 0, 2, 4, 6)] + [box('w', (12.2, .22, .24), (0, y, .14), [navy], .04) for y in (5.7, 7.55, 9.45, 11.3)]
    parts += [box('w', (13.2, .5, .6), (0, 5.3, .2), [cream], .08), box('w', (13.2, .8, .5), (0, 11.8, .15), [cream], .08)]
    parts += [box('r', (21, .7, .7), (0, line(0) - .1, .1), [navy], .10, 3, tilt=(0, 0, math.atan(.3))), tube('d', [(-9.4, 0, .4), (-9.4, 14.6, .4)], .28, 20, 2, [tinm])] + [turn('d', [(.28, -.15), (.36, -.12), (.36, .12), (.28, .15)], 20, (-9.4, y, .4), Y, [chrome], soft=2) for y in (2, 6, 10, 14)]
    parts += [turn('v', [(1.5, 0), (1.5, .25), (1.25, .35), (1.2, .1), (0, .1)], 48, (4.4, 15.2, .1), (0, 0, 1), [chrome, dark], lambda u, v: int(v > .75))] + [box('v', (2.4, .14, .1), (4.4, 15.2, .32), [chrome], .03, 2, tilt=(0, 0, a)) for a in (0, TAU / 8, TAU / 4, TAU * 3 / 8)]
    highs('hall', parts)
    low = [side([(-10, 0, .2), (10, 0, .2), (10, 21, .2), (-10, 15, .2)], (0, 0, 1))]
    join('hall_low', low)
    place('hall', 11, hard=1, cage=.5, dense=.42)
    # the end of the factory and the steep side of the roof: 14 deep, 21 high, looks along z
    parts = [many('b', [((.94, .44, .2), ((i + (j % 2) * .5 - 7) * 1.0, j * .5 + .25, 0), int(rnd(i * 5 + j * 13) > .72)) for j in range(30) for i in range(15)], [brick, brick2], .03, 1), mesh('g', [(-7, 0, .04), (7, 0, .04), (7, 15, .04), (-7, 15, .04)], [(0, 1, 2, 3)], [grout], smooth=False)]
    parts += [box('w', (14.2, 6, .1), (0, 18, .05), [glass])] + [box('w', (.2, 6, .24), (x, 18, .12), [navy], .04) for x in (-7, -4.67, -2.33, 0, 2.33, 4.67, 7)] + [box('w', (14.2, .3, .3), (0, y, .12), [navy], .04) for y in (15.1, 18, 20.85)] + [box('p', (14.2, 1.2, .5), (0, .6, .1), [slab2], .08)]
    highs('gable', parts)
    side([(-7, 0, .2), (7, 0, .2), (7, 21, .2), (-7, 21, .2)], (0, 0, 1)).name = 'gable_low'
    place('gable', 9, hard=1, cage=.4, dense=.3)

    # ---------- the big sign: half of its frame, 18 by 9 (turned upside down it is the other half)
    parts = [box('b', (18.1, 9, .6), (9.0, 0, 0), [dark], .0), box('b', (18, .7, 1.0), (9, 4.2, 0), [navy], .12, 4), box('b', (18, .7, 1.0), (9, -4.2, 0), [navy], .12, 4), box('b', (.7, 9.1, 1.0), (17.75, 0, 0), [navy], .12, 4)]
    for s in (1,):
        for x, y in [(.6 + i * 1.2, q) for i in range(15) for q in (4.2, -4.2)] + [(17.75, q) for q in (-2.8, -1.4, 0, 1.4, 2.8)]:
            parts += [turn('o', [(.24, 0), (.24, .05), (.2, .09), (.17, .05)], 20, (x, y, .5), (0, 0, 1), [chrome]), turn('o', [(.18, .05), (.1, .08), (0, .09)], 20, (x, y, .5), (0, 0, 1), [lamp])]
    highs('sign', parts)
    low = [side([(0, 3.85, .35), (17.4, 3.85, .35), (17.4, -3.85, .35), (0, -3.85, .35)], (0, 0, 1)), side([(0, 3.85, .54), (17.4, 3.85, .54), (18.1, 4.55, .54), (0, 4.55, .54)], (0, 0, 1)), side([(0, -3.85, .54), (17.4, -3.85, .54), (18.1, -4.55, .54), (0, -4.55, .54)], (0, 0, 1)), side([(17.4, 3.85, .54), (17.4, -3.85, .54), (18.1, -4.55, .54), (18.1, 4.55, .54)], (0, 0, 1)), side([(0, 4.55, .54), (18.1, 4.55, .54), (18.1, 4.55, -.5), (0, 4.55, -.5)], (0, 1, 0)), side([(18.1, 4.55, .54), (18.1, -4.55, .54), (18.1, -4.55, -.5), (18.1, 4.55, -.5)], (1, 0, 0))]
    join('sign_low', low)
    place('sign', 19, hard=1, cage=.2, dense=.4)
