import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-baked', 'cart-baked-chrome', 'cart-baked-duck', 'cart-baked-gold', 'cart-baked-teacup', 'cart-baked-galaxy', 'cart-baked-rainbow', 'cart-baked-tops', 'cart-baked-robot', 'cart-baked-cat', 'cart-baked-pixel', 'cart-bake', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-sparks', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
const mat = (c, o = {}) => new T.MeshBasicMaterial({color: c, ...o}), mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const D = {flat: mat, glow: mat, add: {}, mesh, box: (a, b, c) => new T.BoxGeometry(a, b, c), paint: () => new T.Texture(), disc: null};
const L = globalThis.CartLooks, scene = new T.Scene(), make = globalThis.CartBody.maker(T, scene, D), v = make(0x22f0ff);
const ids = s => L.ITEMS[s].map(i => i.id), places = l => l.map(q => [q.x, q.y, q.z].map(n => Math.round(n * 5)).join()).sort().join(' ');

test('every cart has its own cubes, with every driver, and all have a color', () => {
  const seen = new Set();
  for (const skin of ids('skin')) for (const driver of ids('driver')) {
    v.wear({skin, driver}); const l = v.cubes(); assert.ok(l.length > 350 && l.length < 800, `${skin} ${driver}: ${l.length}`);
    assert.ok(l.every(q => Number.isInteger(q.c) && q.y >= 0 && Math.hypot(q.x, q.z) < 2.2)); seen.add(places(l));
  }
  assert.equal(seen.size, ids('skin').length * ids('driver').length);
});
test('everything for the antenna is there, on the cart and in cubes', () => {
  assert.deepEqual(Object.keys(globalThis.CartBody.TOPS).sort(), ids('top').sort());
  for (const skin of ['bumper', 'pixel']) for (const top of ids('top')) {
    v.wear({skin, top}); assert.equal(v.tip.children.filter(o => o.visible).length, top === 'ball' || top === 'dice' ? 1 : 2, top); /* with its string */ assert.ok(v.cubes().every(q => Number.isInteger(q.c)), top);
  }
});
test('the things on the pole are baked, light, have their four pictures, and all carts share one material', async () => {
  const {existsSync} = await import('node:fs'), w = make(0xff3b4e), seen = new Set(); for (const pic of ['color', 'normal', 'mask', 'paint']) assert.ok(existsSync(new URL(`../lib/skin-tops-${pic}.webp`, import.meta.url)), pic);
  for (const top of ids('top').slice(1)) for (const c of [v, w]) { c.wear({top}); let n = 0; c.tip.traverseVisible(o => { if (o.geometry) { n += o.geometry.index.count / 3; seen.add(o.material); } }); assert.ok(n > 200 && n < 1700, `${top}: ${n} triangles`); }
  assert.equal(seen.size, 1); assert.equal([...seen][0].userData.set, 'skin-tops');
});
test('the cubes have the color of the cart now, also after it changed', () => {
  v.wear({skin: 'bumper'}); v.tint(0xff3b4e); const n = v.cubes().filter(q => q.c === 0xff3b4e).length; assert.ok(n > 100);
  v.tint(0x22f0ff); assert.equal(v.cubes().filter(q => q.c === 0xff3b4e).length, 0);
});
test('the Bumper cart from Blender is light, fits the cart that bumps, and its paint is where the color goes', () => {
  const bake = globalThis.CartBake(T), all = bake.shape('body', 'wheel', 'tyre', 'torso', 'head'), a = all.attributes, n = all.index.count / 3; assert.ok(n > 900 && n < 1400, `triangles ${n}`); assert.equal(all.userData.dots.length, n);
  for (const k of ['normal', 'tangent', 'uv', 'who']) assert.equal(a[k].count, a.position.count, k); for (const i of all.index.array) assert.ok(i < a.position.count);
  let wide = 0, top = 0, low = 9, off = 0; for (let i = 0; i < a.position.count; i++) { const y = a.position.getY(i); wide = Math.max(wide, Math.hypot(a.position.getX(i), a.position.getZ(i))); top = Math.max(top, y); low = Math.min(low, y); off = Math.max(off, Math.abs(Math.hypot(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)) - 1)); }
  assert.ok(wide > 1.25 && wide < 1.45, `half as wide as ${wide}`); assert.ok(low > 0 && low < .2 && top < 2.37, `${low} to ${top}`); assert.ok(off < .03); // top: it has to fit under the glass of Galaxy
  const s = bake.split(bake.shape('body')); assert.ok(s.paint.length > 9 * 50 && s.own.length > 9 * 50); assert.equal(s.own.length, s.col.length); assert.equal(bake.split(bake.shape('tyre')).paint.length, 0);
});
test('each baked skin is light, fits on the tyre, has its four pictures, and keeps the color of the player', async () => {
  const {existsSync} = await import('node:fs'), kit = globalThis.CartModel(T, globalThis.CartBake(T)), skins = Object.keys(globalThis.CartBaked).filter(k => ids('skin').includes(k)); assert.ok(skins.includes('chrome'));
  for (const k of skins) {
    const q = kit.of(k), p = q.shell.attributes.position, n = q.shell.index.count / 3; assert.equal(q.set, 'skin-' + k); assert.ok(n > 300 && n < 1300, `${k}: ${n} triangles`); let wide = 0, low = 9, high = 0;
    for (let i = 0; i < p.count; i++) { wide = Math.max(wide, Math.hypot(p.getX(i), p.getZ(i))); low = Math.min(low, p.getY(i)); high = Math.max(high, p.getY(i)); } assert.ok(wide < 1.42 && low > .3 && high < 2.4, `${k}: ${wide} wide, ${low} to ${high}`);
    for (const pic of ['color', 'normal', 'mask', 'paint']) assert.ok(existsSync(new URL(`../lib/${q.set}-${pic}.webp`, import.meta.url)), `${k} ${pic}`);
    v.wear({skin: k}); v.tint(0xff3b4e); assert.ok(v.cubes().filter(c => c.c === 0xff3b4e).length > 15, k); assert.equal(v.paint().userData.set, q.set); v.tint(0x22f0ff);
  }
});
test('a shade colors the racer, and every cart has its own paint', () => {
  const w = make(0xff3b4e), u = o => o.gun.children[0].material.userData.u; v.wear({skin: 'bumper'}); v.tint(0x22f0ff); assert.notEqual(u(w), u(v)); assert.ok(u(w).uTint.value.r > .9 && u(v).uTint.value.r < .1);
  w.wear({shade: 'mint'}); assert.equal(u(w).uOwn.value.x, 1); w.wear({}); assert.equal(u(w).uOwn.value.x, 0); assert.equal(w.paint(), w.headM()); w.wear({skin: 'gold'}); assert.notEqual(w.paint(), w.headM());
});
test('pixel build: the real cart shows before the cubes are gone, and is whole when the wait is over', () => {
  const fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false}); v.wear({skin: 'chrome', spawn: 'pixel'}); fx.spawn(v); assert.equal(v.all.visible, false);
  for (let i = 0; i < 25; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.ok(v.all.visible && v.act);
  for (let i = 0; i < 6; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.equal(v.act, null);
});
test('robot, cat and pixel driver are baked: light, with their four pictures, as low as the racer, and they fit under the glass of Galaxy', async () => {
  const {existsSync} = await import('node:fs'), size = d => { v.wear({driver: d}); const g = v.gun.children[0].geometry; g.computeBoundingBox(); return [g.boundingBox, g.index.count / 3, g]; }, racer = size('racer')[0];
  for (const d of ['robot', 'cat', 'pixel']) {
    const [b, n, g] = size(d); assert.ok(n > 300 && n < 1400, `${d}: ${n} triangles`); assert.ok(b.min.y <= racer.min.y + .01 && b.max.y < 2.45, `${d}: ${b.min.y} to ${b.max.y}`); assert.equal(g.userData.dots.length, n); assert.ok([...g.attributes.who.array].every(w => w === 4 || w === 5), d);
    for (const pic of ['color', 'normal', 'mask', 'paint']) assert.ok(existsSync(new URL(`../lib/skin-${d}-${pic}.webp`, import.meta.url)), `${d} ${pic}`); assert.equal(v.headM().userData.set, 'skin-' + d); assert.ok(v.head.index.count < g.index.count);
  }
});
test('a shade colors robot, cat and pixel driver, also as loose cubes; of the pixel driver only the jacket', () => {
  const split = globalThis.CartBake(T).split, D = globalThis.CartDrivers, col = (d, shade, k) => { v.wear({driver: d, shade}); return [...split(k === 'head' ? v.head : v.gun.children[0].geometry, false, [v.dress.wear, v.dress.suit]).col].join(); };
  for (const d of ['robot', 'cat', 'pixel']) for (const s of ids('shade').slice(1)) { if (!L.fits(d, s)) continue; assert.notEqual(col(d, s), col(d, 'own'), d + s); if (d === 'pixel') assert.equal(col(d, s, 'head'), col(d, 'own', 'head'), s); else if (d + s !== 'catginger') /* the usual cat is ginger */ assert.notEqual(col(d, s, 'head'), col(d, 'own', 'head'), d + s); }
  for (const d of ['cat', 'pixel']) { v.wear({driver: d, shade: 'coal'}); const u = v.headM().userData.u, want = new T.Color(v.dress.wear).convertSRGBToLinear(); assert.ok(Math.abs(u.uCoat.value.r - want.r) < 1e-6, d); }
  const w = make(0xff3b4e); w.wear({driver: 'cat'}); v.wear({driver: 'cat', shade: 'coal'}); assert.notEqual(w.headM(), v.headM()); assert.equal(typeof D.tones('cat').wear, 'number'); w.tint(0x22f0ff); assert.ok(w.headM().userData.u.uTint.value.r < .1); // eyes and collar go along with the cart
});

