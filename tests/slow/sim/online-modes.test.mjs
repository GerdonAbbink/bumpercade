// Every mode online: 8 carts, a guest with lag, and players who come in halfway.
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
const C = globalThis.CartSim, N = globalThis.CartNet, R = globalThis.CartRules, MAPS = CartMaps.ids();
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647, last = l => l.filter(m => m instanceof ArrayBuffer).pop();

for (const mode of Object.keys(C.MODES)) test(`${mode} online with 8 carts and 100 ms of lag: ends the same for the guest, and carts hardly jump`, () => {
  const err = []; for (let seed = 1; seed <= n(3, 1); seed++) {
    const pool = CartMaps.ids(mode), o = {n: 8, seed, mode, map: pool[seed % pool.length]}, p = new N.Practice(o, 100, {rnd: dice(5)}), brain = C.create(o); p.log = {err: [], hits: [], real: []};
    assert.deepEqual(p.S.carts.map(c => c.team), p.host.S.carts.map((_, i) => p.host.S.carts[N.swap(i, 1)].team)); assert.equal(p.S.game.first, N.swap(p.host.S.game.first, 1)); // known before the first step
    for (let i = 0; !p.S.over && i < 24000; i++) {
      const S = p.pull(); Object.assign(brain, {t: S.t, zone: S.zone, items: S.items, game: S.game, coins: S.coins, flags: S.flags}); S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
      p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
    }
    assert.ok(p.S.over, `seed ${seed} never ended for the guest`); const H = p.host.S;
    assert.equal(p.S.winner, N.swap(H.winner, 1)); p.S.carts.forEach((c, i) => { const h = H.carts[N.swap(i, 1)]; assert.equal(c.place, h.place); assert.equal(c.kills, h.kills); assert.equal(c.team, h.team); });
    assert.deepEqual(C.ranks(p.S).map(c => N.swap(c.id, 1)).slice(0, 1), C.ranks(H).map(c => c.id).slice(0, 1)); err.push(...p.log.err);
  }
  err.sort((a, b) => a - b); assert.ok(err[err.length * .95 | 0] < .4, `${err[err.length * .95 | 0]}`);
});

test('a message with 8 carts fits in one packet, in every mode', () => {
  for (const mode of Object.keys(C.MODES)) for (const map of CartMaps.ids(mode)) { const S = C.create({n: 8, mode, map}); for (let i = 0; i < 20; i++) S.oil.push({x: 1, z: 1, end: 2}); assert.ok(N.packState(S, 1).byteLength < 1100, `${mode} ${N.packState(S, 1).byteLength}`); }
  for (const map of CartMaps.TRACKS) { const S = C.create({n: 8, mode: 'race', map}); for (let i = 0; i < 20; i++) S.oil.push({x: 1, z: 1, end: 2}); assert.ok(N.packState(S, 1).byteLength < 1100, `race ${map} ${N.packState(S, 1).byteLength}`); }
});

for (const map of CartMaps.TRACKS) test(`race online on ${map}: the guest finishes with the same winner`, () => {
  const o = {n: 8, seed: 2, mode: 'race', map}, p = new N.Practice(o, 100, {rnd: dice(5)}), brain = C.create(o); p.log = {err: [], hits: [], real: []};
  for (let i = 0; !p.S.over && i < 24000; i++) {
    const S = p.pull(); Object.assign(brain, {t: S.t, zone: S.zone, items: S.items, game: S.game, coins: S.coins, flags: S.flags}); S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
    p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
  }
  assert.ok(p.S.over, `${map} never ended for the guest`); assert.equal(p.S.winner, N.swap(p.host.S.winner, 1));
});

test('what goes over the line comes out the same, also below zero', () => {
  const o = {n: 8, seed: 4, mode: 'crown'}, S = C.create(o), T = C.create({...o, seed: 9}); for (let i = 0; i < 900; i++) C.step(S);
  N.readState(new DataView(N.packState(S, 1)), T, 0);
  S.carts.forEach((c, i) => { for (const k of ['x', 'vx', 'head', 'spinT', 'ramCd', 'prot', 'turn', 'mx', 'bx', 'bvz', 'y', 'vy', 'hold', 'pts']) assert.ok(Math.abs(c[k] - T.carts[i][k]) < .002, `${k}: ${c[k]} became ${T.carts[i][k]}`); });
});

test('8 people get 8 different carts, in Teams 4 on each side, and a ninth gets none', () => {
  const h = new N.Host({n: 8, seed: 2, mode: 'team'}, () => {}), l = [0]; for (let p = 1; p < 8; p++) l.push(h.seat(p));
  assert.deepEqual([...l].sort(), [0, 1, 2, 3, 4, 5, 6, 7]); assert.equal(h.seat(8), -1); assert.equal(h.S.carts.filter(c => c.team).length, 4);
  for (let n = 2; n <= 8; n++) { const t = l.slice(0, n).map(i => h.S.carts[i].team); assert.ok(Math.abs(t.filter(x => x).length * 2 - n) <= 1, `${n} people`); }
});

test('who comes in halfway does not start as the leader', () => {
  const at = (mode, f) => { const h = new N.Host({n: 8, seed: 2, mode}, () => {}); h.S.t = 20; f(h.S); return h.S.carts[h.seat(1)]; };
  assert.equal(at('ffa', S => S.carts.forEach((c, i) => c.kills = i === 5 ? 0 : 4)).id, 5);
  assert.equal(at('crown', S => S.carts.forEach((c, i) => c.pts = i === 6 ? 0 : 9)).id, 6);
  assert.equal(at('infect', S => S.carts.forEach((c, i) => c.team = i === 3 ? 1 : 0)).id, 3);
  assert.notEqual(at('bomb', S => S.game.own = 1).id, 1);
});

test('strange first news from a host changes nothing', () => {
  for (const bad of [null, 'x', [], [1, 2, 3], Array(5000).fill(1), Array(900).fill(255)]) { const g = new N.Guest({n: 8, mode: 'crown'}, 2, () => {}); g.first(bad); assert.equal(g.tick, -1); assert.ok(g.S.carts.every(c => Number.isFinite(c.x))); }
});

test('one life only counts in modes with lives', () => {
  assert.deepEqual(R.fits(['one', 'ice'], 'ffa'), ['ice']); assert.deepEqual(R.fits(['one', 'ice'], 'bomb'), ['ice', 'one']);
});

test('Tag Bomb with 8 carts has 2 lives each, so that it does not take forever', () => {
  const seeds = n(10, 5); let t = 0; for (let seed = 1; seed <= seeds; seed++) { const S = C.create({n: 8, seed, mode: 'bomb', map: MAPS[seed % 5]}); assert.ok(S.carts.every(c => c.lives === 2)); while (!S.over && S.t < 400) C.step(S); assert.ok(S.over); t += S.t; }
  assert.ok(t / seeds > 80 && t / seeds < 200, `${t / seeds} s`); assert.equal(C.create({n: 5, mode: 'bomb'}).carts[0].lives, 3); assert.equal(C.create({n: 8, mode: 'bomb', rules: ['one']}).carts[0].lives, 1);
});
