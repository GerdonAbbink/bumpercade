# The things on and around Toy Town. Same way of working as fair.py, and the same helpers.
# New here: rough() gives a melted thing fur, letters() stands text on a part, also bent round a crayon.
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Matrix, Vector, noise
from fair import place, highs, wedge, long, round_, polar, ball, dome, TAU
from kit import mat, mesh, grid, tube, turn, box, join, melt, mix, outward

LETTERS = 'RACETOYSBUMP'


def letters(text, size, ink, deep=.04, move=None, bend=False):
    """text that looks along z, with its middle on 0. move(x, y, z): where each corner goes"""
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body, t.data.size, t.data.extrude, t.data.offset, t.data.align_x, t.data.align_y = text, size, deep, size * .022, 'CENTER', 'CENTER'
    t.data.bevel_depth, t.data.bevel_resolution = deep * .4, 2
    bpy.ops.object.convert(target='MESH')
    t = bpy.context.object
    if bend:  # cut in thin strips, or a wide letter sinks into the round side
        import bmesh
        b = bmesh.new()
        b.from_mesh(t.data)
        for k in range(-7, 8):
            bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, k * size / 14, 0), plane_no=(0, 1, 0))
        b.to_mesh(t.data)
        b.free()
    for v in t.data.vertices:
        x, y, z = v.co
        x, y, z = move(x, y, z) if move else (x, y, z)
        v.co = (x, -z, y)
    t.data.materials.clear()
    t.data.materials.append(ink)
    return t


def rough(o, size, high):
    """fur: small bumps on a finished mesh"""
    o.data.update()
    way = [v.normal.copy() for v in o.data.vertices]
    for v, n in zip(o.data.vertices, way):
        v.co += n * high * (noise.noise(v.co / size) + .6 * noise.noise(v.co / size * 2.3))


def crisp(name):
    """flat sides stay flat: without this the light runs over a whole brick as if it was a pillow"""
    o = bpy.data.objects[name + '_high']
    o.modifiers.new('m', 'WEIGHTED_NORMAL').weight = 100
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='m')


def rim(a, b, n=6):  # a square with round edges: how far out and how high, from the flat top to the middle of the edge
    return [(a - b + b * math.sin(i / n * TAU / 8), b * math.cos(i / n * TAU / 8) - b) for i in range(n + 1)]


