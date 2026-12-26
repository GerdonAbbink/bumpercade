// Pixel Arcade: blocks that break, and the row of aliens.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-sim.js';
import '../cart-net.js';
const C = globalThis.CartSim, N = globalThis.CartNet, M = globalThis.CartMaps, A = M.MAPS.arcade;
const still = Object.fromEntries([0, 1, 2, 3, 4].map(i => [i, N.REST]));
// everybody stands still, cart 0 flies at the block on 10, 10
function fly(o = {}, map = {}) { const S = C.create({seed: 1, map: 'arcade', ...map}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -23 + i * 3, z: 23, prot: 99, vx: 0, vz: 0})); Object.assign(S.carts[0], {x: 10, z: 15, head: 0, vx: 0, vz: -16, prot: 0, ...o}); return S; }
const go = (S, n) => { for (let i = 0; i < n; i++) C.step(S, still); };

test('a cart that was rammed breaks a block, a cart that drives into it does not', () => {
  const S = fly({by: 1, byT: 2, spinT: .9}); go(S, 12); assert.ok(S.blocks[0]); assert.equal(S.ev.filter(e => e.k === 'break').length, 1); assert.ok(S.carts[0].vz < -3, 'it goes on through the block');
  const T = fly(); go(T, 12); assert.ok(T.blocks.every(b => !b)); assert.ok(T.carts[0].vz > 0, 'it bounces off');
});

test('blocks come back at 45 seconds, but not on top of a cart', () => {
  const S = fly({by: 1, byT: 2, spinT: .9}); go(S, 12); const a = S.carts[0]; S.t = 44; go(S, 30); assert.ok(S.blocks[0]);
  Object.assign(a, {x: 10, z: 10, vx: 0, vz: 0}); S.t = 45.1; go(S, 2); assert.ok(S.blocks[0], 'the cart is still there'); a.x = 17; go(S, 2); assert.equal(S.blocks[0], 0);
});

test('the block in the middle kicks and never breaks', () => {
  const S = fly({x: 0, z: 5, by: 1, byT: 2, spinT: .9}); go(S, 12); assert.ok(S.carts[0].vz > 5); assert.ok(S.blocks.every(b => !b)); assert.ok(S.carts[0].pin); assert.ok(S.ev.some(e => e.k === 'pylon'));
});

test('the wrecking ball smashes blocks', () => { const S = fly({x: 20, z: 0, vz: 0, ballT: 9, bx: 14, bz: 10, bvx: -12, bvz: 0}); let hit = false; for (let i = 0; i < 10 && !hit; i++) { Object.assign(S.carts[0], {bx: 11, bz: 10, bvx: -12, x: 14.5, z: 10}); C.step(S, still); hit = S.blocks.some(Boolean); } assert.ok(hit); });

test('aliens: never jump while they are solid, keep room at the walls, and use both sides', () => {
  let was = null; const sides = new Set();
  for (let t = 0; t < 180; t += C.DT) {
    const a = M.aliens('arcade', t); if (was && was.solid && a.solid) assert.ok(Math.abs(a.x[0] - was.x[0]) < .06 && Math.abs(a.z - was.z) < .06, `jump at ${t}`);
    for (const x of a.x) assert.ok(Math.abs(x) + A.aliens.w / 2 + C.RAD * 2 < C.HALF); assert.ok(Math.abs(a.z) - A.aliens.d / 2 > 12 + C.RAD * 2); sides.add(Math.sign(a.z)); was = a;
  }
  assert.equal(sides.size, 2);
});

test('an alien pushes a cart along, but does not hurt', () => {
  const S = fly({x: -14, z: 23}), q = M.aliens('arcade', 0); Object.assign(S.carts[0], {x: q.x[3] + 2.6, z: q.z, vz: 0}); const x = S.carts[0].x; go(S, 180); const c = S.carts[0]; assert.ok(c.x > x + 4, `moved ${c.x - x}`); assert.ok(c.alive); assert.equal(c.spinT, 0);
});

test('the map is the same from both sides, and nobody starts in something solid', () => {
  for (const [x, z] of A.blocks) for (const [a, b] of [[-x, z], [x, -z]]) assert.ok(A.blocks.some(q => q[0] === a && q[1] === b));
  const S = C.create({n: 6, map: 'arcade', mode: 'team'}), at = S.carts.map(c => [c.x, c.z]); go(S, 1); S.carts.forEach((c, i) => assert.ok(Math.hypot(c.x - at[i][0], c.z - at[i][1]) < .01));
});

test('a guest sees the same blocks as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3, map: 'arcade'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {}); C.setBlocks(h.S, h.S.blocks.map((_, i) => i % 3 ? 0 : 45)); h.step(N.REST); h.step(N.REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull(); assert.deepEqual(S.blocks.map(Boolean), h.S.blocks.map(Boolean)); assert.equal(S.walls.length, h.S.walls.length);
});
