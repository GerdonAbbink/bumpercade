# Teacup: a cup of tea on its saucer, from the fairground ride. The glaze has the color of the player; flowers, gold lines and a slice of lemon.
import math
from kit import *


def build(bpy):
    from mathutils import Vector
    glaze = mat('glaze', '#ffffff', 0, .14, team=1)
    china = mat('china', '#fff8ec', 0, .16)
    gold = mat('gold', '#ffb04c', .9, .22)
    tea = mat('tea', '#c24600', 0, .42)
    lemon = mat('lemon', '#ffd21f', 0, .3)
    juice = mat('juice', '#ffe779', 0, .25)
    yolk = mat('yolk', '#ffb31a', 0, .35)
    leaf = mat('leaf', '#4f9d4a', 0, .35)
    choco = mat('leather', '#7a3c1e', 0, .42)
    cream = mat('cream', '#fff3d6', 0, .4)
    sugar = mat('sugar', '#ffffff', 0, .6)
    steel = mat('steel', '#e6e9f4', 1, .14)
    black = mat('black', '#14121c', 0, .5)
    warm = mat('lamp', '#ffd98a', 0, .2, glow=.55)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)
    R = smooth_rows

    # ---------- the cup: up the outside, over the lip, down to the tea, and to the hole for the driver (row 12 of 16)
    W = [.72, .83, .91, .96, .985, 1.005, 1.045, 1.045, .99, .955, .92, .74, .50, .48, .47, .46, .45]
    L = [.76, .87, .95, 1.0, 1.025, 1.045, 1.085, 1.085, 1.03, .995, .96, .78, .52, .50, .49, .48, .46]
    Y = [.55, .61, .74, .92, 1.08, 1.24, 1.37, 1.425, 1.395, 1.29, 1.225, 1.22, 1.235, 1.19, 1.05, .90, .70]
    def body(u, v):
        a = u * 2 * math.pi
        r = reach(a, R(W, v), R(L, v), 2.15)
        return math.sin(a) * r, R(Y, v), math.cos(a) * r - .10 * step(.60, .75, v)
    def place(a, row):  # a spot on the outside: the place, to the right, up, and out
        p, q, t = (Vector(body(a / 2 / math.pi + d, row / 16 + e)) for d, e in ((0, 0), (.004, 0), (0, .01)))
        x, y = (q - p).normalized(), (t - p).normalized()
        return p, x, y, x.cross(y).normalized()
    def patch(r0, r1, m, push, n=200):  # a skin of another color on the cup
        def f(u, v):
            k = mix(r0, r1, v) / 16
            p, q, t = (Vector(body(u + d, k + e)) for d, e in ((0, 0), (.002, 0), (0, .004)))
            o = (q - p).cross(t - p).normalized()
            return tuple(p + o * push)
        return grid('p', f, n, 24, [m])
    ear = tube('e', [(.97, 1.215, -.06), (1.06, 1.27, -.06), (1.26, 1.24, -.06), (1.335, 1.08, -.06), (1.25, .92, -.06), (1.06, .84, -.06), (.93, .86, -.06)], lambda v: .078 - .018 * math.sin(v * math.pi), 32, 14)
    melt('body', [grid('b', body, 240, 160, cap=(True, True)), ear], 700, glaze, .010, 8, cut=lambda x, y, z: y < .56, cage=.06)
    hole(body, choco, black)

    line = lambda row, r, m=gold: tube('l', [body(i / 64, row / 16) for i in range(65)], r, 12, 4, [m], (False, False))
    bits = [patch(7.4, 10.2, china, .012), patch(9.9, 11.9, tea, .012), line(6.9, .030), line(5.3, .012), line(1.35, .016)]

    def dome(at, cx, cy, rx, ry, turn_, h, m):  # a soft drop on the cup, turned round its middle
        p, x, y, o = at
        def f(u, v):
            a, k = u * 2 * math.pi, 1 - v
            dx, dy = math.cos(a) * rx * k, math.sin(a) * ry * k
            dx, dy = cx + dx * math.cos(turn_) - dy * math.sin(turn_), cy + dx * math.sin(turn_) + dy * math.cos(turn_)
            bend = -.5 * dx * dx  # the cup is round
            return tuple(p + x * dx + y * dy + o * (bend + .004 + h * math.sqrt(max(0, 1 - k * k))))
        return grid('d', f, 28, 8, [m])
    for a, row, big in ((0, 3.5, 1.15), (1.02, 3.4, 1), (-1.02, 3.4, 1), (-1.62, 3.7, .9), (2.12, 3.6, 1), (-2.12, 3.6, 1)):
        at = place(a, row)
        for t in (-.5, .5):  # two leaves below
            bits.append(dome(at, math.sin(t * 2.6) * .17 * big, -.10 * big, .075 * big, .032 * big, -t * 1.2 - (0 if t < 0 else math.pi), .010, leaf))
        for i in range(8):
            t = i / 8 * 2 * math.pi
            bits.append(dome(at, math.cos(t) * .078 * big, math.sin(t) * .078 * big, .056 * big, .029 * big, t, .018, china))
        bits.append(dome(at, 0, 0, .042 * big, .042 * big, 0, .030, yolk))
    for i in range(40):  # gold dots under the lip
        bits.append(dome(place((i + .5) / 40 * 2 * math.pi, 5.75), 0, 0, .014, .014, 0, .010, gold))

    # a slice of lemon in the tea
    def slice_(u, v):
        a = u * 2 * math.pi
        return -.70 + math.sin(a) * .185 * v, 1.244 + .010 * (1 - v ** 8), -.28 + math.cos(a) * .185 * v
    def fruit(u, v):
        return 0 if v > .90 else 1 if v > .80 or v < .10 or abs((u * 8) % 1 - .5) > .5 - .035 / v else 2
    bits.append(grid('s', slice_, 240, 60, [lemon, china, juice], fruit))
    join('body_high.003', bits)

    # ---------- saucer
    SR, SY = [.66, .84, 1.02, 1.15, 1.215, 1.205, 1.07, 1.00], [.585, .575, .60, .665, .725, .70, .60, .42]
    def dish(u, v):
        a = u * 2 * math.pi
        r = reach(a, R(SR, v), R(SR, v) * 1.03, 2.15)
        return math.sin(a) * r, R(SY, v), math.cos(a) * r
    def ring(u, v):
        q = abs((u * 28) % 1 - .5) * 2
        return 1 if .49 < v < .66 else 2 if .30 < v < .30 + .13 * math.sqrt(max(0, 1 - q * q)) else 1 if .265 < v < .285 else 0
    grid('dish_high', dish, 896, 200, [china, gold, glaze], ring, flip=True)
    grid('dish_low', dish, 24, 0, vs=[0, 2.2 / 7, 3.7 / 7, 4.7 / 7, 5.9 / 7, 1], flip=True)['cage'] = .06

    # ---------- spoon and a lump of sugar
    way = [(-.60, 1.16, .46), (-.72, 1.42, .58), (-.86, 1.70, .70), (-.96, 1.90, .78)]
    tube('spoon_high', way, lambda v: .030 - .006 * math.sin(v * math.pi), 24, 10, [steel])
    tube('spoon_low', way, lambda v: .034 - .006 * math.sin(v * math.pi), 5, 1, cap=(False, False))
    def end(u, v):
        a, t = u * 2 * math.pi, v * math.pi
        x, y, z = math.sin(t) * math.cos(a) * .095, -math.cos(t) * .15, math.sin(t) * math.sin(a) * .032
        up, side = Vector((-.10, .20, .08)).normalized(), Vector((1, 0, -.15))
        side = (side - up * side.dot(up)).normalized()
        return tuple(Vector((-.995, 1.97, .81)) + side * x + up * y + up.cross(side) * z)
    grid('knob_high', end, 64, 40, [steel])
    grid('knob_low', end, 8, 0, vs=[.06, .3, .6, .97])
    box('sugar_high', (.20, .17, .20), (.66, 1.285, .46), [sugar], .022, 4, (.35, .5, .22))
    box('sugar_low', (.20, .17, .20), (.66, 1.285, .46), tilt=(.35, .5, .22))

    seat(choco, cream, gold)

    # ---------- lamps
    for s in S:
        n = 'a' if s > 0 else 'b'
        p, x, y, o = place(s * .50, 3.9)
        turn(f'lamp{n}_high', [(.155, -.06), (.160, .03), (.150, .055), (.132, .055), (.126, .035)], 64, p, o, [gold], soft=5)
        turn(f'lamp{n}_high.001', [(.130, .035), (.10, .062), (.055, .078), (0, .082)], 48, p, o, [warm], soft=4)
        turn(f'lamp{n}_low', [(.158, -.06), (.160, .045), (0, .078)], 12, p, o)
        p, x, y, o = place(math.pi - s * .46, 2.9)
        turn(f'tail{n}_high', [(.105, -.05), (.105, .025), (.096, .035), (.084, .035), (.08, .02)], 64, p, o, [gold], soft=5)
        turn(f'tail{n}_high.001', [(.082, .02), (.06, .042), (0, .05)], 48, p, o, [tail], soft=4)
        turn(f'tail{n}_low', [(.109, -.05), (.107, .032), (0, .056)], 10, p, o)
    x, y, z = body(.5, 3.2 / 16)
    sign('plate', 'TEA', .32, .17, .14, (0, y, z - .01), gold, china, choco)  # the tag of the tea bag
    outward('body_high.00', 'seat', 'lamp', 'tail', 'spoon', 'knob')
