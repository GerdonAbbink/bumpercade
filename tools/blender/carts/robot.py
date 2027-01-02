# The robot that drives. Stands where the racer sits, hands on the steering wheel (middle at 0, 1.40, .13). Enamel over steel, a dark screen for a face.
# Parts: head, shell (chest, shoulders, hands) take the color of the driver, arms the darker one. What is on the screen has the color of the cart.
from kit import *
from tops import place, ring, egg

S, MID = (1, -1), -.20


def pod(at, size, p=3.6, grow=0):
    """a box as soft as a pebble"""
    def f(u, v):
        a, b = u * 2 * math.pi, (v - .5) * math.pi * .999
        q = lambda c: math.copysign(abs(c) ** (2 / p), c)
        return at[0] + q(math.sin(a)) * q(math.cos(b)) * (size[0] + grow), at[1] + q(math.sin(b)) * (size[1] + grow), at[2] + q(math.cos(a)) * q(math.cos(b)) * (size[2] + grow)
    return f


def build(bpy):
    enamel = mat('enamel', '#f4f4f4', .25, .24)
    enamel['dye'] = 1
    dull = mat('dull', '#8e8e8e', .4, .34)
    dull['dye'] = 1
    sleeve = mat('sleeve', '#ffffff', .1, .42)
    sleeve['dye'] = 1
    rib = mat('rib', '#8a8a8a', .1, .5)
    rib['dye'] = 1
    chrome, steel = mat('chrome', '#e6eaf4', 1, .12), mat('steel', '#8a93aa', 1, .3)
    dark, glass = mat('dark', '#17141f', 0, .5), mat('glass', '#0b0a16', 0, .06)
    lamp, dim = mat('lamp', '#ffffff', 0, .3, team=1, glow=1), mat('dim', '#ffffff', 0, .3, team=1, glow=.25)

    # ---------- head
    H = (0, 1.925, MID)
    size = (.385, .275, .315)
    skull = pod(H, size)
    lid = lambda y: abs(y - 2.075) < .006
    def shell(u, v):
        x, y, z = skull(u, v)
        k = 1 - .016 * math.exp(-((y - 2.075) / .008) ** 2) - .016 * math.exp(-((y - 1.765) / .008) ** 2)  # seams of the lid and the jaw
        return x * k, y, MID + (z - MID) * k
    grid('head_high', shell, 320, 260, [enamel, dark], lambda u, v: int(any(abs(skull(u, v)[1] - y) < .005 for y in (2.075, 1.765))), cap=(True, True))
    grid('head_low', pod(H, size, 3.6, .003), 16, 0, vs=[.03, .14, .26, .42, .58, .74, .86, .97], cap=(True, True))
    more = []
    # the screen: a soft frame, black glass, and a face of light
    front = lambda x, y: MID + size[2] * max(0, 1 - (abs(x) / size[0]) ** 3.6 - (abs(y - H[1]) / size[1]) ** 3.6) ** (1 / 3.6)
    def plate(w, h, out, y0=1.925, p=4.5, edge=.02):
        def f(u, v):
            a = u * 2 * math.pi
            k = min(1, v / .8)
            r = reach(a, w, h, p) * k
            x, y = math.sin(a) * r, y0 + math.cos(a) * r
            return x, y, front(x, y) + out - edge * step(.8, 1, v)
        return f
    more.append(grid('q', plate(.315, .205, .016), 160, 40, [chrome], cap=(True, False), flip=True))
    more.append(grid('q', plate(.290, .180, .022), 160, 40, [glass], cap=(True, False), flip=True))
    def spot(cx, cy, w, h, m, p=3, bend=0):
        def f(u, v):
            a = u * 2 * math.pi
            r = reach(a, w, h, p) * v
            x = cx + math.sin(a) * r
            y = cy + math.cos(a) * r + bend * (x - cx) ** 2
            return x, y, front(x, y) + .0245
        return grid('q', f, 64, 6, [m], flip=True)
    for s in S:
        more.append(spot(s * .130, 1.965, .056, .066, lamp))
        more.append(spot(s * .130 - .020, 1.990, .014, .016, mat('spark', '#ffffff', 0, .2, glow=1), 2))
        more.append(spot(s * .225, 1.875, .026, .010, dim, 2))
    more.append(spot(0, 1.853, .085, .012, lamp, 4, 3.2))
    # the back: a door with slits and a plug, that is the side you see while driving
    rear = lambda x, y: 2 * MID - front(x, y)
    def door(u, v):
        a = u * 2 * math.pi
        r = reach(a, .235, .165, 5) * min(1, v / .85)
        x, y = math.sin(a) * r, 1.925 + math.cos(a) * r
        return x, y, rear(x, y) - .014 + .018 * step(.85, 1, v)
    more.append(grid('q', door, 160, 40, [dull], cap=(True, False)))
    for i in range(3):
        y = 2.005 - i * .055
        more.append(box('q', (.30, .024, .03), (0, y, rear(0, y) - .006), [dark], .011, 4))
        more.append(box('q', (.30, .010, .03), (0, y + .016, rear(0, y) - .014), [chrome], .004, 3))
    more.append(turn('q', [(.040, 0), (.040, .010), (.030, .016), (.026, .006), (0, .006)], 48, (0, 1.825, rear(0, 1.825) - .012), (0, 0, -1), [dim], soft=3))
    for s in S:
        for y in (1.80, 2.05):
            more.append(turn('q', [(.014, 0), (.013, .006), (0, .009)], 24, (s * .200, y, rear(.2, y) - .011), (0, 0, -1), [chrome], soft=3))
    join('head_high.001', more)
    place('head', cage=.035)

    # ears: a dull cup, a chrome ring and a lamp
    for s, n in ((1, 'eara'), (-1, 'earb')):
        at = (s * .365, 1.915, MID)
        turn(n + '_high', [(.118, -.01), (.118, .030), (.104, .046), (.100, .046)], 72, at, (s, 0, 0), [dull], soft=5)
        turn(n + '_high.001', [(.100, .040), (.096, .056), (.080, .060), (.074, .050)], 72, at, (s, 0, 0), [chrome], soft=5)
        turn(n + '_high.002', [(.075, .046), (.060, .062), (.034, .072), (0, .075)], 72, at, (s, 0, 0), [dim], soft=5)
        turn(n + '_low', [(.120, -.01), (.118, .036), (.082, .064), (0, .077)], 10, at, (s, 0, 0))
        place(n, cage=.025)

    # antenna: a spring and a lamp
    A = (0, 2.17, MID)
    foot = [(.062, 0), (.062, .018), (.046, .030), (.020, .034)]
    turn('mast_high', foot, 64, A, (0, 1, 0), [chrome], soft=5)
    tube('mast_high.001', [(math.sin(t * 1.2) * .019, 2.20 + t * .0032, MID + math.cos(t * 1.2) * .019) for t in range(27)], .0075, 12, 4, [steel])
    grid('mast_high.002', lambda u, v: (lambda a, b: (math.sin(a) * math.cos(b) * .052, 2.318 + math.sin(b) * .052, MID + math.cos(a) * math.cos(b) * .052))(u * 2 * math.pi, (v - .5) * math.pi * .999), 64, 40, [lamp], cap=(True, True))
    turn('mast_low', [(.064, 0), (.060, .026), (.026, .036), (.026, .098), (.046, .125), (.054, .150), (.044, .180), (0, .203)], 7, A, (0, 1, 0))
    place('mast', cage=.03)

    # ---------- neck: rubber rings
    grid('neck_high', lambda u, v: (lambda a, r: (math.sin(a) * r, 1.52 + v * .17, MID + math.cos(a) * r))(u * 2 * math.pi, .105 + .016 * abs(math.sin(v * 4 * math.pi))), 72, 64, [dark])
    grid('neck_low', lambda u, v: (math.sin(u * 2 * math.pi) * .122, 1.52 + v * .17, MID + math.cos(u * 2 * math.pi) * .122), 10, 1)
    place('neck', cage=.03)

    # ---------- chest: wide at the shoulders, small below
    def chest(u, v, grow=0):
        a = u * 2 * math.pi
        k = smooth_rows([.60, .76, .88, .97, .90, .62], v)
        r = reach(a, .315 * k + grow, .215 * (.35 + .65 * k) + grow, 3.2)
        return math.sin(a) * r, .90 + .665 * v, MID + math.cos(a) * r
    def rows(u, v):
        x, y, z = chest(u, v)
        k = 1 - .030 * math.exp(-((y - 1.16) / .007) ** 2)
        return x * k, y, MID + (z - MID) * k
    grid('shell_high', rows, 240, 220, [enamel, dark], lambda u, v: int(abs(.90 + .665 * v - 1.16) < .004), cap=(True, True))
    face = lambda x, y, s=1: (lambda k: MID + s * (.215 * (.35 + .65 * k)) * max(0, 1 - (abs(x) / (.315 * k)) ** 3.2) ** (1 / 3.2))(smooth_rows([.60, .76, .88, .97, .90, .62], (y - .90) / .665))
    bits = []
    def panel(cx, cy, w, h, m, out, side, p=4.5):
        def f(u, v):
            a = u * 2 * math.pi
            r = reach(a, w, h, p) * min(1, v / .85)
            x, y = cx + math.sin(a) * r, cy + math.cos(a) * r
            return x, y, face(x, y, side) + side * (out - (out + .006) * step(.85, 1, v))
        return grid('q', f, 128, 24, [m], cap=(True, False), flip=side > 0)
    bits += [panel(0, 1.36, .170, .115, dull, .012, 1), panel(-.065, 1.36, .068, .068, chrome, .018, 1, 2), panel(-.065, 1.36, .054, .054, glass, .020, 1, 2), panel(-.065, 1.36, .034, .034, lamp, .024, 1, 2)]
    bits += [panel(.085, 1.36 + q, .045, .012, m, .018, 1) for q, m in ((.045, lamp), (.0, dim), (-.045, dim))]
    bits += [panel(0, 1.36, .195, .125, dull, .012, -1)] + [panel(0, 1.43 - i * .035, .140, .010, dark, .014, -1) for i in range(5)]
    for x in (-.165, .165):
        for y in (1.27, 1.45):
            bits.append(turn('q', [(.011, 0), (.010, .005), (0, .008)], 20, (x, y, face(x, y, -1) - .011), (0, 0, -1), [chrome], soft=3))
    join('shell_high.001', bits)
    grid('shell_low', lambda u, v: chest(u, v, .003), 14, 0, vs=[0, .36, .64, .84, .94, 1], cap=(False, True))
    place('shell', cage=.035)

    # ---------- arms: ribbed rubber from the shoulder to the wheel, a ball on top, a hand that holds
    for s, n in ((1, 'a'), (-1, 'b')):
        line = [(s * .31, 1.44, MID), (s * .405, 1.315, MID + .05), (s * .415, 1.245, MID + .17), (s * .30, 1.335, MID + .32)]
        bend = lambda v: .066 + .011 * abs(math.sin(v * 9 * math.pi))
        tube('arm' + n + '_high', line, bend, 48, 64, [sleeve])
        tube('arm' + n + '_low', line, .077, 7, 3)
        place('arm' + n, cage=.03, dense=.7)
        at = (s * .325, 1.455, MID)
        egg(at, (.112, .112, .112)).name = 'ball' + n + '_high'
        o = bpy.data.objects['ball' + n + '_high']
        o.data.materials.append(enamel)
        ring('ball' + n + '_high.001', (0, 0, 0), .104, .012, [chrome], 72, 16, 'x').data.transform(__import__('mathutils').Matrix.Translation((at[0] + s * .038, -at[2], at[1])))
        turn('ball' + n + '_high.002', [(.030, .102), (.028, .114), (0, .118)], 32, at, (s, 0, 0), [steel], soft=3)
        egg(at, (.118, .116, .116), nu=8, nv=5).name = 'ball' + n + '_low'
        place('ball' + n, cage=.03)
        # a mitten: palm, thumb and three fingers round the wheel
        c = (s * .235, 1.40, .155)
        parts = [egg(c, (.072, .070, .080), .5)]
        for i in range(3):
            q = (i - 1) * .046
            parts.append(tube('q', [(c[0] + s * (.040 - abs(q) * .3), c[1] + .020 + q, c[2] + .020 - q * .6), (c[0] + s * .010, c[1] + .030 + q, c[2] + .088 - q * .6), (c[0] - s * .052, c[1] + .020 + q, c[2] + .082 - q * .6)], .0245, 20, 8))
        parts.append(tube('q', [(c[0], c[1] - .010, c[2] - .050), (c[0] - s * .060, c[1] + .030, c[2] - .040), (c[0] - s * .075, c[1] + .050, c[2])], .024, 20, 8))
        parts.append(turn('q', [(0, -.01), (.062, 0), (.066, .03), (.060, .055), (0, .06)], 48, (c[0] + s * .030, c[1] - .035, c[2] - .085), (-s * .25, .45, .8), soft=3))
        melt('hand' + n, parts, 84, enamel, .006, 3, cage=.03)
        place('hand' + n)
    outward('head', 'ear', 'mast', 'neck', 'shell', 'arm', 'ball', 'hand')
