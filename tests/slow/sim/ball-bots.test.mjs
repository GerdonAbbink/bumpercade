// Bumper Ball bots: goals fall, matches end, and the team with more wins.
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
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, G = globalThis.CartModes;
test('Bumper Ball: bots score, seldom in their own goal, and the ball never gets stuck', () => {
  let goals = 0, own = 0, time = 0; const n = simN(12, 5);
  for (let seed = 1; seed <= n; seed++) {
    const S = C.create({n: seed % 2 ? 6 : 8, seed, human: -1, mode: 'ball', skill: seed % 3}); let at = S.ball, t = 0;
    while (!S.over && S.t < 300) { C.step(S); if (Math.hypot(S.ball.x - at.x, S.ball.z - at.z) > 2) { at = S.ball; t = S.t; } assert.ok(S.t - t < 12, `stuck at ${at.x} ${at.z}`); }
    assert.ok(S.over); const w = S.carts[S.winner].team; assert.ok(G.score(S, w) >= G.score(S, 1 - w)); assert.ok(S.carts.every(c => c.place === (c.team === w ? 1 : 2)));
    for (const e of S.ev) if (e.k === 'goal') { goals++; if (e.by >= 0) own++; } time += S.t;
  }
  const say = `${goals / n} goals, ${own / n} own, ${time / n} s`; assert.ok(goals / n > 2 && own < goals * .3 && time / n > 50 && time / n < 200, say);
});
