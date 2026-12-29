// Crown, Tag Bomb and Infected: their own rules, and bots that play them on every map.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-rules.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, MAPS = CartMaps.ids();
const make = (mode, o = {}) => C.create({n: C.MODES[mode].carts, human: -1, mode, ...o}), count = (S, k) => S.ev.filter(e => e.k === k).length;
// the first cart rams the second one; the others stand far away
function ram(S, a, b) {
  S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 5, z: 19, vx: 0, vz: 0, prot: 0, immT: 0, spinT: 0}));
  Object.assign(a, {x: 5, z: -20, head: 0, vx: 0, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.6, head: 0});
  C.step(S, still(S));
}
const still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST]));

for (const map of MAPS) {
  test(`Crown on ${map}: bots fight for it, and the one who held it longest wins`, () => {
    let taken = 0, goal = 0; const seeds = n(6, 5); for (let seed = 1; seed <= seeds; seed++) {
      const S = make('crown', {seed, map}); while (!S.over && S.t < 300) C.step(S);
      assert.ok(S.over && S.t <= S.end + .1); const l = C.ranks(S); assert.equal(l[0].id, S.winner); assert.deepEqual(l.map(c => c.place), [1, 2, 3, 4, 5]);
      assert.ok(l.every(c => c.pts <= l[0].pts && c.lives === C.LIVES)); assert.ok(l[0].pts >= G.CROWN.win || S.t >= S.end); taken += count(S, 'crown'); goal += l[0].pts;
    }
    assert.ok(taken / seeds > 8, `taken ${taken} times`); assert.ok(goal / seeds > 30, `the best holds it for ${goal / seeds} s`);
  });
  test(`Tag Bomb on ${map}: only the bomb takes lives, and the match ends`, () => {
    let pass = 0, time = 0; const seeds = n(6, 5); for (let seed = 1; seed <= seeds; seed++) {
      const S = make('bomb', {seed, map}); while (!S.over && S.t < 400) C.step(S); assert.ok(S.over, `seed ${seed} never ended`);
      const gone = S.carts.reduce((n, c) => n + C.LIVES - c.lives, 0); assert.equal(gone, count(S, 'boom')); assert.equal(gone, S.ev.filter(e => e.k === 'kill' && e.cost).length);
      assert.deepEqual(S.carts.filter(c => c.lives > 0).map(c => c.id), [S.winner]); assert.deepEqual(S.carts.map(c => c.place).sort(), [1, 2, 3, 4, 5]); pass += count(S, 'pass'); time += S.t;
    }
    assert.ok(pass / seeds > 8, `passed ${pass} times`); assert.ok(time / seeds > 80 && time / seeds < 200, `takes ${time / seeds} s`);
  });
  test(`Infected on ${map}: wrecked carts join the hunt, and never come back clean`, () => {
    let sick = 0; const seeds = n(8, 5); for (let seed = 1; seed <= seeds; seed++) {
      const S = make('infect', {seed, map}); let hunters = 1; while (!S.over && S.t < 300) { C.step(S); const n = S.carts.filter(c => c.team).length; assert.ok(n >= hunters); hunters = n; }
      const left = G.clean(S), first = S.carts[S.game.first]; assert.ok(S.over && left.length >= 1 && S.carts.every(c => c.lives === C.LIVES)); sick += count(S, 'sick');
      for (const c of S.carts) assert.equal(c.place === 1, !c.team || c === first && left.length === 1); assert.ok(left.some(c => c.id === S.winner));
      for (const e of S.ev) if (e.k === 'spin') assert.notEqual(e.id, e.by);
    }
    assert.ok(sick / seeds > 1.5, `${sick} infected`);
  });
}

