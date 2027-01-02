# Bakes a detailed (high poly) model onto a light (low poly) one, and writes it for the game.
#   python bake.py part.py out/ [--size 1024] [--samples 32] [--name cart]
# part.py has a function build(bpy) that makes meshes called <part>_high and <part>_low. Rays go only from a low to the high of the same part,
# so parts that touch do not bleed into each other. A low may be used by more highs: <part>_high, <part>_high.001 ...
# Every material on a high is a Principled BSDF with plain values. material['team'] = 1: this takes the color of the player. material['glow'] = 1: a lamp. material['paint'] = 1: the color comes from the corners (see dye() in carts/kit.py).
# For a driver: material['dye'] = 1: this takes the color of the driver (fur, metal, jacket); 2: only where dye() says so.
# Blender is z up and looks along -y; the game is y up and the cart looks along +z. The export turns it.
# A low may also carry: low['hard'] = 1: flat sides keep sharp edges (boxes). low['dense'] = .4: less picture for this part (things far away). low['at'] = (x, y, z): where it stands while baking; it is written as if it stood at 0. low['cage']. With low['up'] also low['legs'] = a height: below it every leg gets an inside and an outside.
# Out: <name>.js (corners), <name>-color.png (color, alpha = 1 where the team color goes), <name>-normal.png, <name>-mask.png (red metal, green rough, blue shade), <name>-light.png (red: lamps, green: color of the driver)
import argparse, base64, importlib.util, json, os, struct, sys, time

import bpy
import numpy as np


def load(path):
    spec = importlib.util.spec_from_file_location('part', path)
    mod = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.dirname(os.path.abspath(path)))
    spec.loader.exec_module(mod)
    return mod


def only(objs, active):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active


def pairs():
    lows = sorted((o for o in bpy.data.objects if o.type == 'MESH' and o.name.endswith('_low')), key=lambda o: o.name)
    out = []
    for low in lows:
        part = low.name[:-4]
        highs = [o for o in bpy.data.objects if o.type == 'MESH' and (o.name == part + '_high' or o.name.startswith(part + '_high.'))]
        if not highs:
            sys.exit(f'{low.name} has no {part}_high')
        out.append((low, highs))
    if not out:
        sys.exit('no meshes called <part>_low')
    return out


def unwrap(lows, size):
    from mathutils import Vector
    for o in lows:  # o['up']: a top and a bottom half in place of many small pieces
        if 'up' not in o:
            continue
        up, half = Vector(o['up']).normalized(), {}
        for p in o.data.polygons:
            key = p.normal.dot(up) > -.15
            if p.center.z < o.get('legs', -1e9):  # below here the thing has legs: the inside of a leg lies behind the outside of the other one, so it is a piece of its own
                key = p.normal.dot(up) > 0
                key = key if (p.center.dot(up) > 0) == key else 2 + key
            for k in p.edge_keys:
                half.setdefault(k, set()).add(key)
        for e in o.data.edges:
            e.use_seam = len(half[e.key]) == 2
        o.data.uv_layers.new(name='UVMap')
        only([o], o)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.02)
        bpy.ops.object.mode_set(mode='OBJECT')
    rest = [o for o in lows if 'up' not in o]
    for o in lows:
        if not o.data.uv_layers:
            o.data.uv_layers.new(name='UVMap')
    if rest:
        only(rest, rest[0])
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=6 / size, area_weight=.5)
        bpy.ops.object.mode_set(mode='OBJECT')
    only(lows, lows[0])
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    for o in lows:
        if 'dense' in o:
            for c in o.data.uv_layers.active.data:
                c.uv = c.uv * o['dense']
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=12 / size * max(1, size / 1024))  # wider than twice the bake margin, or one part paints over the next
    bpy.ops.object.mode_set(mode='OBJECT')


def value(mat, socket):
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            return n.inputs[socket].default_value
    return 0


# every high material shows one of its values as light, so that it can be baked with no lamps
def show(highs, pick, paint=''):
    for m in {s.material for o in highs for s in o.material_slots if s.material}:
        t = m.node_tree
        e = t.nodes.get('bake') or t.nodes.new('ShaderNodeEmission')
        e.name = 'bake'
        v = pick(m)
        for l in list(e.inputs['Color'].links):
            t.links.remove(l)
        if paint == 'paint' and m.get('paint') or paint == 'dye' and m.get('dye') == 2:  # painted on the corners
            c = t.nodes.get(paint) or t.nodes.new('ShaderNodeVertexColor')
            c.name, c.layer_name = paint, paint
            t.links.new(c.outputs['Color'], e.inputs['Color'])
        e.inputs['Color'].default_value = (*v[:3], 1) if hasattr(v, '__len__') else (v, v, v, 1)
        out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
        t.links.new(e.outputs[0], out.inputs['Surface'])


def hide(m):  # back to the normal material
    t = m.node_tree
    bsdf = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL')
    if bsdf:
        t.links.new(bsdf.outputs[0], out.inputs['Surface'])


