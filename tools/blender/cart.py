"""Turns G's baked cart (one mesh, one set of 2048 maps) into the parts and small maps that the game draws.

  python3 tools/blender/cart.py <folder with low.json, albedo.png, normal.png, orm.png, emission.png>

Needs numpy, scipy and Pillow. Writes cart-baked.js and lib/cart-*.webp. See README.md.
"""
import base64, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage

SRC, HERE = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SIZE, SCALE, POLE = 1024, .92, -.85  # SCALE: so that the tyre is as wide as the cart that bumps. POLE: where the pole of the game stands (CANE.z)

low = json.load(open(f'{SRC}/low.json'))
V, N, U, T, F = (np.array(low[k], float).reshape(-1, n) for k, n in zip('vnutf', (3, 3, 2, 4, 3)))
F = F.astype(int)

# ---------- loose pieces of the mesh, and which part of the cart each is ----------
ids, at = np.unique(np.round(V, 3), axis=0, return_inverse=True)
at = at.reshape(-1)
up = np.arange(len(ids))
def top(i):
    while up[i] != i: i = up[i]
    return i
for a, b, c in at[F]: up[top(a)] = top(b); up[top(b)] = top(c)
piece = np.array([top(at[f[0]]) for f in F])
part = np.empty(len(F), object)
for p in np.unique(piece):
    v = V[np.unique(F[piece == p])]; lo, hi = v.min(0), v.max(0); mid = (lo + hi) / 2
    if hi[1] > 3: k = 'candy'                                                  # the striped pole: the game has its own, which swings
    elif lo[1] < .2: k = 'tyre'
    elif lo[1] > 1.6: k = 'head'                                               # helmet and its two caps
    elif hi[0] > .5 and lo[0] < -.5 and lo[1] > .9 and hi[2] > .2: k = 'torso' # with arms and hands
    elif hi[1] > 1.4 and lo[2] > -.1: k = 'wheel'
    else: k = 'body'
    if k == 'body' and abs(mid[0]) < .01 and hi[2] < -.7:                      # foot of the pole: under the pole of the game
        V[np.unique(F[piece == p])] += [0, 0, POLE / SCALE - mid[2]]
    part[piece == p] = k
    print(k, (piece == p).sum(), lo.round(2), hi.round(2))
V *= SCALE

# ---------- maps ----------
img = lambda n: np.asarray(Image.open(f'{SRC}/{n}.png').convert('RGB'), float) / 255
alb, orm, nor, emi = img('albedo'), img('orm'), img('normal'), img('emission')
# the two steel horns in front left a mark on the tyre below them. Other carts share the tyre but have no horns, so paint the marks over with the tyre beside them
for x0, x1 in ((70, 150), (322, 404)):
    k = np.linspace(0, 1, x1 - x0)[None, :, None]
    for m in (alb, orm, nor):
        m[432:536, x0:x1] = m[432:536, x0 - 6:x0].mean(1, keepdims=True) * (1 - k) + m[432:536, x1:x1 + 6].mean(1, keepdims=True) * k
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
r, g, b = np.moveaxis(alb, 2, 0)
# the paint is teal: much less red than green and blue. Chrome is almost grey, so it stays out
team = np.clip(((np.minimum(g, b) - r) - .1) / .22, 0, 1)
team = ndimage.gaussian_filter(team, .7)
L = lin(alb) @ [.2126, .7152, .0722]
full = team > .97
# under the paint: the color of what is beside it, so that an edge has no teal left in it
near = ndimage.distance_transform_edt(ndimage.binary_dilation(team > .03, iterations=2), return_indices=True)[1]
base = np.where((team > .0)[..., None], alb[near[0], near[1]], alb)
# how light the paint is at a spot, compared to the middle of all paint
inner = ndimage.distance_transform_edt(~full, return_indices=True)[1]
mean = np.median(L[full]); shade = np.clip(L[inner[0], inner[1]] / mean, 0, 2) / 2
shade = np.where(ndimage.binary_dilation(team > 0, iterations=6), shade, .5)
glow = np.clip(emi.max(2) * 1.2, 0, 1)
print('paint covers', team.mean().round(3), 'middle light', mean.round(4), 'shade', np.percentile(shade[full], [2, 50, 98]).round(2))

def save(name, a, q):
    path = f'{HERE}/lib/cart-{name}.webp'
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('uint8')).resize((SIZE, SIZE), Image.LANCZOS).save(path, quality=q, method=6)
    print(name, os.path.getsize(path) // 1024, 'KB')
save('color', base, 82)
save('normal', nor, 88)
save('mask', np.dstack([orm[..., 0], orm[..., 1], orm[..., 2]]), 80)    # shade in corners, rough, metal
save('paint', np.dstack([team, shade, glow]), 84)                       # where the paint is, how light it is there, lamps

# ---------- shapes ----------
b64 = lambda f, l: base64.b64encode(struct.pack(f'<{len(l)}{f}', *l)).decode()
def tile(uv):  # the picture at a spot, v goes up
    x = np.clip((uv[:, 0] * 2048).astype(int), 0, 2047); y = np.clip(((1 - uv[:, 1]) * 2048).astype(int), 0, 2047); return y, x
out = {}
for k in ('body', 'wheel', 'tyre', 'torso', 'head'):
    f = F[part == k]; used, idx = np.unique(f, return_inverse=True)
    v, step = V[used], 2.6 / 32767
    # one color per triangle, for the loose cubes: -1 = the paint
    spots = np.stack([(U[f] * np.array(w)[None, :, None]).sum(1) for w in ((1/3, 1/3, 1/3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6))])
    y, x = tile(spots.reshape(-1, 2)); c = srgb(lin(base[y, x]).reshape(4, -1, 3).mean(0)); t = team[y, x].reshape(4, -1).mean(0)
    dots = [-1 if t[i] > .5 else int(sum(int(round(float(np.clip(q, 0, 1)) * 15)) * 17 << s for q, s in zip(c[i], (16, 8, 0)))) for i in range(len(f))]
    out[k] = {'step': step, 'pos': b64('h', [int(q) for q in (v / step).round().ravel()]), 'nor': b64('b', [int(q) for q in (N[used] * 127).round().ravel()]), 'tan': b64('b', [int(q) for q in (T[used] * 127).round().ravel()]),
              'uv': b64('H', [int(q) for q in (np.clip(U[used], 0, 1) * 65535).round().ravel()]), 'idx': b64('H', [int(q) for q in idx.ravel()]), 'dots': dots}
with open(f'{HERE}/cart-baked.js', 'w') as h:
    h.write('// Made by tools/blender/cart.py. Do not edit by hand. The Bumper cart and the racer: shapes only, the pictures are lib/cart-*.webp.\n')
    h.write('(typeof window !== \'undefined\' ? window : globalThis).CartBaked = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print('cart-baked.js', os.path.getsize(f'{HERE}/cart-baked.js') // 1024, 'KB', {k: int((part == k).sum()) for k in out})
