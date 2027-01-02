# A small test for bake.py: a painted hood with a stripe, and a chrome lamp. Shows how a part file looks.
import math


def mat(bpy, name, color, metal=0, rough=.4, team=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    m['team'] = team
    return m


def build(bpy):
    paint, cream, chrome = mat(bpy, 'paint', (1, 1, 1), 0, .3, 1), mat(bpy, 'cream', (.9, .78, .6)), mat(bpy, 'chrome', (.9, .88, .92), 1, .2)

    def ball(name, seg, rings, scale, at, mats):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, location=at)
        o = bpy.context.object
        o.name, o.scale = name, scale
        for m in mats:
            o.data.materials.append(m)
        return o

    hood = ball('hood_high', 128, 64, (1, 1.2, .5), (0, 0, .5), [paint, cream])
    for f in hood.data.polygons:
        f.use_smooth = True
        f.material_index = int(abs(f.center.x) < .12)
    ball('hood_low', 14, 8, (1, 1.2, .5), (0, 0, .5), [])
    bpy.ops.mesh.primitive_torus_add(major_segments=96, minor_segments=24, major_radius=.2, minor_radius=.04, location=(.5, -1.05, .62), rotation=(math.pi / 2, 0, 0))
    o = bpy.context.object
    o.name = 'lamp_high'
    o.data.materials.append(chrome)
    o.data.shade_smooth()
    glass = ball('lamp_high.001', 64, 32, (.19, .08, .19), (.5, -1.05, .62), [cream])
    glass.data.shade_smooth()
    ball('lamp_low', 10, 6, (.24, .09, .24), (.5, -1.05, .62), [])
