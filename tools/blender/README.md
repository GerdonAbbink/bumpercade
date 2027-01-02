# Blender tools

Make a detailed model in Blender by script, bake it onto a light one, and use that in the game. Nothing here goes to the players.

```
python3.13 -m venv ~/blender && ~/blender/bin/pip install bpy==5.3.1   # Blender as a Python package, about 1 GB
~/blender/bin/python tools/blender/bake.py tools/blender/sample.py out --size 256 --cage .1
NODE_PATH=$(npm root -g) node tools/blender/look.js out sample out/look.png
```

- `bake.py`: how a part file must look, and what comes out, is at the top of the file.
- `sample.py`: the smallest part file, a hood and a lamp.
- `look.js`: a picture of the result, drawn by the three.js of the game. Needs Playwright.

## The Bumper cart

`cart.py` makes the cart and the racer that the game draws out of one baked mesh with 2048 maps (the page G made, a copy of the files is in the project files, `bumpercade-diner/baked-source/`):

    python3 tools/blender/cart.py <folder with low.json, albedo.png, normal.png, orm.png, emission.png>

It writes `cart-baked.js` (body, steering wheel, tyre, driver, helmet) and four pictures of 1024 in `lib/cart-*.webp`, and leaves the striped pole out, because the pole of the game swings. The teal paint is cut out into its own picture, so that every cart gets its own color. `cart-bake.js` reads these and has the material.

## The other skins

Each has a part file in `tools/blender/carts/` (with `kit.py` for the shapes) and becomes one shape and four pictures. Parts that grow out of each other (pipes, a head on a body) go through `melt()` in the kit: one mesh with soft joins. The steering wheel, the tyre and the racer are shared with the Bumper cart:

    python tools/blender/bake.py tools/blender/carts/chrome.py out --size 2048 --samples 16
    python3 tools/blender/skin.py out chrome

Then: a line `chrome: () => baked('chrome')` in `cart-model.js` and the script in `index.html`. The pictures are only loaded when somebody wears the skin.

## Things on the pole

`carts/tops.py` holds all of them (dice, star, flag, heart, duck, skull, big wheel) in one set of small pictures:

    python tools/blender/bake.py tools/blender/carts/tops.py out --size 2048 --samples 8
    python3 tools/blender/map.py out tops 512 skin

It writes `cart-baked-tops.js` (`tops/star`, `tops/die`, ...) and `lib/skin-tops-*.webp`. While trying, `ONLY=duck,skull` in front bakes just those. Which parts make one thing is in `TOY` in `cart-body.js`. Thin open shapes (the flag) must not go through `outward()`: Blender turns them inside out.

## Robot, cat and pixel driver

`carts/robot.py`, `carts/cat.py` and `carts/pixel.py`, each with its own pictures. They stand where the racer sits, hands on the wheel:

    python tools/blender/bake.py tools/blender/carts/cat.py out --size 1536 --samples 6
    python3 tools/blender/map.py out cat 768 skin driver

`material['dye'] = 1` takes the color of the driver (2: only where `dye(..., own)` says so), `team=1` that of the cart (eyes, lamps, collar). Paint it light grey, the color comes on top. Which parts make the head, and which have the color of the suit, is in `PARTS` in `cart-drivers.js`. Things that lie on a part (eyes) must stay well inside its `cage`, or they are missing.

## Things on the floor

`maps/floor.py` holds what every map shares: the power-up signs (`rim`, `rimq` and a face for each kind), `coin`, `crown`, `cap`, `pearls`, `pole`, `cloth` and `ball`. Same two steps as a map, with the name `floor`. In the game `things('floor', ['rim', color], ['boost', color])` (map-look.js) makes one shape out of parts, each with its own color. A new power-up needs a `sign(...)` here with the same name as in `COL` (cart-power-look.js).

## Things on a map

`maps/fair.py` holds all baked things of the Fairground, `maps/ice.py` those of the Ice Rink (it takes its helpers from `fair.py`). Same bake, other writer:

    python tools/blender/bake.py tools/blender/maps/fair.py out --size 2048 --samples 8
    python3 tools/blender/map.py out fair

It writes `map-baked-fair.js` (a shape for each part, `fair/post`, `fair/wall`, ...) and four pictures of 1024, `lib/map-fair-*.webp`. In `map-look.js`: `put(set, name, tint, x, y, z, group)` places a part, `round(set, name, n, ...)` makes a round thing out of n equal pieces, `walls(map, {set})` and `ramps(map, 0, 0, set)` use the parts `wall`, `kerb`, `holder`, `pillar`, `end` and `ramp`, `floor(map, draw, [picture, width])` lays boards or stones over the whole floor, and `L(color)` is a lamp that glows on a computer.

- Long and round things are baked as one small piece. Move every part to its own spot with `place()`.
- All faces of a low must look outward: olive green in the normal picture means that they look inward.
- `map.py` says HOLES when the bake missed spots of a part: give it a bigger `cage`, or close the high.
- Shapes for `melt()` must be closed. A thing with legs needs `legs=<height>`, or its legs share one piece of the picture.
- Lamps are flat round discs in the side of a thing (`bulb` in `map-scenes.js`), never loose in front of it (G).
- A box needs `hard=1`, things far away `dense=.4`.
- `maps/wash.py` is the Car Wash. More handy parts: `tiles()`, `words()`, `bare()` (a box with only the sides you see), and `place(name, room)` for things wider than 16. `long(name, prof, wide)`: wide is 2 for a wall, or there are gaps.
- A new map: add its `map-baked-<name>.js` to `index.html`, before `map-scenes.js`, and to `tests/map-build.test.mjs`.
- People in the stands are copies (`InstancedMesh`) of a half shape of about 35 triangles, `fan` and `fanb` in `ice.py`.
- The profile of a `turn()` must run up along its way, else its faces look inward.

`maps/pier.py` is the Broken Pier. It takes its helpers from `fair.py` and adds `plank()` (a board with grain, with or without paint, straight or broken), `log()` (a round pole) and `cord()` (a rope). A part that is used once whole, like `pile` or `pillar`, needs no `round()`.

## Thick paint

`goo()` in `maps/yard.py` melts closed shapes into one soft lump of wet paint, and `runs()` gives many drops that run down an edge and repeat over the width of a part. Both are made flat; `move` bends the result round a tin. In `walls(map, {set, stand})` the part named in `stand` carries a wall that is on a high floor.
