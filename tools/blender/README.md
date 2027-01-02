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

## Things on a map

`maps/fair.py` holds all baked things of the Fairground. Same bake, other writer:

    python tools/blender/bake.py tools/blender/maps/fair.py out --size 2048 --samples 8
    python3 tools/blender/map.py out fair

It writes `map-baked-fair.js` (a shape for each part, `fair/post`, `fair/wall`, ...) and four pictures of 1024, `lib/map-fair-*.webp`. In `map-look.js`: `put(set, name, tint, x, y, z, group)` places a part, `round(set, name, n, ...)` makes a round thing out of n equal pieces, `walls(map, {set})` and `ramps(map, 0, 0, set)` use the parts `wall`, `kerb`, `holder`, `pillar`, `end` and `ramp`, `floor(map, draw, [picture, width])` lays boards or stones over the whole floor, and `L(color)` is a lamp that glows on a computer.

- Long and round things are baked as one small piece. Move every part to its own spot with `place()`.
- All faces of a low must look outward: olive green in the normal picture means that they look inward.
- `map.py` says HOLES when the bake missed spots of a part: give it a bigger `cage`, or close the high.
- Shapes for `melt()` must be closed. A thing with legs needs `legs=<height>`, or its legs share one piece of the picture.
- Lamps are flat round discs in the side of a thing (`bulb` in `map-scenes.js`), never loose in front of it (G).
- A box needs `hard=1`, things far away `dense=.4`.
- `maps/canyon.py` holds the things of Canyon Jump. `stone()` in there is rock in layers, `around()` a round table of it and `cliff()` a long wall: their ends fit onto each other.
- The walls put `pillar` and `end` down four times, each turned a quarter. So make them as one of 4 pieces, or the game draws four whole ones in the same place.
- A very wide part throws a shadow on the next one: leave a free spot after it (`spot[0] += 16`).
- A new map: add its `map-baked-<name>.js` to `index.html`, before `map-scenes.js`, and to `tests/map-build.test.mjs`.
