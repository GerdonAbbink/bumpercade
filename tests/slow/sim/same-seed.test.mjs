import test from 'node:test';
import assert from 'node:assert/strict';
import {match} from './bots.mjs';
const C = globalThis.CartSim;

for (const map of ['fair', 'ice', 'wash', 'arcade', 'pier']) test(`same seed, same match: ${map}`, () => {
  const a = match(7, 1, map).S, b = match(7, 1, map).S;
  assert.deepEqual(a.carts, b.carts);
  assert.equal(a.t, b.t);
});

test('a copy plays on in the same way, and leaves the first one alone', () => {
  const a = C.create({seed: 3, map: 'ice'}); for (let i = 0; i < 600; i++) C.step(a);
  const b = C.copy(a), then = JSON.stringify(a.carts);
  for (let i = 0; i < 300; i++) C.step(b);
  assert.equal(JSON.stringify(a.carts), then);
  for (let i = 0; i < 300; i++) C.step(a);
  assert.deepEqual(a.carts, b.carts);
});

test('a copy does not share nested match state', () => {
  const a = C.create({seed: 4, map: 'arcade', mode: 'gold', n: 5});
  a.carts[0].ai.leap = {x: 1, z: 2}; a.carts[0].paid[1] = 3; a.oil.push({x: 2, z: 3, end: 9});
  const b = C.copy(a);
  assert.notEqual(b.carts, a.carts); assert.notEqual(b.carts[0], a.carts[0]); assert.notEqual(b.carts[0].ai, a.carts[0].ai);
  assert.notEqual(b.carts[0].ai.leap, a.carts[0].ai.leap); assert.notEqual(b.carts[0].paid, a.carts[0].paid);
  assert.notEqual(b.items, a.items); assert.notEqual(b.items[0], a.items[0]);
  assert.notEqual(b.coins, a.coins); assert.notEqual(b.oil, a.oil); assert.notEqual(b.blocks, a.blocks); assert.notEqual(b.walls, a.walls);
  assert.notEqual(b.game, a.game); assert.notEqual(b.mid, a.mid); assert.notEqual(b.tune, a.tune);
  b.carts[0].ai.leap.x = 9; b.carts[0].paid[1] = 8; b.coins.push({x: 0, z: 0, at: 0}); b.oil[0].x = 7; b.blocks[0] = 12; b.walls[0][0] = 99; b.game.own = 2; b.mid[0] = 5; b.items[0].x = 11;
  assert.equal(a.carts[0].ai.leap.x, 1); assert.equal(a.carts[0].paid[1], 3); assert.equal(a.coins.length + 1, b.coins.length);
  assert.equal(a.oil[0].x, 2); assert.equal(a.blocks[0], 0); assert.notEqual(a.walls[0][0], 99); assert.notEqual(a.game.own, 2); assert.notEqual(a.mid[0], 5); assert.notEqual(a.items[0].x, 11);
});