def build(bpy_):
    paint = mat('paint', '#ffffff', 0, .26, team=1)
    wax = mat('wax', '#ffffff', 0, .5, team=1)
    fur = mat('fur', '#ffffff', 0, .85, team=1)
    cream, red, yellow, blue, green = mat('cream', '#fff3dc', 0, .34), mat('red', '#ec3a32', 0, .26), mat('yellow', '#ffc928', 0, .28), mat('blue', '#2f7fe8', 0, .26), mat('green', '#34b35e', 0, .28)
    plum, dark, chrome, gold = mat('plum', '#54437a', 0, .36), mat('dark', '#2a2140', 0, .45), mat('chrome', '#e8ecf4', 1, .12), mat('gold', '#ffc24a', 1, .24)
    wood, wood2, groove, paper = mat('wood', '#d9a063', 0, .48), mat('wood2', '#c98c50', 0, .5), mat('groove', '#8a5a34', 0, .6), mat('paper', '#fff6e4', 0, .7)
    lamp, soft, white = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('soft', '#ffeccb', 0, .8), mat('white', '#ffffff', 0, .25)

    # ---------- a stud of a brick, .33 wide and .24 high, with a B on it. All bricks use it
    parts = [turn('t', [(.30, -.05), (.33, -.02), (.33, .18), (.325, .205), (.305, .225), (.28, .23), (0, .23)], 64, (0, 0, 0), (0, 1, 0), [paint], soft=2)]
    parts.append(letters('B', .42, paint, .016, lambda x, y, z: (x, .235 + z, -y)))
    highs('stud', parts)
    c = [(math.sin(i / 10 * TAU) * k, y, math.cos(i / 10 * TAU) * k) for k, y in ((.335, 0), (.325, .235)) for i in range(10)]
    mesh('stud_low', c, [(i, (i + 1) % 10, (i + 1) % 10 + 10, i + 10) for i in range(10)] + [(10, 10 + i, 11 + i) for i in range(1, 9)])
    place('stud', cage=.05, dense=1.3)

    # ---------- wall: half of it, 2 long. Two rows of bricks, and a light plate on top where the studs stand
    parts = [box('b', (2, .62, 1.10), (0, -.04, 0), [plum], .03), box('b', (2, 1, .86), (0, .6, 0), [dark])]
    parts += [box('b', (.985, .385, 1.0), (x, .47, 0), [paint], .035, 4) for x in (-.5, .5)]
    parts += [box('b', (1.985, .385, 1.0), (0, .865, 0), [paint], .035, 4)]
    parts += [box('b', (1.99, .13, 1.06), (0, 1.13, 0), [cream], .035, 4)]
    highs('wall', parts)
    long('wall', [(.55, -.3), (.55, .25), (.505, .29), (.505, 1.05), (.535, 1.09), (.52, 1.185), (0, 1.2)], 2)
    crisp('wall')
    place('wall', hard=1, cage=.06)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.05, 1.0), (0, -.12, 0), [plum], .05)]
    for s in (1, -1):
        for i in range(4):
            parts.append(mesh('c', [(x, y, s * .505) for x, y in (((i - 2) * .5 + .02, -.1), ((i - 2) * .5 + .27, -.1), ((i - 2) * .5 + .42, .28), ((i - 2) * .5 + .17, .28))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
    highs('kerb', parts + [box('b', (1.99, .07, .8), (0, .405, 0), [cream], .03)])
    long('kerb', [(.51, -.3), (.51, .36), (.44, .44), (0, .445)], 2)
    crisp('kerb')
    place('kerb', hard=1, cage=.06)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [yellow], .05, 4), box('b', (.34, .16, .34), (0, .46, 0), [blue], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [plum], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    crisp('holder')
    place('holder', hard=1, cage=.09)

    # ---------- the round brick on every corner of the wall, and the tower where a red wall starts
    parts = [turn('t', [(.66, -.3), (.66, .25), (.64, .28)], 64, (0, 0, 0), (0, 1, 0), [plum], soft=3), turn('t', [(.60, .26), (.625, .30), (.625, 1.16), (.60, 1.20), (.3, 1.205)], 64, (0, 0, 0), (0, 1, 0), [cream], soft=3),
             turn('t', [(.34, 1.19), (.36, 1.22), (.36, 1.40), (.33, 1.44), (0, 1.445)], 48, (0, 0, 0), (0, 1, 0), [cream], soft=3)]
    highs('pillar', parts)
    wedge('pillar', [(.66, -.3), (.66, .25), (.635, .30), (.635, 1.19), (.37, 1.21), (.36, 1.43), (0, 1.45)], 2, 4)
    place('pillar', cage=.08)
    parts = [turn('t', [(.74, -.6), (.74, .34), (.70, .40), (.60, .42)], 64, (0, 0, 0), (0, 1, 0), [plum], soft=3)]
    for i, m in enumerate((red, yellow, blue, cream)):  # wooden rings on a stick
        y = .68 + i * .54
        parts.append(turn('t', [(.34 + .28 * math.cos(k / 24 * TAU), y + .27 * math.sin(k / 24 * TAU)) for k in range(25)], 64, (0, 0, 0), (0, 1, 0), [m]))
    parts += [turn('t', [(.50, 2.50), (.60, 2.60), (.60, 2.78), (.52, 2.86), (.40, 2.90), (.38, 3.0)], 64, (0, 0, 0), (0, 1, 0), [red], soft=3), turn('t', [(.40, .4), (.40, 2.6)], 32, (0, 0, 0), (0, 1, 0), [wood])]
    highs('end', parts)
    wedge('end', [(.75, -.6), (.75, .36), (.56, .46), (.63, .68), (.52, .95), (.63, 1.22), (.52, 1.49), (.63, 1.76), (.52, 2.03), (.63, 2.30), (.50, 2.54), (.61, 2.62), (.60, 2.78), (.38, 3.02)], 3, 4)
    place('end', cage=.09)

    # ---------- bumper post: a tower of rings, as babies have. Made for a post of 1.2
    R = lambda c, r, h, y, m: turn('t', [(c + r * math.cos(k / 32 * TAU), y + h * math.sin(k / 32 * TAU)) for k in range(33)], 96, (0, 0, 0), (0, 1, 0), [m])
    parts = [turn('t', [(0, 0), (1.22, 0), (1.25, .03), (1.25, .17), (1.20, .22), (.9, .25)], 96, (0, 0, 0), (0, 1, 0), [wood], soft=2), R(.90, .36, .32, .56, paint), R(.80, .29, .25, 1.10, cream), R(.68, .25, .23, 1.55, yellow),
             turn('t', [(.62, .2), (.62, 1.7)], 64, (0, 0, 0), (0, 1, 0), [dark]), turn('t', [(.60, 1.70), (.64, 1.80), (.62, 1.92), (.52, 1.99), (.45, 2.00), (.44, 2.07), (.38, 2.10), (.30, 2.08)], 64, (0, 0, 0), (0, 1, 0), [red], soft=4), ball(.34, (0, 2.16, 0), [lamp], .9, 32)]
    parts += round_(12, lambda a, i: dome(.07, polar(a, 1.07, 1.10), polar(a, 1, 0), [red if i % 2 else blue], .5))
    highs('post', parts)
    wedge('post', [(1.26, 0), (1.26, .18), (1.02, .27), (1.24, .42), (1.27, .58), (1.19, .76), (.98, .90), (1.09, 1.03), (1.09, 1.18), (.86, 1.34), (.94, 1.50), (.92, 1.64), (.66, 1.77), (.63, 1.93), (.45, 2.03), (.34, 2.14), (.20, 2.42), (0, 2.48)], 4, 4)
    place('post', cage=.10)

    # ---------- ramp: goes up along z, from 0 to 1, 4.6 wide and 1.8 long. The game makes it longer
    tilt = math.atan2(1, 1.8)
    parts = [mesh('w', [(s * 2.24, y, z) for s in (1, -1) for y, z in ((-.05, -.86), (-.05, .86), (.91, .86))], [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], [blue], smooth=False),
             box('p', (4.5, .08, 2.04), (0, .46, .0), [yellow], .02, 3, tilt=(-tilt, 0, 0))]
    at = lambda x, t, up=.0: (x, t + up, (t - .5) * 1.8)
    for i in range(3):  # arrows that point up
        t = .10 + i * .29
        p = [(-1.5, t), (0, t + .16), (1.5, t), (1.5, t + .13), (0, t + .29), (-1.5, t + .13)]
        q = [at(x, k, u) for u in (.0, .035) for x, k in p]
        parts.append(mesh('v', q, [(11, 10, 7, 6), (10, 9, 8, 7)] + [(k + 6, (k + 1) % 6 + 6, (k + 1) % 6, k) for k in range(6)], [red if i % 2 else cream], smooth=False))
    for s in (1, -1):
        parts += [box('p', (.16, .13, 2.05), (s * 2.21, .48, 0), [cream], .04, 3, tilt=(-tilt, 0, 0))] + [dome(.05, at(s * 2.21, (i + .5) / 6, .07), (0, 1, -.55), [red]) for i in range(6)]
    parts += [box('b', (.66, .5, .05), ((i - 2.5) * .74, .40, .865), [(red, yellow, cream)[i % 3]], .04, 3) for i in range(6)] + [tube('e', [(-2.3, .965, .88), (2.3, .965, .88)], .045, 16, 2, [cream])]
    highs('ramp', parts)
    c = [(s * 2.3, y, z) for s in (1, -1) for y, z in ((0, -.93), (0, .9), (1.01, .9))]
    mesh('ramp_low', c, [(2, 1, 0), (3, 4, 5), (2, 5, 4, 1), (0, 3, 5, 2)])
    crisp('ramp')
    place('ramp', hard=1, cage=.09)

    # ---------- bricks that lie around: a small one of 4 x 2, and a big one for the towers, 1 x 1 x 1, that the game makes larger
    def body(name, w, h, d, bev, **set):
        highs(name, [box('b', (w, h, d), (0, h / 2, 0), [paint], bev, 5)])
        crisp(name)
        b = bev * .7
        ring = lambda k, y: [(a * (w / 2 - k), y, c * (d / 2 - k)) for a, c in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        p = ring(0, 0) + ring(0, h - b) + ring(b, h)
        mesh(name + '_low', p, [(k + i, k + (i + 1) % 4, k + (i + 1) % 4 + 4, k + i + 4) for k in (0, 4) for i in range(4)] + [(8, 9, 10, 11)])
        place(name, cage=.05, hard=1, **set)
    body('brick', 4, 1.1, 2, .07)
    body('big', 10, 3, 4, .16, dense=.4)

    # ---------- a marble with a swirl, and a big ball with panels. Both 1 wide from the middle
    def swirl(u, v):
        k = math.sin(u * 2 * TAU + math.sin(v * 7) * 1.3 + v * 5)
        return 1 if k > .55 else 0
    sphere = lambda r: (lambda u, v: (math.sin(u * TAU) * math.sin(v * math.pi) * r, -math.cos(v * math.pi) * r, math.cos(u * TAU) * math.sin(v * math.pi) * r))
    highs('marble', [grid('g', sphere(1), 256, 128, [paint, cream], swirl)])
    half = [(math.sin(i / 7 * math.pi) * 1.01 + (.01 if i in (0, 7) else 0), -math.cos(i / 7 * math.pi) * 1.01) for i in range(8)]
    wedge('marble', half, 6, 2)
    place('marble', cage=.06, dense=.8)
    def panel(u, v):
        return sphere(1 - .018 * max(0, 1 - abs((u * 6 + .5) % 1 - .5) * 14) * math.sin(v * math.pi))(u, v)  # a seam between two panels
    parts = [grid('g', panel, 480, 96, [paint, cream], lambda u, v: int(u * 6) % 2)]
    parts += [turn('t', [(.22, 0), (.22, .02), (.19, .035), (0, .04)], 48, (0, s * .975, 0), (0, s, 0), [yellow], soft=2) for s in (1, -1)]
    parts += [turn('t', [(.07, 0), (.065, .02), (0, .025)], 24, (0, 1.01, 0), (0, 1, 0), [red])]
    highs('ball', parts)
    half = [(math.sin(i / 10 * math.pi) * 1.01 + (.01 if i in (0, 10) else 0), -math.cos(i / 10 * math.pi) * 1.01) for i in range(11)]
    wedge('ball', half, 8, 3)
    place('ball', cage=.06, dense=1.5)

    # ---------- a crayon, one of 3 equal pieces, 16 high
    parts = [turn('t', [(0, 0), (1.40, 0), (1.48, .08), (1.48, 12.9), (1.40, 13.0), (1.06, 13.05), (.98, 13.15), (.46, 15.75), (.38, 15.92), (0, 15.95)], 96, (0, 0, 0), (0, 1, 0), [wax], soft=4),
             turn('t', [(1.53, 1.4), (1.55, 1.45), (1.55, 11.6), (1.53, 11.65), (1.48, 11.66)], 96, (0, 0, 0), (0, 1, 0), [paper], soft=3)]
    parts += [turn('t', [(1.555, y), (1.57, y + .03), (1.57, y + h - .03), (1.555, y + h)], 96, (0, 0, 0), (0, 1, 0), [wax], soft=1) for y, h in ((1.75, .9), (2.85, .2), (10.0, .2), (10.4, .9))]
    def bent(x, y, z):  # the text runs up, round the crayon
        a = -y / 1.57
        return polar(a, 1.565 + z, 6.5 + x)
    def turned(k):
        t = letters('BUMPER', 1.75, wax, .02, bent, True)
        t.data.transform(Matrix.Rotation(k * TAU / 3, 4, 'Z'))
        return t
    highs('crayon', parts + [turned(k) for k in range(3)])
    wedge('crayon', [(1.57, 0), (1.57, 12.95), (1.03, 13.08), (.45, 15.85), (0, 15.97)], 4, 3)
    place('crayon', cage=.14, dense=.32)

    # ---------- a block with letters: the frame of one side (the game turns it round 5 times), and the letters that fit in it. 8 wide
    A, B, H = 4, .5, 2.9
    edge = rim(A, B)
    sq = lambda k, z: [(-k, -k, z), (k, -k, z), (k, k, z), (-k, k, z)]
    rows = [(H - .12, A - .30), (H - .02, A - .30), (H + .0, A - .27), (H + .0, A - .06), (H + .03, A - .015), (H + .08, A)] + [(r, A + h) for r, h in edge]
    pts = [p for r, z in rows for p in sq(r, z)]
    faces = [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(len(rows) - 1) for i in range(4)]
    o = mesh('f', pts, [f[::-1] for f in faces], [paint])
    highs('frame', [o] + [dome(.13, (a * 3.4, b * 3.4, A - .02), (0, 0, 1), [cream], .4) for a in (1, -1) for b in (1, -1)])
    mesh('frame_low', sq(H, A - .1) + sq(A - B, A) + sq(A - B * .29, A - B * .29), [(j + i, j + (i + 1) % 4, j + 4 + (i + 1) % 4, j + 4 + i)[::-1] for j in (0, 4) for i in range(4)])
    crisp('frame')
    place('frame', hard=1, cage=.3, dense=.4)
    for t in LETTERS:
        n = 'letter' + t
        highs(n, [mesh('p', sq(3.2, A - .25), [(0, 1, 2, 3)], [wood], smooth=False), letters(t, 6.2, paint, .10, lambda x, y, z: (x, y, z + A - .2))] + [box('l', (5.9, .03, .02), (0, (k - 3.5) * .72, A - .25), [wood2], 0) for k in range(8)])
        mesh(n + '_low', sq(H, A - .1), [(0, 1, 2, 3)])
        place(n, cage=.25, dense=.30)

    # ---------- a teddy bear that sits, 10 high
    S = lambda r, at, k=(1, 1, 1): grid('s', lambda u, v: tuple(at[i] + r * k[i] * c for i, c in enumerate((math.sin(u * TAU) * math.sin(v * math.pi), -math.cos(v * math.pi), math.cos(u * TAU) * math.sin(v * math.pi)))), 32, 16)
    def skin():
        l = [S(2.6, (0, 2.7, 0), (1, 1.06, .92)), S(2.25, (0, 6.7, .25), (1.08, .95, .96)), S(.95, (0, 6.2, 2.15), (1.1, .85, .8))]
        for s in (1, -1):
            l += [S(.85, (s * 1.75, 8.45, .1), (1, 1, .55)), tube('a', [(s * 2.0, 4.2, .2), (s * 3.0, 3.3, .9), (s * 3.1, 2.2, 1.7)], lambda v: mix(.72, .85, v), 20, 8), S(.88, (s * 3.1, 2.1, 1.75)), tube('l', [(s * 1.3, 1.1, .6), (s * 2.0, .95, 2.2), (s * 2.35, .95, 3.4)], lambda v: mix(1.05, .95, v), 20, 8), S(1.15, (s * 2.4, 1.2, 3.7), (1, 1.05, .65))]
        return l
    o = melt('bear', skin(), 620, fur, .09, 6, up=(0, 0, 1), plain=skin(), cage=.3)
    rough(o, .16, .05)
    c = []
    for s in (1, -1):
        c += [turn('q', [(.78, 0), (.74, .06), (.5, .10), (0, .12)], 40, (s * 2.42, 1.2, 4.40), (s * .05, 0, 1), [soft], soft=2), S(.52, (s * 1.75, 8.45, .42), (1, 1, .35)), ball(.27, (s * .85, 7.15, 2.28), [dark]), ball(.08, (s * .85 + .09, 7.27, 2.52), [white])]
        c[-3].data.materials.append(soft)  # the inside of the ear
    belly = S(1.75, (0, 2.9, 1.02), (1, 1.1, .82))
    snout = S(.80, (0, 6.15, 2.45), (1.1, .85, .75))
    for q in (belly, snout):
        q.data.materials.append(soft)
    c += [belly, snout, S(.34, (0, 6.55, 3.02), (1.3, .8, .6)), tube('m', [(-.45, 5.95, 2.98), (-.2, 5.80, 3.03), (0, 6.0, 3.06), (.2, 5.80, 3.03), (.45, 5.95, 2.98)], .045, 10, 6, [dark]), tube('m', [(0, 6.45, 3.08), (0, 6.0, 3.06)], .04, 10, 3, [dark])]
    c[-3].data.materials.append(dark)
    join('bear_high.001', c)
    place('bear', dense=.42)
    def bow(u, v, s, grow=0):
        k = math.sin(min(1, .12 + v * 1.1) * math.pi * .62) * (1 - .25 * max(0, v - .85) / .15)
        fold = .06 * math.sin(u * TAU * 4) * (1 - v) * (not grow)
        return s * (.12 + v * 1.35), 4.62 + math.cos(u * TAU) * (.18 + .55 * k + fold) * (1 + grow), 2.1 + s * math.sin(u * TAU) * (.16 + .22 * k + fold) * (1 + grow) - .25 * v
    parts = [grid('b', lambda u, v, s=s: bow(u, v, s), 96, 24, [red], cap=(True, True)) for s in (1, -1)] + [S(.36, (0, 4.62, 2.16), (.85, 1, .8))]
    parts[-1].data.materials.append(red)
    highs('bow', parts)
    low = [grid('l', lambda u, v, s=s: bow(u, v, s, .04), 8, 3, cap=(False, True)) for s in (1, -1)] + [turn('l', [(.20, -.34), (.33, 0), (.20, .34)], 8, (0, 4.62, 2.16), (0, 1, 0))]
    join('bow_low', low)
    outward('bow_')
    place('bow', cage=.1, dense=.5)

    # ---------- the wooden train: all parts stand on the track, the front looks along z
    bare = lambda w, h, d, at, b=0: box('l', (w, h, d), at, (), b, 1)
    def deck():
        return [box('b', (4, .7, 6.4), (0, 1.3, 0), [wood], .14, 4), box('b', (4.03, .08, 6.43), (0, 1.3, 0), [wood2], .03)] + [turn('t', [(.34, 0), (.34, .12), (.28, .18), (0, .19)], 32, (0, 1.3, s * 3.2), (0, 0, s), [chrome], soft=2) for s in (1, -1)]
    parts = deck() + [box('b', (3.6, 2.6, 5.4), (0, 2.9, 0), [paint], .16, 5), box('b', (3.0, .1, 4.8), (0, 4.19, 0), [dark], .03), box('b', (3.76, .28, 5.56), (0, 4.16, 0), [cream], .1, 4), box('b', (3.2, .3, 5.0), (0, 4.22, 0), [dark], .03)]
    for s in (1, -1):
        parts += [turn('t', [(.80, 0), (.80, .05), (.74, .09), (.64, .09), (.60, .05), (0, .05)], 48, (s * 1.79, 2.9, z), (s, 0, 0), [cream], soft=2) for z in (-1.5, 1.5)]
        parts += [turn('t', [(.40, 0), (.38, .05), (0, .07)], 5, (s * 1.84, 2.9, z), (s, 0, 0), [yellow]) for z in (-1.5, 1.5)]
        parts += [box('b', (2.4, 1.3, .1), (0, 2.9, s * 2.7), [cream], .04)]
    highs('wagon', parts)
    low = [bare(4.02, .72, 6.44, (0, 1.3, 0), .1), bare(3.72, 2.62, 5.52, (0, 2.98, 0), .1)]
    join('wagon_low', low)
    crisp('wagon')
    place('wagon', hard=1, cage=.14, dense=.5)
    parts = deck() + [turn('t', [(0, -2.15), (1.5, -2.15), (1.6, -2.05), (1.6, 1.95), (1.5, 2.08), (1.2, 2.12), (0, 2.12)], 64, (0, 3.2, 1), (0, 0, 1), [paint], soft=2)] + [turn('t', [(1.58, -.14), (1.68, -.10), (1.68, .10), (1.58, .14)], 64, (0, 3.2, z), (0, 0, 1), [gold]) for z in (.4, 1.6, 2.8)]
    parts += [turn('t', [(.62, 0), (.62, .22), (.54, .28), (.48, .2), (0, .2)], 40, (0, 3.5, 3.1), (0, 0, 1), [gold], soft=2), dome(.47, (0, 3.5, 3.28), (0, 0, 1), [lamp], .4), tube('m', [(-.75, 2.65, 3.13), (-.4, 2.40, 3.15), (0, 2.30, 3.15), (.4, 2.40, 3.15), (.75, 2.65, 3.13)], .07, 10, 6, [dark])]
    parts += [box('b', (3.8, 4.8, 2.4), (0, 4, -2), [blue], .14, 5), box('b', (4.4, .5, 3.0), (0, 6.6, -2), [yellow], .2, 5), turn('t', [(.5, 0), (.46, .9), (.62, 1.5), (.92, 2.0), (.92, 2.25), (.80, 2.3), (.66, 2.2), (.5, 1.9), (0, 1.9)], 48, (0, 4.6, 2), (0, 1, 0), [yellow], soft=3), dome(.55, (0, 4.7, .55), (0, 1, 0), [gold], 1)]
    for s in (1, -1):
        parts += [box('b', (.12, 1.7, 1.5), (s * 1.88, 5.1, -2), [cream], .05), box('b', (.14, 1.4, 1.2), (s * 1.90, 5.1, -2), [dark], .05), box('b', (1.0, 1.1, .1), (s * 1.2, 5.55, -.79), [cream], .04), box('b', (.76, .86, .12), (s * 1.2, 5.55, -.77), [dark], .04), box('b', (.1, 1.5, 1.6), (s * 1.88, 2.9, -2), [yellow], .05)]
    parts += [box('b', (2.0, 1.4, .1), (0, 5.1, -3.2), [cream], .05), box('b', (1.7, 1.1, .12), (0, 5.1, -3.2), [dark], .05)]
    highs('loco', parts)
    low = [bare(4.02, .72, 6.44, (0, 1.3, 0), .1), bare(3.84, 4.84, 2.44, (0, 4, -2)), bare(4.42, .52, 3.02, (0, 6.6, -2), .14),
           turn('l', [(1.64, -2.0), (1.64, 2.0), (1.45, 2.14), (.01, 2.2)], 14, (0, 3.2, 1), (0, 0, 1)), turn('l', [(.52, 0), (.48, .9), (.93, 2.0), (.90, 2.28), (.01, 2.2)], 10, (0, 4.6, 2), (0, 1, 0)), turn('l', [(.56, 0), (.42, .40), (.01, .58)], 8, (0, 4.7, .55), (0, 1, 0))]
    join('loco_low', low)
    crisp('loco')
    place('loco', hard=1, cage=.22, dense=.45)
    parts = [turn('t', [(.9, -.30), (1.0, -.22), (1.0, .18), (.94, .28), (.80, .30), (.72, .24), (0, .24)], 64, (0, 0, 0), (1, 0, 0), [red], soft=2), turn('t', [(.30, .2), (.28, .36), (0, .38)], 32, (0, 0, 0), (1, 0, 0), [yellow], soft=2)]
    parts += round_(5, lambda a, i: dome(.14, (.24, math.cos(a) * .52, math.sin(a) * .52), (1, 0, 0), [cream], .5))
    highs('wheel', parts)
    turn('wheel_low', [(1.0, -.28), (1.01, .2), (.92, .31), (.01, .33)], 18, (0, 0, 0), (1, 0, 0))
    place('wheel', cage=.1, dense=.6)

    # ---------- a piece of the track, 8 long
    parts = [box('b', (7.94, .36, 5.2), (0, .07, 0), [wood], .08, 4)] + [box('b', (7.96, .04, .62), (0, .245, s * 2), [groove], .015) for s in (1, -1)] + [box('b', (7.9, .02, .05), (0, .252, z), [wood2]) for z in (-1.2, -.5, .3, 1.1)]
    parts += [turn('t', [(.50, 0), (.50, .012), (.42, .014)], 40, (3.2, .25, 0), (0, 1, 0), [groove]), box('b', (.5, .02, .36), (3.8, .252, 0), [groove])]
    highs('rail', parts)
    mesh('rail_low', [(x * 4, y, z) for y, z in ((-.1, 2.62), (.25, 2.58), (.25, -2.58), (-.1, -2.62)) for x in (-1, 1)], [(0, 1, 3, 2), (2, 3, 5, 4), (4, 5, 7, 6)])
    crisp('rail')
    place('rail', hard=1, cage=.08, dense=.4)
