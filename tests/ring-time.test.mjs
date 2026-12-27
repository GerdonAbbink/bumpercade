// How long you may stay outside the closing ring.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
const C = globalThis.CartSim, still = {mx: 0, mz: 0, ram: false};

// one cart stands still outside a ring that is half closed, the other stands in the middle
function outside() {
  const S = C.create({n: 2, seed: 1, human: 0, map: 'fair'}); S.t = S.ring + 25;
  const [a, b] = S.carts; Object.assign(a, {x: 26, z: 0, hold: 0, prot: 0}); Object.assign(b, {x: 0, z: 9, hold: 0});
  return {S, a, run: s => { for (let i = 0; i < Math.round(s / C.DT); i++) C.step(S, {0: still, 1: still}); }};
}

test('you get 3 seconds outside the ring, then you are wrecked', () => {
  const {S, a, run} = outside(); run(2.9); assert.ok(a.out > 2.8, `out ${a.out}`); assert.ok(a.alive);
  run(.3); assert.ok(!a.alive); assert.deepEqual(S.ev.filter(e => e.k === 'kill').map(e => e.how), ['zone']);
});

test('back inside in time saves you, and the time comes back', () => {
  const {a, run} = outside(); run(2.5); assert.ok(a.alive); a.x = 0; a.z = -9; run(2); assert.ok(a.alive); assert.equal(a.out, 0);
});
