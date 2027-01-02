# The things on and around Canal Works. Same way of working as fair.py, and the same helpers.
# New here: bricks(), a wall of loose bricks or stones as one mesh, and hull(), the ship.
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import fair
from fair import highs, wedge, long, round_, polar, ball, dome, frame, TAU
from kit import mat, mesh, grid, tube, turn, box, join, mix


def place(name, room=16, **set):
    fair.spot[0] += max(0, room - 16)
    fair.place(name, **set)
    fair.spot[0] += max(0, room - 16)


def bricks(w, h, at, mats, bw=.5, bh=.25, deep=.07, gap=.03, skip=None, rows=True, seed=1):
    """bricks on a wall that looks along z, w wide and h high, at = the middle of its foot. skip(x, y): no brick here. rows: every other row moves half a brick"""
    rnd, pts, faces, who = random.Random(seed), [], [], []
    for j in range(round(h / bh)):
        x = -w / 2 - (bw / 2 if rows and j % 2 else 0)
        while x < w / 2 - .01:
            a, b, y0, y1 = max(-w / 2, x) + gap / 2, min(w / 2, x + bw) - gap / 2, j * bh + gap / 2, (j + 1) * bh - gap / 2
            x += bw
            if b - a < .05 or skip and skip((a + b) / 2, (y0 + y1) / 2):
                continue
            z, c, n = deep * rnd.uniform(.7, 1.1), min(.03, bh * .14), len(pts)
            pts += [(at[0] + p, at[1] + q, at[2]) for p, q in ((a, y0), (b, y0), (b, y1), (a, y1))] + [(at[0] + p, at[1] + q, at[2] + z * .7) for p, q in ((a, y0), (b, y0), (b, y1), (a, y1))] + [(at[0] + p, at[1] + q, at[2] + z) for p, q in ((a + c, y0 + c), (b - c, y0 + c), (b - c, y1 - c), (a + c, y1 - c))]
            f = [(n + k + i, n + k + (i + 1) % 4, n + k + 4 + (i + 1) % 4, n + k + 4 + i) for k in (0, 4) for i in range(4)] + [(n + 8, n + 9, n + 10, n + 11)]
            faces += f
            who += [rnd.randrange(len(mats))] * len(f)
    return mesh('b', pts, faces, mats, lambda i: who[i], smooth=False)


def moved(o, f):  # every corner of a shape goes through f(x, y, z) in places of the game
    for v in o.data.vertices:
        x, y, z = f(v.co.x, v.co.z, -v.co.y)
        v.co = (x, -z, y)
    return o


turned = lambda o, s: o if s > 0 else moved(o, lambda x, y, z: (-x, y, -z))


def hull(z):  # half as wide as the ship, at z
    return 2.6 if z < 2.5 else 2.6 * math.sqrt(max(.004, 1 - ((z - 2.5) / 5.05) ** 2))


