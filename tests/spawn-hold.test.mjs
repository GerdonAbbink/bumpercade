import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-net.js';
import '../cart-looks.js';
import '../cart-sparks.js';
import '../cart-body.js';
import '../cart-fx.js';
const C = globalThis.CartSim, N = globalThis.CartNet, go = {mx: 0, mz: 1, ram: true}, idle = {mx: 0, mz: 0, ram: false};
const all = S => Object.fromEntries(S.carts.map(c => [c.id, c.id ? idle : go]));
function back() { // a match in which cart 0 just came back
  const S = C.create({n: 5, seed: 2}), c = S.carts[0]; c.alive = false; c.lives = 2; c.respT = .001; C.step(S, all(S)); assert.ok(c.alive && c.hold > 0); return S;
}

test('a cart that comes back stands still until its animation is done, then it drives and rams', () => {
  const S = back(), c = S.carts[0], {x, z} = c; S.ev = [];
  for (let i = 0; i < Math.round(C.HOLD * 60) - 1; i++) C.step(S, all(S));
  assert.ok(Math.hypot(c.x - x, c.z - z) < .01); assert.ok(!S.ev.some(e => e.k === 'ram'));
  assert.ok(c.prot > 1.9, 'the time to get away stays as long as it was');
  for (let i = 0; i < 20; i++) C.step(S, all(S));
  assert.ok(Math.hypot(c.x - x, c.z - z) > .5); assert.ok(S.ev.some(e => e.k === 'ram'));
});
test('at the start of a match nobody has to wait', () => { for (const c of C.create({n: 5}).carts) assert.equal(c.hold, 0); });
test('every spawn animation takes exactly as long as the wait, so nobody stands still in a cart that is ready', () => { for (const i of globalThis.CartLooks.ITEMS.spawn) assert.equal(globalThis.CartFx.LIFE[i.id], C.HOLD, i.name); });
test('a guest knows that a cart still waits', () => {
  const S = back(), T = C.create({n: 5}); N.readState(new DataView(N.packState(S, 1)), T, 0); assert.ok(Math.abs(T.carts[0].hold - S.carts[0].hold) < 1e-6);
});
