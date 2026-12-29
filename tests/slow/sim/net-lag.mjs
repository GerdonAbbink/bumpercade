// Fake lag on one map. One test file per map, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-fun.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet;
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;

function play(ms, seeds, map = 'fair') {
  const out = {hits: 0, came: 0, err: []}, late = 40 + ms / 8, rnd = dice(5);
  for (let seed = 1; seed <= seeds; seed++) {
    const p = new N.Practice({n: 5, seed, skill: 1, map}, ms, {rnd}), brain = C.create({n: 5, seed, map}); p.log = {err: [], hits: [], real: []};
    for (let i = 0; !p.S.over && i < 12000; i++) {
      const S = p.pull(); brain.t = S.t; brain.zone = S.zone; brain.items = S.items; S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
      p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
    }
    assert.ok(p.S.over, `seed ${seed} never ended for the guest`);
    assert.equal(p.S.winner, N.swap(p.host.S.winner, 1));
    out.hits += p.log.hits.length; out.came += p.log.hits.filter(h => p.log.real.some(r => r >= h - 3 && r - h < late)).length; out.err.push(...p.log.err);
  }
  out.err.sort((a, b) => a - b); return out;
}

export const checkLag = map => test(`with 100 ms of lag, a ram that you see land nearly always counts, and carts hardly jump: ${map}`, () => {
  const seeds = n(10, 3), r = play(100, seeds, map); // enough matches for more than 40 rams when full
  assert.ok(r.hits > n(40, 12), `only ${r.hits} rams`);
  assert.ok(r.came / r.hits > .85, `${r.came} of ${r.hits} counted`);
  assert.ok(r.err[r.err.length * .95 | 0] < .4, 'carts jump too far');
});
