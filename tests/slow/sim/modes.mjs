// Free-for-all and Teams: endless lives, a clock, most wrecks wins.
// One test file per mode, because the runner plays separate files side by side.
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
const C = globalThis.CartSim, MAPS = CartMaps.ids();
const make = (mode, o = {}) => C.create({n: C.MODES[mode].carts, human: -1, mode, ...o});

export const checkMode = mode => test(`${C.MODES[mode].name}: ends on time, nobody runs out of lives, and there is enough to do`, () => {
  let kills = 0, n = 0;
  for (const map of MAPS) for (let seed = 1; seed <= simN(6, 2); seed++) {
    const S = make(mode, {seed, map}); let spin = 0;
    while (!S.over && S.t < 300) { C.step(S); if (S.t < S.ring) assert.equal(S.zone, S.wide); }
    assert.ok(S.over && Math.abs(S.t - S.end) < .1, `${map} ${seed} stopped at ${S.t}`);
    for (const c of S.carts) { assert.equal(c.lives, C.LIVES); assert.ok(c.place > 0 && Number.isFinite(c.x + c.z)); }
    for (const e of S.ev) if (e.k === 'spin' || e.k === 'kill' && e.by >= 0) { spin++; if (mode === 'team') assert.notEqual(S.carts[e.id].team, S.carts[e.by].team); }
    assert.ok(spin > 5); assert.equal(S.ev.filter(e => e.k === 'over').length, 1);
    const l = C.ranks(S); assert.equal(l[0].id, S.winner);
    if (mode === 'team') { const t = l[0].team; assert.ok(C.teamKills(S, t) >= C.teamKills(S, 1 - t)); assert.deepEqual(S.carts.map(c => c.place), S.carts.map(c => c.team === t ? 1 : 2)); }
    else { assert.ok(S.carts.every(c => c.kills <= l[0].kills)); assert.deepEqual(l.map(c => c.place), [1, 2, 3, 4, 5]); }
    kills += S.carts.reduce((a, c) => a + c.kills, 0); n++;
  }
  assert.ok(kills / n > 6, `only ${(kills / n).toFixed(1)} wrecks a match`);
});
