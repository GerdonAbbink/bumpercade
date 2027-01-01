import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-style.js';
import '../cart-looks.js';
import '../cart-model.js';
import '../cart-drivers.js';
import '../cart-sparks.js';
import '../cart-body.js';
import '../cart-sfx.js';
const L = globalThis.CartLooks, COL = [0x22f0ff, 0xff2bd6, 0xc6ff3d, 0xff9a2e, 0x9b6bff, 0xffe14a];

test('each slot starts with one free thing, and nothing costs half a point', () => {
  for (const s of L.SLOTS) { assert.equal(L.ITEMS[s][0].price, 0); for (const i of L.ITEMS[s].slice(1)) assert.ok(i.price > 0 && Number.isInteger(i.price), i.name); }
  for (const s in L.SET) assert.ok(L.find(s, L.SET[s]));
});

test('a color costs one price, skins cost more, and the big prizes take long', () => {
  const p = id => L.find('skin', id).price, GOOD = 7500, all = L.SLOTS.flatMap(s => L.ITEMS[s]).filter(i => i.price), colors = new Set(L.ITEMS.color.slice(1).map(c => c.price)); // GOOD: a good match of a good player
  assert.equal(colors.size, 1); const [color] = colors; assert.ok(color <= GOOD); assert.ok(L.ITEMS.skin.slice(1).every(i => i.price > color));
  assert.ok(p('pixel') / GOOD > 25 && p('pixel') / GOOD < 45); assert.ok(p('galaxy') > p('pixel') && p('rainbow') > p('galaxy')); assert.equal(p('rainbow'), Math.max(...all.map(i => i.price)));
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
  assert.equal(L.clean({wreck: 'over'}).wreck, 'over');
  assert.equal(L.clean({death: 'parts', kill: 'pixel'}).wreck, 'parts');
});

test('the 8-bit bonus needs all five parts', () => { assert.ok(L.fullSet(L.clean(L.SET))); for (const s in L.SET) assert.equal(L.fullSet({...L.clean(L.SET), [s]: 'x'}), false); });

test('the wreck shelf has the six old effects, and old buys still count', () => {
  assert.deepEqual(L.ITEMS.wreck.map(i => [i.id, i.price]), [['burst', 0], ['confetti', 17500], ['pixel', 100000], ['parts', 17500], ['over', 50000]]);
  const st = {style: 0, own: {kill: ['confetti', 'pixel'], death: ['parts', 'over']}};
  for (const id of ['burst', 'confetti', 'pixel', 'parts', 'over']) assert.ok(L.owns(st, 'wreck', id), id);
  assert.equal(L.owns({own: {kill: ['confetti']}}, 'wreck', 'pixel'), false);
});

test('buying a wreck writes the old kill or death slot, so the rules still see the price', () => {
  const st = {style: 17500}; assert.ok(L.buy(st, 'wreck', 'confetti')); assert.equal(st.style, 0); assert.deepEqual(st.own, {kill: ['confetti']}); assert.equal(L.worn(st).wreck, 'confetti'); assert.equal(L.worn(st).kill, 'confetti');
  const d = {style: 17500}; assert.ok(L.buy(d, 'wreck', 'parts')); assert.deepEqual(d.own, {death: ['parts']}); assert.equal(L.worn(d).wreck, 'parts');
});

test('an old save keeps one wreck: fancy death, else fancy kill, else pop', () => {
  assert.equal(L.worn({look: {death: 'over', kill: 'pixel'}, own: {death: ['over'], kill: ['pixel']}}).wreck, 'over');
  assert.equal(L.worn({look: {death: 'pop', kill: 'confetti'}, own: {kill: ['confetti']}}).wreck, 'confetti');
  assert.equal(L.worn({look: {death: 'pop', kill: 'burst'}}).wreck, 'burst');
  const had = {look: {wreck: 'pop', kill: 'burst', death: 'pop'}}; assert.ok(L.fitWreck(had)); assert.equal(had.look.wreck, 'burst'); // Pop left the Garage: it looked like Burst
  const st = {look: {death: 'parts', kill: 'pixel'}, own: {death: ['parts'], kill: ['pixel']}};
  assert.ok(L.fitWreck(st)); assert.equal(st.look.wreck, 'parts'); assert.equal(st.look.kill, 'burst'); assert.equal(L.fitWreck(st), false);
  const set = {own: {skin: ['pixel'], trail: ['pixel'], spawn: ['pixel'], kill: ['pixel'], horn: ['bit']}, look: {skin: 'pixel', trail: 'pixel', spawn: 'pixel', horn: 'bit'}};
  assert.ok(L.wear(set, 'wreck', 'pixel')); assert.ok(L.fullSet(L.worn(set))); assert.equal(L.worn(set).kill, 'pixel');
});

