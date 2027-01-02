# The things on and around the Car Wash. Same way of working as fair.py: every part is baked on its own spot and written as if it stood at 0, and round or long things are only one piece.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'carts'))
import bpy
from mathutils import Matrix
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix, reach
from fair import highs, wedge, long, round_, polar, ball, dome, frame, TAU

spot = [0]


def place(name, room=8, **set):
    """moves all meshes of one part to a free spot. room: how far it reaches from its middle. set: cage, hard, dense, see bake.py"""
    x = spot[0] + room + 3
    spot[0] = x + room
    for o in bpy.data.objects:
        if o.type == 'MESH' and (o.name == name + '_low' or o.name == name + '_high' or o.name.startswith(name + '_high.')):
            o.data.transform(Matrix.Translation((x, 0, 0)))
            if o.name.endswith('_low'):
                o['at'] = (float(x), 0., 0.)
                for k, v in set.items():
                    o[k] = v


def spin(o, a):
    o.data.transform(Matrix.Rotation(a, 4, 'Z'))
    return o


def side(pts, out):
    """one flat side for a low, that looks to out"""
    a, b, c = [[pts[i + 1][k] - pts[0][k] for k in range(3)] for i in range(2)] + [out]
    n = (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
    q = tuple(range(len(pts)))
    return mesh('l', pts, [q if sum(n[k] * c[k] for k in range(3)) > 0 else q[::-1]])


def bare(w, h, d, at, sides='fblrtu'):
    """a box for a low, with only these sides: front (+z), back, left, right, top, under"""
    x, y, z = at
    P = lambda a, b, c: (x + a * w / 2, y + b * h / 2, z + c * d / 2)
    way = {'f': (2, 1), 'b': (2, -1), 'l': (0, -1), 'r': (0, 1), 't': (1, 1), 'u': (1, -1)}
    out = []
    for s in sides:
        ax, k = way[s]
        pts = []
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            p = [a, b]
            p.insert(ax, k)
            pts.append(P(*p))
        o = [0, 0, 0]
        o[ax] = k
        out.append(side(pts, o))
    return out


def tiles(nx, ny, x0, y0, x1, y1, z, mats, pick=lambda i, j: 0, deep=.035, gap=.012, bev=.022):
    """shiny tiles that look along z"""
    pts, faces, col, w, h = [], [], [], (x1 - x0) / nx, (y1 - y0) / ny
    for i in range(nx):
        for j in range(ny):
            n = len(pts)
            for e, zz in ((gap, z), (gap + bev * .35, z + deep * .75), (gap + bev, z + deep)):
                a, b, c, d = x0 + i * w + e, x0 + (i + 1) * w - e, y0 + j * h + e, y0 + (j + 1) * h - e
                pts += [(a, c, zz), (b, c, zz), (b, d, zz), (a, d, zz)]
            for r in (0, 4):
                faces += [(n + r + k, n + r + (k + 1) % 4, n + r + (k + 1) % 4 + 4, n + r + k + 4) for k in range(4)]
            faces.append((n + 8, n + 9, n + 10, n + 11))
            col += [pick(i, j)] * 9
    return mesh('t', pts, faces, mats, lambda i: col[i], smooth=False)


def words(text, size, at, ink, deep=.02):
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body, t.data.size, t.data.extrude, t.data.align_x, t.data.align_y = text, size, deep, 'CENTER', 'CENTER'
    bpy.ops.object.convert(target='MESH')
    t = bpy.context.object
    t.data.transform(Matrix.Translation((at[0], -at[2], at[1])) @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    t.data.materials.clear()
    t.data.materials.append(ink)
    return t


def soap(q, w, h, p):
    """a round box: its corners are spread well, also when it is much wider than high"""
    f = lambda t: math.copysign(abs(t) ** (2 / p), t) if abs(t) > 1e-9 else 0
    return f(math.sin(q)) * w, f(math.cos(q)) * h


rnd = lambda i: (math.sin(i * 127.1 + 11.7) * 43758.5) % 1


def petals(R, h, rows, per, mats, pick, drop=1.45):
    """a quarter of a brush: rows of thick soft tongues that hang over each other, with the edges of the next quarter too"""
    out, H = [], h / rows
    for j in range(rows):
        for i in range(-1, per + 1):
            a0, k = (i + .5 + (j % 2) * .5) / per * TAU / 4 - TAU / 8, rnd(i % per + j * 17)
            wide = TAU / 4 / per * .54
            top = (j + 1) * H + .02
            def f(u, v, back=0):
                s, t = u * 2 - 1, v
                w = wide * (1 - .93 * max(0, (t - .72) / .28) ** 2.4)  # round at the end
                r = R * (.70 + .30 * math.sin(min(1, t * 1.12) * math.pi / 2) ** .8) * (.975 + .025 * k) - .055 * R * s * s - .012 * R * abs(math.sin(s * 7.5)) * min(1, t * 3)
                return polar(a0 + s * w, r - back, top - t * H * drop * (.94 + .1 * k))
            m = [mats[pick(j)]]
            out.append(grid('p', f, 14, 12, m, ring=False, flip=True))
    return out


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .26, team=1)
    soft = mat('soft', '#ffffff', 0, .62, team=1)  # cloth and bristles
    white, tile, grout = mat('white', '#f4fafe', 0, .28), mat('tile', '#eef8fd', 0, .16), mat('grout', '#9db6c6', 0, .7)
    blue, aqua, navy = mat('blue', '#1169d2', 0, .28), mat('aqua', '#19b9de', 0, .25), mat('navy', '#1b2a44', 0, .45)
    yellow, red, pink, green = mat('yellow', '#ffc21f', 0, .3), mat('red', '#e8323e', 0, .3), mat('pink', '#ff5fb0', 0, .3), mat('green', '#2fae68', 0, .5)
    chrome, steel, brass = mat('chrome', '#e8eef6', 1, .12), mat('steel', '#aab8c8', 1, .32), mat('brass', '#ffc860', 1, .24)
    dark, rubber, lamp = mat('dark', '#141c2c', 0, .5), mat('rubber', '#262c38', 0, .7), mat('lamp', '#fff3c8', 0, .3, glow=1)
    pore, fluff, glass = mat('pore', '#d99a10', 0, .8), mat('fluff', '#ffffff', 0, .6), mat('glass', '#7fcdf0', .35, .08)
    leaf, leaf2, earth, bark = mat('leaf', '#3fae57', 0, .6), mat('leaf2', '#68cc6a', 0, .6), mat('earth', '#6a4630', 0, .8), mat('bark', '#8a5a3a', 0, .7)
    Y = (0, 1, 0)

    def socket(r, at, way):  # a round lamp lies in here: the light itself is a disc in the game
        x, y, z = at
        return [turn('o', [(r * 1.45, 0), (r * 1.45, .03), (r * 1.3, .055), (r * 1.12, .05), (r * 1.05, .02)], 20, at, way, [chrome]), turn('o', [(r * 1.08, .02), (r * .8, .035), (0, .04)], 20, at, way, [lamp])]

    # ---------- the brushes in the yard: a quarter of the bristles (3.5 high), and of the foot with the motor on top
    highs('brush', petals(1.68, 3.5, 8, 6, [soft, fluff], lambda j: 1 if j in (2, 5) else 0) + [turn('c', [(1.2, 0), (1.2, 3.5)], 64, (0, 0, 0), Y, [navy])])
    prof = [(1.50, .02)]
    for j in range(8):
        y = j * 3.5 / 8
        prof += [(1.67, max(.02, y - .10)), (1.56, y + .30)]
    wedge('brush', prof + [(1.25, 3.5)], 4, 4)
    place('brush', 3, cage=.16, dense=1.15)
    parts = [turn('t', [(0, 0), (1.80, 0), (1.82, .05), (1.80, .11), (1.70, .14)], 96, (0, 0, 0), Y, [chrome], soft=2), turn('t', [(1.69, .1), (1.69, .5), (1.3, .56)], 96, (0, 0, 0), Y, [navy], soft=2)]
    parts.append(grid('t', lambda u, v: polar(u * TAU, 1.72 + .15 * math.cos(v * TAU), .34 + .15 * math.sin(v * TAU)), 288, 24, [yellow, dark], lambda u, v: int((u * 24 + v * 1.0) % 1 > .62)))
    highs('foot', parts)
    wedge('foot', [(1.82, 0), (1.81, .11), (1.87, .28), (1.83, .46), (1.66, .53), (1.3, .56)], 4, 4)
    place('foot', 3, cage=.08, dense=1.1)
    parts = [turn('t', [(1.20, 3.98), (1.42, 4.02), (1.48, 4.08), (1.48, 4.16), (1.40, 4.22)], 96, (0, 0, 0), Y, [chrome], soft=3), turn('t', [(1.41, 4.18), (1.41, 4.46), (1.34, 4.56), (1.05, 4.72), (.76, 4.79)], 96, (0, 0, 0), Y, [yellow], soft=4),
             turn('t', [(.74, 4.74), (.78, 4.80), (.74, 4.88), (.66, 4.90)], 64, (0, 0, 0), Y, [chrome], soft=3), turn('t', [(.64, 4.86), (.64, 5.10), (.58, 5.18), (.30, 5.22), (.28, 5.28)], 64, (0, 0, 0), Y, [navy], soft=3)]
    parts += round_(20, lambda a, i: box('v', (.09, .20, .05), polar(a, 1.41, 4.34), [dark], .02, 2, tilt=(0, a, 0))) + round_(12, lambda a, i: dome(.05, polar(a, 1.10, 4.70), polar(a, .5, .87), [chrome]))
    parts += round_(12, lambda a, i: tube('f', [polar(a, .645, 4.9), polar(a, .645, 5.1)], .035, 10, 2, [navy]))
    highs('motor', parts)
    wedge('motor', [(1.22, 3.98), (1.48, 4.05), (1.48, 4.18), (1.41, 4.47), (1.05, 4.73), (.78, 4.82), (.66, 5.10), (.28, 5.25)], 3, 4)
    place('motor', 3, cage=.08)

    # ---------- a piece of the rollers in the tunnels: a quarter, 3.7 long
    highs('roller', petals(2, 3.7, 6, 5, [soft, fluff], lambda j: 1 if j in (1, 4) else 0) + [turn('c', [(1.4, 0), (1.4, 3.7)], 48, (0, 0, 0), Y, [navy])])
    wedge('roller', [(1.90, 0), (1.94, 1.85), (1.90, 3.7)], 3, 4)
    place('roller', 4, cage=.3, dense=.6)

    # ---------- wall: half of it, 2 long
    parts = [box('b', (2, .62, 1.12), (0, 0, 0), [blue], .04), box('b', (2, 1.1, .96), (0, .72, 0), [grout], 0), box('b', (2, .26, 1.02), (0, 1.35, 0), [paint], .09, 5)]
    for a in (0, math.pi):
        parts += [spin(tiles(5, 3, -1, .34, 1, 1.20, .485, [tile, paint], lambda i, j: int(j == 1), .04, .018), a), spin(turn('r', [(.055, -1), (.055, 1)], 24, (0, 1.24, .53), (1, 0, 0), [chrome]), a)]
        parts += [spin(dome(.045, (x, .15, .555), (0, 0, 1), [chrome]), a) for x in (-.75, -.25, .25, .75)]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.53, .36), (.53, 1.16), (.57, 1.24), (.52, 1.42), (.42, 1.48), (0, 1.48)], 2)
    place('wall', 3, hard=1, cage=.06, dense=1.4)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [navy], .06)]
    for a in (0, math.pi):
        for i in range(4):
            x = (i - 2) * .5
            parts.append(spin(mesh('c', [(x + .02, -.1, .505), (x + .27, -.1, .505), (x + .42, .28, .505), (x + .17, .28, .505)], [(0, 1, 2, 3)], [red], smooth=False), a))
        parts += [spin(dome(.045, (x, .34, .5), (0, 0, 1), [chrome]), a) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .06, .3), (0, .41, 0), [chrome], .02)])
    long('kerb', [(.51, -.3), (.51, .36), (.46, .41), (0, .42)], 2)
    place('kerb', 3, hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [blue], .04), dome(.13, (0, 2.34, 0), Y, [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', 3, hard=1, cage=.09)

    # ---------- the pillar on every corner of the wall, and the tall one where a red wall starts
    parts = [turn('t', [(.70, -.3), (.70, .32), (.64, .38), (.58, .42)], 64, (0, 0, 0), Y, [blue], soft=3), turn('t', [(.56, .38), (.56, 1.36)], 64, (0, 0, 0), Y, [white], soft=2), turn('t', [(.57, .70), (.60, .74), (.60, .98), (.57, 1.02)], 64, (0, 0, 0), Y, [aqua], soft=2),
             turn('t', [(.57, 1.30), (.66, 1.36), (.67, 1.44), (.60, 1.50)], 64, (0, 0, 0), Y, [chrome], soft=4), turn('t', [(.60, 1.47), (.56, 1.58), (.36, 1.66), (0, 1.69)], 64, (0, 0, 0), Y, [blue], soft=4)]
    highs('pillar', parts + round_(8, lambda a, i: dome(.045, polar(a, .695, .16), polar(a, 1, 0), [chrome])))
    wedge('pillar', [(.70, -.3), (.70, .32), (.59, .42), (.59, 1.30), (.67, 1.40), (.56, 1.58), (.02, 1.69)], 2, 4)
    place('pillar', 3, cage=.08)
    parts = [turn('t', [(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, (0, 0, 0), Y, [chrome], soft=3), turn('t', [(.60, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, (0, 0, 0), Y, [chrome], soft=3)]
    parts.append(grid('t', lambda u, v: polar(u * TAU, .585 - .03 * abs(math.cos((u * 4 + v * 2.2) * TAU)) ** 8, .42 + v * 2.04), 192, 80, [blue, white], lambda u, v: int((u * 4 + v * 2.2) % 1 > .5)))  # the turning stripes of a barber pole
    highs('end', parts + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', 3, cage=.07)

    # ---------- the arches over the bays: a piece of the beam (4.8 long), the block on its end, a leg, a nozzle, and a strip of cloth
    parts = [box('b', (4.8, .76, .76), (0, 0, 0), [paint], 0)]
    for a in (0, math.pi):
        parts += [spin(box('b', (4.8, .08, .05), (0, y, .385), [chrome], .015, 2), a) for y in (.27, -.27)]
        for i in range(6):
            parts += [spin(o, a) for o in socket(.10, ((i - 2.5) * .8, 0, .385), (0, 0, 1))]
    highs('beam', parts + [box('b', (.10, .82, .82), (x, 0, 0), [chrome], .02) for x in (-2.38, 2.38)] + [box('b', (4.8, .05, .3), (0, -.385, 0), [white], .01)])
    grid('beam_low', lambda u, v: ((v - .5) * 4.8, *[(-.4, .4), (-.4, -.4), (.4, -.4), (.4, .4)][round(u * 4) % 4]), 4, 1)
    place('beam', 4, hard=1, cage=.07, dense=.75)
    highs('joint', [box('b', (1.06, 1.06, 1.06), (0, 0, 0), [blue], .10, 4)] + [spin(turn('r', [(.36, 0), (.36, .04), (.28, .07), (.26, .03), (0, .03)], 32, (0, 0, .53), (0, 0, 1), [chrome]), i * TAU / 4) for i in range(4)])
    join('joint_low', bare(1.1, 1.1, 1.1, (0, 0, 0)))
    place('joint', 3, hard=1, cage=.08, dense=.6)
    parts = [turn('t', [(.21, -.6), (.21, 9.4)], 32, (0, 0, 0), Y, [chrome], soft=2), turn('t', [(.56, -.6), (.56, -.2), (.48, -.08), (.28, -.02), (.26, .06)], 32, (0, 0, 0), Y, [blue], soft=3)]
    parts += [turn('t', [(.25, a), (.31, a + .05), (.31, a + .41), (.25, a + .46)], 32, (0, 0, 0), Y, [dark if i % 2 else yellow], soft=2) for i, a in enumerate([.3 + .46 * k for k in range(6)])]
    highs('leg', parts + [turn('t', [(.22, y), (.29, y + .05), (.29, y + .2), (.22, y + .25)], 32, (0, 0, 0), Y, [blue], soft=2) for y in (4.6, 8.9)])
    wedge('leg', [(.57, -.6), (.56, -.2), (.33, 0), (.33, 3.08), (.23, 3.16), (.23, 9.4)], 3, 2)
    place('leg', 3, cage=.1, dense=.75)
    parts = [turn('t', [(0, -.2), (.05, -.32), (.13, -.34), (.20, -.26), (.30, -.06), (.33, 0), (.30, .10), (.16, .18), (.16, .30), (.12, .36)], 32, (0, 0, 0), Y, [brass], soft=3)] + round_(8, lambda a, i: box('n', (.08, .10, .05), polar(a, .32, .02), [chrome], .015, 2, tilt=(0, a, 0)))
    highs('nozzle', parts)
    turn('nozzle_low', [(.01, -.3), (.14, -.34), (.34, .04), (.17, .18), (.16, .36)], 6, (0, 0, 0), Y)
    place('nozzle', 2, cage=.08, dense=.6)
    def cloth(u, v):
        q = u * TAU
        x, z = soap(q, .66, .09, 5)
        return x, -2.5 * v + (.10 * abs(math.sin(x * 9.5)) if v > .97 else 0), z + .035 * math.sin(x * 9.5) * v
    highs('strip', [grid('c', cloth, 96, 40, [soft], cap=(False, True), flip=True), box('b', (1.34, .22, .24), (0, -.06, 0), [chrome], .04)] + [box('s', (1.33, .05, .25), (0, -2.0, 0), [fluff], .01), box('s', (1.33, .05, .25), (0, -2.16, 0), [fluff], .01)])
    join('strip_low', bare(1.35, 2.46, .22, (0, -1.25, 0), 'fblru'))
    place('strip', 2, hard=1, cage=.09, dense=.7)

    # ---------- the front of a tunnel: half of the front of the sign over it (turned upside down it is the other half), a leg, the light, and the tiled sides
    parts = [box('b', (15.5, 4.2, 1.4), (7.75, 0, 0), [paint], .0)]
    for a in (1, -1):
        parts += [box('b', (15.6, .5, 1.95), (7.75, a * 2.1, 0), [white], .14, 4), box('b', (15.6, .12, 2.02), (7.75, a * 2.1, 0), [chrome], .03)]
    for s in (1, -1):
        z = s * .7
        parts += [box('b', (9.3, 2.9, .2), (4.65, 0, z), [navy], .08, 3), box('b', (9.55, .14, .3), (4.7, 1.45, z), [chrome], .05, 3), box('b', (9.55, .14, .3), (4.7, -1.45, z), [chrome], .05, 3), box('b', (.14, 3.02, .3), (9.42, 0, z), [chrome], .05, 3)]
        for i in range(13):
            for y in (1.72, -1.72):
                parts += socket(.10, (.6 + i * 1.2, y, z), (0, 0, s))
        parts += [turn('r', [(1.5, 0), (1.5, .12), (1.36, .2), (1.2, .18), (1.16, .06), (0, .06)], 64, (12.4, 0, z), (0, 0, s), [chrome])]
        parts += [box('b', (.16, 3.7, .12), (x, 0, z), [white], .05, 3) for x in (10.35, 14.45)]
    parts += [box('b', (.3, 4.2, 1.6), (15.4, 0, 0), [white], .08, 3)]
    highs('gate', parts)
    low = [side([(0, 1.86, .8), (15.55, 1.86, .8), (15.55, -1.86, .8), (0, -1.86, .8)], (0, 0, 1)), side([(0, 1.86, .99), (15.56, 1.86, .99), (15.56, 2.36, .99), (0, 2.36, .99)], (0, 0, 1)), side([(0, 1.86, .8), (15.56, 1.86, .8), (15.56, 1.86, .99), (0, 1.86, .99)], (0, -1, 0))]
    low += [side([(0, 2.36, -.99), (15.56, 2.36, -.99), (15.56, 2.36, .99), (0, 2.36, .99)], (0, 1, 0)), side([(15.56, -2.36, -.99), (15.56, 2.36, -.99), (15.56, 2.36, .99), (15.56, -2.36, .99)], (1, 0, 0)), side([(0, -1.86, .99), (15.56, -1.86, .99), (15.56, -2.36, .99), (0, -2.36, .99)], (0, 0, 1))]
    join('gate_low', low)
    place('gate', 17, hard=1, cage=.16, dense=.42)
    parts = [box('b', (1.2, 10.2, 1.4), (0, 4.5, 0), [grout], 0)]
    for i in range(4):
        w = (1.4, 1.2)[i % 2] / 2  # half of this side, the other way
        d = (1.2, 1.4)[i % 2] / 2
        parts.append(spin(tiles(2, 12, -d, 2.0, d, 9.5, w, [tile, paint], lambda i, j: int(j % 4 == 1), .05, .025, .04), i * TAU / 4))
        for k in range(6):
            a, b, y = -d, d, -.55 + k * .44
            parts.append(spin(mesh('z', [(a, y, w + .04), (b, y + .4, w + .04), (b, y + .84, w + .04), (a, y + .44, w + .04)], [(0, 1, 2, 3)], [yellow if k % 2 else dark], smooth=False), i * TAU / 4))
        parts.append(spin(box('c', (2 * d + .1, .2, .1), (0, 2.06, w + .03), [chrome], .03), i * TAU / 4))
    parts += [box('c', (.10, 7.4, .10), (x * .6, 5.75, z * .7), [chrome], .03) for x in (1, -1) for z in (1, -1)]
    highs('jamb', parts)
    join('jamb_low', bare(1.28, 10.1, 1.48, (0, 4.45, 0), 'fblr'))
    place('jamb', 3, hard=1, cage=.12, dense=.5)
    parts = [box('b', (1.1, 2.7, .8), (0, 0, 0), [navy], .14, 4), box('b', (1.24, .16, .94), (0, 1.3, 0), [chrome], .05), box('b', (1.24, .16, .94), (0, -1.3, 0), [chrome], .05)]
    for y in (.6, -.6):
        parts += [turn('r', [(.50, 0), (.50, .1), (.42, .14), (.38, .06), (0, .05)], 40, (0, y, .4), (0, 0, 1), [chrome, dark], lambda u, v: int(v > .75)), grid('h', lambda u, v, y=y: (.52 * math.cos(u * math.pi), y + .52 * math.sin(u * math.pi), .4 + .42 * v), 24, 4, [yellow], ring=False), grid('h', lambda u, v, y=y: (.46 * math.cos(u * math.pi), y + .46 * math.sin(u * math.pi), .4 + .42 * v), 24, 4, [dark], ring=False, flip=True)]
    highs('signal', parts)
    low = bare(1.24, 2.76, .92, (0, 0, 0), 'flrtu')
    low += [grid('h', lambda u, v, y=y: (.52 * math.cos(u * math.pi), y + .52 * math.sin(u * math.pi), .46 + .36 * v), 5, 1, ring=False) for y in (.6, -.6)]
    join('signal_low', low)
    place('signal', 3, hard=1, cage=.1, dense=.6)

    def panel(name, h, tall, dense):  # the side of a tunnel, 6 long, seen from one side
        rows = round((h - .5) / .75)
        parts = [box('b', (6, h, .1), (0, h / 2, -.05), [grout], 0), tiles(8, rows, -3, .3, 3, h - .2, 0, [tile, paint], lambda i, j: int(j in ((1, 7) if tall else (1, 3))), .07, .035, .05), box('b', (6, .3, .24), (0, .15, 0), [blue], .05), box('b', (6, .24, .3), (0, h - .1, 0), [chrome], .09, 4)]
        parts += [box('b', (.3, h - .3, .22), (x, h / 2, 0), [white], .06, 3) for x in (-2.95, 2.95)]
        if tall:
            parts += [box('b', (1.5, 2.6, .12), (x, 8.0, .02), [navy], .05) for x in (-1.5, 1.5)] + [o for x in (-1.5, 1.5) for o in frame(1.7, 2.8, (x, 8.0, .08), chrome, .12, .1)] + [box('b', (1.3, 2.4, .05), (x, 8.0, .07), [glass], .02) for x in (-1.5, 1.5)]
            parts += [tube('p', [(-3, 4.6, .14), (3, 4.6, .14)], .09, 16, 2, [chrome])]
        highs(name, parts)
        side([(-3, 0, .12), (3, 0, .12), (3, h, .12), (-3, h, .12)], (0, 0, 1)).name = name + '_low'
        place(name, 5, hard=1, cage=.2, dense=dense)
    panel('tall', 10.4, True, .4)
    panel('half', 3.4, False, .5)

    parts = [turn('t', [(1.18, .2), (1.2, .6), (1.15, 1.0), (.95, 1.35), (.55, 1.5)], 48, (0, 0, 0), Y, [yellow], soft=3), turn('t', [(1.0, .2), (1.04, .0), (1.18, -.02), (1.28, .04), (1.26, .18), (1.14, .24)], 48, (0, 0, 0), Y, [chrome], soft=3), turn('t', [(1.05, -.25), (0, -.25)], 48, (0, 0, 0), (0, -1, 0), [dark])]
    parts += [turn('t', [(r + .07 * math.cos(q / 8 * TAU), .03 * math.sin(q / 8 * TAU)) for q in range(9)], 48, (0, -.02, 0), Y, [white]) for r in (.28, .62)] + [turn('t', [(.5, 1.4), (.5, 2.4)], 32, (0, 0, 0), Y, [chrome])] + round_(10, lambda a, i: box('s', (.05, .5, .1), polar(a, 1.17, .68), [dark], .02, 2, tilt=(0, a, 0)))
    highs('blower', parts)
    low = turn('blower_low', [(.01, -.02), (1.2, -.03), (1.27, .1), (1.14, 1.06), (.53, 1.5), (.52, 2.4)], 10, (0, 0, 0), Y)
    place('blower', 3, cage=.12, dense=.5)

    # ---------- a car of the fifties. Its nose looks to -z, it stands on the floor at 0
    def hull(u, v):
        z = mix(-3.4, 3.4, v)
        e = (max(0, abs(z) - 2.35) / 1.05)
        end = max(0, 1 - e ** 2.6) ** (1 / 2.6)
        q = u * TAU
        top = 1.62 + .10 * math.sin(v * math.pi) - .05 * (z < 0) * abs(z) / 3.4
        w, hh = 1.62 * (.55 + .45 * end), (top - .62) / 2 * (.66 + .34 * end)
        x, y = soap(q, w, hh, 4)
        return x, .62 + (top - .62) / 2 + y - .05 * (1 - end), z
    def cabin(u, v, grow=0):
        q = u * TAU
        up = math.sin(v * math.pi / 2)
        k = (1 - max(0, v) ** 3.4) ** .42 if v < 1 else 0
        x, z = soap(q, (1.36 - .16 * v + grow) * k, (1.72 - .42 * v + grow) * k, 3.6)
        return x, 1.52 + 1.36 * min(1, v * 1.08) ** .9, .42 + z
    def what(u, v):  # glass between the posts
        post = min(abs(u - c) % 1 for c in (.125, .375, .625, .875)) < .021 or min(abs(u - c) for c in (.25, .75)) < .014
        return 1 if .18 < v < .70 and not post else 0
    parts = [grid('h', hull, 96, 64, [paint], cap=(True, True), flip=True), grid('c', cabin, 192, 60, [paint, glass], what), grid('u', lambda u, v: (lambda p: (p[0] * .96, .56, p[2] * .96))(hull(u, v)), 32, 16, [dark])][:2]
    line = lambda y, grow, m, r: tube('l', [(lambda a: (math.sin(a) * reach(a, 1.63 + grow, 3.44 + grow, 7), y, math.cos(a) * reach(a, 1.63 + grow, 3.44 + grow, 7)))(i / 32 * TAU) for i in range(33)], r, 10, 4, [m], (False, False))
    for s in (1, -1):  # bumpers
        parts.append(tube('b', [(x, .78, s * (3.52 - .16 * abs(x) ** 3 / 4)) for x in (-1.62, -1.2, -.6, 0, .6, 1.2, 1.62)], .15, 16, 5, [chrome]))
        parts += [ball(.19, (x, .80, s * 3.55), [chrome]) for x in (-.72, .72)]
        parts.append(box('p', (.8, .26, .05), (0, 1.08, s * 3.42), [white], .02))
        # stripe on the side, door, handle, mirror
        x = s * 1.63
        parts += [tube('s', [(x, 1.22, -2.5), (x + s * .01, 1.22, 0), (x, 1.22, 2.5)], .035, 10, 4, [chrome]), box('d', (.03, .74, .03), (x - s * .005, 1.1, -.75), [dark], .01), box('d', (.03, .74, .03), (x - s * .005, 1.1, 1.0), [dark], .01), box('d', (.06, .05, .26), (x + s * .01, 1.36, .78), [chrome], .02)]
        for z in (-2.1, 2.1):
            way = (s, 0, 0)
            parts += [turn('a', [(.86, 0), (.90, .05), (.84, .09), (.76, .06)], 48, (s * 1.60, .72, z), way, [chrome]), turn('a', [(.80, .0), (.80, .065), (0, .065)], 48, (s * 1.58, .72, z), way, [dark]),
                      turn('w', [(.70, .0), (.72, .10), (.66, .17), (.50, .18)], 48, (s * 1.60, .72, z), way, [rubber], soft=2), turn('w', [(.56, .17), (.53, .185), (.44, .185), (.42, .15)], 48, (s * 1.60, .72, z), way, [white]), turn('w', [(.42, .13), (.36, .17), (.20, .15), (.12, .22), (0, .24)], 48, (s * 1.60, .72, z), way, [chrome], soft=3)]
        parts += [turn('l', [(.30, -.1), (.30, .06), (.25, .09), (.22, .05)], 32, (s * 1.12, 1.26, -3.24), (0, 0, -1), [chrome], soft=2), dome(.23, (s * 1.12, 1.26, -3.28), (0, 0, -1), [lamp], .5), turn('l', [(.22, -.1), (.22, .05), (.17, .07)], 32, (s * 1.18, 1.30, 3.26), (0, 0, 1), [chrome], soft=2), dome(.17, (s * 1.18, 1.30, 3.30), (0, 0, 1), [red], .6)]
    parts += [box('g', (1.5, .05, .08), (0, y, -3.38), [chrome], .02) for y in (1.0, 1.12, 1.24, 1.36, 1.48)] + [box('g', (1.5, .6, .04), (0, 1.24, -3.34), [dark], .02), tube('k', [(0, 1.70, -3.0), (0, 1.76, -2.2), (0, 1.76, -1.3)], .035, 10, 4, [chrome])]
    highs('car', parts)
    rows = [0, .035, .12, .3, .5, .7, .88, .965, 1]
    low = [grid('l', hull, 12, 0, vs=rows, cap=(True, True), flip=True), grid('l', lambda u, v: cabin(u, v, .01), 12, 0, vs=[0, .5, .82, .97], cap=(False, True))]
    low += [turn('l', [(.80, 0), (.72, .16), (.01, .19)], 10, (s * 1.60, .72, z), (s, 0, 0)) for s in (1, -1) for z in (-2.1, 2.1)]
    low += [tube('l', [(-1.6, .78, s * 3.42), (-.8, .78, s * 3.52), (.8, .78, s * 3.52), (1.6, .78, s * 3.42)], .17, 5, 1) for s in (1, -1)]
    join('car_low', low)
    place('car', 4, cage=.13, dense=.62)

    # ---------- foam: a heap of bubbles, 2 wide. Used on cars, in the bucket
    big = [((0, .42, 0), .55), ((.52, .30, .1), .42), ((-.5, .30, .2), .44), ((.1, .28, .55), .40), ((-.1, .28, -.52), .42), ((.45, .24, -.42), .32), ((-.5, .22, -.35), .30), ((.2, .78, .1), .30)]
    small = [(tuple(c[k] + d[k] * r * .93 for k in range(3)), r * (.20 + .22 * rnd(i * 9 + j))) for i, (c, r) in enumerate(big) for j in range(9) for a, y in [(rnd(i * 31 + j) * TAU, rnd(i * 13 + j * 7) * 1.1 - .1)] for d in [(math.cos(a) * math.sqrt(max(0, 1 - y * y)) if abs(y) < 1 else 0, min(1, y), math.sin(a) * math.sqrt(max(0, 1 - y * y)) if abs(y) < 1 else 0)]]
    melt('suds', [ball(r, c, [fluff], 1, 24) for c, r in big + small], 110, fluff, .035, 5, up=(0, 1, 0), plain=[ball(r * 1.06, c, [fluff]) for c, r in big], cage=.16)
    place('suds', 3, dense=.6)

    # ---------- between the bays. A bed of flowers, 9 by 5
    parts = [box('b', (9, .7, 5), (0, .3, 0), [white], .12, 4), box('b', (9.06, .12, 5.06), (0, .5, 0), [aqua], .03), box('b', (8.5, .1, 4.5), (0, .66, 0), [earth], .02)]
    hill = lambda x, z: .62 + .62 * max(0, 1 - (x / 4.25) ** 6) * max(0, 1 - (z / 2.25) ** 6) * (.82 + .18 * math.cos(x * 2.1) * math.cos(z * 1.9))
    for i in range(240):
        x, z = (rnd(i) - .5) * 8.1, (rnd(i * 3 + 5) - .5) * 4.1
        parts.append(ball(.20 + .16 * rnd(i * 7), (x, hill(x, z) - .12, z), [leaf if i % 3 else leaf2], .8, 10))
    for i in range(26):
        x, z = ((i % 9) - 4) * .92 + .3 * rnd(i), ((i // 9) - 1) * 1.35 + .4 * (rnd(i * 5) - .5)
        y, m = hill(x, z) + .10, [pink, yellow, white][i % 3]
        parts += [ball(.15, (x + math.cos(k / 5 * TAU) * .17, y, z + math.sin(k / 5 * TAU) * .17), [m], .6, 10) for k in range(5)] + [ball(.10, (x, y + .07, z), [brass if i % 3 != 1 else red], .8, 10)]
    highs('bed', parts)
    edge = [[(s * (4.5 - a), y, t * (2.5 - a)) for s, t in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for a, y in ((-.03, -.05), (.0, .66))]
    low = [side([r[i], r[(i + 1) % 4], q[(i + 1) % 4], q[i]], ((0, .3, -1), (1, .3, 0), (0, .3, 1), (-1, .3, 0))[i]) for r, q in zip(edge, edge[1:]) for i in range(4)]
    low.append(grid('l', lambda u, v: (lambda x, z: (x, hill(x, z) + .08 if 0 < u < 1 and 0 < v < 1 else .66, z))((.5 - u) * -9, (.5 - v) * 5), 8, 5, ring=False))
    join('bed_low', low)
    place('bed', 5, cage=.3, hard=1, dense=.62)

    # the pay booth: one of its four sides, 6 wide, with a quarter of the roof
    def booth(k):
        p = [tiles(9, 3, -2.9, .4, 2.9, 2.4, 2.9, [tile, paint], lambda i, j: int(j == 1), .07, .03, .05), box('b', (5.9, .5, .3), (0, .22, 2.88), [blue], .08), box('b', (6.1, .18, .5), (0, 2.5, 2.95), [chrome], .06, 4), box('g', (5.2, 2.6, .1), (0, 3.95, 2.82), [glass], .02), box('w', (.16, 2.6, .2), (0, 3.95, 2.9), [white], .05), box('b', (6, .5, .3), (0, 5.4, 2.88), [white], .06)]
        p += [tube('c', [(x, .1, 2.88), (x, 5.6, 2.88)], .24, 20, 2, [white]) for x in (-2.88,)]
        p += [box('a', (6.9, .5, .5), (0, 5.85, 3.35), [blue], .12, 4), box('a', (6.8, .1, .1), (0, 5.85, 3.62), [chrome], .03), box('q', (1.2, .9, .2), (1.5, 3.1, 3.0), [navy], .06), box('q', (1.0, .1, .05), (1.5, 3.25, 3.12), [lamp], .02)]
        p += [mesh('t', [(-3.4, 6.05, 3.4), (3.4, 6.05, 3.4), (0, 6.95, 0)], [(0, 1, 2)], [paint], smooth=False)] + [o for i in range(7) for o in socket(.1, ((i - 3) * .95, 5.85, 3.6), (0, 0, 1))]
        return [spin(o, k * TAU / 4) for o in p]
    highs('booth', [o for k in range(4) for o in booth(k)])
    low = [side([(-3.05, 0, 3.02), (3.05, 0, 3.02), (3.05, 5.62, 3.02), (-3.05, 5.62, 3.02)], (0, 0, 1)), side([(-3.05, 5.62, 3.05), (3.05, 5.62, 3.05), (3.55, 5.64, 3.66), (-3.55, 5.64, 3.66)], (0, -1, 0)), side([(-3.55, 5.62, 3.66), (3.55, 5.62, 3.66), (3.5, 6.1, 3.6), (-3.5, 6.1, 3.6)], (0, 0, 1)), side([(-3.5, 6.1, 3.6), (3.5, 6.1, 3.6), (0, 7.0, 0)], (0, 1, .2))]
    join('booth_low', low)
    place('booth', 5, hard=1, cage=.25, dense=.5)

    # a vacuum cleaner
    hose = [(.5, 3.9, 0), (1.3, 4.5, 0), (2.3, 4.2, 0), (2.75, 3.0, 0), (2.85, 1.6, 0), (2.9, .9, 0)]
    parts = [turn('t', [(1.25, 0), (1.25, .25), (1.12, .34)], 48, (0, 0, 0), Y, [navy], soft=2), turn('t', [(1.1, .3), (1.1, 2.6)], 48, (0, 0, 0), Y, [paint], soft=2), turn('t', [(1.1, 1.0), (1.16, 1.05), (1.16, 1.75), (1.1, 1.8)], 48, (0, 0, 0), Y, [white], soft=2), turn('t', [(1.1, 2.56), (1.2, 2.62), (1.2, 2.84), (1.1, 2.9)], 48, (0, 0, 0), Y, [chrome], soft=3), turn('t', [(1.12, 2.86), (1.06, 3.3), (.8, 3.72), (.4, 3.9), (0, 3.95)], 48, (0, 0, 0), Y, [yellow], soft=5)]
    parts += [tube('h', hose, lambda v: .15 + .03 * abs(math.sin(v * 110)), 16, 40, [rubber]), turn('n', [(.16, .6), (.22, .5), (.34, .1), (.34, 0), (0, 0)], 24, (2.9, .32, 0), Y, [yellow], soft=2), turn('g', [(.45, 0), (.45, .08), (.36, .12), (.34, .06), (0, .06)], 32, (0, 2.2, 1.08), (0, 0, 1), [chrome]), turn('g', [(.34, 0), (0, .01)], 32, (0, 2.2, 1.15), (0, 0, 1), [white]), box('g', (.05, .26, .04), (.05, 2.28, 1.17), [red], .01), box('c', (.5, .34, .1), (0, 1.4, 1.17), [navy], .04)]
    highs('vac', parts)
    join('vac_low', [turn('l', [(1.25, 0), (1.25, .28), (1.14, .36), (1.14, 2.58), (1.2, 2.84), (.84, 3.7), (.01, 3.96)], 10, (0, 0, 0), Y), tube('l', hose, .18, 5, 2), turn('l', [(.2, .6), (.36, .05), (.01, 0)], 6, (2.9, .32, 0), Y)])
    place('vac', 4, cage=.12, dense=.55)

    # a bottle of soap as tall as a house, a sponge, and a bucket
    prof = [(2.55, 0), (2.75, .1), (2.8, .5), (2.72, 3.6), (2.6, 6.2), (2.2, 7.2), (1.3, 7.9), (.95, 8.2), (.92, 8.4)]
    parts = [turn('t', prof, 96, (0, 0, 0), Y, [paint], soft=4), turn('t', [(2.74, 1.5), (2.82, 1.6), (2.76, 5.0), (2.68, 5.1)], 96, (0, 0, 0), Y, [white], soft=2), turn('t', [(1.0, 8.3), (1.12, 8.4), (1.12, 9.1), (1.0, 9.2), (.4, 9.25), (.36, 9.9)], 64, (0, 0, 0), Y, [white], soft=3)]
    parts += round_(20, lambda a, i: tube('r', [polar(a, 1.12, 8.45), polar(a, 1.12, 9.05)], .05, 8, 2, [white]))
    parts += [box('h', (1.3, .5, .9), (0, 10.1, .1), [white], .18, 5), box('h', (.5, .4, 1.5), (0, 10.1, 1.0), [white], .15, 4)]
    def label(o):  # round the bottle
        for v in o.data.vertices:
            x, y, z = v.co.x, v.co.z, -v.co.y
            v.co.x, v.co.y = math.sin(x / 2.8) * (2.8 + z), -math.cos(x / 2.8) * (2.8 + z)
        return o
    parts += [label(words('SOAP', 1.5, (0, 3.0, 0), blue, .05))] + [turn('u', [(r, .0), (r, .03), (0, .04)], 32, polar(a, 2.77, y), polar(a, 1, 0), [aqua]) for a, y, r in ((-.5, 4.3, .24), (-.25, 4.5, .15), (.1, 4.35, .3), (.45, 4.5, .18), (-.6, 1.95, .16), (.5, 2.0, .24))]
    highs('bottle', parts)
    join('bottle_low', [turn('l', [(2.78, 0), (2.84, .5), (2.8, 4.9), (2.62, 6.2), (2.2, 7.2), (1.0, 8.15), (1.13, 8.4), (1.1, 9.15), (.4, 9.3), (.36, 9.9)], 12, (0, 0, 0), Y)] + bare(1.3, .5, .9, (0, 10.1, .1)) + bare(.5, .4, 1.3, (0, 10.1, 1.1), 'flrtu'))
    place('bottle', 4, cage=.14, dense=.36, hard=1)
    parts = [box('s', (6, 2.5, 4), (0, 1.25, 0), [yellow], .32, 5), box('s', (6.02, .85, 4.02), (0, 2.85, 0), [green], .2, 4)]
    for i in range(130):
        k, a, b, r = i % 4, rnd(i) - .5, rnd(i * 3 + 1), .05 + .15 * rnd(i * 5) ** 2
        at, way = [((a * 5.3, .2 + b * 2, 2), (0, 0, 1)), ((a * 5.3, .2 + b * 2, -2), (0, 0, -1)), ((3, .2 + b * 2, a * 3.3), (1, 0, 0)), ((-3, .2 + b * 2, a * 3.3), (-1, 0, 0))][k]
        parts.append(turn('o', [(r * 1.15, .0), (r, .012), (0, .012)], 14, at, way, [pore]))
    highs('sponge', parts)
    low = bare(6, 3.2, 4, (0, 1.66, 0), 'fblrt')
    join('sponge_low', low)
    place('sponge', 4, hard=1, cage=.25, dense=.32)
    parts = [turn('t', [(0, 0), (1.5, 0), (1.55, .08), (1.95, 2.9)], 64, (0, 0, 0), Y, [paint], soft=3), turn('t', [(1.93, 2.75), (2.06, 2.8), (2.1, 2.92), (2.02, 3.02), (1.9, 2.98), (1.85, 2.8)], 64, (0, 0, 0), Y, [white], soft=3), turn('t', [(1.9, 2.8), (0, 2.85)], 64, (0, 0, 0), Y, [fluff]), turn('t', [(1.66, .9), (1.72, .95), (1.74, 1.15), (1.70, 1.2)], 64, (0, 0, 0), Y, [white], soft=2)]
    parts += [turn('e', [(.2, 0), (.2, .08), (0, .1)], 24, (s * 1.9, 2.5, 0), (s, .1, 0), [chrome]) for s in (1, -1)] + [tube('h', [(math.cos(i / 8 * math.pi) * 2.0, 2.5 - math.sin(i / 8 * math.pi) * 1.5, math.sin(i / 8 * math.pi) * 1.45 + .1) for i in range(9)], .06, 10, 4, [chrome])]
    highs('bucket', parts)
    turn('bucket_low', [(1.55, 0), (1.95, 2.72), (2.1, 2.9), (1.9, 3.0), (.01, 2.9)], 12, (0, 0, 0), Y)
    place('bucket', 4, cage=.14, dense=.5)

    # ---------- the tall sign: half of it, and the drop on top
    parts = [box('b', (12.5, 9.6, .7), (6.25, 0, 0), [blue], .0), box('b', (11.9, 8.4, .3), (5.95, 0, .3), [navy], .05)]
    for a in (1, -1):
        parts += [box('b', (12.6, .6, 1.0), (6.3, a * 4.7, .05), [white], .2, 4), box('b', (12.3, .16, .3), (6.15, a * 4.25, .45), [chrome], .06, 3)] + [o for i in range(12) for o in socket(.16, (.5 + i, a * 4.7, .55), (0, 0, 1))]
    parts += [box('b', (.6, 9.9, 1.0), (12.3, 0, .05), [white], .2, 4), box('b', (.16, 8.6, .3), (11.9, 0, .45), [chrome], .06, 3)] + [o for i in range(8) for o in socket(.16, (12.3, i - 3.5, .55), (0, 0, 1))]
    highs('sign', parts)
    join('sign_low', [side([(0, -5, .56), (12.6, -5, .56), (12.6, 5, .56), (0, 5, .56)], (0, 0, 1)), side([(0, 5, .56), (12.6, 5, .56), (12.6, 5, -.45), (0, 5, -.45)], (0, 1, 0)), side([(0, -5, .56), (12.6, -5, .56), (12.6, -5, -.45), (0, -5, -.45)], (0, -1, 0)), side([(12.6, 5, .56), (12.6, -5, .56), (12.6, -5, -.45), (12.6, 5, -.45)], (1, 0, 0))])
    place('sign', 14, hard=1, cage=.3, dense=.3)
    tip = [(0, 0), (1.1, .25), (1.8, .9), (2.0, 1.75), (1.75, 2.7), (1.1, 3.9), (.45, 5.0), (.02, 5.8)]
    highs('drop', [turn('t', tip, 64, (0, 0, 0), Y, [aqua], soft=6)])
    turn('drop_low', tip, 9, (0, 0, 0), Y)
    place('drop', 3, cage=.2, dense=.35)

    # ---------- the town: one floor of a house, seen from one side (20 wide, 4.25 high), the shop below it, the roof, and a tree
    def windows(face, wide, n, shop=False):
        p = []
        for i in range(n):
            x = (i + .5 - n / 2) * wide / n
            if shop:
                p += [box('w', (wide / n - .7, 2.9, .2), (x, 1.75, .02), [glass], .03)] + frame(wide / n - .5, 3.1, (x, 1.75, .12), white, .2, .2) + [grid('a', lambda u, v, x=x: (x + (u - .5) * (wide / n - .2), 3.95 - v * .8, .15 + .95 * v), 8, 2, [paint, white], lambda u, v: int(u * 8) % 2, ring=False, flip=True)]
            else:
                p += [box('w', (2.1, 2.5, .1), (x, 2.2, .02), [glass], .02), box('w', (.12, 2.5, .16), (x, 2.2, .06), [white], .02), box('w', (2.1, .12, .16), (x, 2.5, .06), [white], .02), box('s', (2.9, .24, .5), (x, .78, .15), [white], .06)] + frame(2.5, 2.9, (x, 2.2, .08), white, .2, .2)
                p += [box('c', (.5, 2.3, .06), (x + s * .75, 2.2, .07), [[pink, yellow, aqua, white][i % 4]], .02) for s in (1, -1)]
                if i % 2:
                    p += [box('k', (2.3, .4, .5), (x, 1.05, .35), [earth], .05)] + [ball(.26, (x + q * .45, 1.38, .38), [leaf if q % 2 else pink], .8, 10) for q in (-2, -1, 0, 1, 2)]
        for o in p:
            o.data.transform(Matrix.Rotation(face[1], 4, 'Z') @ Matrix.Translation((0, -face[0], 0)))
        return p
    for name, shop in (('storey', False), ('shop', True)):
        highs(name, [box('b', (20, 4.25, 16), (0, 2.125, 0), [paint], 0)] + windows((8, 0), 20, 4, shop) + ([box('b', (20.3, .3, 16.3), (0, .15, 0), [grout], .05)] if shop else [box('b', (20.24, .2, 16.24), (0, .1, 0), [white], .04)]))
        bare(20.3, 4.25, 16.3, (0, 2.125, 0), 'f')[0].name = name + '_low'  # one side: the others are the same, a bit less wide
        place(name, 12, hard=1, cage=1.1 if shop else .6, dense=.24)
    highs('top', [box('b', (20.8, .9, 16.8), (0, .45, 0), [white], .15, 3), box('b', (21.1, .3, 17.1), (0, .85, 0), [paint], .1, 3)] + [box('d', (.5, .4, .3), ((i - 9.5) * 1.04, .45, 8.5), [paint], .05) for i in range(20)])
    join('top_low', bare(21.1, 1.0, 17.1, (0, .5, 0), 'flrt'))
    place('top', 12, hard=1, cage=.4, dense=.16)

    crown = [((0, 4.6, 0), 1.9), ((1.3, 4.0, .5), 1.35), ((-1.3, 4.1, -.3), 1.35), ((.2, 4.0, -1.3), 1.25), ((-.3, 3.9, 1.3), 1.25), ((.2, 6.0, .1), 1.3)]
    bits = []
    for i, (c, r) in enumerate(crown):
        for j in range(34):
            y = 1 - 2 * (j + .5) / 34
            a, q = j * 2.39996, math.sqrt(1 - y * y)
            bits.append(ball(r * (.26 + .08 * rnd(i * 40 + j)), (c[0] + math.cos(a) * q * r * .93, c[1] + y * r * .93, c[2] + math.sin(a) * q * r * .93), [], 1, 12))
    melt('tree', bits + [ball(r * .97, c, []) for c, r in crown], 100, mat('leaves', '#ffffff', 0, .7, team=1), .09, 2, up=(0, 1, 0), plain=[ball(r * 1.1, c, []) for c, r in crown], cage=.35)
    place('tree', 4, dense=.44)
    highs('trunk', [tube('t', [(0, -.1, 0), (.05, 1.5, 0), (0, 3.4, 0)], lambda v: .55 - .25 * v ** .5, 24, 10, [bark])] + [tube('t', [polar(a, .52, 0), polar(a + .2, .40, 1), polar(a, .33, 3.2)], .07, 8, 8, [earth]) for a in (0, 1.2, 2.5, 3.7, 5)])
    turn('trunk_low', [(.60, 0), (.42, 1.1), (.34, 3.4)], 6, (0, 0, 0), Y)
    place('trunk', 3, cage=.14, dense=.35)
