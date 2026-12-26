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
