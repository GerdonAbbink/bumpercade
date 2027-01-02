# Rainbow: a cloud with a rainbow over the driver and rings of color on the deck. Stars for lamps.
import math, random
from kit import *


def build(bpy):
    from mathutils import Vector
    soft = mat('soft', '#ffffff', 0, .42, glow=.20)
    soft['paint'] = 1
    arc = mat('arc', '#ffffff', 0, .20, glow=.22)
    arc['paint'] = 1
    gold = mat('gold', '#ffb04c', .88, .22)
    warm = mat('lamp', '#ffdf6a', 0, .2, glow=.6)
    pink = mat('leather', '#f0609c', 0, .42)
    white = mat('white', '#fff8fc', 0, .35)
    black = mat('black', '#14121c', 0, .5)
    steel = mat('steel', '#e3e6f4', 1, .16)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)
    R = smooth_rows
    HUES = [Vector([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) for h in ('#f5303c', '#ff8a1c', '#ffd81e', '#3cd24e', '#22b8f5', '#3f5cf0', '#a53cf0')]
    def bow(k):  # 0 = red, 1 = violet, seven bands with a soft edge
        k = min(6.999, max(0, k * 7))
        i, f = int(k), k - int(k)
        return HUES[i].lerp(HUES[min(6, i + 1)], step(.90, 1, f) * .5) if f > .5 else HUES[i].lerp(HUES[max(0, i - 1)], (1 - step(0, .10, f)) * .5)

    # ---------- the deck
    W, L = [.94, 1.0, 1.03, .98, .80, .61, .495, .475, .45], [1.02, 1.07, 1.10, 1.05, .85, .63, .51, .49, .46]
    Y = [.46, .60, .78, .95, 1.05, 1.11, 1.135, 1.03, .70]
    def body(u, v):
        a = u * 2 * math.pi
        r = reach(a, R(W, v), R(L, v), 2.3)
        return math.sin(a) * r, R(Y, v), math.cos(a) * r - .10 * step(.35, .75, v)

    # ---------- the cloud: big puffs round it and at the feet of the rainbow
    SIZE = [.235, .215, .25, .21, .25, .215, .245, .235, .25]
    puffs = []
    for i in range(16):
        a, r = i / 16 * 2 * math.pi, SIZE[min(i, 16 - i)]
        q = reach(a, 1.0, 1.045, 2.3)
        puffs.append((math.sin(a) * q, .66 + r * .30, math.cos(a) * q, r))
    for s in S:
        puffs += [(s * .70, 1.13, -.74, .245), (s * .93, 1.03, -.52, .185), (s * .47, 1.08, -.93, .165), (s * .97, .92, -.26, .15)]
    luck = random.Random(3)
    small = []  # little ones on top of the big ones: only in the picture
    for x, y, z, r in puffs:
        for _ in range(9):
            d = Vector((luck.gauss(0, 1), luck.gauss(.3, .8), luck.gauss(0, 1))).normalized()
            k = r * luck.uniform(.34, .50)
            small.append((*(Vector((x, y, z)) + d * (r + .030 - k)), k))
    def ball(p, n):
        x, y, z, r = p
        return turn('p', [(math.sin(i / n * math.pi) * r, -math.cos(i / n * math.pi) * r) for i in range(n + 1)], n * 2, (x, y, z), (0, 1, 0))
    def paint(x, y, z):
        d = min(math.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) - r for a, b, c, r in puffs + small)
        k = math.hypot(x, z + .05)
        rim = reach(math.atan2(x, z + .05), 1.0, 1.04, 2.3)
        color = bow((rim - k) / (rim - .52))
        return color.lerp(Vector((1, .985, 1)), 1 - step(.004, .022, d))
    o = melt('body', [grid('b', body, 180, 90, cap=(True, True))] + [ball(p, 14) for p in puffs] + [ball(p, 9) for p in small], 800, soft, .011, 6, cut=lambda x, y, z: y < .47, cage=.075,
             plain=[grid('b', body, 180, 90, cap=(True, True))] + [ball((x, y, z, r + .012), 14) for x, y, z, r in puffs])
    dye(o, paint)
    hole(body, white, black)

    # ---------- the rainbow
    IN, OUT, MID, BACK = .47, .93, 1.20, -.715
    def arch(u, v, ribs=1):
        a = mix(-1.62, 1.62, v)
        q = u * 2 if u < .5 else 2 - u * 2  # over the front to the outside, and back
        side = 1 if u < .5 else -1
        f = (q * 7) % 1
        thick = (.020 + .034 * math.sqrt(max(0, 1 - (2 * f - 1) ** 2)) if ribs else .046) * (1 if .001 < q < .999 else .1)
        r = mix(IN, OUT, q)
        return math.sin(a) * r, MID + math.cos(a) * r, BACK + side * thick
    dye(grid('arch_high', arch, 420, 200, [arc]), lambda x, y, z: bow(1 - (math.hypot(x, y - MID) - IN) / (OUT - IN)))
    wall = [(IN, 0), (IN + .025, 1), (OUT - .025, 1), (OUT, 0), (OUT - .025, -1), (IN + .025, -1)]
    def slab(u, v):
        r, side = wall[round(u * 6) % 6]
        a = mix(-1.62, 1.62, v)
        return math.sin(a) * r, MID + math.cos(a) * r, BACK + side * .044
    grid('arch_low', slab, 6, 15)

    # ---------- stars for lamps
    def star(n, at, way, r, fat):
        w = Vector(way).normalized()
        x = Vector((0, 1, 0)).cross(w).normalized()
        y = w.cross(x)
        def f(u, v, sharp=0):
            a = u * 2 * math.pi
            k = abs((u * 5) % 1 - .5) * 2  # 1 = a point of the star
            far = .56 + .44 * (k if sharp else k ** 1.35 * .97)
            rad, h = R([.55, .98, 1.0, .86, .50, .02], v) if not sharp else (.55, 1.0, 1.0, .02)[round(v * 3)], R([-1, -.5, .15, .62, .95, 1.1], v) if not sharp else (-1, -.4, .2, 1.1)[round(v * 3)]
            return tuple(Vector(at) + (x * math.sin(a) + y * math.cos(a)) * far * rad * r + w * h * fat)
        grid(n + '_high', f, 200, 60, [gold, warm], lambda u, v: int(v > .58))
        grid(n + '_low', lambda u, v: f(u, v, 1), 10, 3)['cage'] = .05
    for s in S:
        star('star' + ('a' if s > 0 else 'b'), (s * .58, 1.04, .93), (s * .12, .16, 1), .215, .075)

    seat(pink, white, gold)

    # ---------- lamps at the back and a plate
    for s in S:
        n = 'a' if s > 0 else 'b'
        x, y, z, r = puffs[7 if s > 0 else 9]
        way = Vector((s * .42, .10, -1)).normalized()
        p = Vector((x, y, z)) + way * (r + .012)
        turn(f'tail{n}_high', [(.100, -.09), (.100, .025), (.091, .035), (.079, .035), (.075, .02)], 64, p, way, [steel], soft=5)
        turn(f'tail{n}_high.001', [(.077, .02), (.056, .042), (0, .05)], 48, p, way, [tail], soft=4)
        turn(f'tail{n}_low', [(.104, -.09), (.102, .032), (0, .056)], 10, p, way)
    x, y, z, r = puffs[8]
    sign('plate', 'RAINBOW', .60, .15, .108, (0, y, z - r - .005), steel, white, black)
    outward('body_high.00', 'seat', 'star', 'tail', 'arch')
