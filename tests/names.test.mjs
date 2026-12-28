import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-emotes.js';
import '../cart-names.js';
const N = globalThis.CartNames;

test('every cart that drives has a name, but not the one you look from', () => {
  const S = {carts: [{alive: true}, {alive: true}, {alive: false}]};
  assert.deepEqual([0, 1, 2, 3].map(i => N.shown(S, i, 0)), [false, true, false, false]); assert.equal(N.shown(S, 0, 1), true); assert.equal(N.shown(S, 0, -1), true);
});

test('a name far away is bigger, up to a limit', () => { assert.ok(N.size(5) < N.size(16)); assert.ok(N.size(16) < N.size(30)); assert.equal(N.size(80), N.size(200)); });

test('a name hangs above the crown, the bomb and the bounty', () => {
  const S = {mode: 'bomb', bounty: 2, game: {own: 3}}; assert.ok(N.height(S, 1) > 2.5); assert.ok(N.height(S, 3) > 4.2); assert.ok(N.height(S, 2) > 6);
});

test('the page loads the names, and shows them over the carts', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); assert.ok(page.includes('"./cart-names.js"')); assert.ok(page.includes('tags.tick('));
});
