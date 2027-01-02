# The pixel driver: a small person out of soft, shiny cubes. Stands where the racer sits, hands on the steering wheel (middle at 0, 1.40, .13).
# Parts: body takes the color of the driver on the jacket only. Skin and hair stay real (G).
from kit import *
from tops import place

Q, MID = .1, -.20  # Q: how big a cube is


def build(bpy):
    ink = {'skin': mat('skin', '#e3b48f', 0, .34), 'blush': mat('blush', '#dd9a7c', 0, .34), 'hair': mat('hair', '#54392a', 0, .28), 'light': mat('light', '#76503a', 0, .28), 'white': mat('white', '#fbf8f2', 0, .14), 'eye': mat('eye', '#231c2b', 0, .1), 'mouth': mat('mouth', '#b9614f', 0, .3), 'shirt': mat('shirt', '#f4f1ea', 0, .4),
           'coat': mat('coat', '#ffffff', 0, .4), 'seam': mat('seam', '#bcbcbc', 0, .44), 'lamp': mat('lamp', '#ffffff', 0, .25, team=1, glow=.6), 'legs': mat('legs', '#2f3a4c', 0, .5), 'gold': mat('gold', '#ffc53a', 1, .2)}
    ink['coat']['dye'] = ink['seam']['dye'] = 1
    names = list(ink)

    def solid(name, cells, x0, y0, z0, tuck=.985):
        """cells = {(i, j, k): what}. The detailed one is soft cubes, the light one only the outside, with the flat sides in one piece"""
        import bmesh
        seen = {c: m for c, m in cells.items() if any((c[0] + a, c[1] + b, c[2] + d) not in cells for a, b, d in ((1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)))}
        many(name + '_high', [((Q, Q, Q), (x0 + (i + .5) * Q, y0 + (j + .5) * Q, z0 + (k + .5) * Q), names.index(m)) for (i, j, k), m in seen.items()], list(ink.values()), .017, 4)
        pts, seat, faces = [], {}, []
        def v(*c):
            if c not in seat:
                seat[c] = len(pts)
                pts.append((x0 + c[0] * Q, y0 + c[1] * Q, z0 + c[2] * Q))
            return seat[c]
        for (i, j, k) in cells:
            for ax in range(3):
                for way in (0, 1):
                    n = [i, j, k]
                    n[ax] += 1 if way else -1
                    if tuple(n) in cells:
                        continue
                    a, b = (ax + 1) % 3, (ax + 2) % 3
                    q = []
                    for p, r in ((0, 0), (1, 0), (1, 1), (0, 1)):
                        c = [i, j, k]
                        c[ax] += way
                        c[a] += p
                        c[b] += r
                        q.append(v(*c))
                    faces.append(q if way else q[::-1])
        o = mesh(name + '_low', pts, faces)
        b = bmesh.new()
        b.from_mesh(o.data)
        bmesh.ops.dissolve_limit(b, angle_limit=.01, verts=b.verts, edges=b.edges)
        bmesh.ops.triangulate(b, faces=b.faces)
        b.to_mesh(o.data)
        b.free()
        o['hard'] = 1
        place(name, cage=.02, dense=1 if name == 'head' else .8)

    # ---------- head: 8 wide, 7 high, 8 deep, the upright corners cut off
    head = {}
    for i in range(8):
        for j in range(7):
            for k in range(8):
                x, z = min(i, 7 - i), min(k, 7 - k)
                if x + z < 1 or j == 6 and x + z < 2 or j == 0 and x + z < 2:
                    continue
                front = k >= 6
                m = 'skin'
                line = 5 if k > 5 else 3 if k > 3 else 2 if k > 2 else 1  # hair above this
                if j >= line:
                    m = 'light' if (i * 3 + k * 5 + j * 2) % 7 == 0 else 'hair'
                if k == 7 and j == 4 and i in (2, 6):  # a lock over the forehead
                    m = 'hair'
                if k == 7:
                    if j in (2, 3) and i in (1, 2, 5, 6):
                        m = 'eye' if i in (2, 5) else 'white'
                    if j == 1 and i in (1, 6):
                        m = 'blush'
                    if j == 1 and i in (3, 4):
                        m = 'mouth'
                head[i, j, k] = m
    for i in (-1, 8):  # ears
        head[i, 2, 4] = head[i, 3, 4] = 'skin'
    for i in range(2, 6):  # a tuft on top
        head[i, 7, 5 if i % 2 else 4] = 'light' if i == 3 else 'hair'
    solid('head', head, -.4, 1.58, MID - .4)

    # ---------- jacket, arms to the wheel, hands
    body = {}
    for i in range(6):
        for j in range(7):
            for k in range(4):
                if min(i, 5 - i) + min(k, 3 - k) < 1:
                    continue
                m = 'seam' if j in (2,) else 'coat'
                if j == 6:
                    if min(i, 5 - i) < 1:
                        continue
                    m = 'seam'
                if k == 3 and i in (2, 3):
                    m = 'shirt' if j > 2 else 'coat'
                if k == 3 and j == 4 and i == 4:
                    m = 'lamp'  # a badge
                if k == 0 and j in (4,):
                    m = 'lamp'  # a stripe on the back
                if j < 1:
                    m = 'legs'
                body[i, j, k] = m
    for s in (0, 1):
        f = lambda i: i if s else 5 - i
        for c, m in (((6, 5, 1), 'coat'), ((6, 5, 2), 'coat'), ((6, 4, 1), 'coat'), ((6, 4, 2), 'coat'), ((6, 4, 3), 'coat'), ((6, 3, 2), 'coat'), ((6, 3, 3), 'coat'), ((6, 4, 4), 'seam'), ((6, 3, 4), 'seam'), ((5, 4, 4), 'seam'), ((5, 4, 5), 'skin'), ((4, 4, 5), 'skin'), ((5, 5, 5), 'skin'), ((4, 5, 5), 'skin')):
            body[f(c[0]), c[1], c[2]] = m
    solid('body', body, -.3, .90, MID - .2)
    outward('head', 'body')
