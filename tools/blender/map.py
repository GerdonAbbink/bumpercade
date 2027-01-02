"""Makes the files that the game draws out of what bake.py wrote, for the things on one map.

  python3 tools/blender/map.py <folder> <name> [size of the pictures, 1024]

Bake at twice that size: smooth edges. Needs numpy and Pillow. Writes map-baked-<name>.js (a shape for every part, in CartBaked as '<name>/<part>') and lib/map-<name>-*.webp (four pictures for all parts together). See map-kit.js for how a map uses them.
"""
import base64, json, os, re, struct, sys
import numpy as np
from PIL import Image

SRC, NAME = sys.argv[1:3]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
img = lambda k: np.asarray(Image.open(f'{SRC}/{NAME}-{k}.png').convert('RGBA'), float) / 255
color, normal, mask, light = img('color'), img('normal'), img('mask'), img('light')


def save(k, a, q):
    path = f'{HERE}/lib/map-{NAME}-{k}.webp'
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).resize((SIZE, SIZE), Image.LANCZOS).save(path, quality=q, method=6)
    print(k, os.path.getsize(path) // 1024, 'KB')


save('color', color[..., :3], 82)
save('normal', normal[..., :3], 86)
save('mask', np.dstack([mask[..., 2], mask[..., 1], mask[..., 0]]), 82)  # shade in corners, rough, metal
save('paint', np.dstack([color[..., 3], np.full_like(light[..., 0], .5), light[..., 0]]), 84)  # where the paint is, how light it is there, lamps

d = json.loads(re.search(r'= (\{.*\});', open(f'{SRC}/{NAME}.js').read())[1])
raw = lambda k, f: np.frombuffer(base64.b64decode(d[k]), f)
pack = lambda a: base64.b64encode(a.tobytes()).decode()
pos, nor, tan, uv, idx = raw('position', '<i2').reshape(-1, 3), raw('normal', 'i1').reshape(-1, 3), raw('tangent', 'i1').reshape(-1, 4), raw('uv', '<u2').reshape(-1, 2), raw('index', '<u2')
lines, total = [], 0
for part, (at, n) in d['parts'].items():
    used, new = np.unique(idx[at:at + n], return_inverse=True)
    out = {'step': d['scale'] / 32767, 'pos': pack(pos[used]), 'nor': pack(nor[used]), 'tan': pack(tan[used]), 'uv': pack(uv[used]), 'idx': pack(new.astype('<u2')), 'dots': []}
    lines.append(f"B['{NAME}/{part}'] = {json.dumps(out, separators=(',', ':'))};")
    total += n // 3
    print(f'  {part}: {n // 3}')
path = f'{HERE}/map-baked-{NAME}.js'
with open(path, 'w') as h:
    h.write(f"// Made by tools/blender/map.py. Do not edit by hand. The shapes of the things on the map {NAME}; their pictures are lib/map-{NAME}-*.webp.\n(() => {{ const G = typeof window !== 'undefined' ? window : globalThis, B = G.CartBaked = G.CartBaked || {{}};\n" + '\n'.join(lines) + '\n})();\n')
print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', total, 'triangles')
