"""Makes the files that the game draws out of what bake.py wrote, for the things on one map.

  python3 tools/blender/map.py <folder> <name> [size of the pictures, 1024] [skin] [driver]

With 'skin' at the end it is a set of things on a cart: cart-baked-<name>.js and lib/skin-<name>-*.webp, for bake.material(color, 'skin-<name>'). With 'skin driver' it is somebody in a cart: paint.g says what takes the color of the driver, and every triangle has a color, for the loose cubes.

Bake at twice that size: smooth edges. Needs numpy and Pillow. Writes map-baked-<name>.js (a shape for every part, in CartBaked as '<name>/<part>') and lib/map-<name>-*.webp (four pictures for all parts together). See map-kit.js for how a map uses them.
"""
import base64, json, os, re, struct, sys
import numpy as np
from PIL import Image

SRC, NAME = sys.argv[1:3]
SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 1024
DRIVER = 'driver' in sys.argv[4:]
KIND, FILE = ('skin', 'cart') if 'skin' in sys.argv[4:] else ('map', 'map')
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
img = lambda k: np.asarray(Image.open(f'{SRC}/{NAME}-{k}.png').convert('RGBA'), float) / 255
color, normal, mask, light = img('color'), img('normal'), img('mask'), img('light')


def save(k, a, q):
    path = f'{HERE}/lib/{KIND}-{NAME}-{k}.webp'
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).resize((SIZE, SIZE), Image.LANCZOS).save(path, quality=q, method=6)
    print(k, os.path.getsize(path) // 1024, 'KB')


save('color', color[..., :3], 82)
save('normal', normal[..., :3], 86)
save('mask', np.dstack([mask[..., 2], mask[..., 1], mask[..., 0]]), 82)  # shade in corners, rough, metal
save('paint', np.dstack([color[..., 3], light[..., 1] if DRIVER else np.full_like(light[..., 0], .5), light[..., 0]]), 84)  # where the paint is, how light it is there, lamps

d = json.loads(re.search(r'= (\{.*\});', open(f'{SRC}/{NAME}.js').read())[1])
raw = lambda k, f: np.frombuffer(base64.b64decode(d[k]), f)
pack = lambda a: base64.b64encode(a.tobytes()).decode()
pos, nor, tan, uv, idx = raw('position', '<i2').reshape(-1, 3), raw('normal', 'i1').reshape(-1, 3), raw('tangent', 'i1').reshape(-1, 4), raw('uv', '<u2').reshape(-1, 2), raw('index', '<u2')
lines, total = [], 0
for part, (at, n) in d['parts'].items():
    used, new = np.unique(idx[at:at + n], return_inverse=True)
    dots = []
    if DRIVER:  # -1 = the color of the cart, 0x1000000 and more = times the color of the driver
        mid, n_ = uv[idx[at:at + n].reshape(-1, 3)].mean(1) / 65535, len(color)
        for x, y in np.clip(np.stack([mid[:, 0], 1 - mid[:, 1]], 1) * n_, 0, n_ - 1).astype(int):
            dots.append(-1 if color[y, x, 3] > .5 else (0x1000000 if light[y, x, 1] > .5 else 0) + int(sum(int(round(float(c) * 15)) * 17 << s for c, s in zip(color[y, x, :3], (16, 8, 0)))))
    out = {'step': d['scale'] / 32767, 'pos': pack(pos[used]), 'nor': pack(nor[used]), 'tan': pack(tan[used]), 'uv': pack(uv[used]), 'idx': pack(new.astype('<u2')), 'dots': dots}
    lines.append(f"B['{NAME}/{part}'] = {json.dumps(out, separators=(',', ':'))};")
    total += n // 3
    # holes: spots on the part where the bake found nothing (black). They come from a cage that is too small, or a hole in the high
    rng, t = np.random.default_rng(1), idx[at:at + n].reshape(-1, 3)
    w = rng.dirichlet((1, 1, 1), (len(t), 200))
    p = np.einsum('tsk,tkc->tsc', w, uv[t] / 65535).reshape(-1, 2)
    x, y = (p[:, 0] * (len(normal) - 1)).astype(int), ((1 - p[:, 1]) * (len(normal) - 1)).astype(int)
    hole = (normal[y, x, :3].max(1) < .02).mean()
    print(f'  {part}: {n // 3}' + (f'   HOLES in {hole:.1%} of it' if hole > .001 else ''))
path = f'{HERE}/{FILE}-baked-{NAME}.js'
with open(path, 'w') as h:
    h.write(f"// Made by tools/blender/map.py. Do not edit by hand. The shapes of {NAME}; their pictures are lib/{KIND}-{NAME}-*.webp.\n(() => {{ const G = typeof window !== 'undefined' ? window : globalThis, B = G.CartBaked = G.CartBaked || {{}};\n" + '\n'.join(lines) + '\n})();\n')
print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', total, 'triangles')
