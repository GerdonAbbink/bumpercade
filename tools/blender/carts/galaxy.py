# Galaxy: a flying saucer. Its skin is a piece of the sky, with stars that shine, steel edges and lights in the color of the player.
# The planets that fly round it are in here too, far above the cart (y = SKY): cart-model.js takes them apart, because they turn.
import math, random
from kit import *

SKY = 4


def build(bpy):
    from mathutils import Vector, noise
    sky = mat('sky', '#5a20c0', 0, .16, glow=.30)
    sky['paint'] = 1
    world = mat('world', '#ffffff', 0, .5)
    world['paint'] = 1
    steel = mat('steel', '#e3e6f4', 1, .16)
    iron = mat('iron', '#6d6a86', 1, .35)
    black = mat('black', '#14121c', 0, .5)
    light = mat('light', '#ffffff', 0, .12, team=1, glow=.7)
    star = mat('star', '#ffffff', 0, .3, glow=1)
    seat_ = mat('leather', '#3b1d86', 0, .4)
    edge = mat('edge', '#d6ccff', 0, .4)
    warm = mat('lamp', '#ffe3a0', 0, .2, glow=.55)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)
    R = smooth_rows
    hexes = lambda *l: [Vector([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) for h in l]
    def ramp(l, k):
        k = min(len(l) - 1.001, max(0, k * (len(l) - 1)))
        return l[int(k)].lerp(l[int(k) + 1], k - int(k))

    # ---------- the saucer
    W, L = [.98, 1.09, 1.20, 1.11, .91, .69, .495, .47, .45], [1.04, 1.13, 1.23, 1.14, .95, .72, .51, .485, .46]
    Y = [.43, .615, .745, .895, 1.03, 1.10, 1.14, 1.03, .70]
    def body(u, v):
        a = u * 2 * math.pi
        r = reach(a, R(W, v), R(L, v), 2.1)
        return math.sin(a) * r, R(Y, v), math.cos(a) * r - .10 * step(.40, .75, v)
    SPACE = hexes('#0d0838', '#2a0f86', '#6a1fd8', '#c026d8', '#ff4fc0', '#ffb0e0')
    def nebula(x, y, z):
        p = Vector((x, y, z))
        a, r = math.atan2(x, z), math.hypot(x, z)
        n = noise.fractal(p * 1.7 + Vector((3, 1, 7)), .9, 2.1, 5)
        arm = .5 + .5 * math.sin(3 * a + 5.5 * r + 2.2 * n)  # arms that turn round the driver
        c = ramp(SPACE, .12 + .62 * arm ** 1.4 + .30 * n)
        blue = step(.05, .55, noise.fractal(p * 1.3 + Vector((9, 4, 2)), .9, 2.1, 4))
        return c.lerp(Vector((.10, .52, 1)), .75 * blue)
    dye(grid('body_high', body, 560, 220, [sky, black], lambda u, v: int(v > 6.3 / 8)), nebula)
    grid('body_low', body, 30, 0, vs=[0, 1 / 8, 1.75 / 8, 2.3 / 8, 3.1 / 8, 4.2 / 8, 5.2 / 8, 6 / 8, 7.4 / 8])['cage'] = .06
    hole(body, edge, black)

    line = lambda row, r, m=steel: tube('l', [body(i / 64, row / 8) for i in range(65)], r, 16, 4, [m], (False, False))
    bits = [line(2.02, .034), line(4.52, .030), line(1.0, .014, iron)]
    def place(a, row):
        p, q, t = (Vector(body(a / 2 / math.pi + d, row / 8 + e)) for d, e in ((0, 0), (.004, 0), (0, .01)))
        x, y = (q - p).normalized(), (t - p).normalized()
        return p, x, y, x.cross(y).normalized()
    luck = random.Random(5)
    for i in range(150):  # small stars, and some with four points
        p, x, y, o = place(luck.uniform(-math.pi, math.pi), luck.choice((luck.uniform(2.35, 4.25), luck.uniform(4.8, 5.6), luck.uniform(1.15, 1.75))))
        big = luck.random() < .16
        r = luck.uniform(.034, .058) if big else luck.uniform(.006, .014)
        n = 8 if big else 7
        pts = [tuple(p + o * .012)] + [tuple(p + o * .007 + (x * math.cos(k / n * 2 * math.pi) + y * math.sin(k / n * 2 * math.pi)) * r * (.20 if big and k % 2 else 1)) for k in range(n)]
        bits.append(mesh('s', pts, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], [star]))
    join('body_high.003', bits)

    # ---------- round lights on the deck, in the color of the player
    for i, a in enumerate([s * k for s in S for k in (1.0, 1.52, 2.04, 2.56)]):
        p, x, y, o = place(a, 3.35)
        turn(f'port{i}_high', [(.098, -.03), (.100, .018), (.090, .030), (.076, .030), (.072, .016)], 48, p, o, [steel], soft=5)
        turn(f'port{i}_high.001', [(.074, .012), (.058, .038), (.030, .050), (0, .053)], 40, p, o, [light], soft=4)
        turn(f'port{i}_low', [(.101, -.02), (.098, .028), (0, .056)], 8, p, o)

    seat(seat_, edge, steel)

    # ---------- lamps
    for s in S:
        n = 'a' if s > 0 else 'b'
        p, x, y, o = place(s * .46, 2.95)
        way, p = (s * .18, .16, 1), p + Vector((0, .05, .03))
        turn(f'lamp{n}_high', [(0, -.26), (.07, -.22), (.118, -.12), (.136, .0), (.140, .03), (.130, .05), (.112, .05)], 64, p, way, [steel], soft=6)
        turn(f'lamp{n}_high.001', [(.114, .04), (.088, .064), (.05, .077), (0, .081)], 48, p, way, [warm], soft=4)
        turn(f'lamp{n}_low', [(.02, -.25), (.120, -.12), (.142, .04), (0, .075)], 10, p, way)
        p, x, y, o = place(math.pi - s * .40, 2.55)
        way = (s * .36, .22, -1)
        turn(f'tail{n}_high', [(.100, -.10), (.100, .025), (.091, .035), (.079, .035), (.075, .02)], 64, p, way, [steel], soft=5)
        turn(f'tail{n}_high.001', [(.077, .02), (.056, .042), (0, .05)], 48, p, way, [tail], soft=4)
        turn(f'tail{n}_low', [(.104, -.10), (.102, .032), (0, .056)], 10, p, way)
    x, y, z = body(.5, 2.5 / 8)
    sign('plate', 'UFO', .32, .16, .13, (0, y + .03, z - .02), steel, edge, black)

    # ---------- planets on a ring
    FAR = 1.3
    def planet(n, a, r, f, lump=0):
        at = Vector((math.sin(a) * FAR, SKY, math.cos(a) * FAR))
        def ball(u, v, k=1):
            b, t = u * 2 * math.pi, v * math.pi
            d = Vector((math.sin(t) * math.cos(b), math.cos(t), math.sin(t) * math.sin(b)))
            return tuple(at + d * r * (1 + k * lump * noise.fractal(d * 2.6 + at, .9, 2, 4)))
        dye(grid(f'planet{n}_high', ball, 120, 70, [world], flip=True), lambda x, y, z: f((Vector((x, y, z)) - at) / r))
        grid(f'planet{n}_low', lambda u, v: ball(u, v, 0), 10, 0, vs=[.02, .2, .4, .6, .8, .98], flip=True)
        return at
    GAS = hexes('#b4501c', '#ffb454', '#fff0c8', '#f08a34', '#ffd28a', '#c8642a')
    SEA, LAND = hexes('#1560d8', '#48c8ff'), hexes('#3fbf5a', '#e8e0a0')
    ROSE = hexes('#b02070', '#ff5fa8', '#ffc0dc')
    saturn = planet('a', 0, .15, lambda d: ramp(GAS, (.5 + .5 * d.y + .05 * noise.fractal(d * 3, .9, 2, 3)) * .999))
    planet('b', 2.3, .115, lambda d: (lambda n: Vector((1, 1, 1)) if abs(d.y) > .86 + .1 * n else ramp(LAND, n * 2) if n > .08 else ramp(SEA, .6 + n))(noise.fractal(d * 1.5 + Vector((1, 5, 2)), .9, 2, 5)), .05)
    planet('c', 4.1, .13, lambda d: ramp(ROSE, .45 + .8 * noise.fractal(d * 2.2, .9, 2, 4)), .10)
    tilt = lambda a, r, h=0: tuple(saturn + Vector((math.sin(a) * r, math.cos(a) * r * .36 + h, math.cos(a) * r * .93)))
    band = lambda u, v, k=0: tilt(u * 2 * math.pi, R([.185, .215, .25, .285, .255, .22, .185], v), R([0, .006, .007, 0, -.007, -.006, 0], v))
    dye(grid('ring_high', band, 120, 48, [world]), lambda x, y, z: ramp(hexes('#a8743c', '#ffe6b0', '#c88a4a', '#fff2d0'), ((Vector((x, y, z)) - saturn).length - .185) / .10))
    grid('ring_low', band, 16, 0, vs=[0, .5, 1])
    wire = [(math.sin(i / 40 * 2 * math.pi) * FAR, SKY, math.cos(i / 40 * 2 * math.pi) * FAR) for i in range(41)]
    tube('wire_high', wire, .013, 10, 3, [steel], (False, False))
    tube('wire_low', wire, .015, 3, 1, cap=(False, False))
    outward('body_high.00', 'seat', 'lamp', 'tail', 'port', 'ring', 'planet')
