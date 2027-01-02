# Rubber duck: a fat yellow duck with its head in front, wings with feathers, a tail that curls up, and a bow in the color of the player.
import math
from kit import *


def build(bpy):
    yellow = mat('yellow', '#ffbb00', 0, .2)
    blush = mat('blush', '#ff8410', 0, .24)
    beak = mat('beak', '#ff6a00', 0, .26)
    mouth = mat('mouth', '#c93a10', 0, .35)
    white = mat('white', '#fffaf0', 0, .15)
    black = mat('black', '#14121c', 0, .2)
    chrome = mat('chrome', '#eceff8', 1, .1)
    bow = mat('bow', '#ffffff', 0, .4, team=1)
    cream = mat('cream', '#fff3d6', 0, .4)
    orange = mat('leather', '#f0761a', 0, .4)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)
    R = smooth_rows

    # ---------- body: a fat belly on the tyre, up to the hole for the driver
    W, L = [.94, 1.06, 1.08, 1.01, .80, .57, .50, .475, .45], [1.03, 1.14, 1.16, 1.08, .84, .60, .515, .49, .46]
    def body(u, v):
        a = u * 2 * math.pi
        front, back = max(0, math.cos(a)), max(0, -math.cos(a))
        Y = [.50, .60, .78, .95 + .04 * front + .04 * back, 1.05 + .05 * front + .08 * back, 1.10 + .03 * front + .10 * back, 1.125 + .02 * front + .10 * back, 1.03, .70]
        r = reach(a, R(W, v), R(L, v), 2.3)
        return math.sin(a) * r, R(Y, v), math.cos(a) * r - .10 * step(.35, .75, v)
    torso = grid('b', body, 180, 90, cap=(True, True))

    # ---------- chest and head in one
    HR, HY = [.40, .42, .37, .30, .355, .41, .395, .32, .19, .03], [.90, 1.09, 1.27, 1.40, 1.52, 1.66, 1.82, 1.965, 2.075, 2.115]
    HZ = [.74, .76, .80, .84, .86, .86, .86, .855, .85, .85]
    def head(u, v):
        a, r = u * 2 * math.pi, R(HR, v)
        return math.sin(a) * r * 1.04, R(HY, v), R(HZ, v) + math.cos(a) * r
    def feather(t):
        big = .82 if t else 1
        def f(u, v):
            a = u * 2 * math.pi
            x, d = math.sin(a) * R([.09, .16, .15, .05], v) * big, math.cos(a) * R([.12, .12, .085, .035], v)
            lean = mix(.9, -.1, v)
            return x + t * R([.05, .15, .25, .34], v), R([.80, 1.00, 1.22, 1.44], v) * big + .88 * (1 - big) + d * math.sin(lean), R([-.93, -1.10, -1.21, -1.22], v) + abs(t) * .06 - d * math.cos(lean)
        return grid('f', f, 48, 40, cap=(True, True))
    def wing(s):  # with rows of feathers
        def f(u, v):
            a = u * 2 * math.pi
            h, d = R([.03, .17, .235, .22, .13, .035], v), R([.03, .10, .125, .105, .06, .03], v)
            q = math.cos(a)
            saw = (v * 4.6 + .30 * abs(math.sin(q * 4.2 + 1.57 * int(v * 4.6)))) % 1
            d += (.055 * saw - .012) * math.sin(a) ** 2 * step(.08, .25, v) * (1 - step(.55, .78, v)) if math.sin(a) > 0 else 0
            return s * (R([.97, 1.03, 1.05, 1.01, .92, .82], v) + math.sin(a) * d), R([.86, .88, .90, .95, 1.03, 1.14], v) + q * h, mix(.34, -.78, v)
        return grid('w', f, 200, 200, cap=(True, True))
    # body, head, wings and the three feathers of the tail are one piece of rubber
    melt('body', [torso, grid('h', head, 120, 120, cap=(True, True))] + [feather(t) for t in (0, 1, -1)] + [wing(s) for s in S], 850, yellow, .010, 14, cut=lambda x, y, z: y < .515)
    ring = [body(i / 48, 6.05 / 8) for i in range(49)]
    tube('body_high.001', ring, .036, 20, 4, [orange], (False, False))  # soft edge of the hole
    grid('body_high.002', lambda u, v: (lambda p: (p[0] * .985, p[1], (p[2] + .10) * .985 - .10))(body(u, mix(6.2 / 8, 1, v))), 96, 12, [black], cap=(False, True))
    bits = []
    for s in S:
        x, y, z = head(s * .60 / 2 / math.pi, .615)
        way = (s * .50, .10, .86)
        on = lambda dx, dy: (x + dx, y + dy, z - dx * s * .50 / .86 - dy * .10 / .86)  # a place beside, still on the face
        bits.append(turn('e', [(.118, -.05), (.118, .002), (.108, .010), (.06, .016), (0, .018)], 48, on(0, 0), way, [white], soft=3))
        bits.append(turn('e', [(.072, -.02), (.070, .018), (.04, .024), (0, .026)], 40, on(-s * .020, -.005), way, [black], soft=3))
        bits.append(turn('e', [(.024, 0), (.022, .026), (0, .030)], 20, on(.016, .026), way, [white], soft=2))
        def cheek(u, v):
            a = u * 2 * math.pi
            p = head((s * .98 + .22 * v * math.sin(a)) / 2 / math.pi, .535 + .036 * v * math.cos(a))
            return p[0] * 1.012, p[1], .86 + (p[2] - .86) * 1.012
        bits.append(grid('e', cheek, 40, 8, [blush]))
    join('body_high.003', bits)
    tuft = [(0, 2.07, .86), (0, 2.17, .84), (0, 2.24, .78), (0, 2.24, .70)]
    tube('tuft_high', tuft, lambda v: .050 - .030 * v, 24, 10, [yellow])
    tube('tuft_low', tuft, lambda v: .054 - .030 * v, 5, 1)

    # ---------- beak: two lips with a smile between
    def lip(w, h, y, z0, z1):
        def f(u, v, g=0):
            a = u * 2 * math.pi
            k, q = math.sin(a) * (R(w, v) + g), math.cos(a) * (R(h, v) + g)
            return k, R(y, v) + q + .35 * k * k, mix(z0, z1, v) - 1.5 * k * k
        return f
    up = lip([.19, .21, .245, .25, .20, .07], [.12, .095, .062, .046, .036, .012], [1.655, 1.645, 1.615, 1.60, 1.605, 1.615], 1.13, 1.405)
    down = lip([.15, .17, .19, .19, .14, .05], [.07, .06, .05, .042, .03, .01], [1.55, 1.55, 1.535, 1.53, 1.54, 1.55], 1.13, 1.355)
    grid('beak_high', up, 128, 64, [beak], cap=(True, True))
    grid('beak_high.001', down, 96, 48, [mouth], cap=(True, True))
    join('beak_high.002', [turn('n', [(.020, -.01), (.018, .006), (0, .008)], 20, up(s * .24 / 2 / math.pi, .33), (s * .2, 1, .3), [mouth]) for s in S])
    grid('beak_low', lambda u, v: up(u, v, .003), 10, 0, vs=[0, .4, .75, 1], cap=(False, True))
    grid('beak_low.001', lambda u, v: down(u, v, .003), 8, 0, vs=[0, .55, 1], cap=(False, True))

    # ---------- bow, with dots
    for s in S:
        n = 'a' if s > 0 else 'b'
        def wingtie(u, v, fold=1):
            a = u * 2 * math.pi
            x = .03 + .25 * v
            h, d = R([.045, .085, .125, .135], v), R([.03, .05, .05, .03], v)
            y = math.cos(a) * h
            return s * x, 1.385 + y, 1.155 - 1.0 * x * x + math.sin(a) * d + fold * .010 * math.cos(y * 75) * (1 - .6 * v) * math.copysign(1, math.sin(a))
        def dots(u, v):
            x, y, _ = wingtie(u, v, 0)
            x, y = abs(x) / .075, (y - 1.385) / .065
            j = math.floor(y + .5)
            return int((x + .5 * (j % 2) - round(x + .5 * (j % 2))) ** 2 + (y - j) ** 2 < .075)
        grid(f'tie{n}_high', wingtie, 240, 90, [bow, cream], dots, cap=(True, True))
        grid(f'tie{n}_low', lambda u, v: wingtie(u, v, 0), 6, 0, vs=[0, .55, 1], cap=(False, True))
    turn('knot_high', [(0, -.05), (.05, -.04), (.066, 0), (.05, .04), (0, .05)], 40, (0, 1.385, 1.17), (0, 0, 1), [bow], soft=5)
    turn('knot_low', [(.066, -.03), (.060, .03), (0, .05)], 7, (0, 1.385, 1.17), (0, 0, 1))

    seat(orange, cream, chrome)

    # ---------- lamps at the back and a plate
    for s in S:
        n = 'a' if s > 0 else 'b'
        x, y, z = body((math.pi - s * .46) / 2 / math.pi, .27)
        way = (s * .40, .05, -1)
        turn(f'lamp{n}_high', [(.105, -.05), (.105, .025), (.096, .035), (.084, .035), (.08, .02)], 64, (x, y, z), way, [chrome], soft=5)
        turn(f'lamp{n}_high.001', [(.082, .02), (.06, .042), (0, .05)], 48, (x, y, z), way, [tail], soft=4)
        turn(f'lamp{n}_low', [(.109, -.05), (.107, .032), (0, .056)], 10, (x, y, z), way)
    x, y, z = body(.5, .17)
    sign('plate', 'QUACK', .46, .15, .112, (0, y + .01, z), chrome, cream, black)
    outward('body_high.00', 'tuft', 'beak', 'tie', 'knot', 'seat', 'lamp')
