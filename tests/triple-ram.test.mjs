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
const C = globalThis.CartSim, N = globalThis.CartNet, REST = {mx: 0, mz: 0, ram: false}, RAM = {...REST, ram: true};

// one cart alone, held in place; press(i) says if Ram is pressed in step i. Returns the steps in which it rammed
function drive(S, steps, press) {
  const c = S.carts[0], out = [];
  for (let i = 0; i < steps; i++) {
    Object.assign(c, {x: 5, z: -20, vx: 0, vz: 0}); Object.assign(S.carts[1], {x: 19, z: 19, vx: 0, vz: 0, prot: 9}); S.items = []; S.ev.length = 0;
    C.step(S, {0: press(i) ? RAM : REST, 1: REST}); if (S.ev.some(e => e.k === 'ram' && e.id === 0)) out.push(i);
  }
  return out;
}
const fresh = () => { const S = C.create({n: 2, seed: 1}); for (const c of S.carts) c.hold = 0; return S; };

test('every cart starts with 3 charges, and has 3 again after a wreck', () => {
  const S = fresh(); for (const c of S.carts) assert.equal(C.rams(S, c), 3);
  drive(S, 2, i => !i); const c = S.carts[0]; assert.ok(C.rams(S, c) < 2.1);
  C.kill(S, c, 'crash'); while (!c.alive) C.step(S, {0: REST, 1: REST}); assert.equal(C.rams(S, c), 3);
});

test('three rams right after each other, the fourth waits for a charge', () => {
  const S = fresh(), at = drive(S, 130, () => true);
  assert.equal(at.length, 4); assert.equal(at[0], 0);
  for (const i of [1, 2]) assert.ok(Math.abs(at[i] - at[i - 1] - 27) <= 1, `ram ${i} came after ${at[i] - at[i - 1]} steps`);
  assert.ok(Math.abs(at[3] - 120) <= 2, `the fourth came in step ${at[3]}`);
});

test('charges fill one at a time, 2 seconds each', () => {
  const S = fresh(), c = S.carts[0]; drive(S, 60, i => i < 56); const t0 = C.rams(S, c); assert.ok(t0 < 1, `${t0}`);
  drive(S, 120, () => false); assert.ok(Math.abs(C.rams(S, c) - t0 - 1) < .01);
  drive(S, 600, () => false); assert.equal(C.rams(S, c), 3);
});

test('a press during a ram is kept for the next one, a press without a charge is not', () => {
  assert.equal(drive(fresh(), 60, i => i === 0 || i === 10).length, 2);
  const S = fresh(); S.carts[0].ramCd = 1; assert.equal(drive(S, 200, i => i === 5).length, 0);
});

test('online, a guest sees the same charges as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  h.S.carts[me].ramCd = -1; for (let i = 0; i < 4; i++) h.step(REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull();
  assert.ok(Math.abs(C.rams(S, S.carts[0]) - C.rams(h.S, h.S.carts[me])) < .1); assert.equal(C.rams(S, S.carts[1]), 3);
});
