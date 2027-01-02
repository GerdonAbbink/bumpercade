# The things on and around Pixel Arcade: everything is made of glossy cubes, like toys inside an old game. Works like fair.py, which also has the shared helpers.
# Square things (the block in the middle, the towers of the wall) are one side here, four of them make the whole: round(set, name, 4) in map-look.js.
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'carts'))
import bpy
import fair
from fair import place, highs, long, dome, polar, round_
from kit import mat, mesh, tube, turn, box, join

DARK = '.'
shapes = {}


def many(name, list_, mats, bevel=.05, seg=3):
    """many boxes with soft edges in one mesh: (size, at, which material). Much faster than box() for each"""
    pts, faces, pick = [], [], []
    for size, at, m in list_:
        key = (*(round(s, 3) for s in size), bevel, seg)
        if key not in shapes:
            o = box('tmp', size, (0, 0, 0), (), min(bevel, min(size) * .45), seg)
            shapes[key] = [(v.co.x, v.co.z, -v.co.y) for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons]
            bpy.data.objects.remove(o)
        p, f = shapes[key]
        n = len(pts)
        pts += [(x + at[0], y + at[1], z + at[2]) for x, y, z in p]
        faces += [tuple(n + i for i in q) for q in f]
        pick += [m] * len(f)
    return mesh(name, pts, faces, mats, lambda i: pick[i])


def spin(list_):
    """the same boxes on all four sides. They are made for the side that looks along z"""
    out = []
    for (w, h, d), (x, y, z), m in list_:
        out += [((w, h, d), (x, y, z), m), ((d, h, w), (z, y, -x), m), ((w, h, d), (-x, y, -z), m), ((d, h, w), (-z, y, x), m)]
    return out


def side(name, prof):
    """one side of a square thing: prof = (how far out, height), from the floor up. It ends in the middle of the top"""
    pts, faces = [], []
    for r, y in prof:
        pts += [(-r, y, r), (r, y, r)] if r else [(0, y, 0)]
    for i in range(len(prof) - 1):
        a = i * 2
        faces.append((a, a + 1, a + 3, a + 2) if prof[i + 1][0] else (a, a + 1, a + 2))
    return mesh(name + '_low', pts, faces)


def lamps(n, step, y, out, m, r=.065):
    """round lamps that sit in the four sides of a square thing (G: lamps are round, and never loose in front of it)"""
    return [dome(r, (sx * out + (k * step if sz else 0), y, sz * out + (k * step if sx else 0)), (sx, 0, sz), [m], .5, 20) for sx, sz in ((0, 1), (0, -1), (1, 0), (-1, 0)) for k in [i - (n - 1) / 2 for i in range(n)]]


def solid(name, boxes, skip=()):
    """the light shape out of plain boxes: (size, at). skip: numbers of sides that nobody sees, 0 back 1 front 2 bottom 3 top 4 left 5 right"""
    pts, faces = [], []
    for (w, h, d), (x, y, z) in boxes:
        n = len(pts)
        pts += [(x + a * w / 2, y + b * h / 2, z + c * d / 2) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)]
        faces += [tuple(n + i for i in q) for k, q in enumerate([(0, 2, 6, 4), (1, 5, 7, 3), (0, 4, 5, 1), (2, 3, 7, 6), (0, 1, 3, 2), (4, 6, 7, 5)]) if k not in skip]
    return mesh(name + '_low', pts, faces)


def pixels(name, art, ink, s, deep=1, tall=None, bevel=.16):
    """a picture out of cubes of size s, one cube thick. tall: letters that stand out further"""
    cells = {(i, len(art) - 1 - j): c for j, r in enumerate(art) for i, c in enumerate(r) if c != DARK}
    at = lambda i, j: ((i + .5 - len(art[0]) / 2) * s, (j + .5) * s)
    mats = list(dict.fromkeys(ink.values()))
    many(name + '_high', [((s, s, s * deep * (tall or {}).get(c, 1)), (*at(i, j), 0), mats.index(ink[c])) for (i, j), c in cells.items()], mats, s * bevel)
    pts, seat, faces, d = [], {}, [], s * deep / 2
    def v(i, j, z):
        if (i, j, z) not in seat:
            seat[i, j, z] = len(pts)
            pts.append(((i - len(art[0]) / 2) * s, j * s, z * d))
        return seat[i, j, z]
    for i, j in cells:
        faces += [(v(i, j, 1), v(i + 1, j, 1), v(i + 1, j + 1, 1), v(i, j + 1, 1)), (v(i + 1, j, -1), v(i, j, -1), v(i, j + 1, -1), v(i + 1, j + 1, -1))]
        for a, b, p, q in ((1, 0, (1, 0), (1, 1)), (-1, 0, (0, 1), (0, 0)), (0, 1, (1, 1), (0, 1)), (0, -1, (0, 0), (1, 0))):
            if (i + a, j + b) not in cells:
                faces.append((v(i + p[0], j + p[1], 1), v(i + p[0], j + p[1], -1), v(i + q[0], j + q[1], -1), v(i + q[0], j + q[1], 1)))
    mesh(name + '_low', pts, faces)


