# Chrome: a hot rod. Open motor with a scoop, pipes along the sides, an upright grille, a rounded tail with louvers, and flames in the color of the player.
import math
from kit import *


def build(bpy):
    chrome = mat('chrome', '#eceff8', 1, .1)
    steel = mat('steel', '#8f96ac', 1, .3)
    black = mat('black', '#14121c', 0, .5)
    iron = mat('iron', '#34323f', 1, .5)
    team = mat('team', '#ffffff', 0, .25, team=1)
    line = mat('line', '#f6ead2', 0, .3)
    red = mat('leather', '#8e1626', 0, .42)
    dark_red = mat('piping', '#f0e3cc', 0, .4)
    warm = mat('lamp', '#ffd98a', 0, .2, glow=.55)
    tail = mat('tail', '#ee1c1c', 0, .2, glow=.45)
    S = (1, -1)

    # ---------- body: rings from the tyre up, over the shoulder, to the hole for the driver, and down into it
    W, L = [.94, 1.02, 1.03, .97, .74, .53, .485, .47, .45], [1.03, 1.11, 1.12, 1.05, .80, .56, .50, .485, .46]
    def body(u, v):
        a = u * 2 * math.pi
        front, back = max(0, math.cos(a)), max(0, -math.cos(a))
        Y = [.50, .60, .78, .94 + .03 * front + .06 * back, 1.03 + .06 * front + .10 * back, 1.085 + .03 * front + .12 * back, 1.10 + .03 * front + .12 * back, 1.02, .70]
        r = reach(a, smooth_rows(W, v), smooth_rows(L, v), 2.5)
        k = step(.35, .75, v)
        x, y, z = math.sin(a) * r, smooth_rows(Y, v), math.cos(a) * r - .10 * k
        y += .05 * math.exp(-(x / .10) ** 2) * (1 - step(.55, .7, v)) * step(.2, .4, v) * back  # a spine down the tail
        return x, y, z
    LIP = 6 / 8
    def flame(u, v):  # how far inside the flames: above 0 = flame
        a = abs((u + .5) % 1 - .5) * 2 * math.pi
        h = v / .56 * 3.0
        tongue = 1 - abs(2 * (h % 1) - 1)
        k = int(h)
        tip = (1.62, 2.02, 1.35)[min(2, k)]
        return .42 + .12 * math.sin(h * 2) + (tip - .42) * tongue ** 2.4 - a - .10 * math.sin(a * 5 + k)
    def paint(u, v):
        if v > LIP + .035: return 2
        if v > LIP - .07: return 1
        a = abs((u + .5) % 1 - .5) * 2 * math.pi
        if .05 < v < .56:
            d = flame(u, v)
            if d > 0: return 3
            if d > -.045: return 4
        if v < .05: return 1
        if a > 1.6 and v < LIP - .07:  # a stripe over the tail
            x = abs(body(u, v)[0])
            if x < .085: return 3
            if x < .105: return 4
        return 0
    grid('body_high', body, 1300, 420, [chrome, steel, black, team, line], paint)
    grid('body_low', body, 24, 0, vs=[0, 1.1 / 8, 2.4 / 8, 3.2 / 8, 4.2 / 8, 5.3 / 8, LIP, .93])
    for o in ('body_high.001',):  # louvers on the tail
        L2 = []
        for s in S:
            for i in range(5):
                a = math.pi + s * .30
                v = .40 + i * .045
                x, y, z = body(a / 2 / math.pi, v)
                x2, y2, z2 = body(a / 2 / math.pi, v + .02)
                tilt = math.atan2(y2 - y, z2 - z)
                L2.append(box('l', (.24, .018, .05), (x, y + .008, z), [chrome], .008, 2, (-tilt + .35, 0, 0)))
        join(o, L2)

    # ---------- grille: an upright shell with bars
    def shell(u, v, grow=0):
        a = u * 2 * math.pi
        r = reach(a, .31 + grow, .285 + grow, 3.2)
        k = [1.0, 1.06, 1.06, .97, .84, .80][min(5, int(v * 5 + 1e-6))] if False else smooth_rows([1.02, 1.07, 1.05, .96, .84, .80], v)
        x, y = math.sin(a) * r * k, math.cos(a) * r * k
        x *= 1 + .16 * (y / .3)  # wider at the top
        return x, .80 + y, 1.0 + smooth_rows([0, .10, .17, .20, .19, .15], v) + .03 * (1 - (x / .35) ** 2)
    grid('grille_high', shell, 128, 48, [chrome])
    hole = lambda u, v: (lambda p: (p[0] * v, .80 + (p[1] - .80) * v, p[2] - .005))(shell(u, 1))
    grid('grille_high.001', hole, 64, 2, [black])
    bars = [tube('b', [(x * 1.0, .80 - .225 * math.sqrt(max(.05, 1 - (x / .27) ** 2)), 1.185), (x * 1.15, .80 + .225 * math.sqrt(max(.05, 1 - (x / .27) ** 2)), 1.185)], .0125, 8, 2, [chrome]) for x in [i * .047 for i in range(-5, 6)]]
    join('grille_high.002', bars)
    turn('grille_high.003', [(0, .03), (.03, .03), (.045, .012), (.05, 0)], 24, (0, 1.09, 1.19), (0, .25, 1), [team])
    grid('grille_low', lambda u, v: shell(u, v, .004), 12, 0, vs=[0, .25, .62], cap=(False, True))

    # ---------- motor
    box('motor_high', (.40, .24, .46), (0, 1.13, .68), [iron], .03)
    box('motor_low', (.41, .25, .47), (0, 1.13, .68), taper=lambda x, y, z: (x, y, z))
    for s in S:
        n = 'cover' + ('a' if s > 0 else 'b')
        box(n + '_high', (.17, .13, .44), (s * .235, 1.245, .68), [chrome], .035, 4, (0, 0, -s * .6))
        fins = [box('f', (.012, .02, .36), (s * .235 + math.cos(.6) * d + s * math.sin(.6) * .07, 1.245 - s * math.sin(.6) * d + math.cos(.6) * .07, .68), [steel], .004, 1, (0, 0, -s * .6)) for d in (-.045, -.015, .015, .045)]
        join(n + '_high.001', fins)
        box(n + '_low', (.175, .145, .45), (s * .235, 1.248, .68), tilt=(0, 0, -s * .6), taper=lambda x, y, z: (x * (1 if y < 0 else .72), y, z * (1 if y < 0 else .94)))
    # blower with ribs, and a scoop that looks to the front
    box('blower_high', (.25, .15, .40), (0, 1.315, .66), [steel], .035, 4)
    join('blower_high.001', [box('r', (.262, .012, .34), (0, 1.27 + i * .028, .66), [chrome], .005, 1) for i in range(4)])
    box('blower_low', (.265, .155, .41), (0, 1.315, .66))
    scoop = lambda x, y, z: (x * (1 if z > 0 else .72), y * (1 if z > 0 else .35) - (0 if z > 0 else .55), z + (.22 if z > 0 and y > 0 else 0))
    box('scoop_high', (.27, .15, .36), (0, 1.465, .64), [team], .022, 4, taper=scoop)
    box('scoop_high.001', (.225, .105, .02), (0, 1.465, .836), [black], .008, 2, (-.25, 0, 0))
    join('scoop_high.002', [turn('t', [(0, .012), (.026, .012), (.03, 0)], 20, (x, 1.465, .842), (0, .25, 1), [chrome]) for x in (-.07, 0, .07)])
    box('scoop_low', (.275, .155, .365), (0, 1.465, .64), taper=scoop)

    # ---------- pipes: three from each side of the motor into one along the cart, open at the back
    for s in S:
        n = 'a' if s > 0 else 'b'
        main = [(s * .80, .955, .62), (s * .99, .93, .30), (s * 1.06, .92, -.10), (s * 1.02, .93, -.50), (s * .88, .97, -.86)]
        tube(f'pipe{n}_high', main, lambda v: .066 + .018 * step(.15, .3, v) * (1 - step(.86, .93, v)), 40, 24, [chrome], (True, False))
        tube(f'pipe{n}_high.001', [(s * .93, .955, -.765), (s * .875, .971, -.868)], .052, 24, 2, [black], (True, True))
        join(f'pipe{n}_high.002', [turn('h', [(.088, -.012), (.094, -.008), (.094, .008), (.088, .012)], 32, p, w, [steel]) for p, w in (((s * 1.03, .925, .12), (s * -.17, 0, 1)), ((s * 1.045, .924, -.34), (s * .1, 0, 1)))])
        tube(f'pipe{n}_low', main, lambda v: .070 + .018 * step(.15, .3, v) * (1 - step(.86, .93, v)), 6, 2, cap=(True, True))
        for i in range(3):
            z0 = .77 - i * .15
            way = [(s * .22, 1.16, z0), (s * .46, 1.235, z0 - .015), (s * .70, 1.12, z0 - .05), (s * (.84 + .05 * i), .96, z0 - .14)]
            tube(f'head{n}{i}_high', way, .046, 28, 14, [chrome], (False, False))
            tube(f'head{n}{i}_low', way, .050, 5, 1, cap=(False, False))

    # ---------- lamps on short arms, free of the body
    for s in S:
        n, at = 'a' if s > 0 else 'b', (s * .61, 1.185, .97)
        prof = [(0, -.19), (.07, -.17), (.115, -.10), (.135, 0), (.145, .03), (.138, .05), (.118, .05)]
        turn(f'lamp{n}_high', prof, 64, at, (s * .06, .03, 1), [chrome], soft=6)
        turn(f'lamp{n}_high.001', [(.12, .04), (.09, .065), (.05, .078), (0, .082)], 48, at, (s * .06, .03, 1), [warm], soft=4)
        arm = [(s * .58, .93, .88), (s * .60, 1.02, .93), (s * .61, 1.10, .94)]
        tube(f'arm{n}_high', arm, lambda v: .045 - .012 * v, 24, 8, [chrome], (False, False))
        tube(f'arm{n}_low', arm, lambda v: .048 - .012 * v, 5, 1, cap=(False, False))
        turn(f'lamp{n}_low', [(0, -.19), (.115, -.10), (.146, .04), (0, .075)], 10, at, (s * .06, .03, 1))

    # ---------- seat: rolls of leather with a light edge
    def back(u, v, grow=0):
        a = u * 2 * math.pi
        r = reach(a, .40 + grow, .33 + grow, 3.6) * smooth_rows([.90, 1, 1, .90], v)
        x, y = math.sin(a) * r, math.cos(a) * r
        return x, 1.24 + y, -.57 - .12 * (y + .3) + smooth_rows([-.11, -.07, .02, .05], v) - .10 * (x / .4) ** 2 * -1
    grid('seat_high', back, 128, 32, [red, dark_red], lambda u, v: int(.42 < v < .60), cap=(True, True))
    rolls = []
    for i in range(-3, 4):
        x = i * .092
        h = .27 * math.sqrt(max(.1, 1 - (abs(x) / .40) ** 3))
        rolls.append(tube('r', [(x, 1.24 - h, -.57 - .12 * (.3 - h) + .045 + .6 * x * x), (x, 1.24, -.57 - .036 + .05 + .6 * x * x), (x, 1.24 + h, -.57 - .12 * (.3 + h) + .045 + .6 * x * x)], .047, 20, 8, [red]))
        rolls.append(tube('r', [(x, 1.24 + h * k, -.57 - .12 * (.3 + h * k) - .115 + .9 * x * x) for k in (-.9, 0, .9)], .047, 20, 8, [red]))  # the back too: that is the side you drive behind
    join('seat_high.001', rolls)
    join('seat_high.002', [turn('k', [(.03, 0), (.026, .012), (0, .018)], 20, (x, y, -.57 - .12 * (y - .94) - .16), (0, 0, -1), [chrome]) for x in (-.23, 0, .23) for y in (1.16, 1.33)])
    grid('seat_low', lambda u, v: back(u, v, .008), 12, 0, vs=[0, .5, 1], cap=(True, True))

    # ---------- two lamps at the back, one in the other, and a plate between
    for s in S:
        n = 'a' if s > 0 else 'b'
        x, y, z = body((math.pi - s * .36) / 2 / math.pi, .27)
        turn(f'tail{n}_high', [(.118, -.05), (.118, .025), (.108, .035), (.094, .035), (.09, .02)], 64, (x, y, z), (s * .30, .05, -1), [chrome], soft=5)
        turn(f'tail{n}_high.001', [(.092, .02), (.07, .042), (.034, .05)], 48, (x, y, z), (s * .30, .05, -1), [tail], soft=4)
        turn(f'tail{n}_high.002', [(.034, .046), (.030, .062), (0, .072)], 32, (x, y, z), (s * .30, .05, -1), [chrome], soft=3)
        turn(f'tail{n}_low', [(.122, -.05), (.120, .032), (0, .062)], 10, (x, y, z), (s * .30, .05, -1))
    x, y, z = body(.5, .24)
    plate = [box('p', (.30, .15, .03), (0, y + .02, z - .035), [chrome], .02, 3), box('p', (.27, .12, .03), (0, y + .02, z - .042), [line], .012, 3)]
    bpy.ops.object.text_add()
    t = bpy.context.object
    t.data.body, t.data.size, t.data.extrude, t.data.align_x, t.data.align_y = 'V8', .125, .006, 'CENTER', 'CENTER'
    bpy.ops.object.convert(target='MESH')
    t = bpy.context.object
    t.data.transform(__import__('mathutils').Matrix.Rotation(math.pi, 4, 'Z') @ __import__('mathutils').Matrix.Rotation(math.pi / 2, 4, 'X'))  # stands up, to be read from behind
    t.location = (0, -(z - .060), y + .02)
    t.data.materials.clear()
    t.data.materials.append(black)
    join('plate_high', plate + [t])
    box('plate_low', (.305, .155, .04), (0, y + .02, z - .035))
    outward('arm', 'body', 'grille', 'pipe', 'head', 'lamp', 'seat', 'tail', 'motor', 'cover', 'blower', 'scoop')
