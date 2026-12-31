// Teams: blue is team 0 and pink is team 1. Picking one is in tests/teams.test.mjs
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
const C = globalThis.CartSim, KINDS = Object.keys(C.MODES).filter(k => C.MODES[k].teams);

test('cart 0 is on the side that is asked, and both teams are the same size', () => {
  assert.ok(KINDS.includes('team'));
  for (const mode of KINDS) for (const n of [C.MODES[mode].carts, 8]) for (const side of [0, 1]) {
    const S = C.create({n, mode, side}); assert.equal(S.carts[0].team, side); assert.equal(S.carts.filter(c => c.team).length, n / 2);
  }
  for (const side of [undefined, null, 'x', 7]) assert.equal(C.create({n: 6, mode: 'team', side}).carts[0].team, 0);
  assert.equal(C.create({mode: 'ffa', side: 1}).carts[0].team, undefined);
});

test('the pink team can win too', () => {
  const won = new Set(); for (let seed = 1; seed <= n(12, 6) && won.size < 2; seed++) { const S = C.create({n: 6, seed, mode: 'team', side: 1, human: -1}); while (!S.over) C.step(S); won.add(S.carts[0].place); assert.equal(S.carts[0].place === 1, C.ranks(S)[0].team === 1); }
  assert.equal(won.size, 2);
});