def rnd(*a):
    q = math.sin(sum(v * k for v, k in zip(a, (12.9898, 78.233, 37.719)))) * 43758.5453
    return q - math.floor(q)


def cubes(w, h, d, at, s, pick, gap=0):
    """a box filled with cubes of about size s, only the ones you see. pick(i, j, k) gives the material"""
    n = [max(1, round(v / s)) for v in (w, h, d)]
    c = [v / m for v, m in zip((w, h, d), n)]
    return [((c[0] - gap, c[1] - gap, c[2] - gap), tuple(at[a] + ((i, j, k)[a] + .5 - n[a] / 2) * c[a] for a in range(3)), pick(i, j, k)) for i in range(n[0]) for j in range(n[1]) for k in range(n[2]) if i in (0, n[0] - 1) or j in (0, n[1] - 1) or k in (0, n[2] - 1)]


def build(bpy_):
    paint, joint = mat('paint', '#ffffff', 0, .22, team=1), mat('joint', '#1b1450', 0, .5)
    chrome, gold, deep = mat('chrome', '#e8ecf4', 1, .12), mat('gold', '#ffc838', 1, .22), mat('deep', '#e08a1c', 1, .34)
    navy, ink, teal, white = mat('navy', '#221a5e', 0, .35), mat('ink', '#0e0a28', 0, .4), mat('teal', '#12b5ac', 0, .22), mat('white', '#f6f4ff', 0, .28)
    red, rose, snow = mat('red', '#ff2f4c', 0, .2), mat('rose', '#ff9db4', 0, .2), mat('snow', '#ffffff', 0, .3, glow=.9)
    lamp, pink, cyan = mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('pink', '#ff2a85', 0, .25), mat('cyan', '#22d8f0', 0, .25, glow=.5)

    # ---------- a cube of the blocks that break, and the gold one on top of them
    def face_(f):  # the same on all six sides of a cube
        out = []
        for a in range(3):
            for s in (1, -1):
                for size, (x, y), z, m in f:
                    p, q = [0, 0, 0], [0, 0, 0]
                    p[a], p[(a + 1) % 3], p[(a + 2) % 3] = s * z, x, y
                    q[a], q[(a + 1) % 3], q[(a + 2) % 3] = size[2], size[0], size[1]
                    out.append((tuple(q), tuple(p), m))
        return out
    highs('cube', [box('b', (.94, .94, .94), (0, 0, 0), [paint], .085, 5), many('b', face_([((.66, .66, .02), (0, 0), .464, 1), ((.57, .57, .08), (0, 0), .462, 0)]), [paint, joint], .035, 4)])
    solid('cube', [((.95, .95, .95), (0, 0, 0))])
    place('cube', hard=1, cage=.06, dense=1.3)
    dot = [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]
    highs('bonus', [box('b', (.94, .94, .94), (0, 0, 0), [gold], .085, 5), many('b', face_([((.70, .70, .02), (0, 0), .464, 1)] + [((.19, .19, .08), (x * .2, y * .2), .466, 0) for x, y in dot]), [gold, deep], .03, 4)])
    solid('bonus', [((.95, .95, .95), (0, 0, 0))])
    place('bonus', hard=1, cage=.06, dense=1.3)

    # ---------- the block in the middle: it kicks and never breaks. One side of it
    gem = ['..w..', '.www.', 'wwwww', '.www.', '..w..']
    l = [((3.56, 1.30, .1), (0, 1.02, 1.84), 0), ((2.9, 1.04, .08), (0, 1.02, 1.90), 1), ((2.72, .88, .08), (0, 1.02, 1.915), 0)]
    l += [((.19, .19, .10), ((x - 2) * .20, 1.02 + (2 - y) * .20, 1.96), 2) for y, r in enumerate(gem) for x, c in enumerate(r) if c == 'w']
    l += [((.16, .16, .08), (s * (.84 + k * .22), 1.02, 1.95), 3) for s in (1, -1) for k in range(2)]
    l += [((.30, .30, .07), (s * 1.66, y, 1.91), 3) for s in (1, -1) for y in (.50, 1.54)]
    parts = [many('m', spin(l), [teal, ink, snow, gold], .035, 4), box('b', (3.96, .30, 3.96), (0, .15, 0), [navy], .05), box('b', (4.0, .07, 4.0), (0, .31, 0), [chrome], .03), box('b', (3.7, 1.6, 3.7), (0, 1.0, 0), [teal], .04)]
    parts += [box('b', (.30, 1.44, .30), (a * 1.79, 1.02, b * 1.79), [chrome], .07, 4) for a in (1, -1) for b in (1, -1)]
    parts += [box('b', (4.16, .30, 4.16), (0, 1.93, 0), [gold], .08, 5), box('b', (3.62, .06, 3.62), (0, 2.08, 0), [deep], .02), box('b', (3.42, .10, 3.42), (0, 2.09, 0), [gold], .04, 4)]
    top = [((.36, .08, .36), (x * .4, 2.13, z * .4), 0 if abs(x) + abs(z) < 3 else 1) for x in range(-3, 4) for z in range(-3, 4) if abs(x) + abs(z) < 5]
    parts += [many('t', top, [white, deep], .05, 4)] + lamps(12, .32, 1.93, 2.07, lamp)
    highs('mid', parts)
    side('mid', [(1.99, 0), (2.0, .34), (1.93, .38), (1.93, 1.74), (2.08, 1.80), (2.09, 2.05), (2.03, 2.10), (1.70, 2.14), (0, 2.16)])
    place('mid', hard=1, cage=.10, dense=1.35)

    # ---------- things out of one layer of cubes: coin, heart, and the ship that flies by
    slot = mat('slot', '#b4480e', 0, .3)
    pixels('coin', ['..gggg..', '.gggggg.', 'gggssggg', 'gggssggg', 'gggssggg', 'gggssggg', '.gggggg.', '..gggg..'], {'g': gold, 's': slot}, .25, 1, {'s': .7})
    place('coin', hard=1, cage=.09)
    pixels('heart', ['.rr.rr.', 'rwprrrr', 'rprrrrr', '.rrrrr.', '..rrr..', '...r...'], {'r': red, 'w': white, 'p': rose}, .25, 1.3)
    place('heart', hard=1, cage=.05)
    pixels('ship', ['.....ww.....', '....wbbw....', '....wwww....', '.r.wwwwww.r.', 'rwwwwrrwwwwr', 'rwwwwwwwwwwr', 'r...oyyo...r'], {'w': mat('hull', '#f6f4ff', 0, .28, glow=.55), 'b': cyan, 'r': red, 'o': pink, 'y': lamp}, .25, 1.6)
    place('ship', hard=1, cage=.05, dense=.6)

    # ---------- wall: half of it (inside and outside are the same), 2 long: glossy bricks, and a holder for the neon tube on top
    def bricks(z, y, rows, m, n=2, h=.40, wide=2):
        out = []
        for j in range(rows):
            w = wide / n
            for i in range(n + (j % 2)):
                x0, x1 = max(-wide / 2, -wide / 2 + (i - (j % 2) * .5) * w), min(wide / 2, -wide / 2 + (i + 1 - (j % 2) * .5) * w)
                out.append(((x1 - x0 - .05, h - .05, .16), ((x0 + x1) / 2, y + (j + .5) * h, z), m))
        return out
    parts = [box('b', (2, .60, 1.12), (0, .0, 0), [navy], .04), box('b', (2, 1.1, .92), (0, .72, 0), [joint], 0)]
    for s in (1, -1):
        parts += [many('b', bricks(s * .45, .36, 2, 0), [paint], .05, 4), box('b', (2, .06, .06), (0, .325, s * .53), [chrome], .02)]
        parts += [*[dome(.065, (x, .14, s * .55), (0, 0, s), [cyan], .5, 20) for x in (-.75, -.25, .25, .75)], turn('t', [(.10, -1), (.10, 1)], 24, (0, 1.24, s * .46), (1, 0, 0), [chrome], soft=2)]
    highs('wall', parts + [box('b', (2, .16, .94), (0, 1.25, 0), [navy], .04)] + [box('b', (.16, .10, .34), (x, 1.36, 0), [chrome], .03) for x in (-.5, .5)])
    long('wall', [(.56, -.3), (.56, .30), (.53, .36), (.53, 1.12), (.56, 1.20), (.55, 1.30), (.44, 1.34), (0, 1.35)], 2)
    place('wall', hard=1, cage=.07)
    # the cubes on top of the wall
    parts = [box('b', (.98, .66, .92), (0, .33, 0), [paint], .08, 5), many('b', spin([((.60, .36, .05), (0, .34, .45), 0)]), [paint], .04, 4), box('b', (.62, .06, .56), (0, .66, 0), [chrome], .03, 4)]
    highs('crown', parts)
    solid('crown', [((1.0, .68, .96), (0, .34, 0))], skip=(2,))
    place('crown', hard=1, cage=.06)

    # ---------- the foot under a red wall, and the holder of its three lights
    parts = [box('b', (2, 1.0, .96), (0, -.12, 0), [ink], .05), box('b', (2, .06, .3), (0, .40, 0), [chrome], .02)]
    for s in (1, -1):
        parts.append(many('c', [((.235, .235, .07), ((i - 3.5) * .25, -.12 + j * .25 + .12, s * .485), (i + j) % 2) for i in range(8) for j in range(2)], [red, navy], .03, 3))
    highs('kerb', parts)
    long('kerb', [(.51, -.3), (.51, .33), (.46, .39), (0, .42)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [chrome], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [navy], .04), box('b', (.26, .12, .22), (0, 2.37, 0), [red], .04)]
    highs('holder', parts + [box('b', (.24, .22, .20), (0, y, -.04), [ink], .04) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.23, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)

    # ---------- the square tower on every corner of the wall, and the tall one where a red wall starts. One side each
    parts = [box('b', (1.36, .70, 1.36), (0, 0, 0), [navy], .05), box('b', (1.20, .08, 1.20), (0, .39, 0), [chrome], .03), box('b', (1.06, 1.1, 1.06), (0, .9, 0), [joint], 0)]
    parts += [many('b', spin([((.46, .42, .1), (s * .27, y, .53), 0) for s in (1, -1) for y in (.65, 1.10)]), [teal], .05, 4), box('b', (1.34, .22, 1.34), (0, 1.46, 0), [gold], .06, 4)]
    highs('pillar', parts + [many('b', [((.38, .14, .38), (x * .42, 1.60, z * .42), (x + z) % 2) for x in (-1, 0, 1) for z in (-1, 0, 1)], [gold, deep], .05, 4)])
    side('pillar', [(.68, -.3), (.68, .33), (.58, .42), (.58, 1.33), (.67, 1.38), (.66, 1.56), (.60, 1.65), (0, 1.67)])
    place('pillar', hard=1, cage=.08)
    parts = [box('b', (1.44, 1.0, 1.44), (0, -.12, 0), [navy], .05), box('b', (1.30, .10, 1.30), (0, .43, 0), [chrome], .04), box('b', (1.0, 2.0, 1.0), (0, 1.4, 0), [ink], 0)]
    parts += [many('b', spin([((.355, .355, .1), ((i - 1) * .37, .67 + j * .37, .51), (i + j) % 2) for i in range(3) for j in range(5)]), [red, white], .05, 4), box('b', (1.38, .26, 1.38), (0, 2.56, 0), [gold], .07, 4)]
    parts += lamps(4, .28, 2.56, .68, lamp) + [box('b', (.94, .16, .94), (0, 2.76, 0), [chrome], .05, 4), turn('t', [(.50, 2.80), (.50, 2.92), (.44, 2.98), (.36, 3.0), (0, 3.0)], 48, (0, 0, 0), (0, 1, 0), [navy], soft=3)]
    highs('end', parts)
    side('end', [(.72, -.6), (.72, .36), (.58, .48), (.57, 2.40), (.70, 2.46), (.70, 2.66), (.50, 2.74), (.47, 2.98), (0, 3.0)])
    place('end', hard=1, cage=.10)

    # ---------- hills: a block with grass on top, and one of only earth. Both 4 x 2 x 4, and the middle is at 0
    clay, clod, shard = mat('clay', '#5b2f8c', 0, .42), mat('clod', '#47236f', 0, .5), mat('shard', '#8a55c4', 0, .25)
    earth = lambda i, j, k: 2 if rnd(i, j, k + 3) > .90 else int(rnd(i + 5, j, k) > .55)
    def soil(h, y):
        return many('e', cubes(3.98, h, 3.98, (0, y, 0), .5, earth), [clay, clod, shard], .05, 2)
    highs('soil', [soil(2, 0)])
    solid('soil', [((4, 2, 4), (0, 0, 0))], skip=(2,))
    place('soil', hard=1, cage=.06, dense=.34)
    l = [((.98, .5, .98), (i - 1.5, .74 + .05 * (rnd(i, k) > .5), k - 1.5), 0) for i in range(4) for k in range(4)]
    for i in range(8):  # grass hangs over the edge, in pixels
        l += spin([((.48, .5 * (1 + (rnd(i, 7) > .45)), .08), ((i - 3.5) * .5, .98 - .25 * (1 + (rnd(i, 7) > .45)) - .2, 1.98), 0)])
    highs('turf', [soil(1.6, -.2), many('g', l, [paint], .05, 3)])
    solid('turf', [((4, 2, 4), (0, 0, 0))], skip=(2,))
    place('turf', hard=1, cage=.10, dense=.5)

    # ---------- a tree of cubes
    leaf, moss, shine, bark, wood = mat('leaf', '#27b46c', 0, .28), mat('moss', '#1d8f5c', 0, .32), mat('shine', '#8df09a', 0, .25), mat('bark', '#8a5a3c', 0, .45), mat('wood', '#6d4430', 0, .5)
    green = lambda i, j, k: (lambda q: 2 if q > .90 else int(q > .55))(rnd(i * 3 + 1, j + 2, k * 2))
    layers = [((1.9, 2.9, 1.9), (0, 1.4, 0)), ((6.65, 1.9, 6.65), (0, 3.7, 0)), ((4.75, 1.9, 4.75), (0, 5.6, 0)), ((2.85, 1.9, 2.85), (0, 7.5, 0))]
    highs('tree', [many('t', cubes(*layers[0][0], layers[0][1], .95, lambda i, j, k: (i + j + k) % 2), [bark, wood], .07, 2)] + [many('t', cubes(*s, at, .95, green), [leaf, moss, shine], .09, 3) for s, at in layers[1:]])
    solid('tree', layers)
    place('tree', hard=1, cage=.10, dense=.30)

    # ---------- a cloud
    puff, blush, mist = mat('puff', '#ffffff', 0, .35, glow=.85), mat('blush', '#ffa6dc', 0, .35, glow=.75), mat('mist', '#e4d8ff', 0, .35, glow=.85)
    layers = [((15, 1.5, 4.5), (0, .75, 0)), ((18, 3.0, 6.0), (0, 3.0, 0)), ((12, 1.5, 4.5), (-.0, 5.25, 0)), ((6, 1.5, 3.0), (0, 6.75, 0))]
    highs('cloud', [many('c', cubes(*s, at, 1.5, (lambda i, j, k: 1) if n == 0 else (lambda i, j, k: 2 if rnd(i, j, k) > .8 else 0)), [puff, blush, mist], .16, 3) for n, (s, at) in enumerate(layers)])
    solid('cloud', layers)
    place('cloud', hard=1, cage=.10, dense=.16)

    # ---------- the castle: looks along z
    fair.spot[0] += 12
    stone, slate, mort, pane = mat('stone', '#9a84e6', 0, .3), mat('slate', '#7a64c8', 0, .34), mat('mort', '#3d2f86', 0, .5), mat('pane', '#ffd23e', 0, .3, glow=1)
    def masonry(w, h, d, at, a, b):  # bricks on the front, the sides and the top
        x, y, z = at
        out = [box('m', (w - .2, h, d - .2), (x, y + h / 2, z), [mort], 0)]
        l, rows = [], round(h / 1.0)
        for j in range(rows):
            for s, wide in ((0, w), (1, d), (-1, d)):
                n = round(wide / 2)
                for i in range(n + j % 2):
                    p, q = max(-wide / 2, -wide / 2 + (i - (j % 2) * .5) * wide / n), min(wide / 2, -wide / 2 + (i + 1 - (j % 2) * .5) * wide / n)
                    m, size, mid = int(rnd(i, j, s + x) > .6), q - p - .09, (p + q) / 2
                    l.append(((size, h / rows - .09, .3), (x + mid, y + (j + .5) * h / rows, z + d / 2 - .12), m) if not s else ((.3, h / rows - .09, size), (x + s * (w / 2 - .12), y + (j + .5) * h / rows, z + mid), m))
        return out + [many('m', l, [a, b], .07, 2)]
    parts = masonry(18, 10, 6, (0, 0, 0), stone, slate)
    parts += [many('m', [((1.5, 1.5, 6), (q * 2.6, 10.7, 0), 0) for q in range(-3, 4)], [stone], .12, 3)]
    low = [((18, 10, 6), (0, 5, 0))] + [((1.5, 1.5, 6), (q * 2.6, 10.7, 0)) for q in range(-3, 4)]
    def window(x, y, w, h, z):
        return [box('w', (w + .7, h + .7, .3), (x, y, z), [slate], .08), box('w', (w, h, .36), (x, y, z + .02), [pane], .05), box('w', (.16, h, .44), (x, y, z + .02), [mort], .03), box('w', (w, .16, .44), (x, y, z + .02), [mort], .03)]
    for x in (-10, 10):
        parts += masonry(6, 16.6, 6, (x, 0, 0), slate, stone) + [box('b', (6.7, .7, 6.7), (x, 16.3, 0), [gold], .15, 3), many('m', [((1.4, 1.5, 1.4), (x + i * 2.35, 17.3, k * 2.35), 0) for i in (-1, 0, 1) for k in (-1, 0, 1) if i or k], [stone], .14, 3)]
        parts += window(x, 11, 1.6, 2.6, 3.0) + window(x, 5, 1.2, 1.8, 3.0) + [box('p', (.3, 5.4, .3), (x, 19.4, 0), [chrome], .08), many('f', [((.6, .6, .3), (x + .45 + i * .6, 21.6 - j * .6 + .6 * (i % 2) * .3, 0), 0) for i in range(5) for j in range(3)], [pink], .07, 2)]
        low += [((6.1, 16, 6.1), (x, 8, 0)), ((6.7, .7, 6.7), (x, 16.3, 0)), ((.34, 5.4, .34), (x, 19.4, 0)), ((3.0, 2.0, .34), (x + 1.65, 21.1, 0))] + [((1.4, 1.5, 1.4), (x + i * 2.35, 17.3, k * 2.35)) for i in (-1, 1) for k in (-1, 1)] + [((1.4, 1.5, 1.4), (x + i * 2.35, 17.3, k * 2.35)) for i, k in ((0, 1), (1, 0), (-1, 0), (0, -1))]
    for q in (-5.5, 5.5):
        parts += window(q, 6.4, 1.5, 2.2, 3.0)
    parts += [box('g', (5.4, 7, .4), (0, 3.2, 3.0), [gold], .14), box('g', (4.4, 6.2, .5), (0, 3, 3.0), [ink], .05)] + [many('g', [((.18, 6.0, .14), (i * .7, 3, 3.26), 0) for i in range(-2, 3)] + [((4.3, .18, .14), (0, 1 + j * 1.4, 3.26), 0) for j in range(4)], [slate], .04, 2)]
    highs('castle', parts)
    solid('castle', low, skip=(2,))
    place('castle', hard=1, cage=.34, dense=.17)

    # ---------- the score: a case of 33.6 wide. The front of the screen is at 0, the middle of it at 0 too
    fair.spot[0] += 26
    parts = [box('b', (33.6, 6.6, 1), (0, 0, -.7), [navy], .2, 4), box('b', (32.4, 5.4, .2), (0, 0, -.16), [ink], .04)]
    parts += [box('b', (33.4, .34, .5), (0, s * 2.95, -.20), [chrome], .14, 4) for s in (1, -1)] + [box('b', (.34, 6.2, .5), (s * 16.5, 0, -.20), [chrome], .14, 4) for s in (1, -1)]
    parts += [box('b', (32.9, .5, .36), (0, 3.55, -.7), [navy], .08)] + [dome(.2, ((i - 15.5) * 1.0, 3.55, -.70 + s * .17), (0, 0, s), [cyan if i % 2 else pink], .4, 16) for i in range(32) for s in (1, -1)]
    for x in (12, -12):
        parts += [box('b', (1.5, 14, 1.5), (x, -8.5, -.8), [navy], .12)] + [box('b', (1.7, .4, 1.7), (x, -4.2 - i * 2, -.8), [chrome], .1, 3) for i in range(5)]
    highs('rack', parts)
    solid('rack', [((33.6, 6.6, 1.06), (0, 0, -.64)), ((32.9, .5, .4), (0, 3.55, -.7)), ((1.62, 11.4, 1.62), (12, -9.0, -.8)), ((1.62, 11.4, 1.62), (-12, -9.0, -.8))], skip=(2,))
    place('rack', hard=1, cage=.16, dense=.17)
    fair.spot[0] += 10
