// Picking a team: blue is team 0 and pink is team 1 on every screen, and everybody gets the side they want while it has room.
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
  const won = new Set(); for (let seed = 1; seed <= n(12, 6) && won.size < 2; seed++) { const S = C.create({n: 6, seed, mode: 'team', side: 1, human: -1}); while (!S.over) C.step(S); won.add(S.carts[0].place); assert.equal(S.carts[0].place === 1, C.ranks(S)[0].team === 1); }
  assert.equal(won.size, 2);
});

test('during a match you trade places with a bot of the other team, and the score stays with the old side', () => {
  for (const mode of KINDS) {
    const S = C.create({n: 6, mode, seed: 2, side: 0}), a = S.carts[0], b = S.carts.find(c => c.team === 1); a.kills = 4; a.pts = 2; b.kills = 1; b.pts = 0;
    assert.equal(C.toSide(S, 0, 0), false); assert.equal(C.toSide(S, 0, 7), false); assert.ok(C.toSide(S, 0, 1));
    assert.equal(a.team, 1); assert.equal(b.team, 0); assert.equal(a.kills, 1); assert.equal(b.kills, 4); assert.equal(a.pts, 0); assert.equal(b.pts, 2);
    assert.equal(S.carts.filter(c => c.team).length, 3); assert.ok(S.ev.some(e => e.k === 'side' && e.id === 0) && S.ev.some(e => e.k === 'side' && e.id === b.id));
    assert.equal(C.toSide(S, 0, 1), false); S.over = true; assert.equal(C.toSide(S, 0, 0), false);
  }
  assert.equal(C.toSide(C.create({mode: 'ffa'}), 0, 1), false);
  const T = C.create({n: 6, mode: 'team'}); assert.equal(C.toSide(T, 0, 1, [0, 1, 3, 5]), false); // every cart of that team is a person
});

test('Capture the Flag: changing team drops the flag you carry', () => {
  const S = C.create({n: 6, mode: 'flag', seed: 2, human: -1}), blue = S.carts.find(c => c.team === 0); Object.assign(blue, {x: S.flags[1].x, z: S.flags[1].z, vx: 0, vz: 0, prot: 0});
  for (let i = 0; i < 5; i++) C.step(S); assert.equal(S.flags[1].own, blue.id); assert.ok(C.toSide(S, blue.id, 1));
  assert.equal(S.flags[1].own, -1); assert.ok(S.flags[1].out); assert.equal(blue.team, 1);
});

test('online a player can change team in the match, and a guest sees the new sides', () => {
  const sent = [], h = new N.Host({n: 8, seed: 3, mode: 'team'}, (p, m) => sent.push(m)), me = h.seat(1, 0), other = h.seat(2, 1);
  assert.equal(h.S.carts[me].team, 0); h.toSide(me, 1); assert.equal(h.S.carts[me].team, 1); assert.equal(h.S.carts.filter(c => c.team).length, 4);
  const g = new N.Guest(h.opts, me, () => {}); g.first(h.now()); assert.equal(g.S.carts[0].team, 1); g.S.carts.forEach((c, k) => assert.equal(c.team, h.S.carts[N.swap(k, me)].team));
  const was = h.S.carts[other].team; h.toSide(other, was); assert.equal(h.S.carts[other].team, was);
});
