# Helpers for the part files of the carts. All places are as in the game: x to the side, y up, z to the front. A shape is a function, so the detailed and the light one are the same shape with more or fewer corners.
import math
import bpy

mix = lambda a, b, k: a + (b - a) * k
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))


def mat(name, color, metal=0, rough=.4, team=0, glow=0):
    """color: as you see it (#hex)"""
    lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*[lin(int(color[i:i + 2], 16) / 255) for i in (1, 3, 5)], 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    m['team'], m['glow'] = team, glow
    return m


def mesh(name, pts, faces, mats=(), pick=None, smooth=True):
    me = bpy.data.meshes.new(name)
    me.from_pydata([(x, -z, y) for x, y, z in pts], [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    for m in mats:
        me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    if pick:
        me.polygons.foreach_set('material_index', [pick(i) for i in range(len(me.polygons))])
    return o


def grid(name, f, nu, nv, mats=(), pick=None, ring=True, cap=(False, False), flip=False, vs=None):
    """f(u, v) gives a point, u goes round (ring). pick(u, v) gives the number of the material. cap: close the start and the end. vs: the v of each row"""
    vs = vs or [j / nv for j in range(nv + 1)]
    nv, w = len(vs) - 1, nu if ring else nu + 1
    pts = [f(i / nu, v) for v in vs for i in range(w)]
    faces, at = [], []
    for j in range(nv):
        for i in range(nu):
            a, b = j * w + i, j * w + (i + 1) % w
            q = (a, b, b + w, a + w)
            faces.append(q[::-1] if flip else q)
            at.append(((i + .5) / nu, (vs[j] + vs[j + 1]) / 2))
    for on, j in ((cap[0], 0), (cap[1], nv)):
        if on:
            row = [j * w + i for i in range(nu)]
            pts.append(tuple(sum(pts[k][q] for k in row) / nu for q in range(3)))
            for i in range(nu):
                q = (len(pts) - 1, row[i], row[(i + 1) % nu])
                faces.append(q if (j > 0) != flip else q[::-1])
                at.append(((i + .5) / nu, vs[j]))
    return mesh(name, pts, faces, mats, (lambda i: pick(*at[i])) if pick else None)


def tube(name, pts, r, sides, per, mats=(), cap=(True, True)):
    """a pipe through points. r: a number, or a function of how far along (0 to 1). per: pieces between two points"""
    from mathutils import Vector
    P = [Vector(p) for p in pts]
    def at(t):
        t = min(len(P) - 1 - 1e-6, max(0, t * (len(P) - 1)))
        i, k = int(t), t - int(t)
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        return .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)
    frames, side = [], None
    n = per * (len(P) - 1)
    for j in range(n + 1):
        t = j / n
        way = (at(min(1, t + .01)) - at(max(0, t - .01))).normalized()
        side = ((side if side else (Vector((0, 1, 0)) if abs(way.y) < .9 else Vector((1, 0, 0)))) )
        side = (side - way * side.dot(way)).normalized()
        frames.append((at(t), side.copy(), way.cross(side)))
    def f(u, v):
        p, a, b = frames[round(v * n)]
        q = u * 2 * math.pi
        k = r(v) if callable(r) else r
        return tuple(p + a * math.cos(q) * k + b * math.sin(q) * k)
    return grid(name, f, sides, n, mats, cap=cap)


def turn(name, prof, sides, at, way, mats=(), pick=None, soft=1):
    """a round thing: prof = [(how far from the middle, how far along the way)], turned round the line through at. soft: pieces between two points"""
    from mathutils import Vector
    w = Vector(way).normalized()
    a = w.cross(Vector((0, 1, 0)) if abs(w.y) < .9 else Vector((1, 0, 0))).normalized()
    b = w.cross(a)
    n = len(prof) - 1
    def f(u, v):
        t = v * n
        i = min(n - 1, int(t + 1e-9))
        r, h = mix(prof[i][0], prof[i + 1][0], t - i), mix(prof[i][1], prof[i + 1][1], t - i)
        q = u * 2 * math.pi
        return tuple(Vector(at) + w * h + (a * math.cos(q) + b * math.sin(q)) * r)
    return grid(name, f, sides, n * soft, mats, pick)


def box(name, size, at, mats=(), bevel=0, seg=3, tilt=(0, 0, 0), taper=None):
    """tilt: turned round x, y, z in radians. taper(x, y, z): moves a corner (places from -1 to 1)"""
    from mathutils import Euler, Vector
    c = [(x, y, z) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    e = Euler(tilt, 'XYZ')
    pts = []
    for p in c:
        q = taper(*p) if taper else p
        pts.append(tuple(e.to_matrix() @ Vector([q[i] * size[i] / 2 for i in range(3)]) + Vector(at)))
    o = mesh(name, pts, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mats, smooth=bool(bevel))
    if bevel:
        m = o.modifiers.new('b', 'BEVEL')
        m.width, m.segments, m.limit_method = bevel, seg, 'NONE'
        m.harden_normals = False
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='b')
    return o


def outward(*names):
    """faces look to the outside"""
    for o in bpy.data.objects:
        if o.type == 'MESH' and any(o.name.startswith(n) for n in names):
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.select_all(action='DESELECT')
            o.select_set(True)
            bpy.ops.object.mode_set(mode='EDIT')
            bpy.ops.mesh.select_all(action='SELECT')
            bpy.ops.mesh.normals_make_consistent(inside=False)
            bpy.ops.object.mode_set(mode='OBJECT')


def join(name, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    objs[0].name = name
    return objs[0]


reach = lambda a, w, l, p=2.5: (abs(math.sin(a) / w) ** p + abs(math.cos(a) / l) ** p) ** (-1 / p)


def smooth_rows(rows, v):
    """a soft line through numbers, v from 0 to 1"""
    n = len(rows) - 1
    t = min(n - 1e-6, max(0, v * n))
    i, k = int(t), t - int(t)
    a, b, c, d = rows[max(0, i - 1)], rows[i], rows[i + 1], rows[min(n, i + 2)]
    return .5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)


def seat(roll, edge, stud):
    """the seat of every cart: rolls of leather with a light edge and studs at the back. Three materials"""
    def back(u, v, grow=0):
        a = u * 2 * math.pi
        r = reach(a, .40 + grow, .33 + grow, 3.6) * smooth_rows([.90, 1, 1, .90], v)
        x, y = math.sin(a) * r, math.cos(a) * r
        return x, 1.24 + y, -.57 - .12 * (y + .3) + smooth_rows([-.11, -.07, .02, .05], v) - .10 * (x / .4) ** 2 * -1
    grid('seat_high', back, 128, 32, [roll, edge], lambda u, v: int(.42 < v < .60), cap=(True, True))
    rolls = []
    for i in range(-3, 4):
        x = i * .092
        h = .27 * math.sqrt(max(.1, 1 - (abs(x) / .40) ** 3))
        rolls.append(tube('r', [(x, 1.24 - h, -.57 - .12 * (.3 - h) + .045 + .6 * x * x), (x, 1.24, -.57 - .036 + .05 + .6 * x * x), (x, 1.24 + h, -.57 - .12 * (.3 + h) + .045 + .6 * x * x)], .047, 20, 8, [roll]))
        rolls.append(tube('r', [(x, 1.24 + h * k, -.57 - .12 * (.3 + h * k) - .115 + .9 * x * x) for k in (-.9, 0, .9)], .047, 20, 8, [roll]))  # the back too: that is the side you drive behind
    join('seat_high.001', rolls)
    join('seat_high.002', [turn('k', [(.03, 0), (.026, .012), (0, .018)], 20, (x, y, -.57 - .12 * (y - .94) - .16), (0, 0, -1), [stud]) for x in (-.23, 0, .23) for y in (1.16, 1.33)])
    grid('seat_low', lambda u, v: back(u, v, .008), 12, 0, vs=[0, .5, 1], cap=(True, True))


def sign(name, text, wide, high, size, at, frame, face, ink):
    """a number plate at the back of a cart. at: the middle, on the body"""
    from mathutils import Matrix
    x, y, z = at
    parts = [box('p', (wide, high, .03), (x, y, z - .035), [frame], .02, 3), box('p', (wide - .03, high - .03, .03), (x, y, z - .042), [face], .012, 3)]
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body, t.data.size, t.data.extrude, t.data.align_x, t.data.align_y = text, size, .006, 'CENTER', 'CENTER'
    bpy.ops.object.convert(target='MESH')
    t = bpy.context.object
    t.data.transform(Matrix.Rotation(math.pi, 4, 'Z') @ Matrix.Rotation(math.pi / 2, 4, 'X'))  # stands up, to be read from behind
    t.location = (x, -(z - .060), y)
    t.data.materials.clear()
    t.data.materials.append(ink)
    join(name + '_high', parts + [t])
    box(name + '_low', (wide + .005, high + .005, .04), (x, y, z - .035))


def melt(name, objs, tris, mat, voxel=.012, soft=10, up=None, cut=None, plain=None, cage=None):
    """closed shapes become one mesh with soft joins: name_high, and a light copy name_low with so many triangles.
    up: cut the picture of the low in a top and a bottom half, seen from this side, so that the part you see is one piece without seams. cut(x, y, z): these faces may go.
    plain: the same shapes without folds and ribs. The low is made from these, and the folds come from the normal map. cage: how far outside the low the rays start, for things that stand out more"""
    import bmesh
    def done(o, kind, **set):
        m = o.modifiers.new('m', kind)
        for k, v in set.items():
            setattr(m, k, v)
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active = o
        o.select_set(True)
        bpy.ops.object.modifier_apply(modifier='m')
    def one(title, objs):
        for q in objs:  # a shape that is inside out would cut a hole
            b = bmesh.new()
            b.from_mesh(q.data)
            if b.calc_volume(signed=True) < 0:
                bmesh.ops.reverse_faces(b, faces=b.faces)
                b.to_mesh(q.data)
            b.free()
        o = join(title, objs)
        done(o, 'REMESH', mode='VOXEL', voxel_size=voxel)
        b = bmesh.new()  # crumbs off: only the big piece stays
        b.from_mesh(o.data)
        todo, big = set(b.faces), []
        while todo:
            piece, edge = [], [todo.pop()]
            while edge:
                f = edge.pop()
                piece.append(f)
                for e in f.edges:
                    for g in e.link_faces:
                        if g in todo:
                            todo.remove(g)
                            edge.append(g)
            big = sorted((big, piece), key=len)
            bmesh.ops.delete(b, geom=big[0], context='FACES')
            big = big[1]
        b.to_mesh(o.data)
        b.free()
        done(o, 'SMOOTH', factor=.5, iterations=soft)
        o.data.materials.clear()
        o.data.materials.append(mat)
        o.data.shade_smooth()
        if cut:
            b = bmesh.new()
            b.from_mesh(o.data)
            bmesh.ops.delete(b, geom=[f for f in b.faces if cut(*(lambda c: (c.x, c.z, -c.y))(f.calc_center_median()))], context='FACES')
            b.to_mesh(o.data)
            b.free()
        return o
    src = one(name + '_plain', plain) if plain else None
    o = one(name + '_high', objs)
    low = bpy.data.objects.new(name + '_low', (src or o).data.copy())
    bpy.context.scene.collection.objects.link(low)
    done(low, 'TRIANGULATE')
    done(low, 'DECIMATE', ratio=tris / len(low.data.polygons))
    if src:
        bpy.data.objects.remove(src)
    if cage:
        low['cage'] = cage
    if up:
        low['up'] = (up[0], -up[2], up[1])
    return o


def hole(body, roll, dark):
    """the hole for the driver, on a body of 8 rows where row 6 is the edge: a soft roll round it, and dark inside. As body_high.001 and .002"""
    tube('body_high.001', [body(i / 48, 6.05 / 8) for i in range(49)], .036, 20, 4, [roll], (False, False))
    grid('body_high.002', lambda u, v: (lambda p: (p[0] * .985, p[1], (p[2] + .10) * .985 - .10))(body(u, mix(6.2 / 8, 1, v))), 96, 12, [dark], cap=(False, True))


def rope(name, f, n, r, twist, mats):
    """a rope in a ring. f(u) gives the line"""
    from mathutils import Vector
    def g(u, v):
        p = Vector(f(u))
        way = (Vector(f((u + .002) % 1)) - Vector(f((u - .002) % 1))).normalized()
        out = Vector((p.x, 0, p.z)).normalized()
        up = way.cross(out).normalized()
        q = v * 2 * math.pi
        k = r * (.80 + .28 * abs(math.sin(q + u * twist * math.pi)))
        return tuple(p + out * math.cos(q) * k + up * math.sin(q) * k)
    return grid(name, g, n, 20, mats)


def flat(o):
    for p in o.data.polygons:
        p.use_smooth = False
    return o


def dye(o, f, own=None):
    """a color for every corner: f(x, y, z) gives red, green, blue as you see them. Its material needs m['paint'] = 1.
    own(x, y, z): from 0 to 1, how much a corner takes the color of the driver. Needs m['dye'] = 2, and a light grey under it"""
    lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
    a = o.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(o.data.vertices):
        a.data[i].color = (*[lin(min(1, max(0, c))) for c in f(v.co.x, v.co.z, -v.co.y)], 1)
    if own:
        a = o.data.color_attributes.new('dye', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(o.data.vertices):
            a.data[i].color = (0, min(1, max(0, own(v.co.x, v.co.z, -v.co.y))), 0, 1)
    return o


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