test('every cart has sparks on top of the pole, and what hangs at its end stays under them', () => {
  for (const skin of ['bumper', 'pixel']) for (const top of ids('top')) {
    v.wear({skin, top}); v.tow(); v.g.updateMatrixWorld(true); const fire = v.mast.children.filter(o => o.visible && o.material.uniforms && o.material.uniforms.flow); assert.equal(fire.length, 1, top);
    const b = new T.Box3(); v.tip.traverseVisible(o => { if (o.geometry) b.expandByObject(o); }); if (top === 'ball') assert.ok(b.isEmpty()); else assert.ok(b.max.y < fire[0].position.y - .3 && b.max.y > 2.8 && b.min.y > 1.6, `${top}: ${b.min.y} ${b.max.y}`);
  }
});

test('the pole follows like a trailer: it lags in a turn, comes in line on a straight, and never reaches the driver', () => {
  const w = make(0x22f0ff), drive = (h, s, n) => { w.body.rotation.y = h; for (let i = 0; i < n; i++) { w.g.position.x += Math.sin(h) * s / 60; w.g.position.z += Math.cos(h) * s / 60; make.move(1, false); } return w.mast.rotation.y; };
  assert.ok(Math.abs(drive(0, 10, 60)) < .01); // straight: to the back
  const turned = drive(1.2, 10, 1); assert.ok(turned < -.9 && turned > -1.4, 'still points the old way: ' + turned);
  const half = drive(1.2, 10, 20); assert.ok(half < -.2 && half > turned + .2, 'on its way: ' + half); assert.ok(Math.abs(drive(1.2, 10, 120)) < .05); // in line again
  const still = drive(1.7, 0, 60); assert.ok(still < -.4); // standing still it stays as it is
  for (let i = 0; i < 400; i++) { drive(i * .2, 3, 1); const e = w.tip.position; assert.ok(Math.hypot(e.x, e.z) > .7, 'over the driver'); }
  w.g.position.set(50, 0, 50); w.body.rotation.y = -2; make.move(1, false); assert.equal(Math.abs(w.mast.rotation.y) < 1e-9, true); // put somewhere else
});
