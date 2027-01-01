// Prize tickets and one fun idea per existing map.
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

test('each existing map has its own idea, on by default; Race on Fairground never happens', () => {
  assert.equal(make({map: 'fair'}).fun.kind, 'tickets');
  assert.equal(make({map: 'ice'}).fun.kind, 'puck');
  assert.equal(make({map: 'wash'}).fun.kind, 'wash');
  assert.equal(make({map: 'arcade'}).fun.kind, 'combo');
  assert.equal(make({map: 'pier'}).fun.kind, 'gull');
  assert.equal(make({map: 'toys', mode: 'race'}).fun.kind, 'train');
  assert.equal(make({map: 'canyon', mode: 'race'}).fun.kind, 'jump');
  assert.equal(make({map: 'frost', mode: 'race'}).fun.kind, 'ball');
  assert.equal(C.create({map: 'fair', mode: 'race'}).map, 'toys');
  assert.equal(C.create({map: 'fair', mode: 'team'}).fun.kind, 'tickets');
});

test('booth sits near a red wall, inside Fairground', () => {
  const b = F.boothOf(), w = M.near('fair', b.x, b.z), r = M.red('fair', b.x, b.z);
  assert.ok(w.d > 2, 'booth inside the tent');
  assert.ok(r.d < 8, `booth ${r.d.toFixed(1)} from red`);
});

test('a wreck drops 3 tickets, a trick wreck 5; they lie 12 s; carry max 10', () => {
  const S = make({map: 'fair', mode: 'ffa'}), [a, b] = S.carts;
  C.kill(S, b, a.id, 'crash');
  assert.equal(S.fun.tickets.length, 3);
  const T = make({map: 'fair', mode: 'ffa'}); T.carts[1].hit = {by: 0, ram: 1, king: 1, air: 0, slip: 0, side: 0, chain: 0}; T.carts[1].shockT = 4;
  C.kill(T, T.carts[1], 0, 'crash');
  assert.ok(T.ev.some(e => e.k === 'kill' && e.tricks && e.tricks.includes('king')));
  assert.equal(T.fun.tickets.length, 5);
  S.t = 12.1; go(S, 2); assert.equal(S.fun.tickets.length, 0);
  const U = make({map: 'fair'}); U.carts[0].tix = 10; U.fun.tickets = [{x: U.carts[0].x, z: U.carts[0].z, at: 0, end: 99}];
  go(U, 2); assert.equal(U.carts[0].tix, 10); assert.equal(U.fun.tickets.length, 1);
});

test('rammed drops a third, wrecked drops half; pickup after half a second', () => {
  const S = make({map: 'fair', mode: 'ffa'}), [a, b] = S.carts;
  b.tix = 9; S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 4, z: 18, vx: 0, vz: 0}));
  Object.assign(a, {x: 5, z: -20, head: 0, vx: 0, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.6, head: 0, tix: 9});
  C.step(S, still(S));
  assert.equal(b.tix, 6); assert.equal(S.fun.tickets.length, 3); // ceil(9/3)=3
  const n = S.fun.tickets.length; C.kill(S, b, a.id, 'crash');
  assert.equal(b.tix, 3); assert.ok(S.fun.tickets.length >= n + 3); // half of 6, plus 3 from the wreck
  const q = S.fun.tickets[0]; Object.assign(a, {x: q.x, z: q.z, vx: 0, vz: 0, alive: true, spinT: 0, tix: 0});
  C.step(S, still(S)); assert.equal(a.tix, 0); // wait 0.5 s
  S.t = q.at + .01; go(S, 2); assert.ok(a.tix >= 1);
});

test('stay 1 s at the booth: 5 tickets become +300 style; leftover tickets stay until the end and are not banked as tickets', () => {
  const S = make({map: 'fair', mode: 'ffa'}), c = S.carts[0], B = S.fun.booth;
  Object.assign(c, {x: B.x, z: B.z, tix: 7, vx: 0, vz: 0, style: 0});
  go(S, 30); assert.equal(c.tix, 7); // under 1 s
  go(S, 40); assert.equal(c.tix, 2); assert.equal(c.style, 300);
  assert.ok(S.ev.some(e => e.k === 'trade' && e.pts === 300));
});

test('tickets work in Teams too', () => {
  const S = make({map: 'fair', mode: 'team', n: 6});
  assert.equal(S.fun.kind, 'tickets');
  C.kill(S, S.carts[1], 0, 'crash');
  assert.equal(S.fun.tickets.length, 3);
});

