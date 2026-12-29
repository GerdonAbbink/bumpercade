// Gold Rush bots on one map. One test file per map, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, {GOLD} = globalThis.CartModes;
const make = (o = {}) => C.create({n: 5, human: -1, mode: 'gold', ...o});
const sum = (S, k) => S.ev.filter(e => e.k === k).reduce((n, e) => n + e.n, 0);

export const checkMap = map => test(`Gold Rush on ${map}: ends after 2 minutes, most coins wins, and coins change hands`, () => {
  let coin = 0, spill = 0, top = 0, low = 0; const N = n(8, 3);
  for (let seed = 1; seed <= N; seed++) {
    const S = make({seed, map, n: seed % 2 ? 5 : 8});
    while (!S.over && S.t < 300) { C.step(S); assert.ok(S.coins.length <= GOLD.most); for (const c of S.carts) assert.ok(Number.isInteger(c.pts) && c.pts >= 0); }
    assert.ok(S.over && Math.abs(S.t - 120) < .1); const l = C.ranks(S); assert.equal(l[0].id, S.winner); assert.ok(l.every((c, i) => !i || c.pts <= l[i - 1].pts)); assert.ok(l.every(c => c.lives === C.LIVES));
    coin += sum(S, 'coin'); spill += sum(S, 'spill'); top += l[0].pts; low += l[l.length - 1].pts;
  }
  const say = `picked up ${coin / N}, dropped ${spill / N}, best ${top / N}, last ${low / N}`; assert.ok(coin / N > 60 && spill / N > 25, say); assert.ok(top / N > 17 && top / N < 90, say);
});
