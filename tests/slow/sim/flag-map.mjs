// Capture the Flag bots on one map. One test file per map, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, G = globalThis.CartModes, {FLAG} = G;
const make = (o = {}) => C.create({n: 6, human: -1, mode: 'flag', ...o});

export const checkMap = map => test(`Capture the Flag on ${map}: flags are taken, saved and scored, and the team with more wins`, () => {
  let up = 0, saved = 0, score = 0, time = 0; const n = simN(24, 16);
  for (let seed = 1; seed <= n; seed++) {
    const S = make({seed, map, n: seed % 2 ? 6 : 8});
    while (!S.over && S.t < 300) { C.step(S); assert.equal(S.zone, S.wide); for (const [k, f] of S.flags.entries()) if (f.own >= 0) { const c = S.carts[f.own]; assert.ok(c.alive && c.team !== k && c.spinT <= 0); } }
    assert.ok(S.over && S.t <= S.end + .1); const w = S.carts[S.winner].team, a = G.score(S, w), b = G.score(S, 1 - w);
    assert.ok(a >= b && a <= FLAG.win && (a === FLAG.win || S.t >= S.end)); assert.ok(S.carts.every(c => c.place === (c.team === w ? 1 : 2) && c.lives === C.LIVES));
    for (const e of S.ev) { if (e.k === 'flagUp') up++; if (e.k === 'flagHome' && e.by >= 0) saved++; if (e.k === 'flagIn') score++; } time += S.t;
  }
  const say = `taken ${up / n}, saved ${saved / n}, scored ${score / n}, ${time / n} s`; assert.ok(up / n > 6 && saved / n > 3 && score / n > 2.5, say); assert.ok(time / n > 45 && time / n < 172, say); // with 3 ram charges a flag gets knocked loose more often, so a match lasts longer; the clock stops it at 180
});
