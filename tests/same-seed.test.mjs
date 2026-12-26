import test from 'node:test';
import assert from 'node:assert/strict';
import {match} from './bots.mjs';

test('same seed, same match', () => {
  const a = match(7, 1).S, b = match(7, 1).S;
  assert.deepEqual(a.carts, b.carts);
  assert.equal(a.t, b.t);
});
