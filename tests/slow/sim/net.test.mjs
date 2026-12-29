import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet;
const dice = s => () => (s = s * 16807 % 2147483647) / 2147483647;

// a bot drives the lagging cart, and only sees what a person with that lag would see
function play(ms, seeds, map = 'fair') {
  const out = {hits: 0, came: 0, err: []}, late = 40 + ms / 8, rnd = dice(5);
  for (let seed = 1; seed <= seeds; seed++) {
    const p = new N.Practice({n: 5, seed, skill: 1, map}, ms, {rnd}), brain = C.create({n: 5, seed, map}); p.log = {err: [], hits: [], real: []};
    for (let i = 0; !p.S.over && i < 12000; i++) {
      const S = p.pull(); brain.t = S.t; brain.zone = S.zone; brain.items = S.items; S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
      p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
    }
    assert.ok(p.S.over, `seed ${seed} never ended for the guest`);
    assert.equal(p.S.winner, N.swap(p.host.S.winner, 1));
    out.hits += p.log.hits.length; out.came += p.log.hits.filter(h => p.log.real.some(r => r >= h - 3 && r - h < late)).length; out.err.push(...p.log.err);
  }
  out.err.sort((a, b) => a - b); return out;
}
for (const map of ['fair', 'ice', 'wash', 'arcade', 'pier']) test(`with 100 ms of lag, a ram that you see land nearly always counts, and carts hardly jump: ${map}`, () => {
  const seeds = n(10, 5), r = play(100, seeds, map); // enough matches for more than 40 rams when full
  assert.ok(r.hits > n(40, 20), `only ${r.hits} rams`);
  assert.ok(r.came / r.hits > .85, `${r.came} of ${r.hits} counted`);
  assert.ok(r.err[r.err.length * .95 | 0] < .4, 'carts jump too far');
});

test('guest pull does not share nested state with the last snapshot', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3, mode: 'gold'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  for (let i = 0; i < 40; i++) h.step({mx: 0, mz: 1, ram: false});
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop());
  const was = g.S, S = g.pull();
  assert.notEqual(S, was); assert.notEqual(S.carts, was.carts); assert.notEqual(S.carts[0], was.carts[0]);
  assert.notEqual(S.carts[0].ai, was.carts[0].ai); assert.notEqual(S.items, was.items); assert.notEqual(S.game, was.game);
  S.carts[0].x = 99; S.items[0].x = 88; S.game.own = 3; if (S.coins[0]) S.coins[0].x = 77;
  assert.notEqual(was.carts[0].x, 99); assert.notEqual(was.items[0].x, 88); assert.notEqual(was.game.own, 3);
});

test('a guest sees itself as cart 0, with the same truth as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  assert.equal(me, 1);
  for (let i = 0; i < 200; i++) h.step({mx: 0, mz: 1, ram: false});
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull();
  assert.ok(Math.abs(S.carts[0].x - h.S.carts[1].x) < 1e-4 && Math.abs(S.carts[1].z - h.S.carts[0].z) < 1e-4);
  assert.equal(S.carts[2].lives, h.S.carts[2].lives);
});

test('a map that does not exist becomes the fairground', () => { for (const map of ['nope', 'toString', '__proto__', null]) assert.equal(C.create({map}).map, 'fair'); });
test('Race never starts on an arena, even when that map is asked for', () => { for (const map of ['fair', 'ice', 'wash', 'arcade', 'pier', 'nope']) assert.equal(C.create({map, mode: 'race'}).map, 'toys'); });

test('host and guest need the same online version, now 12', () => { assert.equal(N.VERSION, 12); });

test('a guest with another online version is sent away', () => {
  const online = readFileSync(new URL('../../../cart-online.js', import.meta.url), 'utf8');
  assert.match(online, /if \(i\.v !== N\.VERSION\) \{ leave\(\); return page\(WHY\.version\); \}/);
});

test('broken or strange messages change nothing', () => {
  const h = new N.Host({n: 5, seed: 3}, () => {}); h.seat(1);
  for (const n of [0, 1, 7, 8, 30, 90]) { const b = new Uint8Array(n).fill(255); if (n > 2) { b[1] = 2; b[2] = 8; } h.input(1, b.buffer); h.input(9, b.buffer); }
  for (let i = 0; i < 100; i++) h.step(N.REST);
  for (const c of h.S.carts) assert.ok(Number.isFinite(c.x + c.z + c.head));
  const g = new N.Guest({n: 5}, 1, () => {}); g.state(new ArrayBuffer(3)); g.state(new Uint8Array(40).fill(1).buffer); assert.equal(g.news, null);
});

test('a guest that goes silent gets a bot at the wheel, and gives the cart back to a bot on leaving', () => {
  const h = new N.Host({n: 5, seed: 3}, () => {}), i = h.seat(1); h.S.carts[i].prot = 99; const {x, z} = h.S.carts[i];
  for (let k = 0; k < 50; k++) h.step(N.REST);
  assert.ok(Math.hypot(h.S.carts[i].x - x, h.S.carts[i].z - z) < .01);
  for (let k = 0; k < 90; k++) h.step(N.REST);
  assert.ok(Math.hypot(h.S.carts[i].x - x, h.S.carts[i].z - z) > .5);
  h.unseat(1); assert.equal(h.seats.size, 0);
});
