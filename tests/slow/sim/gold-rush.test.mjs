// Gold Rush: coins on the floor, coins that fall out of a cart, and bots that go for them on every map.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet, {GOLD} = globalThis.CartModes, MAPS = CartMaps.ids();
const make = (o = {}) => C.create({n: 5, human: -1, mode: 'gold', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST]));
const all = S => S.coins.length + S.carts.reduce((n, c) => n + c.pts, 0), sum = (S, k) => S.ev.filter(e => e.k === k).reduce((n, e) => n + e.n, 0);

for (const map of MAPS) test(`Gold Rush on ${map}: ends after 2 minutes, most coins wins, and coins change hands`, () => {
  let coin = 0, spill = 0, top = 0, low = 0; const N = n(8, 5);
  for (let seed = 1; seed <= N; seed++) {
    const S = make({seed, map, n: seed % 2 ? 5 : 8});
    while (!S.over && S.t < 300) { C.step(S); assert.ok(S.coins.length <= GOLD.most); for (const c of S.carts) assert.ok(Number.isInteger(c.pts) && c.pts >= 0); }
    assert.ok(S.over && Math.abs(S.t - 120) < .1); const l = C.ranks(S); assert.equal(l[0].id, S.winner); assert.ok(l.every((c, i) => !i || c.pts <= l[i - 1].pts)); assert.ok(l.every(c => c.lives === C.LIVES));
    coin += sum(S, 'coin'); spill += sum(S, 'spill'); top += l[0].pts; low += l[l.length - 1].pts;
  }
  const say = `picked up ${coin / N}, dropped ${spill / N}, best ${top / N}, last ${low / N}`; assert.ok(coin / N > 60 && spill / N > 25, say); assert.ok(top / N > 17 && top / N < 90, say);
});

test('coins lie where a cart can get them, also when the ring closes', () => {
  for (const map of MAPS) for (let seed = 1; seed <= n(4, 2); seed++) {
    const S = make({seed, map}); while (!S.over) { C.step(S); if (Math.round(S.t * 60) % 60) continue;
      for (const q of S.coins) { assert.ok(Math.hypot(q.x - S.mid[0], q.z - S.mid[1]) < S.zone + 2, `${map} outside the ring at ${S.t}`); assert.ok(CartMaps.near(map, q.x, q.z).d > 0 && !CartHeight.pitAt(map, q.x, q.z), `${map} ${q.x} ${q.z}`); } }
  }
});

test('a ram and a wreck shake coins loose, and none get lost', () => {
  const S = make(), [a, b] = S.carts; S.game.at = 99; S.coins = [];
  S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 5, z: 19, vx: 0, vz: 0, prot: 0})); b.pts = 20; const n = all(S);
  Object.assign(a, {x: 5, z: -20, head: 0, vx: 0, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.6, head: 0}); C.step(S, still(S));
  assert.equal(b.pts, 16); assert.equal(S.coins.length, 4); assert.equal(all(S), n); // a fifth of 20
  C.kill(S, b, a.id, 'crash'); assert.equal(b.pts, 8); assert.equal(all(S), n); assert.equal(b.lives, C.LIVES);
  const q = S.coins[0]; Object.assign(a, {x: q.x, z: q.z, vx: 0, vz: 0}); const had = a.pts; C.step(S, still(S)); assert.equal(a.pts, had); // not at once
  S.t += 1; C.step(S, still(S)); assert.ok(a.pts > had); assert.equal(all(S), n);
});

test('who has nothing drops nothing, and the floor never gets too full', () => {
  const S = make(); S.carts[1].pts = 0; const n = S.coins.length; C.kill(S, S.carts[1], 0, 'crash'); assert.equal(S.coins.length, n);
  for (const c of S.carts) { c.pts = 60; for (let i = 0; i < 5; i++) { c.alive = true; C.kill(S, c, -1, 'zone'); } } assert.equal(S.coins.length, GOLD.most); assert.ok(S.carts.every(c => c.pts > 0));
});

test('same seed, same match, and a copy plays on alone', () => {
  const a = make({seed: 9}), b = make({seed: 9}); for (let i = 0; i < 900; i++) { C.step(a); C.step(b); } assert.deepEqual(a.coins, b.coins); assert.deepEqual(a.carts, b.carts);
  const c = C.copy(a), then = JSON.stringify([a.coins, a.carts]); for (let i = 0; i < 600; i++) C.step(c); assert.equal(JSON.stringify([a.coins, a.carts]), then); for (let i = 0; i < 600; i++) C.step(a); assert.deepEqual(a.coins, c.coins); assert.deepEqual(a.carts, c.carts);
});

test('coins go over the line, a cut off message does not, and a full floor still fits in one packet', () => {
  const o = {n: 8, seed: 4, mode: 'gold'}; for (const map of MAPS) {
    const S = C.create({...o, map}), T = C.create({...o, map, seed: 9}); for (let i = 0; i < 1500; i++) C.step(S); N.readState(new DataView(N.packState(S, 1)), T, 0);
    assert.equal(T.coins.length, S.coins.length); S.coins.forEach((q, i) => assert.ok(Math.abs(q.x - T.coins[i].x) + Math.abs(q.z - T.coins[i].z) < 1e-6)); assert.equal(T.game.own, S.game.own);
    const b = N.packState(S, 1), g = new N.Guest({...o, map}, 1, () => {}); g.state(b.slice(0, b.byteLength - 1)); assert.equal(g.news, null); g.state(b); assert.ok(g.news);
    S.coins = Array.from({length: GOLD.most}, () => ({x: -40, z: 40, at: 0})); S.oil = Array.from({length: CartPower.OIL.most}, () => ({x: 1, z: 1, end: S.t + 2})); assert.ok(N.packState(S, 1).byteLength < 1200, `${N.packState(S, 1).byteLength}`);
  }
});