test('every horn in the garage makes a sound', () => {
  const s = globalThis.CartSfx({band: () => null, out: () => null, tone() {}, noise() {}, deaf: () => true}); assert.deepEqual(Object.keys(s.horns).sort(), L.ITEMS.horn.map(i => i.id).sort());
  for (const k in s.horns) s.horns[k](1); // before the first tap there is no band yet
});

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
  assert.ok(Math.max(...l.map(c => Math.hypot(c.x, c.z))) < 1.6); for (const p of ['bump', 'paint', 'dark', 'pale', 'lamp', 'hair', 'skin', 'eye', 'suit', 'legs']) assert.ok(l.some(c => c.p === p), p);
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

test('every driver fits in every cart, also the racer and the cat in the pixel cart', () => {
  assert.deepEqual(L.ITEMS.driver.map(i => i.id).sort(), [...globalThis.CartDrivers.IDS].sort());
  const ids = s => L.ITEMS[s].map(i => i.id), st = {own: {skin: ids('skin'), driver: ids('driver')}};
  for (const skin of ids('skin')) for (const driver of ids('driver')) { L.wear(st, 'skin', skin); assert.ok(L.wear(st, 'driver', driver)); assert.equal(L.worn(st).skin, skin); assert.equal(L.worn(st).driver, driver); }
});

test('the pixel driver comes with the pixel cart, also for who bought it before there were drivers', () => {
  const old = {own: {skin: ['pixel']}, look: {skin: 'pixel'}}; assert.equal(L.worn(old).driver, 'pixel'); assert.equal(L.clean({skin: 'pixel'}).driver, 'pixel');
  L.wear(old, 'skin', 'bumper'); assert.equal(L.worn(old).driver, 'racer'); assert.ok(L.wear(old, 'driver', 'pixel'));
  const st = {style: 1e6}; assert.equal(L.wear(st, 'driver', 'pixel'), false); assert.equal(L.tryOn(st, 'skin', 'pixel').driver, 'pixel'); assert.ok(L.buy(st, 'skin', 'pixel')); assert.equal(L.worn(st).driver, 'pixel');
  const cat = {style: 1e6}; L.buy(cat, 'driver', 'cat'); L.buy(cat, 'skin', 'pixel'); assert.equal(L.worn(cat).driver, 'cat');
});

test('a shade colors the driver, the usual one leaves it as it is', () => {
  const T = globalThis.CartDrivers.tones; assert.equal(L.ITEMS.shade[0].hex, undefined);
  for (const id of globalThis.CartDrivers.IDS) { assert.ok(T(id).coat !== T(id).suit); for (const s of L.ITEMS.shade.slice(1)) { assert.equal(T(id, s.hex).coat, s.hex); assert.ok(T(id, s.hex).suit < s.hex && T(id, s.hex).suit > 0); } }
  assert.equal(new Set(L.ITEMS.shade.slice(1).map(s => s.price)).size, 1);
});

test('the cat can not wear mint, sky or rose, the other drivers can, and a bought one is kept', () => {
  const OFF = ['mint', 'sky', 'rose'], ids = L.ITEMS.shade.map(i => i.id);
  assert.deepEqual(ids.filter(s => !L.fits('cat', s)), OFF); for (const d of ['racer', 'robot', 'pixel']) assert.ok(ids.every(s => L.fits(d, s)));
  for (const s of OFF) {
    assert.equal(L.clean({driver: 'cat', shade: s}).shade, 'own'); assert.equal(L.clean({driver: 'robot', shade: s}).shade, s);
    const st = {own: {driver: ['cat', 'robot'], shade: [s]}, look: {driver: 'cat', shade: s}};
    assert.equal(L.worn(st).driver, 'cat'); assert.equal(L.worn(st).shade, 'own'); assert.equal(L.wear(st, 'shade', s), false);
    assert.ok(L.owns(st, 'shade', s)); assert.ok(L.wear(st, 'driver', 'robot')); assert.ok(L.wear(st, 'shade', s)); assert.equal(L.worn(st).shade, s);
    assert.ok(L.wear(st, 'driver', 'cat')); assert.equal(L.worn(st).shade, 'own'); assert.ok(L.wear(st, 'shade', 'own'));
    const poor = {style: 1e5, own: {driver: ['cat']}, look: {driver: 'cat'}}; assert.equal(L.buy(poor, 'shade', s), false); assert.equal(poor.style, 1e5);
  }
});