def main():
    p = argparse.ArgumentParser()
    p.add_argument('part')
    p.add_argument('out')
    p.add_argument('--size', type=int, default=1024)
    p.add_argument('--samples', type=int, default=32)
    p.add_argument('--cage', type=float, default=.04, help='how far outside the low the rays start')
    p.add_argument('--name')
    a = p.parse_args()
    t0 = time.time()
    name = a.name or os.path.splitext(os.path.basename(a.part))[0]
    os.makedirs(a.out, exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    import addon_utils
    addon_utils.enable('cycles')
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = False
    sc.render.use_persistent_data = True
    load(a.part).build(bpy)
    todo = pairs()
    lows = [l for l, _ in todo]
    highs = [h for _, l in todo for h in l]
    for o in lows + highs:  # size and turn go into the corners
        only([o], o)
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    unwrap(lows, a.size)
    for o in lows:
        o.data.shade_smooth()
        if 'hard' in o:
            only([o], o)
            bpy.ops.object.shade_smooth_by_angle(angle=.7)
        o.visible_diffuse = o.visible_glossy = o.visible_shadow = o.visible_transmission = False  # a low does not shade the high

    target = bpy.data.materials.new('target')
    target.use_nodes = True
    node = target.node_tree.nodes.new('ShaderNodeTexImage')
    target.node_tree.nodes.active = node
    for o in lows:
        o.data.materials.clear()
        o.data.materials.append(target)

    def bake(kind, samples):
        img = bpy.data.images.new(kind, a.size, a.size, alpha=False, float_buffer=True)
        img.colorspace_settings.name = 'Non-Color'
        node.image = img
        sc.cycles.samples = samples
        for low, hs in todo:
            only([*hs, low], low)
            cage = low.get('cage', a.cage)
            bpy.ops.object.bake(type=kind.split(':')[0], use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=cage * 2.5, margin=4 * max(1, a.size // 1024), use_clear=False, normal_space='TANGENT')
        px = np.empty(a.size * a.size * 4, np.float32)
        img.pixels.foreach_get(px)
        print(f'{kind} {time.time() - t0:.0f} s', flush=True)
        return px.reshape(a.size, a.size, 4)[:, :, :3]

    normal = bake('NORMAL', 4)
    shade = bake('AO', a.samples)[:, :, 0]
    got = {}
    for k, pick in {'color': lambda m: value(m, 'Base Color'), 'mask': lambda m: (value(m, 'Metallic'), value(m, 'Roughness'), float(m.get('glow', 0))), 'team': lambda m: (float(m.get('team', 0)), float(m.get('dye', 0) == 1), 0)}.items():
        show(highs, pick, {'color': 'paint', 'team': 'dye'}.get(k, ''))
        got[k] = bake('EMIT:' + k, 4)
    for o in highs:
        for s in o.material_slots:
            hide(s.material)

    srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.power(np.maximum(c, 1e-9), 1 / 2.4) - .055)

    def save(kind, rgb, alpha=None):
        img = bpy.data.images.new('out-' + kind, a.size, a.size, alpha=alpha is not None)
        img.alpha_mode = 'CHANNEL_PACKED'
        img.colorspace_settings.name = 'Non-Color'
        px = np.ones((a.size, a.size, 4), np.float32)
        px[:, :, :3] = np.clip(rgb, 0, 1)
        if alpha is not None:
            px[:, :, 3] = np.clip(alpha, 0, 1)
        img.pixels.foreach_set(px.ravel())
        img.filepath_raw = os.path.join(a.out, f'{name}-{kind}.png')
        img.file_format = 'PNG'
        img.save()

    save('color', srgb(got['color']), got['team'][:, :, 0])
    save('normal', normal)
    save('light', np.stack([got['mask'][:, :, 2], got['team'][:, :, 1], got['mask'][:, :, 2]], 2))
    save('mask', np.stack([got['mask'][:, :, 0], got['mask'][:, :, 1], shade], 2))

    # corners: one list for all lows, the same corner is kept once
    seen, P, N, T, U, I, parts = {}, [], [], [], [], [], {}
    for o in lows:
        me = o.data
        start, at = len(I), o.get('at', (0, 0, 0))
        me.calc_loop_triangles()
        me.calc_tangents()
        uv = me.uv_layers.active.data
        for tri in me.loop_triangles:
            for li in tri.loops:
                v, n, t = me.vertices[me.loops[li].vertex_index].co, me.corner_normals[li].vector, uv[li].uv
                row = (round(v.x - at[0], 4), round(v.z - at[1], 4), round(-v.y - at[2], 4), round(n.x, 2), round(n.z, 2), round(-n.y, 2), round(t.x, 5), round(t.y, 5))
                g, side = me.loops[li].tangent, me.loops[li].bitangent_sign
                row += (round(g.x, 1), round(g.z, 1), round(-g.y, 1), side)
                if row not in seen:
                    seen[row] = len(seen)
                    P += row[:3]
                    N += row[3:6]
                    U += row[6:8]
                    T += (g.x, g.z, -g.y, side)
                I.append(seen[row])
        parts[o.name[:-4]] = [start, len(I) - start]
    if len(seen) > 65535:
        sys.exit('the low has more than 65535 corners')
    top = max(abs(x) for x in P)
    b64 = lambda f, l: base64.b64encode(struct.pack(f'<{len(l)}{f}', *l)).decode()
    data = {'scale': top, 'position': b64('h', [round(x / top * 32767) for x in P]), 'normal': b64('b', [max(-127, min(127, round(x * 127))) for x in N]), 'tangent': b64('b', [max(-127, min(127, round(x * 127))) for x in T]), 'uv': b64('H', [round(min(1, max(0, x)) * 65535) for x in U]), 'index': b64('H', I), 'parts': parts}
    with open(os.path.join(a.out, name + '.js'), 'w') as f:
        f.write(f"// Made by tools/blender/bake.py from {os.path.basename(a.part)}. Do not edit by hand.\n(window.BAKED = window.BAKED || {{}})[{json.dumps(name)}] = {json.dumps(data)};\n")
    print(json.dumps({'triangles': len(I) // 3, 'vertices': sum(len(o.data.vertices) for o in lows), 'engine_vertices': len(seen), 'high_triangles': sum(len(h.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh().loop_triangles) for h in highs), 'seconds': round(time.time() - t0)}))


main()
