// Bots play one extra-rule set on every map. One test file per rule set, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-modes.js';
import '../../../cart-rules.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, MAPS = CartMaps.ids();

export const checkRules = rules => test(`bots can play with ${rules.join(' + ')}, on every map`, () => {
  let time = 0, by = 0, all = 0; const n = simN(8, 2);
  for (const map of MAPS) for (let seed = 1; seed <= n; seed++) {
    const S = C.create({n: 5, seed, human: -1, map, rules}); while (!S.over && S.t < 300) { C.step(S); for (const c of S.carts) assert.ok(!c.alive || CartMaps.near(map, c.x, c.z).d > S.rad - .15, `${map} ${seed}: a cart left the arena`); }
    assert.ok(S.over, `${map} ${seed} never ended`); time += S.t; for (const e of S.ev) if (e.k === 'kill') { all++; by += e.by >= 0; }
  }
  const t = time / n / MAPS.length; if (process.env.SHOW) console.log(rules, t.toFixed(0), 's', (by / all).toFixed(2), 'by a ram');
  assert.ok(t > 20 && t < 130, `average match is ${t.toFixed(0)} s`); assert.ok(by / all > .6, `only ${by} of ${all} wrecks by a ram`);
});
