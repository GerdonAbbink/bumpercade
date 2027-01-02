# Gold: a royal coach. A big shell stands behind the driver, ropes and scrolls run round the body, and the stones have the color of the player.
import math
from kit import *


def build(bpy):
    gold = mat('gold', '#ffa948', .86, .25)
    deep = mat('deep', '#e8872a', 1, .32)
    velvet = mat('velvet', '#9a1230', 0, .6)
    black = mat('black', '#14121c', 0, .5)
    pearl = mat('pearl', '#fff6e6', 0, .15)
    gem = mat('gem', '#ffffff', 0, .05, team=1)
    warm = mat('lamp', '#ffd98a', 0, .2, glow=.55)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)
    R = smooth_rows

    # ---------- body: a round belly with folds, like a pumpkin coach
    W, L = [.93, 1.04, 1.07, .99, .78, .56, .495, .475, .45], [1.02, 1.12, 1.15, 1.07, .83, .59, .51, .49, .46]
    FOLDS = 28
    def body(u, v, fold=0):
        a = u * 2 * math.pi
        front, back = max(0, math.cos(a)), max(0, -math.cos(a))
        Y = [.50, .60, .78, .95 + .03 * front + .05 * back, 1.04 + .05 * front + .08 * back, 1.09 + .03 * front + .10 * back, 1.115 + .02 * front + .10 * back, 1.02, .70]
        r = reach(a, R(W, v), R(L, v), 2.3) * (1 - fold * .036 * (1 - abs(math.sin(u * FOLDS * math.pi))) ** 1.6 * step(.04, .12, v) * (1 - step(.56, .70, v)))
        return math.sin(a) * r, R(Y, v), math.cos(a) * r - .10 * step(.35, .75, v)
    torso = grid('b', lambda u, v: body(u, v, 1), 448, 110, cap=(True, True))

    # ---------- the shell behind the driver: nine ribs, hollow to the front
    A, N, FAN = 1.90, 9, .90
    def fan(a, k, side, ribs=1):
        q = (a / A + 1) / 2 * N
        rib = math.sqrt(max(0, 1 - (2 * (q % 1) - 1) ** 2)) if 0 < q < N else 0
        r = FAN * k * (.93 + .07 * rib)
        x, y = math.sin(a) * r, math.cos(a) * r
        thick = (.034 + .032 * (rib if ribs else .7) * k) * math.sqrt(max(0, 1 - max(0, (k - .86) / .14) ** 2)) + .003  # round at the rim
        return x, 1.12 + y, -.75 - .06 * k * k + .24 * x * x + side * thick
    def shell(u, v, ribs=1):
        k = mix(.10, 1, v)
        return fan(mix(-A, A, u * 2), k, 1, ribs) if u < .5 else fan(mix(A, -A, u * 2 - 1), k, -1, ribs)

    # ---------- arms that hold the lamps, from the shoulder
    arm = lambda s, n: tube('s', [(s * .56, .90, .72), (s * .585, 1.02, .82), (s * .60, 1.13, .87), (s * .60, 1.16, .93)], lambda v: .13 - .05 * math.sin(v * math.pi), n, n // 3)
    melt('body', [torso] + [arm(s, 30) for s in S], 640, gold, .010, 7, cut=lambda x, y, z: y < .515, cage=.075,
         plain=[grid('b', lambda u, v: body(u, v, .25), 180, 90, cap=(True, True))] + [arm(s, 30) for s in S])
    grid('fan_high', shell, 720, 160, [gold], cap=(True, False))
    grid('fan_low', lambda u, v: shell(u, v, 0), 36, 0, vs=[0, .5, .93, 1], cap=(True, False))
    hole(body, velvet, black)

    # ropes, scrolls and stones: on the picture only
    bits = [rope('r', lambda u: body(u, .385), 900, .027, 130, [gold]), rope('r', lambda u: body(u, .055), 900, .025, 150, [deep])]
    def stone(at, way, r, high, tall=1.25):
        from mathutils import Vector
        side = [turn('g', [(r, -.03), (r, high * .3), (r * .55, high), (0, high)], 8, (0, 0, 0), (0, 0, 1), [gem]), turn('g', [(r * .96, -.03), (r * 1.24, -.01), (r * 1.26, high * .35), (r * 1.10, high * .6), (r * .94, high * .3)], 48, (0, 0, 0), (0, 0, 1), [gold], soft=4)]
        flat(side[0])
        w = Vector(way).normalized()
        x = Vector((0, 1, 0)).cross(w).normalized()
        y = w.cross(x)
        for o in side:
            for c in o.data.vertices:
                p = Vector((c.co.x, c.co.z, -c.co.y))  # as in the game
                p = Vector(at) + x * p.x + y * p.y * tall + w * p.z
                c.co = (p.x, -p.z, p.y)
        return side
    for s in S:  # scrolls on the shoulder: two curls with a wave between
        line = []
        for i in range(25):
            k = i / 24
            line.append((1.02 + math.cos(k * 9.4) * (.03 + .13 * k), .535 + math.sin(k * 9.4) * (.012 + .052 * k)))
        line.append((1.20, .47))
        line += [(3.14 - .24 - p[0] * 1.02 - .05 + .15, p[1]) for p in line[::-1]]
        bits.append(tube('c', [body(s * a / 2 / math.pi, v) for a, v in line], lambda v: .012 + .016 * math.sin(v * math.pi) ** .5, 12, 5, [gold]))
    for a in (.62, 1.16, 1.75, 2.28):
        for s in S:
            x, y, z = body(s * a / 2 / math.pi, .22)
            bits += stone((x * 1.004, y, z * 1.004), (x, .1, z), .084, .020)
    join('body_high.003', bits)

    # ---------- the big stone on the nose
    x, y, z = body(0, .36)
    at, way = (0, y + .10, z - .02), (0, .35, 1)
    join('nose_high', stone(at, way, .135, .075, 1.2))
    low = stone(at, way, .165, .080, 1.2)
    bpy.data.objects.remove(low[1])
    low[0].name = 'nose_low'

    # ---------- lamps on the arms
    for s in S:
        n, at = 'a' if s > 0 else 'b', (s * .60, 1.16, .93)
        turn(f'lamp{n}_high', [(0, -.16), (.08, -.13), (.125, -.03), (.135, .02), (.128, .04), (.108, .04)], 64, at, (s * .06, .03, 1), [gold], soft=6)
        turn(f'lamp{n}_high.001', [(.110, .03), (.085, .055), (.05, .068), (0, .072)], 48, at, (s * .06, .03, 1), [warm], soft=4)
        turn(f'lamp{n}_low', [(.10, -.10), (.136, .03), (0, .066)], 10, at, (s * .06, .03, 1))

    seat(velvet, gold, gold)

    # ---------- lamps at the back and a plate
    for s in S:
        n = 'a' if s > 0 else 'b'
        x, y, z = body((math.pi - s * .40) / 2 / math.pi, .24)
        way = (s * .34, .05, -1)
        turn(f'tail{n}_high', [(.105, -.05), (.105, .025), (.096, .035), (.084, .035), (.08, .02)], 64, (x, y, z), way, [gold], soft=5)
        turn(f'tail{n}_high.001', [(.082, .02), (.06, .042), (0, .05)], 48, (x, y, z), way, [tail], soft=4)
        turn(f'tail{n}_low', [(.109, -.05), (.107, .032), (0, .056)], 10, (x, y, z), way)
    x, y, z = body(.5, .22)
    sign('plate', 'VIP', .32, .16, .13, (0, y, z), gold, pearl, black)
    outward('body_high.00', 'fan', 'seat', 'lamp', 'tail', 'nose')
