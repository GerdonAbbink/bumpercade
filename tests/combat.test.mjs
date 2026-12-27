// Perfect ram, clash ring, chain bump, and center bumps.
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
const C = globalThis.CartSim, P = globalThis.CartPower, T = globalThis.CartStyle, N = globalThis.CartNet;
const REST = {mx: 0, mz: 0, ram: false}, RAM = {...REST, ram: true};
const still = n => Object.fromEntries(Array.from({length: n}, (_, i) => [i, REST]));

function arena(o = {}) {
  const S = C.create({n: 5, seed: 1, ...o}); S.items = S.items.filter(it => it.hub); // keep the hidden hub drop, clear the rest
  S.carts.forEach((c, i) => Object.assign(c, {x: -22 + i * 3, z: -23, prot: 0, vx: 0, vz: 0, head: 0, hold: 0, ramCd: (1 - C.RAMS) * S.tune.ramCd, beatT: 0, ramUp: 1, hubT: 0}));
  return S;
}
const go = (S, n, I = {}) => { for (let i = 0; i < n; i++) C.step(S, {...still(S.carts.length), ...I}); };

test('a charge that fills opens a short beat, and Ram on that beat is 20% stronger', () => {
  const S = arena({n: 2}), c = S.carts[0];
  Object.assign(c, {x: 5, z: -20, ramCd: .01, ramT: 0});
  C.step(S, {0: REST, 1: REST});
  assert.ok(c.beatT > 0, 'beat window after the charge fills');
  assert.ok(S.ev.some(e => e.k === 'beat' && e.id === 0));
  const before = Math.hypot(c.vx, c.vz);
  C.step(S, {0: RAM, 1: REST});
  assert.ok(S.ev.some(e => e.k === 'ram' && e.id === 0 && e.perfect));
  assert.ok(c.ramUp === C.PERFECT);
  const fast = Math.hypot(c.vx, c.vz) - before;
  const Tm = arena({n: 2}), d = Tm.carts[0];
  Object.assign(d, {x: 5, z: -20, ramCd: 0, beatT: 0, ramT: 0});
  C.step(Tm, {0: RAM, 1: REST});
  assert.ok(!Tm.ev.some(e => e.k === 'ram' && e.perfect));
  const slow = Math.hypot(d.vx, d.vz);
  assert.ok(fast > slow * 1.15, `perfect ${fast.toFixed(2)} vs ${slow.toFixed(2)}`);
});

test('the perfect window works for the second and third charges too', () => {
  const S = arena({n: 2}), c = S.carts[0];
  Object.assign(c, {x: 5, z: -20, ramCd: -S.tune.ramCd + .01});
  C.step(S, {0: REST, 1: REST}); assert.ok(c.beatT > 0);
  Object.assign(c, {ramCd: -2 * S.tune.ramCd + .01, beatT: 0});
  C.step(S, {0: REST, 1: REST}); assert.ok(c.beatT > 0);
});

test('a late Ram after the beat is a normal ram, and the 3-charge wait still holds', () => {
  const S = arena({n: 2}), c = S.carts[0];
  Object.assign(c, {x: 5, z: -20, ramCd: .01});
  C.step(S, {0: REST, 1: REST}); go(S, 12); assert.equal(c.beatT, 0);
  C.step(S, {0: RAM, 1: REST}); assert.ok(S.ev.some(e => e.k === 'ram' && !e.perfect)); assert.equal(c.ramUp, 1);
  assert.ok(C.rams(S, c) < 3);
});

test('a clash throws a ring that knocks a nearby cart', () => {
  const S = arena({n: 3}), [a, b, o] = S.carts;
  Object.assign(a, {x: 5, z: -20, head: 0, vz: 16, ramT: .4});
  Object.assign(b, {x: 5, z: -17.4, head: Math.PI, vz: -16, ramT: .4});
  Object.assign(o, {x: 8.2, z: -18.7, vx: 0, vz: 0});
  C.step(S, still(3));
  assert.ok(S.ev.some(e => e.k === 'clash'), 'head-on clash');
  assert.ok(Math.hypot(o.vx, o.vz) > 2, `nearby cart speed ${Math.hypot(o.vx, o.vz)}`);
});

