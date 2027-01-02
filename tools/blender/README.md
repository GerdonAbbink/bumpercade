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