def build(bpy_):
    random.seed(3)
    paint = mat('paint', '#ffffff', 0, .32, team=1)
    brick = [mat('b' + str(i), c, 0, .62) for i, c in enumerate(('#b5523c', '#a84733', '#c2644a', '#9a4030'))]
    stone = [mat('s' + str(i), c, 0, .6) for i, c in enumerate(('#b9ad98', '#a99d8a', '#c6bba6', '#9d9282'))]
    wood = [mat('w' + str(i), c, 0, .55) for i, c in enumerate(('#a9774e', '#b98558', '#99683f', '#c09062'))]
    cream, red, teal, navy = mat('cream', '#fff0d2', 0, .36), mat('red', '#e0392f', 0, .3), mat('teal', '#138a86', .1, .32), mat('navy', '#22406a', .1, .32)
    iron, dark, brass, chrome = mat('iron', '#4a4f5c', .7, .42), mat('dark', '#231c26', 0, .7), mat('brass', '#ffc356', 1, .24), mat('chrome', '#e8ecf4', 1, .14)
    yellow, lamp, warm, night = mat('yellow', '#ffb92e', 0, .36), mat('lamp', '#ffe7a6', 0, .3, glow=1), mat('warm', '#ffcf7a', 0, .4, glow=.6), mat('night', '#0d0b14', 0, .9)
    roof, rope, moss, joint = mat('roof', '#4a4658', 0, .5), mat('rope', '#d9b077', 0, .7), mat('moss', '#4d7048', 0, .8), mat('joint', '#6d5a52', 0, .8)

    # ---------- bumper post: a mooring bollard with a rubber ring. A quarter
    parts = [turn('t', [(0, 0), (1.33, 0), (1.34, .03), (1.34, .2), (1.30, .25), (1.10, .30), (1.07, .33)], 96, (0, 0, 0), (0, 1, 0), [iron], soft=2),
             turn('t', [(1.06, .28), (1.05, .6), (1.01, 1.2), (1.0, 1.5)], 96, (0, 0, 0), (0, 1, 0), [cream], soft=3),
             turn('t', [(1.17 + .26 * math.cos(i / 20 * TAU), .80 + .25 * math.sin(i / 20 * TAU)) for i in range(21)], 96, (0, 0, 0), (0, 1, 0), [paint]),
             turn('t', [(1.415 + .03 * math.cos(i / 10 * TAU), .80 + .055 * math.sin(i / 10 * TAU)) for i in range(11)], 96, (0, 0, 0), (0, 1, 0), [chrome]),
             turn('t', [(1.0, 1.44), (1.24, 1.50), (1.30, 1.54), (1.31, 1.62), (1.27, 1.68), (1.22, 1.70)], 96, (0, 0, 0), (0, 1, 0), [brass], soft=3),
             turn('t', [(1.21, 1.69), (1.08, 1.82), (.85, 1.96), (.60, 2.05), (.44, 2.08)], 96, (0, 0, 0), (0, 1, 0), [navy], soft=4),
             turn('t', [(.48, 2.05), (.50, 2.11), (.44, 2.16), (.36, 2.17)], 48, (0, 0, 0), (0, 1, 0), [brass], soft=3), ball(.33, (0, 2.28, 0), [lamp], .9, 32)]
    parts += round_(12, lambda a, i: dome(.05, polar(a, 1.335, .12), polar(a, 1, 0), [brass])) + round_(8, lambda a, i: tube('r', [polar(a, 1.055, 1.08), polar(a, 1.02, 1.42)], .035, 10, 2, [red]))
    parts += round_(8, lambda a, i: dome(.06, polar(a, .97, 1.89), polar(a, .8, .9), [lamp]))
    highs('post', parts)
    wedge('post', [(1.35, 0), (1.35, .22), (1.07, .33), (1.06, .52), (1.24, .56), (1.44, .70), (1.44, .90), (1.24, 1.05), (1.05, 1.08), (1.02, 1.44), (1.30, 1.53), (1.31, 1.64), (1.09, 1.84), (.50, 2.10), (.36, 2.17), (.33, 2.32), (.20, 2.53), (.02, 2.59)], 4, 4)
    place('post', cage=.09)

    # ---------- cargo on the quay: 9 long along x, 2 wide. Crates, and barrels on top
    parts = [box('b', (8.9, 1.5, 1.8), (0, .78, 0), [dark])]
    for s in (1, -1):
        for i in range(4):
            x, m = (i - 1.5) * 2.22, [teal, None, navy, None][i if s > 0 else 3 - i]
            for j in range(5):
                parts.append(box('p', (2.02, .27, .09), (x, .22 + j * .285, s * .93), [m or wood[(i + j) % 4]], .02, 2))
            parts += [box('p', (.2, 1.5, .08), (x + a * .95, .78, s * .965), [brass if m else wood[3]], .025, 2) for a in (1, -1)]
            parts += [box('p', (1.95, .16, .06), (x, .78, s * .965), [cream if m else wood[2]], .02, 2, tilt=(0, 0, .58 * (1 if i % 2 else -1)))]
            parts += [dome(.035, (x + a * .95, y, s * 1.0), (0, 0, s), [iron]) for a in (1, -1) for y in (.2, .5, 1.06, 1.36)]
        for j in range(5):
            parts.append(box('p', (.09, .27, 1.8), (s * 4.45, .22 + j * .285, 0), [wood[j % 4]], .02, 2))
        parts += [box('p', (.08, 1.5, .2), (s * 4.475, .78, a * .85), [wood[3]], .025, 2) for a in (1, -1)]
    parts += [box('p', (.49, .12, 1.94), ((i - 8.5) * .518, 1.56, 0), [wood[i * 3 % 4]], .025, 2) for i in range(18)]
    highs('cargo', parts)
    mesh('cargo_low', [(a * 4.5, y, b * .99) for y in (0, 1.62) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)] + [(4, 5, 6, 7)])
    place('cargo', hard=1, cage=.07)
    parts = [turn('t', [(.40, 0), (.49, .28), (.52, .5), (.49, .72), (.40, 1.0)], 48, (0, 0, 0), (0, 1, 0), [paint], soft=4), turn('t', [(0, .94), (.37, .95), (.40, 1.0)], 48, (0, 0, 0), (0, 1, 0), [cream])]
    highs('barrel', parts + [turn('t', [(r - .01, y), (r + .03, y + .01), (r + .03, y + .10), (r - .01, y + .11)], 48, (0, 0, 0), (0, 1, 0), [chrome], soft=2) for r, y in ((.42, .03), (.50, .30), (.50, .60), (.42, .87))] + [dome(.07, (.2, .95, 0), (0, 1, 0), [brass])])
    wedge('barrel', [(.44, 0), (.54, .5), (.43, 1.0), (.02, .97)], 5, 2)
    place('barrel', cage=.06)

    # ---------- wall: a low brick wall with a stone top and a coloured steel band. Half of it, 2 long
    parts = [box('b', (2, 1.4, .86), (0, .6, 0), [joint])]
    for s in (1, -1):
        parts += [turned(bricks(2, .5, (0, .30, .43), brick, .5, .25, .07, seed=s + 4), s), turned(bricks(2, .32, (0, -.02, .46), stone, 1, .32, .09, .03, rows=False), s)]
        parts += [box('b', (2.0, .30, .12), (0, .97, s * .49), [paint], 0), box('b', (2, .05, .14), (0, 1.13, s * .49), [brass]), box('b', (2, .05, .14), (0, .81, s * .49), [brass])] + [dome(.05, (x, .97, s * .55), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    parts += [box('b', (.985, .26, 1.14), (x, 1.30, 0), [stone[i]], .06, 4) for i, x in enumerate((-.5, .5))]
    highs('wall', parts)
    long('wall', [(.56, -.3), (.56, .30), (.51, .33), (.51, .78), (.56, .82), (.56, 1.17), (.575, 1.37), (.52, 1.43), (0, 1.43)], 2)
    place('wall', hard=1, cage=.12)
    parts = [box('b', (2, 1.0, .96), (0, -.12, 0), [iron], .03)]
    for s in (1, -1):
        for i in range(4):
            parts.append(mesh('c', [(x, y, s * .49) for x, y in (((i - 2) * .5 + .02, -.05), ((i - 2) * .5 + .27, -.05), ((i - 2) * .5 + .42, .30), ((i - 2) * .5 + .17, .30))], [(0, 1, 2, 3) if s > 0 else (3, 2, 1, 0)], [red], smooth=False))
        parts += [dome(.045, (x, .345, s * .48), (0, 0, s), [chrome]) for x in (-.75, -.25, .25, .75)]
    highs('kerb', parts + [box('b', (2, .07, .4), (0, .39, 0), [chrome], .02)])
    long('kerb', [(.50, -.3), (.50, .36), (.46, .41), (0, .42)], 2)
    place('kerb', hard=1, cage=.05)
    parts = [box('b', (.20, 2.0, .16), (0, 1.35, 0), [iron], .04, 4), box('b', (.34, .16, .34), (0, .46, 0), [dark], .04), dome(.13, (0, 2.34, 0), (0, 1, 0), [red])]
    highs('holder', parts + [turn('t', [(.13, -.06), (.13, .06)], 24, (0, y, -.16), (1, 0, 0), [dark], soft=2) for y in (.75, 1.4, 2.05)])
    box('holder_low', (.22, 2.06, .20), (0, 1.40, -.01))
    place('holder', hard=1, cage=.09)
    parts = [turn('t', [(.70, -.3), (.70, .30), (.66, .36), (.60, .38)], 64, (0, 0, 0), (0, 1, 0), [stone[1]], soft=3), turn('t', [(.59, .34), (.59, 1.30)], 64, (0, 0, 0), (0, 1, 0), [navy], soft=2),
             turn('t', [(.58, 1.28), (.70, 1.34), (.72, 1.46), (.66, 1.55), (.40, 1.66), (.24, 1.70), (0, 1.71)], 64, (0, 0, 0), (0, 1, 0), [stone[2]], soft=4)] + [turn('t', [(.585, y), (.63, y + .02), (.63, y + .12), (.585, y + .14)], 64, (0, 0, 0), (0, 1, 0), [brass], soft=2) for y in (.48, 1.02)]
    highs('pillar', parts + round_(8, lambda a, i: dome(.05, polar(a, .59, .82), polar(a, 1, 0), [chrome])))
    wedge('pillar', [(.70, -.3), (.70, .30), (.60, .40), (.61, 1.28), (.71, 1.38), (.66, 1.55), (.02, 1.71)], 2, 4)
    place('pillar', cage=.09)
    parts = [turn('t', [(.76, -.6), (.76, .34), (.70, .42), (.60, .46)], 64, (0, 0, 0), (0, 1, 0), [iron], soft=3), turn('t', [(.72, 2.42), (.76, 2.5), (.76, 2.68), (.66, 2.76), (.40, 2.84), (.38, 3.0)], 64, (0, 0, 0), (0, 1, 0), [brass], soft=3)]
    parts += [turn('t', [(.53, .42 + i * .336), (.585, .46 + i * .336), (.585, .72 + i * .336), (.53, .756 + i * .336)], 64, (0, 0, 0), (0, 1, 0), [cream if i % 2 else red], soft=2) for i in range(6)]
    highs('end', parts + [turn('t', [(.53, 2.4), (.72, 2.44)], 64, (0, 0, 0), (0, 1, 0), [brass])] + round_(8, lambda a, i: dome(.05, polar(a, .755, 2.59), polar(a, 1, 0), [lamp])))
    wedge('end', [(.77, -.6), (.77, .34), (.60, .45), (.59, 2.40), (.76, 2.48), (.76, 2.68), (.42, 2.84), (.38, 3.02)], 3, 4)
    place('end', cage=.07)

    # ---------- the quay: big stones from the floor (0) down into the water (-2.6). 4 long, looks along z
    parts = [box('b', (4, 2.7, .2), (0, -1.35, -.14), [joint]), bricks(4, 2.0, (0, -2.5, -.04), stone, 1, .5, .10, .05, seed=5), bricks(4, .55, (0, -2.62, .03), [moss], 1, .55, .05, .05, rows=False), box('b', (3.97, .42, .34), (0, -.25, -.02), [stone[2]], .05, 4)]
    parts += [turn('t', [(.16 + .035 * math.cos(i / 12 * TAU), .035 * math.sin(i / 12 * TAU)) for i in range(13)], 32, (x, -.92, .12), (0, .25, 1), [brass]) for x in (-1, 1)] + [dome(.07, (x, -.74, .05), (0, 0, 1), [iron], 1) for x in (-1, 1)]
    highs('quay', parts)
    grid('quay_low', lambda u, v: (lambda p: ((u - .5) * 4, p[1], p[0]))([(.07, -2.6), (.06, -.47), (.15, -.44), (.15, -.06), (.10, 0)][round(v * 4)]), 1, 4, ring=False)
    place('quay', hard=1, cage=.12, dense=.8)

    # ---------- the high dock: a side with brick arches, 4 long and 3 high, looks along z; and a piece of its floor, 4 x 4
    arch = lambda x, y: abs(x) < 1.28 and y < 1.2 + math.sqrt(max(0, 1.28 ** 2 - x * x)) * .75
    parts = [box('b', (4, 3, .3), (0, 1.5, -.22), [joint]), bricks(4, 2.5, (0, .02, -.07), brick, .5, .25, .08, .03, arch, seed=9), box('b', (3.98, .40, .30), (0, 2.76, .0), [navy], .04, 3), box('b', (3.98, .07, .36), (0, 2.55, .0), [brass], .02, 2)]
    parts.append(grid('n', lambda u, v: (lambda a, r: (math.cos(a) * r, 1.2 + math.sin(a) * r * .75, .02))(u * math.pi, mix(1.26, 1.50, v)), 40, 2, [stone[2]], ring=False, flip=True))
    parts.append(grid('n', lambda u, v: (lambda a: (math.cos(a) * 1.26, 1.2 + math.sin(a) * 1.26 * .75, mix(-.07, .05, v)))(u * math.pi), 40, 2, [stone[0]], ring=False))
    parts += [box('b', (.24, 1.2, .1), (s * 1.38, .6, .01), [stone[2]], .03) for s in (1, -1)] + [box('b', (2.5, 2.2, .04), (0, 1.1, -.06), [night])]
    parts += [box('p', (.38, 1.9 - abs(i) * .18, .06), (i * .41, .95 - abs(i) * .09, -.02), [teal], .02, 2) for i in (-2.5, -1.5, -.5, .5, 1.5, 2.5)] + [box('p', (2.3, .12, .05), (0, y, .01), [iron], .01) for y in (.4, 1.4)] + [dome(.06, (.2, .95, .02), (0, 0, 1), [brass])]
    parts += [dome(.06, (x, 2.76, .15), (0, 0, 1), [lamp], .5) for x in (-1.5, -.5, .5, 1.5)]
    highs('dock', parts)
    grid('dock_low', lambda u, v: (lambda p: ((u - .5) * 4, p[1], p[0]))([(.02, 0), (.02, 2.5), (.16, 2.55), (.16, 2.96), (.10, 3.0)][round(v * 4)]), 1, 4, ring=False)
    place('dock', hard=1, cage=.14)
    parts = [box('b', (4, .1, 4), (0, -.08, 0), [dark])] + [box('p', (.48, .1, 1.97), ((i - 3.5) * .5, -.05, (j - .5) * 2 + (0 if i % 2 else 0)), [wood[(i * 3 + j * 2) % 4]], .025, 2) for i in range(8) for j in range(2)]
    parts += [dome(.03, ((i - 3.5) * .5 + a * .15, 0, z), (0, 1, 0), [iron], .4, 8) for i in range(8) for a in (1, -1) for z in (-1.85, -.15, .15, 1.85)]
    highs('planks', parts)
    grid('planks_low', lambda u, v: ((u - .5) * 4, 0, (.5 - v) * 4), 1, 1, ring=False)
    place('planks', cage=.1, dense=.7)

    # ---------- ramp up to the dock: goes up along z, from 0 to 3, 7 wide and 12 long
    at = lambda z: (z + 6) / 4
    tilt = math.atan2(3, 12)
    parts = [mesh('w', [(s * 3.38, y, z) for s in (1, -1) for y, z in ((-.05, -5.9), (-.05, 5.95), (2.88, 5.95))], [(2, 1, 0), (3, 4, 5), (1, 4, 3, 0), (2, 5, 4, 1), (0, 3, 5, 2)], [joint], smooth=False)]
    parts += [box('p', (6.9, .1, .56), (0, at(z) - .05, z), [yellow if i % 5 == 4 else wood[i * 3 % 4]], .025, 2, tilt=(-tilt, 0, 0)) for i in range(20) for z in [(i - 9.5) * .6]]
    for s in (1, -1):
        b = bricks(11.8, 2.9, (0, 0, 0), brick, .6, .3, .08, .03, lambda x, y, s=s: y + .12 > at(-s * x), seed=3)
        parts += [moved(b, lambda x, y, z, s=s: (s * (3.38 + z), y, -s * x)), box('p', (.16, .26, 12.3), (s * 3.44, 1.42, 0), [navy], .04, 3, tilt=(-tilt, 0, 0))]
        parts += [dome(.055, (s * 3.52, at(z) - .09, z), (s, 0, 0), [lamp], .5) for z in [(i - 4.5) * 1.15 for i in range(10)]]
    highs('ramp', parts)
    c = [(s * 3.5, y, z) for s in (1, -1) for y, z in ((0, -6), (0, 6), (3, 6))]
    mesh('ramp_low', c, [(2, 1, 0), (3, 4, 5), (0, 3, 5, 2)])
    place('ramp', hard=1, cage=.14, dense=.8)

    # ---------- a leaf of a bridge: 8 wide, 6 long along z from its hinge at 0, its floor is at 0
    parts = [box('b', (7.7, .1, 5.9), (0, -.16, 3), [dark])] + [box('p', (7.5, .1, .36), (0, -.05, .2 + i * .4), [wood[i * 3 % 4]], .025, 2) for i in range(14)]
    parts += [mesh('c', [(x, .004, z) for x, z in ((-3.72 + i * .93, 5.62), (-3.72 + i * .93 + .47, 5.62), (-3.72 + i * .93 + .47, 5.94), (-3.72 + i * .93, 5.94))], [(3, 2, 1, 0)], [red], smooth=False) for i in range(8)] + [box('p', (7.5, .1, .36), (0, -.05, 5.79), [cream], .02, 2)]
    for s in (1, -1):
        parts += [box('p', (.26, .56, 5.98), (s * 3.87, -.26, 3), [teal], .04, 3), box('p', (.28, .06, 5.98), (s * 3.87, .0, 3), [brass], .02, 2)] + [dome(.05, (s * 4.0, -.28, .5 + i * .56), (s, 0, 0), [chrome]) for i in range(10)]
    parts += [box('p', (.2, .42, 5.8), (x, -.36, 3), [iron], .03) for x in (-2.4, -.8, .8, 2.4)] + [box('p', (7.6, .30, .16), (0, -.34, .5 + i * 1.25), [iron], .03) for i in range(5)] + [box('p', (7.9, .46, .12), (0, -.26, 5.94), [teal], .03)]
    parts += [dome(.06, ((i - 3.5) * .95, -.2, 6.0), (0, 0, 1), [lamp], .5) for i in range(8)]
    highs('leaf', parts + [box('b', (7.9, .1, 6), (0, -.52, 3), [dark])])
    box('leaf_low', (8, .55, 6), (0, -.275, 3))
    place('leaf', hard=1, cage=.16)

    # ---------- the lamp post beside a bridge: stands in the water. The lamp itself is drawn by the game, in the ring at 3.0
    parts = [turn('t', [(.52, -2.6), (.50, -.2), (.60, -.14), (.60, .04), (.50, .10), (.30, .14)], 48, (0, 0, 0), (0, 1, 0), [stone[1]], soft=3), turn('t', [(.22, .1), (.17, .5), (.15, 2.5)], 32, (0, 0, 0), (0, 1, 0), [navy], soft=3), turn('t', [(.16, 2.4), (.26, 2.48), (.26, 2.58), (.16, 2.62)], 32, (0, 0, 0), (0, 1, 0), [brass], soft=2)]
    parts += [turn('t', [(.17, y), (.21, y + .02), (.21, y + .18), (.17, y + .2)], 32, (0, 0, 0), (0, 1, 0), [m], soft=2) for y, m in ((.7, red), (1.1, cream), (1.5, red))]
    parts += [turn('t', [(0, -.16), (.42, -.16), (.46, -.12), (.46, .12), (.42, .18), (.36, .18), (.34, .06), (0, .06)], 48, (0, 3.02, 0), (0, 0, s), [dark], soft=2) for s in (1, -1)]
    highs('signal', parts)
    wedge('signal', [(.53, -2.6), (.51, -.2), (.61, -.12), (.60, .05), (.24, .14), (.18, .6), (.17, 2.42), (.27, 2.52), (.16, 2.64)], 7, 1)
    a = bpy.data.objects['signal_low']
    b = grid('q', lambda u, v: (lambda p: (math.cos(u * TAU) * p[0], 3.02 + math.sin(u * TAU) * p[0], p[1]))([(.01, -.06), (.35, -.06), (.36, -.18), (.46, -.13), (.46, .13), (.36, .18), (.35, .06), (.01, .06)][round(v * 7)]), 10, 7)
    a.name = 'q2'
    join('signal_low', [a, b])
    place('signal', cage=.08, dense=.8)

    # ---------- the ship: 15 long along z (the bow at 7.5), 5.2 wide, its deck at 1, the cabin on the last 3.8
    def skin(top, seg):
        loop = lambda w: [(-w * .72, -1.9), (-w, .2), (-w, top), (-w + min(.16, w * .5), top), (-w + min(.16, w * .5), 1), (w - min(.16, w * .5), 1), (w - min(.16, w * .5), top), (w, top), (w, .2), (w * .72, -1.9)]
        def f(u, v):
            z = -7.5 + v * 15 if seg > 1 else [-7.5, -2.5, 2.5, 4.4, 5.9, 7.0, 7.5][round(v * 6)]
            w, k = hull(z), u * 10
            l = loop(w)
            i = min(9, int(k + 1e-6))
            a, b = l[i], l[(i + 1) % 10]
            return mix(a[0], b[0], k - i), mix(a[1], b[1], k - i) + .10 * max(0, z - 2.5) * (mix(a[1], b[1], k - i) > 1.05), z
        return f
    m = [red, navy, cream, wood[1]]
    def which(u, v):
        k = u * 10
        if 4 <= k <= 5:
            return 3
        y = mix(-1.9, .2, k) if k < 1 else mix(.2, 1.4, k - 1) if k < 2 else mix(1.4, .2, k - 7) if 7 <= k < 8 else mix(.2, -1.9, k - 8) if 8 <= k < 9 else 2 if k < 9 else -2
        return 0 if y < -.75 else 2 if y < -.55 or y > 1.0 else 1
    parts = [grid('h', skin(1.4, 9), 120, 90, m, which, cap=(True, True), flip=True)]
    for i in range(10):
        x = (i - 4.5) * .48
        end = 2.5 + 5.05 * math.sqrt(max(0, 1 - ((abs(x) + .5) / 2.6) ** 2))
        parts.append(box('p', (.46, .06, end + 7.3), (x, 1.0, (end - 7.3) / 2), [wood[i * 3 % 4]], .02, 2))
    for s in (1, -1):
        parts += [tube('r', [(s * (hull(z) + .03), .78 + .10 * max(0, z - 2.5), z) for z in [-7.5 + 14.7 * k / 24 for k in range(25)]], .09, 10, 3, [rope])]
        parts += [turn('t', [(.20 + .085 * math.cos(i / 12 * TAU), .085 * math.sin(i / 12 * TAU)) for i in range(13)], 32, (s * 2.68, .25, z), (1, 0, 0), [dark]) for z in (-5, -2.4, .2, 2.2)]
        parts += [turn('t', [(0, 0), (.13, 0), (.13, .03), (.10, .04), (0, .04)], 24, (s * 2.60, .30, z), (s, 0, 0), [brass]) for z in (-3.7, -1.1, 1.2)]
    parts += [turn('t', [(0, 1.0), (.16, 1.0), (.16, 1.34), (.24, 1.38), (.24, 1.46), (0, 1.5)], 24, (0, 0, 5.6), (0, 1, 0), [brass], soft=2), box('p', (2.2, .03, 2.2), (0, 1.04, 1.4), [teal], .01), *[box('p', (2.3, .05, .1), (0, 1.05, 1.4 + a * 1.1), [brass], .01) for a in (1, -1)], *[box('p', (.1, .05, 2.3), (a * 1.1, 1.05, 1.4), [brass], .01) for a in (1, -1)]]
    Z = -5.5
    parts += [box('c', (3.5, 2.0, 3.3), (0, 1.95, Z), [cream], .08, 3), box('c', (3.56, .3, 3.36), (0, 1.25, Z), [red], .04), box('c', (4.0, .2, 3.8), (0, 3.0, Z), [teal], .08, 3), box('c', (4.04, .07, 3.84), (0, 2.93, Z), [brass], .03)]
    for i in (-1, 0, 1):
        parts += [box('g', (.86, .74, .05), (i * 1.05, 2.28, Z + 1.66), [warm])] + frame(.98, .86, (i * 1.05, 2.28, Z + 1.69), brass, .08, .06)
    for s in (1, -1):
        for i in (-1, 0, 1):
            parts += [turn('t', [(0, 0), (.30, 0)], 32, (s * 1.765, 2.18, Z + i * .95), (s, 0, 0), [warm]), turn('t', [(.28, -.02), (.28, .04), (.38, .04), (.38, -.02)], 32, (s * 1.765, 2.18, Z + i * .95), (s, 0, 0), [brass])]
    parts += [box('c', (.9, 1.5, .05), (0, 1.8, Z - 1.66), [wood[2]], .02), dome(.05, (.3, 1.8, Z - 1.68), (0, 0, -1), [brass])]
    F = (0, 0, Z - .6)
    parts += [turn('t', [(.50, 3.05), (.50, 3.5)], 48, F, (0, 1, 0), [red], soft=2), turn('t', [(.50, 3.5), (.50, 3.8)], 48, F, (0, 1, 0), [cream], soft=2), turn('t', [(.50, 3.8), (.50, 4.2), (.56, 4.22), (.56, 4.34), (.42, 4.36), (.40, 4.1), (0, 4.1)], 48, F, (0, 1, 0), [dark], soft=2)]
    highs('ship', parts)
    a = grid('a', skin(1.4, 1), 10, 6, cap=(True, True), flip=True)
    b = mesh('b', [(x * 1.79, y, Z + z * 1.69) for y in (1, 2.92) for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(i, (i + 1) % 4, (i + 1) % 4 + 4, i + 4) for i in range(4)])
    d = box('d', (4.04, .22, 3.84), (0, 3.0, Z))
    e = grid('e', lambda u, v: (lambda p: (math.sin(u * TAU) * p[0], p[1], Z - .6 + math.cos(u * TAU) * p[0]))([(.51, 3.1), (.51, 4.2), (.57, 4.28), (.42, 4.36), (.01, 4.14)][round(v * 4)]), 10, 4)
    join('ship_low', [a, b, d, e])
    place('ship', hard=1, cage=.13)

    # ---------- three narrow houses on the far bank, 15 wide, they look along z. The one in the middle has its own color
    parts, low = [], []
    for i, (x, w, h, m) in enumerate(((-5, 4.9, 9, brick[0]), (0, 4.9, 10.5, paint), (5, 4.9, 8.4, navy))):
        parts += [box('w', (w, h, 6), (x, h / 2, 0), [m]), box('w', (w + .05, .9, 6.1), (x, .45, 0), [stone[1]], .04)]
        low.append(mesh('l', [(x + a * w / 2, y, b * 3.03) for y in (0, h) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(q, (q + 1) % 4, (q + 1) % 4 + 4, q + 4) for q in range(4)]))
        for k in range(4):  # the steps of the gable
            q, y = w - k * 1.15, h + k * .72
            parts += [box('w', (q, .74, .7), (x, y + .36, 2.68), [m]), box('w', (q + .16, .13, .84), (x, y + .76, 2.68), [cream], .03, 2)]
            low.append(mesh('l', [(x + a * (q / 2 + .05), yy, 2.68 + b * .40) for yy in (y, y + .82) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))], [(4, 5, 6, 7)] + [(q2, (q2 + 1) % 4, (q2 + 1) % 4 + 4, q2 + 4) for q2 in range(4)]))
        p = [(x + s * w / 2, h, z) for z in (2.4, -3) for s in (-1, 1)] + [(x, h + 2.9, z) for z in (2.4, -3)]
        for to in (parts, low):
            to.append(mesh('r', p, [(1, 3, 5, 4), (2, 0, 4, 5), (3, 2, 5)], [roof] if to is parts else (), smooth=False))
        for r in range(3 if h > 9 else 2):
            for c in (-1, 0, 1):
                xx, y = x + c * 1.45, 4.3 + r * 2.5
                parts += [box('g', (.95, 1.5, .06), (xx, y, 3.02), [warm if (r + c + i) % 3 else night]), box('g', (.07, 1.5, .09), (xx, y, 3.04), [cream]), box('g', (.95, .07, .09), (xx, y + .2, 3.04), [cream]), box('g', (1.25, .16, .3), (xx, y - .85, 3.08), [stone[2]], .03)] + frame(1.13, 1.68, (xx, y, 3.06), cream, .12, .12)
        parts += [box('g', (1.1, 2.1, .1), (x - 1.3, 1.6, 3.04), [[teal, red, yellow][i]], .03), box('g', (2.0, 1.5, .06), (x + .9, 1.95, 3.04), [warm])] + frame(2.2, 1.7, (x + .9, 1.95, 3.08), cream, .14, .14) + frame(1.35, 2.4, (x - 1.3, 1.65, 3.08), cream, .14, .14) + [turn('t', [(0, 0), (.34, 0)], 32, (x, h + .55, 3.05), (0, 0, 1), [night]), turn('t', [(.32, -.02), (.32, .08), (.46, .08), (.46, -.02)], 32, (x, h + .55, 3.05), (0, 0, 1), [cream])]
    highs('houses', parts)
    join('houses_low', low)
    place('houses', 20, hard=1, cage=.16, dense=.42)

    # ---------- a crane on the quay: 20 high, its arm reaches along z
    def beam(a, b, t, m):
        return tube('b', [a, b], t, 4, 1, [m])
    parts, low = [], []
    for sx in (1, -1):
        for sz in (1, -1):
            parts.append(box('b', (.7, 9, .7), (sx * 2.6, 4.5, sz * 2.6), [yellow], .06))
            low += [box('b', (.76, 9, .76), (sx * 2.6, 4.5, sz * 2.6)), box('b', (1.22, .62, 1.22), (sx * 2.6, .3, sz * 2.6))]
            parts += [box('b', (1.2, .6, 1.2), (sx * 2.6, .3, sz * 2.6), [iron], .08)] + [box('b', (.74, .5, .74), (sx * 2.6, 2 + k * 2, sz * 2.6), [dark], .02) for k in range(3)]
    parts += [box('b', (6.4, .9, 6.4), (0, 9.2, 0), [yellow], .1), box('b', (6.5, .2, 6.5), (0, 9.2, 0), [iron], .04), box('b', (4.2, 3.4, 4.6), (0, 11.4, -1.0), [teal], .15), box('b', (4.5, .3, 4.9), (0, 13.2, -1.0), [cream], .08), box('b', (1.8, 1.7, .1), (-1.0, 11.8, 1.32), [warm], .02)] + frame(2.0, 1.9, (-1.0, 11.8, 1.36), cream, .14, .14)
    low += [box('b', (6.5, .95, 6.5), (0, 9.2, 0)), box('b', (4.4, 3.7, 4.8), (0, 11.5, -1.0))]
    A, B = Vector_((1.1, 11.6, 1)), Vector_((1.1, 19.5, 13))
    for s in (1, -1):
        for y in (0, .9):
            parts.append(tube('b', [(1.1 + s * .45, 11.2 + y, 1), (1.1 + s * .45, 19.2 + y * .5, 13)], .11, 8, 1, [yellow]))
    for k in range(14):
        p, q, s = A.lerp(B, k / 14), A.lerp(B, (k + 1) / 14), 1 if k % 2 else -1
        parts.append(tube('b', [(p.x + s * .45, p.y + .1, p.z), (q.x - s * .45, q.y + .1, q.z)], .07, 8, 1, [red if k % 2 else cream]))
    low.append(tube('b', [(1.1, 11.6, .8), (1.1, 19.45, 13)], .72, 4, 1, cap=(True, True)))
    parts += [tube('b', [(1.1, 19.2, 12.7), (1.1, 9.5, 12.7)], .06, 8, 1, [iron]), box('b', (1.5, 1.3, 1.5), (1.1, 8.9, 12.7), [red], .05), box('b', (1.55, .2, 1.55), (1.1, 8.9, 12.7), [cream], .02)]
    low += [tube('b', [(1.1, 19.2, 12.7), (1.1, 9.4, 12.7)], .09, 3, 1, cap=(False, False)), box('b', (1.54, 1.34, 1.54), (1.1, 8.9, 12.7))]
    highs('crane', parts)
    join('crane_low', low)
    place('crane', hard=1, cage=.25, dense=.35)

    # ---------- where the canal goes under the town: 26 wide, 13 high, looks along z
    arch = lambda x, y: abs(x) < 5.4 and y < 3.6 + math.sqrt(max(0, 5.4 ** 2 - x * x)) * .8
    parts = [box('b', (26, 13, .3), (0, 6.5, -.3), [joint]), bricks(26, 12.4, (0, 0, -.16), brick, 1.0, .4, .16, .05, arch, seed=7), box('b', (26, .8, .8), (0, 12.6, 0), [stone[2]], .1), box('b', (11, 9, .05), (0, 4, -.13), [night])]
    n = 17
    for k in range(n):  # the stones round the arch
        a0, a1 = math.pi * (k + .04) / n, math.pi * (k + .96) / n
        ring = [(math.cos(a) * r, 3.6 + math.sin(a) * r * .8) for a, r in ((a0, 5.3), (a1, 5.3), (a1, 6.35), (a0, 6.35))]
        parts.append(mesh('k', [(x, y, z) for z in (-.1, .25) for x, y in ring], [(7, 6, 5, 4), (4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], [stone[k % 2 * 2]], smooth=False))
    parts += [box('b', (1.05, .86, .35), (s * 5.82, .45 + k * .9, .08), [stone[(k + 1) % 4]], .05) for s in (1, -1) for k in range(4)] + [turn('t', [(0, .0), (.5, .0), (.5, .3), (.62, .34), (.66, .2), (.66, 0)], 32, (s * 9, 7, 0), (0, 0, 1), [brass]) for s in (1, -1)] + [turn('t', [(0, .1), (.5, .1)], 32, (s * 9, 7, .05), (0, 0, 1), [lamp]) for s in (1, -1)]
    highs('tunnel', parts)
    grid('tunnel_low', lambda u, v: ((u - .5) * 26, v * 13, .12), 2, 1, ring=False)
    place('tunnel', 30, cage=.55, dense=.35)


def Vector_(p):
    from mathutils import Vector
    return Vector(p)