test('a spinning cart bumps the next cart into a spin, and the first rammer gets the style', () => {
  const S = arena({n: 3}), [a, b, c] = S.carts;
  Object.assign(a, {x: 5, z: -20, vz: 18, ramT: .4, ramNo: 1});
  Object.assign(b, {x: 5, z: -17.4});
  Object.assign(c, {x: 5, z: -14.6, prot: 0});
  C.step(S, still(3));
  assert.ok(b.spinT > 0, 'first cart spins');
  const style0 = a.style;
  for (let i = 0; i < 20 && c.spinT <= 0; i++) C.step(S, still(3));
  assert.ok(c.spinT > 0, 'second cart spins from the chain');
  assert.equal(c.by, 0);
  assert.ok(a.style > style0, 'starter gets style');
  assert.ok(S.ev.some(e => e.k === 'spin' && e.id === 2 && e.by === 0 && e.chain));
  assert.ok(c.hit && c.hit.chain); S.t = 20; const r = T.wreck(S, a, c, 'crash'); assert.ok(r.tricks.includes('chain'));
});

test('20 hub bumps pop a random power-up anyone can take, then the count resets', () => {
  for (const map of ['fair', 'ice', 'wash', 'arcade']) {
    const S = C.create({n: 2, seed: 2, map}), H = CartMaps.MAPS[map].hub, c = S.carts[0];
    S.carts.forEach((q, i) => Object.assign(q, {x: -20 + i * 4, z: -22, prot: 0, vx: 0, vz: 0, hold: 0, hubT: 0}));
    assert.ok(H, map); assert.equal(S.hub.n, 0);
    const hit = () => {
      c.hubT = 0;
      if (H.posts) { const p = CartMaps.MAPS[map].posts[H.posts[0]]; Object.assign(c, {x: p[0], z: p[1] + p[2] + C.RAD - .05, vx: 0, vz: -12, head: Math.PI}); }
      else Object.assign(c, {x: 0, z: 2 + C.RAD - .05, vx: 0, vz: -12, head: Math.PI});
      C.step(S, {0: REST, 1: REST});
    };
    for (let i = 0; i < 19; i++) hit();
    assert.equal(S.hub.n, 19, `${map} count`);
    hit();
    const drop = S.items.find(it => it.hub);
    assert.ok(drop && P.up(S, drop), `${map} drop is there`);
    assert.ok(!P.KINDS[drop.k].rare);
    assert.equal(S.hub.n, 0);
    assert.ok(S.ev.some(e => e.k === 'pop'));
    Object.assign(S.carts[1], {x: drop.x, z: drop.z, vx: 0, vz: 0, spinT: 0, prot: 0});
    C.step(S, {0: REST, 1: REST});
    assert.ok(S.ev.some(e => e.k === 'take' && e.id === 1), `${map} other cart takes it`);
    assert.ok(!P.up(S, drop));
  }
});

test('maps without a hub never pop a center drop', () => {
  for (const map of ['pier', 'toys']) {
    const S = C.create({n: 2, map, mode: map === 'toys' ? 'race' : 'last'});
    assert.equal(S.hub, null); assert.ok(!S.items.some(it => it.hub));
  }
});

test('online: guest sees the same beat, hub count, and drop as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3, map: 'fair'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  h.S.carts[me].ramCd = .01; h.S.hub.n = 7;
  const drop = h.S.items.find(it => it.hub); drop.k = 'shield'; drop.at = 0;
  h.step(REST); h.step(REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull();
  assert.ok(S.carts[0].beatT >= 0); assert.equal(S.hub.n, h.S.hub.n);
  const gd = S.items.find(it => it.hub); assert.equal(gd.k, 'shield'); assert.ok(P.up(S, gd));
  assert.ok(N.packState(h.S, 1).byteLength < 1100);
});
