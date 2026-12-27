// Picking a team: blue is team 0 and pink is team 1 on every screen, and everybody gets the side they want while it has room.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-net.js';
const C = globalThis.CartSim, N = globalThis.CartNet, KINDS = Object.keys(C.MODES).filter(k => C.MODES[k].teams);

test('you are on the side you picked, and both teams are the same size', () => {
  assert.ok(KINDS.includes('team'));
  for (const mode of KINDS) for (const n of [C.MODES[mode].carts, 8]) for (const side of [0, 1]) {
    const S = C.create({n, mode, side}); assert.equal(S.carts[0].team, side); assert.equal(S.carts.filter(c => c.team).length, n / 2);
  }
  for (const side of [undefined, null, 'x', 7]) assert.equal(C.create({n: 6, mode: 'team', side}).carts[0].team, 0);
  assert.equal(C.create({mode: 'ffa', side: 1}).carts[0].team, undefined);
});

test('online everybody gets the team they picked, whatever the host picked', () => {
  for (const mode of KINDS) for (const side of [0, 1]) for (const wants of [[side, side, side], [1 - side, 1 - side, 1 - side, 1 - side], [0, 1, 0], [1 - side, side, 1 - side, side, 1 - side, side, 1 - side]]) {
    const o = {n: 8, seed: 3, mode, side}, h = new N.Host(o, () => {}), carts = wants.map((w, i) => h.seat(i + 1, w));
    assert.equal(new Set(carts).size, wants.length); wants.forEach((w, i) => assert.equal(h.S.carts[carts[i]].team, w));
    carts.forEach((me, i) => { const g = new N.Guest(o, me, () => {}); g.first(h.now()); assert.equal(g.S.carts[0].team, wants[i]); g.S.carts.forEach((c, k) => assert.equal(c.team, h.S.carts[N.swap(k, me)].team)); });
  }
});

test('a team that is full sends you to the other one', () => {
  const h = new N.Host({n: 8, mode: 'team'}, () => {}); for (let p = 1; p <= 3; p++) assert.equal(h.S.carts[h.seat(p, 0)].team, 0);
  assert.equal(h.S.carts[h.seat(4, 0)].team, 1);
});

test('the pink team can win too', () => {
  const won = new Set(); for (let seed = 1; seed <= 12 && won.size < 2; seed++) { const S = C.create({n: 6, seed, mode: 'team', side: 1, human: -1}); while (!S.over) C.step(S); won.add(S.carts[0].place); assert.equal(S.carts[0].place === 1, C.ranks(S)[0].team === 1); }
  assert.equal(won.size, 2);
});
