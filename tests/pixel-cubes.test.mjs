import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-sparks', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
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
test('the cubes have the color of the cart now, also after it changed', () => {
  v.wear({skin: 'bumper'}); v.tint(0xff3b4e); const n = v.cubes().filter(q => q.c === 0xff3b4e).length; assert.ok(n > 100);
  v.tint(0x22f0ff); assert.equal(v.cubes().filter(q => q.c === 0xff3b4e).length, 0);
});
test('the default bumper cart is a closed solid, and the racer is the smooth one', () => {
  const kit = globalThis.CartModel(T), b = kit.of('bumper');
  const weld = (g, pick = () => true) => {
    const p = g.attributes.position, id = new Map(), key = (x, y, z) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`, dir = new Map();
    const vid = i => { const k = key(p.getX(i), p.getY(i), p.getZ(i)); if (!id.has(k)) id.set(k, id.size); return id.get(k); };
    let vol = 0, flat = 0, bad = 0, tris = 0;
    for (let i = 0; i < p.count; i += 3) {
      if (!pick(i)) continue; tris++;
      const t = [vid(i), vid(i + 1), vid(i + 2)], ax = p.getX(i), ay = p.getY(i), az = p.getZ(i), bx = p.getX(i + 1), by = p.getY(i + 1), bz = p.getZ(i + 1), cx = p.getX(i + 2), cy = p.getY(i + 2), cz = p.getZ(i + 2);
      vol += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
      const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
      if (Math.hypot(aby * acz - abz * acy, abz * acx - abx * acz, abx * acy - aby * acx) < 1e-8) flat++;
      for (let k = 0; k < 3; k++) { const a = t[k], c = t[(k + 1) % 3], ek = a < c ? a + ',' + c : c + ',' + a, s = a < c ? 1 : -1; if (!dir.has(ek)) dir.set(ek, s); else if (dir.get(ek) === s) bad++; else dir.set(ek, 0); }
    }
    let open = 0; for (const n of dir.values()) if (n !== 0) open++;
    return {bad, open, vol: vol / 6, flat, tris};
  };
  for (const name of ['shell', 'skirt', 'lamps', 'lights']) {
    const w = weld(b[name]); assert.equal(w.bad, 0, `${name} wound ${w.bad}`); assert.equal(w.open, 0, `${name} open ${w.open}`); assert.equal(w.flat, 0, name); assert.ok(w.vol > .002, `${name} volume ${w.vol}`);
  }
  const pit = weld(b.trim, i => { const p = b.trim.attributes.position; return b.trim.attributes.color.getX(i) < .15 && p.getY(i) < 1.2 && Math.hypot(p.getX(i), p.getZ(i) + .08) < .62; });
  assert.equal(pit.bad, 0, `pit wound ${pit.bad}`); assert.equal(pit.open, 0, `pit open ${pit.open}`); assert.ok(pit.vol > .01, `pit volume ${pit.vol}`);
  const p = b.shell.attributes.position, n = b.shell.attributes.normal; let maxR = 0, maxY = 0, lo = 0, side = 0, top = 0, topN = 0;
  for (let i = 0; i < p.count; i++) { maxR = Math.max(maxR, Math.hypot(p.getX(i), p.getZ(i))); maxY = Math.max(maxY, p.getY(i)); if (p.getY(i) < p.getY(lo)) lo = i; if (p.getX(i) > p.getX(side)) side = i; }
  for (let i = 0; i < p.count; i += 3) { const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, r = Math.hypot((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 + .08); if (y > 1 && r > .62 && r < .95) { top++; topN += (n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3; } }
  assert.ok(maxR < 1.25, `bumper radius ${maxR}`); assert.ok(maxY > 1.45, `cowl ${maxY}`);
  assert.ok(topN / top > .4, `top normal ${topN / top}`); assert.ok(n.getY(lo) < -.35, `bottom normal ${n.getY(lo)}`); assert.ok(n.getX(side) > .35, `side normal ${n.getX(side)}`);
  const sp = b.skirt.attributes.position, ang = new Set(); for (let i = 0; i < sp.count; i++) ang.add(Math.round(Math.atan2(sp.getX(i), sp.getZ(i)) * 14));
  assert.ok(ang.size >= 12 && ang.size <= 16, `skirt sides ${ang.size}`);
  const racer = globalThis.CartDrivers(T, kit.tools, [], .2)('racer'), rt = racer.all.attributes.position.count / 3;
  assert.ok(rt > 400, `racer tris ${rt}`);
});
test('pixel build: the real cart shows before the cubes are gone, and is whole when the wait is over', () => {
  const fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false}); v.wear({skin: 'chrome', spawn: 'pixel'}); fx.spawn(v); assert.equal(v.all.visible, false);
  for (let i = 0; i < 25; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.ok(v.all.visible && v.act);
  for (let i = 0; i < 6; i++) { fx.pose(v, 1 / 60); fx.tick(1 / 60); } assert.equal(v.act, null);
});
test('the pixel driver sits as low as the racer, and a shade only colors the jacket', () => {
  const low = d => { v.wear({driver: d}); const a = v.gun.children[0].geometry.attributes.position.array; let m = 9; for (let i = 1; i < a.length; i += 3) m = Math.min(m, a[i]); return m; };
  assert.ok(low('pixel') <= low('racer') + .01, [low('pixel'), low('racer')].join());
  const head = shade => { v.wear({driver: 'pixel', shade}); return [...v.head.attributes.color.array].join(); }, all = shade => { v.wear({driver: 'pixel', shade}); return [...v.gun.children[0].geometry.attributes.color.array].join(); };
  for (const s of ids('shade').slice(1)) { assert.equal(head(s), head('own'), s); assert.notEqual(all(s), all('own'), s); }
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
