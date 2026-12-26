import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-style.js';
import '../cart-looks.js';
import '../cart-model.js';
import '../cart-body.js';
const L = globalThis.CartLooks, COL = [0x22f0ff, 0xff2bd6, 0xc6ff3d, 0xff9a2e, 0x9b6bff, 0xffe14a];

test('each slot starts with one free thing, and nothing costs half a point', () => {
  for (const s of L.SLOTS) { assert.equal(L.ITEMS[s][0].price, 0); for (const i of L.ITEMS[s].slice(1)) assert.ok(i.price > 0 && Number.isInteger(i.price), i.name); }
  for (const s in L.SET) assert.ok(L.find(s, L.SET[s]));
});

test('a color costs one price, skins cost more, and the big prizes take long', () => {
  const p = id => L.find('skin', id).price, GOOD = 7500, all = L.SLOTS.flatMap(s => L.ITEMS[s]).filter(i => i.price), colors = new Set(L.ITEMS.color.slice(1).map(c => c.price)); // GOOD: a good match of a good player
  assert.equal(colors.size, 1); const [color] = colors; assert.ok(color <= GOOD); assert.ok(L.ITEMS.skin.slice(1).every(i => i.price > color));
  assert.ok(p('pixel') / GOOD > 40 && p('pixel') / GOOD < 60); assert.ok(p('galaxy') > p('pixel') && p('rainbow') > p('galaxy')); assert.equal(p('rainbow'), Math.max(...all.map(i => i.price)));
});

test('buying takes the price once, puts it on, and is kept after a reload', () => {
  const i = L.find('trail', 'pixel'); let st = {style: i.price + 7};
  assert.ok(L.buy(st, 'trail', 'pixel')); assert.equal(st.style, 7); assert.equal(L.buy(st, 'trail', 'pixel'), false); assert.equal(st.style, 7);
  st = JSON.parse(JSON.stringify(st)); assert.equal(L.worn(st).trail, 'pixel');
  assert.ok(L.wear(st, 'trail', 'sparks')); assert.ok(L.owns(st, 'trail', 'pixel')); assert.equal(L.worn(st).trail, 'sparks');
});

test('you can not get what you did not pay for', () => {
  const st = {style: 10}; assert.equal(L.buy(st, 'skin', 'pixel'), false); assert.equal(L.wear(st, 'skin', 'pixel'), false); assert.equal(st.style, 10);
  assert.equal(L.buy(st, 'skin', 'nope'), false); assert.equal(L.buy(st, '__proto__', 'x'), false);
  assert.equal(L.worn({look: {skin: 'pixel'}}).skin, 'bumper');
});

test('a strange look from another player becomes a normal one', () => {
  for (const bad of [null, 5, 'x', [], {skin: {}}, {skin: 'constructor', horn: '<b>'}]) assert.deepEqual(L.clean(bad), L.clean({}));
  assert.deepEqual(Object.keys(L.clean({evil: 1, skin: 'pixel'})), L.SLOTS);
});

test('the 8-bit bonus needs all five parts', () => { assert.ok(L.fullSet(L.clean(L.SET))); for (const s in L.SET) assert.equal(L.fullSet({...L.clean(L.SET), [s]: 'x'}), false); });

test('no two carts have the same color, and you always get your own', () => {
  const ids = L.ITEMS.color.map(c => c.id);
  for (const a of ids) for (const b of ids) {
    const c = L.colors([{color: a}, null, {color: b}, {color: b}, null], COL); assert.equal(c.length, 6); assert.equal(new Set(c).size, 6);
    assert.equal(c[0], L.find('color', a).hex); if (a !== b) assert.equal(c[2], L.find('color', b).hex);
  }
  assert.deepEqual(L.colors([{color: 'cyan'}], COL), COL);
});

test('the cube cart is as big as the round one', () => {
  const l = globalThis.CartBody.cells; assert.ok(l.length > 250 && l.length < 600);
  assert.ok(Math.max(...l.map(c => Math.hypot(c.x, c.z))) < 1.6); for (const p of ['bump', 'paint', 'dark', 'pale', 'lit', 'lamp']) assert.ok(l.some(c => c.p === p), p);
});

test('every cart is as big as its hit circle, and its hull closes round the back', () => {
  const {hull, reach, BODY} = globalThis.CartModel, RAD = 1.25; // RAD in cart-sim.js
  assert.deepEqual(Object.keys(BODY).sort(), L.ITEMS.skin.map(i => i.id).filter(id => id !== 'pixel').sort());
  for (const k in BODY) {
    for (let i = 0; i < 90; i++) for (let j = 0; j <= 20; j++) { const [x, y, z] = hull(i / 90 * 2 * Math.PI, j / 20, k); assert.ok([x, y, z].every(Number.isFinite)); assert.ok(Math.hypot(x, z) < RAD, k); assert.ok(y > .5 && y < 1.6, k); }
    hull(-Math.PI, .5, k).forEach((n, i) => assert.ok(Math.abs(n - hull(Math.PI, .5, k)[i]) < 1e-9));
  }
  for (let i = 0; i < 90; i++) assert.ok(reach(i / 90 * 2 * Math.PI, 1.08, 1.11) + .15 < RAD + .12, 'rubber');
});

test('carbon and lava are gone, and who bought them gets the price back once', () => {
  const st = {style: 100, own: {skin: ['carbon', 'gold', 'lava'], trail: ['pixel']}, look: {skin: 'lava'}};
  assert.ok(L.payBack(st)); assert.equal(st.style, 275100); assert.deepEqual(st.own, {skin: ['gold'], trail: ['pixel']}); assert.equal(L.worn(st).skin, 'bumper');
  assert.equal(L.payBack(st), false); assert.equal(st.style, 275100);
  for (const s of [{}, {own: null}, {own: {skin: 'lava'}}, {style: 5, own: {skin: ['gold']}}]) assert.equal(L.payBack(s), false);
});
