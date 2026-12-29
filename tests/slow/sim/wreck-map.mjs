// Wreck cam film on one map. One test file per map, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-wreck.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, M = globalThis.CartMaps, W = globalThis.CartWreck, LONG = Math.round((W.BEFORE + W.AFTER) / C.DT) + 1;

function match(o) {
  const S = C.create(o), tape = W.recorder(), kills = [];
  for (let i = 0; !S.over && i < 30000; i++) { C.step(S); tape.add(S); kills.push(...S.ev.filter(e => e.k === 'kill')); S.ev.length = 0; }
  assert.ok(S.over); return {S, tape, kills};
}
const all = f => f.frames.every(q => q.carts.every(c => Number.isFinite(c.x + c.y + c.z + c.head)));

export const checkMap = map => test(`the film shows the last wreck of the match, and the camera sees it: ${map}`, () => {
  for (const mode of ['last', 'team', 'bomb']) for (let seed = 1; seed <= n(3, 1); seed++) {
    const {S, tape, kills} = match({n: C.MODES[mode].carts, seed, map, mode}), before = JSON.stringify(S), f = tape.take(false), e = kills.pop();
    assert.deepEqual(f.e, e); assert.equal(f.frames.length, LONG); assert.ok(all(f));
    assert.ok(f.frames[f.at - 1].carts[e.id].alive && !f.frames[f.at].carts[e.id].alive);
    for (let i = 1; i < LONG; i++) for (const c of f.frames[i].carts) { const o = f.frames[i - 1].carts[c.id]; if (c.alive && o.alive) assert.ok(Math.hypot(c.x - o.x, c.z - o.z) < 2.5, 'a cart jumps'); }
    const q = W.spot(f), x = e.x + Math.sin(q.a) * q.d * .8, z = e.z + Math.cos(q.a) * q.d * .8;
    assert.ok(q.d >= 3.5 && M.near(map, x, z).d > 0, `camera outside the map, seed ${seed}`);
    assert.equal(JSON.stringify(S), before); // the real match does not change
  }
});
