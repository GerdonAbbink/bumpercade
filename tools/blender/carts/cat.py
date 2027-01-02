# The cat that drives. Stands where the racer sits, paws on the steering wheel (middle at 0, 1.40, .13).
# Parts: head and tail take the color of the driver where the fur is not white, the jacket the darker one. Eyes and collar have the color of the cart.
from kit import *
from tops import place, ring, egg, fade, hexa

S, MID = (1, -1), -.20
C, R = (0, 1.915, MID), (.405, .335, .350)  # the head


def build(bpy):
    fur = mat('fur', '#ffffff', 0, .46)
    fur['paint'], fur['dye'] = 1, 2
    cloth = mat('cloth', '#ffffff', 0, .5)
    cloth['paint'], cloth['dye'] = 1, 2
    white, black = mat('white', '#fbf6ee', 0, .3), mat('black', '#0d0a12', 0, .06)
    iris = mat('iris', '#ffffff', 0, .1, team=1, glow=.55)
    band, gold, chrome = mat('band', '#ffffff', 0, .3, team=1, glow=.25), mat('gold', '#ffc53a', 1, .16), mat('chrome', '#e6eaf4', 1, .14)
    grey = lambda k: (k, k, k)

    # ---------- head: cheeks, muzzle and ears grow out of it, one mesh
    def skin(x, y, k=0):
        """how far to the front the head is at x, y"""
        return C[2] + R[2] * math.sqrt(max(0, 1 - (x / R[0]) ** 2 - ((y - C[1]) / R[1]) ** 2)) + k
    def ear(s):
        def f(u, v):
            a = u * 2 * math.pi
            w = smooth_rows([1, .88, .68, .42, .14], v)
            x, z = math.sin(a) * .158 * w, math.cos(a) * .080 * w
            if z > 0:
                z -= .060 * max(0, 1 - (x / (.105 * w + .001)) ** 2) * step(0, .16, v) * step(.80, .45, v) * (z / (.080 * w))  # the hollow in front
            h = .315 * v
            t = -s * .30
            return C[0] + s * .235 + x * math.cos(t) - h * math.sin(t) * 1, 2.085 + h * math.cos(t) + x * math.sin(t), C[2] - .01 + z - .04 * v
        return grid('e', f, 96, 60, cap=(True, True))
    muzzle = [((s * .075, 1.815, skin(0, 1.82) + .005), (.098, .074, .075)) for s in S]
    chin = ((0, 1.755, skin(0, 1.76) - .015), (.070, .045, .060))
    nose = ((0, 1.872, skin(0, 1.87) + .052), (.046, .030, .034))
    parts = [egg(C, R, nu=96, nv=72), *[egg((s * .215, 1.80, MID + .10), (.175, .145, .20)) for s in S], *[egg(*m) for m in muzzle], egg(*chin), egg(*nose), ear(1), ear(-1)]
    # tufts at the cheeks
    for s in S:
        for i, (y, l) in enumerate(((1.835, .085), (1.765, .10), (1.70, .075))):
            parts.append(tube('q', [(s * .30, y + .01, MID + .02), (s * (.375), y - .012, MID - .01), (s * (.385 + l * .75), y - .045, MID - .03)], lambda v: mix(.060, .006, v ** 1.2), 20, 8))
    head = melt('head', parts, 440, fur, .0065, 3, cage=.035)
    head = bpy.data.objects['head_high']
    def inside(x, y, z):  # the pink of an ear
        k = 0
        for s in S:
            X, Y = x - s * .235, y - 2.085
            t = -s * .30
            a, h = X * math.cos(t) + Y * math.sin(t), -X * math.sin(t) + Y * math.cos(t)
            v = h / .315
            if .10 < v < .84 and z > C[2] - .015 - .04 * v:
                w = .158 * smooth_rows([1, .86, .62, .34, .07], v) * .68
                k = max(k, step(w, w * .86, abs(a)) * step(.12, .2, v) * step(.84, .72, v))
        return k
    def pale(x, y, z):  # white round the mouth and up between the eyes
        q = min(math.hypot((x - m[0][0]) / (m[1][0] * 1.12), (y - m[0][1]) / (m[1][1] * 1.16)) for m in muzzle)
        k = step(1.04, .96, q)
        k = max(k, step(1.1, 1.0, math.hypot(x / .15, (y - 1.72) / .09)))
        k = max(k, step(.006, -.006, abs(x) - .034 * (1 - (y - 1.86) / .26)) if 1.84 < y < 2.12 else 0)
        return k if z > MID + .12 else 0
    def stripe(x, y, z):
        """0 to 1: the darker lines"""
        k, a = 0, abs(x)
        if z > MID - .02 and y > 2.03:  # an M over the eyes
            for cx, w, lo in ((.060, .021, 2.075), (.125, .019, 2.060)):
                k = max(k, step(.004, -.004, abs(a - cx - (y - 2.1) * .12) - w * step(lo, lo + .09, y)))
        if z <= MID + .06:  # over the top and down the back
            for cx, w, lo in ((0, .034, 1.80), (.105, .028, 1.86), (.195, .022, 1.93)):
                k = max(k, step(.004, -.004, abs(a - cx - .025 * math.sin((y + z) * 7)) - w * step(lo, lo + .14, y)))
        if a > .22 and y < 2.02:  # the cheeks
            for cy, w in ((1.945, .018), (1.865, .018), (1.785, .016)):
                k = max(k, step(.004, -.004, abs(y - cy - (a - .3) * .35) - w * step(.23, .37, a)) * step(.28, .18, z))
        return k
    def tone(x, y, z):
        c = fade(grey(1), grey(.50), stripe(x, y, z))
        c = fade(c, grey(.84), step(1.76, 1.62, y))
        c = fade(c, hexa('#fff6ea'), pale(x, y, z))
        tip = step(1.22, 1.12, math.hypot(x / .046, (y - 1.872) / .030)) if z > nose[0][2] else 0
        return fade(fade(c, hexa('#ff8fa8'), inside(x, y, z)), hexa('#ff6f92'), tip)
    dye(head, tone, lambda x, y, z: 1 - max(pale(x, y, z), inside(x, y, z)))

    # eyes: big wet ones that lie on the head. Nose, mouth, dots for the whiskers
    bits = []
    def disc(cx, cy, w, h, m, out, p=2, tilt=0, dome=.004, n=72):
        def f(u, v):
            a = u * 2 * math.pi
            r = reach(a, w, h, p) * v
            x, y = math.sin(a) * r, math.cos(a) * r
            X, Y = cx + x * math.cos(tilt) - y * math.sin(tilt), cy + x * math.sin(tilt) + y * math.cos(tilt)
            return X, Y, skin(X, Y) + out + dome * (1 - v * v) - .02 * step(.9, 1, v)
        return grid('q', f, n, 12, [m], flip=True)
    for s in S:
        x = s * .158
        bits += [disc(x, 1.962, .098, .100, black, .008, 2.2, s * .12), disc(x, 1.962, .083, .086, iris, .013, 2.1, s * .12), disc(x - s * .010, 1.960, .036, .074, black, .017, 1.8), disc(x + .030, 1.998, .022, .024, white, .021), disc(x - .030, 1.925, .011, .012, white, .019)]
        for i in range(3):
            bits.append(egg((s * (.085 + .022 * i), 1.822 - .014 * (i % 2), muzzle[0][0][2] + .075 * math.sqrt(1 - min(.9, ((.010 + .022 * i) / .098) ** 2)) - .004), (.0065, .0065, .006), nu=16, nv=10))
            bits[-1].data.materials.append(black)
    z = skin(0, 1.865)
    bits.append(tube('q', [(0, 1.845, z + .078), (0, 1.80, z + .070)], .0055, 12, 8, [black]))
    for s in S:
        bits.append(tube('q', [(0, 1.800, z + .070), (s * .030, 1.778, z + .076), (s * .070, 1.778, z + .070), (s * .100, 1.795, z + .050)], .0055, 12, 8, [black]))
    join('head_high.001', bits)
    place('head')

    # whiskers
    hairs, thin = [], []
    for s in S:
        for i in range(3):
            line = [(s * .12, 1.825 - i * .018, MID + .385), (s * .27, 1.845 - i * .035, MID + .375), (s * (.44 - .02 * i), 1.858 - i * .062, MID + .29)]
            hairs.append(tube('q', line, lambda v: mix(.0065, .003, v), 12, 8, [white]))
            thin.append(tube('q', line, lambda v: mix(.0085, .005, v), 3, 1, cap=(False, False)))
    join('hair_high', hairs)
    join('hair_low', thin)
    place('hair', cage=.02)

    # collar with a bell
    N = (0, 1.600, MID + .01)
    ring('bell_high', N, .205, .032, [band], 120, 24, 'x')
    for o in ('bell_high',):
        bpy.data.objects[o].data.transform(__import__('mathutils').Matrix.Translation((0, -N[2], N[1])) @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Y') @ __import__('mathutils').Matrix.Translation((0, N[2], -N[1])))
    B = (0, 1.545, N[2] + .225)
    def bell(u, v):
        a, b = u * 2 * math.pi, (v - .5) * math.pi * .999
        k = 1 - .10 * math.exp(-((v - .46) / .025) ** 2) + .05 * math.exp(-((v - .53) / .03) ** 2)
        return B[0] + math.sin(a) * math.cos(b) * .052 * k, B[1] + math.sin(b) * .052, B[2] + math.cos(a) * math.cos(b) * .052 * k
    grid('bell_high.001', bell, 72, 72, [gold, black], lambda u, v: int(v < .36 and (abs(u - .5) > .47) and v > .08), cap=(True, True))
    low = ring('q', N, .205, .034, n=14, m=5, way='x')
    low.data.transform(__import__('mathutils').Matrix.Translation((0, -N[2], N[1])) @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'Y') @ __import__('mathutils').Matrix.Translation((0, N[2], -N[1])))
    join('bell_low', [low, egg(B, (.055, .055, .055), nu=8, nv=5)])
    place('bell', cage=.025)

    # ---------- jacket, sleeves and paws: one mesh
    def chest(u, v):
        a = u * 2 * math.pi
        k = smooth_rows([.92, 1, 1.0, .94, .78, .50], v)
        r = reach(a, .285 * k, .215 * k, 2.3)
        return math.sin(a) * r, .90 + .70 * v, MID + math.cos(a) * r
    parts = [grid('q', chest, 96, 60, cap=(True, True))]
    cuff = []
    for s in S:
        line = [(s * .20, 1.47, MID), (s * .375, 1.36, MID + .05), (s * .405, 1.24, MID + .19), (s * .29, 1.335, MID + .325)]
        parts.append(tube('q', line, lambda v: mix(.105, .078, v) + .006 * math.sin(v * 34), 32, 16))
        c = (s * .240, 1.395, .165)
        cuff.append((c, s))
        parts.append(egg(c, (.084, .078, .090), .5))
        for i in range(3):  # toes over the wheel
            parts.append(egg((c[0] + s * (i - 1) * .046 - s * .006, c[1] + .030 - abs(i - 1) * .008, c[2] + .062), (.030, .034, .040), .4))
    body = melt('body', parts, 290, cloth, .007, 4, cage=.035)
    body = bpy.data.objects['body_high']
    def paw(x, y, z):
        k = 0
        for c, s in cuff:
            d = ((x - c[0]) * (-s * .25) + (y - c[1]) * .55 + (z - c[2]) * .8) + .052
            k = max(k, step(-.004, .004, d) * step(.20, .18, math.dist((x, y, z), c)))
        return k
    def rim(x, y, z):  # a light band at the end of a sleeve
        k = 0
        for c, s in cuff:
            d = ((x - c[0]) * (-s * .25) + (y - c[1]) * .55 + (z - c[2]) * .8) + .052
            k = max(k, step(-.040, -.034, d) * step(.20, .18, math.dist((x, y, z), c)))
        return k
    def coat(x, y, z):
        c = grey(1)
        if abs(x) < .012 and z > MID:
            c = hexa('#d9dde8')
        for s in S:  # two racing lines over the shoulder and down the back
            c = fade(c, hexa('#fff4e2'), step(.004, -.004, abs(abs(x) - .105) - .020) * (1 if abs(x) < .2 else 0))
        c = fade(c, hexa('#fff4e2'), rim(x, y, z))
        return fade(c, hexa('#fff6ea'), paw(x, y, z))
    dye(body, coat, lambda x, y, z: 1 - max(rim(x, y, z), paw(x, y, z), step(.004, -.004, abs(abs(x) - .105) - .020), float(abs(x) < .012 and z > MID)))
    zip_ = [box('q', (.030, .010, .02), (0, 1.02 + i * .020, MID + reach(0, .285, .215, 2.3) * smooth_rows([.92, 1, 1.0, .94, .78, .50], (.12 + i * .020) / .70) + .002), [chrome], .004, 2) for i in range(26)]
    join('body_high.001', zip_)
    place('body', dense=.8)

    # ---------- tail: up beside the seat
    line = [(.16, 1.02, MID - .18), (.40, 1.16, MID - .34), (.50, 1.42, MID - .39), (.52, 1.66, MID - .33), (.63, 1.86, MID - .30)]
    fat = lambda v: smooth_rows([.060, .066, .070, .074, .070], v) * (1 if v < .93 else math.sqrt(max(.02, 1 - ((v - .93) / .07) ** 2)))
    n, m = 64, 160
    t = tube('tail_high', line, fat, n, m // 4, [fur])
    at = [i // n / m for i in range(len(t.data.vertices))]
    a, b = t.data.color_attributes.new('paint', 'FLOAT_COLOR', 'POINT'), t.data.color_attributes.new('dye', 'FLOAT_COLOR', 'POINT')
    lin = lambda c: ((c + .055) / 1.055) ** 2.4
    for i, v in enumerate(at):
        tip = step(.795, .81, v + .012 * math.sin(i % n / n * 2 * math.pi * 5))
        k = step(.42, .5, abs((v * 8) % 1 - .5) + .10) if v < .78 else 0
        c = fade(fade(grey(1), grey(.50), k), hexa('#fff6ea'), tip)
        a.data[i].color, b.data[i].color = (*[lin(q) for q in c], 1), (0, 1 - tip, 0, 1)
    low = tube('tail_low', line, lambda v: fat(min(v, .975)) * 1.06, 7, 3)
    place('tail', cage=.03)
    outward('head', 'hair', 'bell', 'body', 'tail')