test('the crown falls when its owner is rammed or wrecked, and can be taken again', () => {
  const S = make('crown'), [a, b] = S.carts; S.game.own = b.id; ram(S, a, b);
  assert.equal(S.game.own, -1); assert.equal(count(S, 'drop'), 1); assert.ok(Math.hypot(S.game.x - 5, S.game.z + 17.6) < 2);
  for (let i = 0; i < 60; i++) C.step(S, still(S)); a.x = S.game.x; a.z = S.game.z; a.vx = a.vz = 0; C.step(S, still(S)); assert.equal(S.game.own, a.id);
  C.kill(S, a, -1, 'zone'); assert.equal(S.game.own, -1);
});
test('a crown where nobody can get it goes back to the middle', () => {
  for (const [map, x, z] of [['fair', 0, 12], ['arcade', 10, 10]]) { const S = make('crown', {map}); Object.assign(S.game, {x, z}); C.step(S, still(S)); assert.ok(Math.hypot(S.game.x, S.game.z) < 8, map); }
  const S = make('crown'); S.t = 175; Object.assign(S.game, {x: 20, z: 0}); C.step(S, still(S)); assert.ok(Math.hypot(S.game.x, S.game.z) < 8);
});
test('a ram passes the bomb, with a little time left, and a shield stops that', () => {
  const S = make('bomb'), [a, b] = S.carts; Object.assign(S.game, {own: a.id, t: .5}); ram(S, a, b); assert.equal(S.game.own, b.id); assert.equal(S.game.from, a.id); assert.ok(S.game.t > 2.5);
  const lives = b.lives; S.game.t = .001; C.step(S, still(S)); assert.equal(b.lives, lives - 1); assert.equal(S.game.own, -1); assert.equal(a.kills, 1); // whoever passed it gets the wreck
  const Q = make('bomb'); Object.assign(Q.game, {own: 0, t: 5}); Q.carts[1].shield = 1; ram(Q, Q.carts[0], Q.carts[1]); assert.equal(Q.game.own, 0); assert.equal(Q.carts[1].shield, 0);
});
test('without the bomb a wreck costs no life', () => { const S = make('bomb'); S.game.own = 0; C.kill(S, S.carts[1], 2, 'crash'); assert.equal(S.carts[1].lives, C.LIVES); C.kill(S, S.carts[0], 2, 'crash'); assert.equal(S.carts[0].lives, C.LIVES - 1); });
test('two clean carts only push each other, a hunter spins them', () => {
  for (const hunter of [false, true]) { const S = make('infect'), l = S.carts.filter(c => !c.team), a = hunter ? S.carts[S.game.first] : l[1]; ram(S, a, l[0]); assert.equal(S.ev.some(e => e.k === 'spin' && e.id === l[0].id), hunter); }
});

for (const mode of ['crown', 'bomb', 'infect']) test(`${C.MODES[mode].name}: same seed, same match, a copy plays on alone, and with fake lag a guest sees the same end`, () => {
  const a = make(mode, {seed: 9}), b = make(mode, {seed: 9}); for (let i = 0; i < 900; i++) { C.step(a); C.step(b); } assert.deepEqual(a.game, b.game); assert.deepEqual(a.carts, b.carts);
  const c = C.copy(a), then = JSON.stringify([a.game, a.carts]); for (let i = 0; i < 600; i++) C.step(c); assert.equal(JSON.stringify([a.game, a.carts]), then); for (let i = 0; i < 600; i++) C.step(a); assert.deepEqual(a.game, c.game); assert.deepEqual(a.carts, c.carts);
  const p = new N.Practice({n: C.MODES[mode].carts, seed: 4, skill: 1, mode}, 100, {rnd: () => .5}), sw = i => i < 0 ? i : N.swap(i, 1);
  for (let i = 0; !p.S.over && i < 24000; i++) { p.pull(); p.step(N.REST); p.S.ev.length = 0; }
  assert.ok(p.host.S.over); p.pull(); assert.equal(p.S.winner, sw(p.host.S.winner)); for (const k of ['own', 'from', 'first']) assert.equal(p.S.game[k], sw(p.host.S.game[k]));
  assert.deepEqual(C.ranks(p.S).map(c => sw(c.id)), C.ranks(p.host.S).map(c => c.id)); p.S.carts.forEach(c => assert.equal(c.team, p.host.S.carts[sw(c.id)].team));
});
