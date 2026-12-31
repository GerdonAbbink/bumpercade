// Pixel Arcade: blocks that break.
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
const C = globalThis.CartSim, N = globalThis.CartNet, A = globalThis.CartMaps.MAPS.arcade;
const still = Object.fromEntries([0, 1, 2, 3, 4].map(i => [i, N.REST]));
// everybody stands still, cart 0 flies at the block on 11, 11
function fly(o = {}, map = {}) { const S = C.create({seed: 1, map: 'arcade', ...map}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -23 + i * 3, z: 23, prot: 99, vx: 0, vz: 0})); Object.assign(S.carts[0], {x: 11, z: 16, head: 0, vx: 0, vz: -16, prot: 0, ...o}); return S; }
const go = (S, n) => { for (let i = 0; i < n; i++) C.step(S, still); };

test('a cart that was rammed breaks a block, a cart that drives into it does not', () => {
  const S = fly({by: 1, byT: 2, spinT: .9}); go(S, 12); assert.ok(S.blocks[0]); assert.equal(S.ev.filter(e => e.k === 'break').length, 1); assert.ok(S.carts[0].vz < -3, 'it goes on through the block');
  const T = fly(); go(T, 12); assert.ok(T.blocks.every(b => !b)); assert.ok(T.carts[0].vz > 0, 'it bounces off');
});

test('blocks come back at 45 seconds, but not on top of a cart', () => {
  const S = fly({by: 1, byT: 2, spinT: .9}); go(S, 12); const a = S.carts[0]; S.t = 44; go(S, 30); assert.ok(S.blocks[0]);
  Object.assign(a, {x: 11, z: 11, vx: 0, vz: 0}); S.t = 45.1; go(S, 2); assert.ok(S.blocks[0], 'the cart is still there'); a.x = 18; go(S, 2); assert.equal(S.blocks[0], 0);
});

test('the block in the middle kicks and never breaks', () => {
  const S = fly({x: 0, z: 5, by: 1, byT: 2, spinT: .9}); go(S, 12); assert.ok(S.carts[0].vz > 5); assert.ok(S.blocks.every(b => !b)); assert.ok(S.carts[0].pin); assert.ok(S.ev.some(e => e.k === 'pylon'));
});

test('the wrecking ball smashes blocks', () => { const S = fly({x: 20, z: 0, vz: 0, ballT: 9, bx: 15, bz: 11, bvx: -12, bvz: 0}); let hit = false; for (let i = 0; i < 10 && !hit; i++) { Object.assign(S.carts[0], {bx: 12, bz: 11, bvx: -12, x: 15.5, z: 11}); C.step(S, still); hit = S.blocks.some(Boolean); } assert.ok(hit); });

test('the map is the same from both sides, and nobody starts in something solid', () => {
  for (const [x, z] of A.blocks) for (const [a, b] of [[-x, z], [x, -z]]) assert.ok(A.blocks.some(q => q[0] === a && q[1] === b));
  const S = C.create({n: 6, map: 'arcade', mode: 'team'}), at = S.carts.map(c => [c.x, c.z]); go(S, 1); S.carts.forEach((c, i) => assert.ok(Math.hypot(c.x - at[i][0], c.z - at[i][1]) < .01));
});

test('a guest sees the same blocks as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3, map: 'arcade'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {}); C.setBlocks(h.S, h.S.blocks.map((_, i) => i % 3 ? 0 : 45)); h.step(N.REST); h.step(N.REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull(); assert.deepEqual(S.blocks.map(Boolean), h.S.blocks.map(Boolean)); assert.equal(S.walls.length, h.S.walls.length);
});
