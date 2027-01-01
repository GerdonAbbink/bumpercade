// One fun idea per arena, except Fairground.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-fun.js';
import '../cart-sim.js';
import '../cart-net.js';

const C = globalThis.CartSim, N = globalThis.CartNet, F = globalThis.CartFun, M = globalThis.CartMaps;
const REST = N.REST, still = S => Object.fromEntries(S.carts.map(c => [c.id, REST]));
const make = (o = {}) => { const S = C.create({n: 5, seed: 1, human: -1, ...o}); S.items = []; S.carts.forEach(c => { c.prot = 0; c.hold = 0; }); return S; };
const go = (S, n, I) => { for (let i = 0; i < n; i++) C.step(S, I || still(S)); };

test('each arena but Fairground has its own idea, on by default; a race has none', () => {
  assert.equal(make({map: 'fair'}).fun, null);
  assert.equal(make({map: 'ice'}).fun.kind, 'puck');
  assert.equal(make({map: 'wash'}).fun.kind, 'wash');
  assert.equal(make({map: 'arcade'}).fun.kind, 'combo');
  assert.equal(make({map: 'pier'}).fun.kind, 'gull');
  for (const map of M.TRACKS) assert.equal(make({map, mode: 'race'}).fun, null);
  assert.equal(C.create({map: 'fair', mode: 'race'}).map, 'toys');
  assert.equal(C.create({map: 'fair', mode: 'team'}).fun, null);
});

test('full wash: all four bays in one life pays 200, once', () => {
  const S = make({map: 'wash', mode: 'ffa'}), c = S.carts[0], Z = M.MAPS.wash.zones;
  c.style = 0;
  for (const z of Z) { c.x = z.rect[0]; c.z = z.rect[1]; go(S, 2); }
  assert.equal(c.washed, 1); assert.equal(c.style, 200);
  c.x = Z[0].rect[0]; c.z = Z[0].rect[1]; go(S, 2); assert.equal(c.style, 200);
});

test('pixel combo: next block within 4 s pays more, cap 150; a late break starts again', () => {
  const S = make({map: 'arcade', mode: 'ffa'}), c = S.carts[0]; c.style = 0;
  F.broke(S, c); assert.equal(c.combo, 1); assert.equal(c.style, 25);
  S.t = 2; F.broke(S, c); assert.equal(c.combo, 2); assert.equal(c.style, 75);
  S.t = 3; F.broke(S, c); S.t = 4; F.broke(S, c); S.t = 5; F.broke(S, c); S.t = 6; F.broke(S, c);
  assert.equal(c.combo, 6); assert.equal(c.style, 25 + 50 + 75 + 100 + 125 + 150);
  S.t = 11; F.broke(S, c); assert.equal(c.combo, 1);
});

test('gull drops a fish on a dock; take it for 100', () => {
  const S = make({map: 'pier', mode: 'ffa'}); S.t = 6; go(S, 2);
  assert.ok(S.fun.fish.on); const c = S.carts[0]; c.style = 0;
  Object.assign(c, {x: S.fun.fish.x, z: S.fun.fish.z, vx: 0, vz: 0}); go(S, 2);
  assert.equal(c.style, 100); assert.equal(S.fun.fish.on, 0);
});

test('puck starts near the middle; a hit sends it sliding', () => {
  const S = make({map: 'ice', mode: 'ffa'}), p = S.fun.puck, c = S.carts[0];
  Object.assign(c, {x: p.x, z: p.z - 2, vx: 0, vz: 12, head: 0}); go(S, 8);
  assert.ok(Math.hypot(S.fun.puck.vx, S.fun.puck.vz) > 2);
});

test('a guest on Fairground gets no idea, on the rink the puck', () => {
  for (const [map, kind] of [['fair', undefined], ['ice', 'puck']]) {
    const sent = [], h = new N.Host({n: 5, seed: 3, map, mode: 'ffa'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
    for (let i = 0; i < 4; i++) h.step(REST);
    g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); assert.equal(g.pull().fun?.kind, kind);
  }
});

test('same seed still same match with fun on', () => {
  const play = () => { const S = C.create({n: 5, seed: 9, skill: 1, human: -1, map: 'ice'}); for (let i = 0; i < 400; i++) C.step(S); return S.carts.map(c => [c.x, c.z, c.style]); };
  assert.deepEqual(play(), play());
});

