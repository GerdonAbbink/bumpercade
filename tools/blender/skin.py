"""Makes the files that the game draws out of what bake.py wrote, for one skin of a cart.

  python3 tools/blender/skin.py <folder> <name>

Bake at 2048: the pictures are made half as big here, which makes the edges of stripes and bars smooth. Needs numpy and Pillow. Writes cart-baked-<name>.js (shapes) and lib/skin-<name>-*.webp (four pictures, loaded when somebody wears the skin).
"""
import base64, json, os, re, struct, sys
import numpy as np
from PIL import Image

SRC, NAME = sys.argv[1:3]
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
img = lambda k: np.asarray(Image.open(f'{SRC}/{NAME}-{k}.png').convert('RGBA'), float) / 255
color, normal, mask, light = img('color'), img('normal'), img('mask'), img('light')
team = color[..., 3]


def save(k, a, q):
    path = f'{HERE}/lib/skin-{NAME}-{k}.webp'
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).resize((1024, 1024), Image.LANCZOS).save(path, quality=q, method=6)
    print(k, os.path.getsize(path) // 1024, 'KB')


save('color', color[..., :3], 82)
save('normal', normal[..., :3], 88)
save('mask', np.dstack([mask[..., 2], mask[..., 1], mask[..., 0]]), 82)  # shade in corners, rough, metal
save('paint', np.dstack([team, np.full_like(team, .5), light[..., 0]]), 84)  # where the paint is, how light it is there, lamps

d = json.loads(re.search(r'= (\{.*\});', open(f'{SRC}/{NAME}.js').read())[1])
raw = lambda k, f: np.array(struct.unpack(f'<{len(base64.b64decode(d[k])) // struct.calcsize(f)}{f}', base64.b64decode(d[k])))
uv, idx = raw('uv', 'H').reshape(-1, 2) / 65535, raw('index', 'H').reshape(-1, 3)
size = color.shape[0]
mid = uv[idx].mean(1)
at = np.clip((np.stack([1 - mid[:, 1], mid[:, 0]], 1) * size).astype(int), 0, size - 1)
dots = [-1 if team[y, x] > .5 else int(sum(int(round(float(c) * 15)) * 17 << s for c, s in zip(color[y, x, :3], (16, 8, 0)))) for y, x in at]  # one color per triangle, for the loose cubes. -1 = the paint
out = {'step': d['scale'] / 32767, 'pos': d['position'], 'nor': d['normal'], 'tan': d['tangent'], 'uv': d['uv'], 'idx': d['index'], 'dots': dots}
path = f'{HERE}/cart-baked-{NAME}.js'
with open(path, 'w') as h:
    h.write(f"// Made by tools/blender/skin.py. Do not edit by hand. The shape of the {NAME} cart; its pictures are lib/skin-{NAME}-*.webp.\n(typeof window !== 'undefined' ? window : globalThis).CartBaked['{NAME}'] = {json.dumps(out, separators=(',', ':'))};\n")
print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', len(dots), 'triangles')
