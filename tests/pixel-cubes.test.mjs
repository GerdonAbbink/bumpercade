import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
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
    v.wear({skin, top}); assert.equal(v.tip.children.filter(o => o.visible).length, 1, top); assert.ok(v.cubes().every(q => Number.isInteger(q.c)), top);
  }
});
test('the cubes have the color of the cart now, also after it changed', () => {
  v.wear({skin: 'bumper'}); v.tint(0xff3b4e); const n = v.cubes().filter(q => q.c === 0xff3b4e).length; assert.ok(n > 100);
  v.tint(0x22f0ff); assert.equal(v.cubes().filter(q => q.c === 0xff3b4e).length, 0);
});
test('the default bumper cart is a light faceted shell, and the racer stays low-poly', () => {
  const kit = globalThis.CartModel(T), b = kit.of('bumper'), p = b.shell.attributes.position, tris = (b.shell.index ? b.shell.index.count : p.count) / 3;
  assert.ok(tris > 20 && tris < 120, `bumper tris ${tris}`);
  let maxR = 0, maxY = 0; for (let i = 0; i < p.count; i++) { maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getZ(i))); maxY = Math.max(maxY, p.getY(i)); }
  assert.ok(maxR < 1.25, `bumper radius ${maxR}`); assert.ok(maxY > 1.5, `cowl ${maxY}`);
  const lamps = b.lamps.attributes.position; assert.ok(lamps.count >= 24);
  const racer = globalThis.CartDrivers(T, kit.tools, [], .2)('racer'), rp = racer.all.attributes.position, rt = (racer.all.index ? racer.all.index.count : rp.count) / 3;
  assert.ok(rt > 40 && rt < 250, `racer tris ${rt}`);
});
test('pixel build: the real cart shows before the cubes are gone, and is whole when the wait is over', () => {
  const fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false}); v.wear({skin: 'chrome', spawn: 'pixel'}); fx.spawn(v); assert.equal(v.all.visible, false);
  for (let i = 0; i < 25; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.ok(v.all.visible && v.act);
  for (let i = 0; i < 6; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.equal(v.act, null);
});