test('at most 20 tickets on the floor', () => {
  const S = make({map: 'fair', mode: 'ffa'});
  for (let i = 0; i < 8; i++) C.kill(S, S.carts[i % 5], (i + 1) % 5, 'crash');
  assert.ok(S.fun.tickets.length <= 20);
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

test('toy train: drive onto a wagon, ride, ram to hop off', () => {
  const S = make({map: 'toys', mode: 'race', n: 5}), c = S.carts[0];
  go(S, 2); const w = F.along(S.fun.path, S.fun.train.u);
  Object.assign(c, {x: w.x, z: w.z, vx: 0, vz: 0, hold: 0, prot: 0}); go(S, 3);
  assert.ok(c.ride >= 0); assert.ok(c.prot > 0);
  C.step(S, {...still(S), [c.id]: {mx: 0, mz: 0, ram: true}}); go(S, 2);
  assert.equal(c.ride, -1);
});

test('clean jump over a canyon gap pays 50; three clean in a lap pay 150 more', () => {
  const S = make({map: 'canyon', mode: 'race'}), c = S.carts[0]; c.style = 0;
  const pit = M.MAPS.canyon.pits[0];
  c.air = true; c.x = pit[0]; c.z = pit[1]; F.step(S, C.DT); assert.equal(c.gapAir, 0);
  c.air = false; F.step(S, C.DT); assert.equal(c.style, 50); assert.equal(c.gaps, 1);
  c.gaps = 7; c.funLap = 1; c.pts = M.MAPS.canyon.track.gates.length + 1; // lap 2
  F.step(S, C.DT); assert.ok(c.style >= 200); assert.ok(S.ev.some(e => e.k === 'lapclean'));
});

test('snowball rolls, grows, and a ram into another cart pays 100', () => {
  const S = make({map: 'frost', mode: 'race'}); S.fun.ball.wait = 0; go(S, 2);
  assert.ok(S.fun.ball.on); const r0 = S.fun.ball.r; go(S, 90); assert.ok(S.fun.ball.r >= r0);
  const [a, b] = S.carts, ball = S.fun.ball; a.style = 0;
  Object.assign(a, {x: ball.x, z: ball.z, ramT: .4, vx: 0, vz: 0}); F.step(S, C.DT);
  assert.equal(ball.by, a.id);
  Object.assign(b, {x: ball.x, z: ball.z, ramT: 0, spinT: 0, prot: 0}); F.step(S, C.DT);
  assert.equal(a.style, 100);
});

test('bots go for tickets and the booth; they hop off the train', () => {
  const S = make({map: 'fair', human: -1}); S.carts[1].tix = 5; S.carts[1].ai.tgt = 2;
  const g = F.goal(S, S.carts[1]); assert.equal(g, S.fun.booth);
  const T = make({map: 'toys', mode: 'race'}); T.carts[0].ride = 0; T.carts[0].rideT = 2.3;
  const I = F.bot(T, T.carts[0]); assert.ok(I && I.ram);
});

test('host snapshot carries tickets and the guest reads them, VERSION 22', () => {
  assert.equal(N.VERSION, 22);
  const sent = [], h = new N.Host({n: 5, seed: 3, map: 'fair', mode: 'ffa'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  h.S.carts[1].tix = 4; h.S.fun.tickets = [{x: 3, z: -4, at: 0, end: 99}];
  for (let i = 0; i < 4; i++) h.step(REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); const S = g.pull();
  assert.equal(S.fun.kind, 'tickets'); assert.equal(S.carts[0].tix, 4); assert.equal(S.fun.tickets.length, 1);
  assert.ok(Math.abs(S.fun.tickets[0].x - 3) < .05);
});

test('same seed still same match with fun on', () => {
  const play = () => { const S = C.create({n: 5, seed: 9, skill: 1, human: -1, map: 'fair'}); for (let i = 0; i < 400; i++) C.step(S); return S.carts.map(c => [c.x, c.z, c.tix, c.style]); };
  assert.deepEqual(play(), play());
});

test('no post stands on a gate where the toy train drives, or it knocks its rider past the gate and that gate never counts', () => {
  const M = globalThis.CartMaps.MAPS.toys; for (const g of M.track.gates) for (const p of M.posts) assert.ok(Math.hypot(p[0] - g.x, p[1] - g.z) > p[2] + 1.25, `${p}`);
});
