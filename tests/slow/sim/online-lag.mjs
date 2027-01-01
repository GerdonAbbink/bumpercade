// 8-cart online lag for one mode. One test file per mode, because the runner plays separate files side by side.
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

export const checkMode = mode => test(`${mode} online with 8 carts and 100 ms of lag: ends the same for the guest, and carts hardly jump`, () => {
  const err = []; for (let seed = 1; seed <= n(3, 1); seed++) {
    const pool = CartMaps.ids(mode), o = {n: CartModes.seats(mode), seed, mode, map: pool[seed % pool.length]}, p = new N.Practice(o, 100, {rnd: dice(5)}), brain = C.create(o); p.log = {err: [], hits: [], real: []};
    assert.deepEqual(p.S.carts.map(c => c.team), p.host.S.carts.map((_, i) => p.host.S.carts[N.swap(i, 1)].team)); assert.equal(p.S.game.first, N.swap(p.host.S.game.first, 1)); // known before the first step
    for (let i = 0; !p.S.over && i < 24000; i++) {
      const S = p.pull(); Object.assign(brain, {t: S.t, zone: S.zone, items: S.items, game: S.game, coins: S.coins, flags: S.flags, ball: S.ball, paint: S.paint}); S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
      p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
    }
    assert.ok(p.S.over, `seed ${seed} never ended for the guest`); const H = p.host.S;
    assert.equal(p.S.winner, N.swap(H.winner, 1)); p.S.carts.forEach((c, i) => { const h = H.carts[N.swap(i, 1)]; assert.equal(c.place, h.place); assert.equal(c.kills, h.kills); assert.equal(c.team, h.team); });
    assert.deepEqual(C.ranks(p.S).map(c => N.swap(c.id, 1)).slice(0, 1), C.ranks(H).map(c => c.id).slice(0, 1)); err.push(...p.log.err);
  }
  err.sort((a, b) => a - b); assert.ok(err[err.length * .95 | 0] < .4, `${err[err.length * .95 | 0]}`);
});
