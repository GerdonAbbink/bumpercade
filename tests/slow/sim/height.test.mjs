// Ramps, jumps, falling and landing, for one cart, for two, for bots and online.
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
const C = globalThis.CartSim, H = globalThis.CartHeight, N = globalThis.CartNet, T = globalThis.CartStyle, M = globalThis.CartMaps, still = {mx: 0, mz: 0, ram: false}, east = {mx: 1, mz: 0, ram: false};
// cart 0 where you want it, the others stand far away
function alone(at = {}, map = 'pier') {
  const S = C.create({n: 5, seed: 1, map}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: 20, z: -4 + i * 3, vx: 0, vz: 0, prot: 0})); const c = Object.assign(S.carts[0], {x: -15, z: 7, head: Math.PI / 2, ...at});
  return {S, c, run(n, I = still, stop = () => false) { for (let i = 0; i < n && !stop(); i++) C.step(S, {0: I, 1: still, 2: still, 3: still, 4: still}); }};
}
// drives up the ramp of the pier at a steady speed. Gives the cart after the jump
function jump(v) { const {S, c, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: v}); run(90, still, () => !c.alive || !c.air && c.x > 2.25); return {S, c}; }

test('ram up the ramp and you fly over the gap; normal speed or only a speed boost falls in', () => {
  for (const v of [17, 20, 25]) { const {S, c} = jump(v); assert.ok(c.alive && c.x > 2.25, `speed ${v}`); assert.ok(S.ev.some(e => e.k === 'land')); }
  for (const v of [11, 14]) assert.ok(!jump(v).c.alive, `speed ${v}`);
});
test('a ram gives real air time, and more lift than driving up without one', () => {
  const air = v => { const {c, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: v}); let n = 0, top = 0; for (let i = 0; i < 60 && c.y > -2; i++) { run(1); if (c.air) { n++; top = Math.max(top, c.y); } } return {t: n / 60, top}; };
  const a = air(20), b = air(11); assert.ok(a.t > .6 && a.t < .9, `${a.t} s`); assert.ok(a.top > 1.6 && a.top > b.top + .8, `${a.top} high`);
});
test('the same with the buttons: full speed and a ram before the ramp gets you over, without the ram you fall', () => {
  for (const ram of [true, false]) { const {c, run} = alone(); run(400, east, () => c.x > -9); run(1, {...east, ram}); run(200, east, () => !c.alive || c.x > 5.6 && !c.air); assert.equal(c.alive, ram); if (ram) assert.equal(c.y, 0); }
});
test('a deep fall costs a life, and whoever rammed you gets the wreck, also when the fall takes long', () => {
  const {S, c, run} = alone({x: -3, z: 0, vx: 6, by: 2, byT: .4}); run(120, still, () => !c.alive); const k = S.ev.find(e => e.k === 'kill');
  assert.deepEqual([k.how, k.by, c.lives], ['fall', 2, 2]); assert.equal(S.carts[2].style, 200);
  const own = alone({x: -3, z: 0, vx: 6}); own.run(120, still, () => !own.c.alive); assert.equal(own.S.ev.find(e => e.k === 'kill').by, -1);
});
test('a low fall is only a landing, and the ramp brings you back up', () => {
  const {S, c, run} = alone({x: 17, z: 18, head: 0, vx: 0, vz: 9}); run(60); assert.ok(c.alive); assert.equal(c.lives, 3); assert.ok(c.y < -2 && !c.air); assert.ok(S.ev.some(e => e.k === 'land' && e.v > 5));
  run(300, {mx: 0, mz: -1, ram: false}); assert.ok(c.y < -2, 'the wall of the deck holds'); run(300, {mx: -1, mz: 0, ram: false}, () => c.x < 5); assert.equal(c.y, 0);
});
test('in the air you turn the nose, but keep your direction; a ram waits until you land', () => {
  const {S, c, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: 20}); run(9, still, () => c.air); assert.ok(c.air); const {vx, vz} = c; run(5, {mx: 0, mz: 1, ram: true}); assert.ok(c.air); assert.ok(Math.abs(c.vx - vx) < 1e-9 && Math.abs(c.vz - vz) < 1e-9); assert.ok(c.head < 1.3); assert.ok(!S.ev.some(e => e.k === 'ram'));
  run(60, still, () => !c.air); run(2); assert.equal(S.ev.filter(e => e.k === 'ram').length, 1);
});
test('the back and the sides of a ramp are walls', () => { const {c, run} = alone({x: 4, z: 13, head: Math.PI, vz: -10}); run(60); assert.ok(c.z > 9.5 && c.y === 0); });

test('Air mail: land on somebody and that cart is wrecked at once', () => {
  const {S, c, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: 20}), b = S.carts[1]; Object.assign(b, {x: 6.4, z: 7.2}); run(40, still, () => !b.alive); const e = S.ev.find(e => e.k === 'spin'); assert.ok(e && e.air && e.id === 1 && e.by === 0);
  const k = S.ev.find(e => e.k === 'kill'); assert.deepEqual([k.how, k.id, k.by, b.lives, c.kills], ['stomp', 1, 0, 2, 1]); assert.ok(k.tricks.includes('air')); assert.ok(c.alive && c.vx > 5, 'the jumper flies on');
});
test('landing does not wreck a cart with a shield or one that just came back, and a guest waits for the host', () => {
  for (const [at, guess, ev] of [[{shield: 1}, false, 'block'], [{prot: 9}, false, 'bump'], [{}, true, 'spin']]) {
    const {S, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: 20}), b = S.carts[1]; S.guess = guess; Object.assign(b, {x: 6.4, z: 7.2, ...at}); run(40, still, () => S.ev.some(e => e.k === ev)); assert.ok(S.ev.some(e => e.k === ev), ev); assert.ok(b.alive, ev); assert.ok(!S.ev.some(e => e.k === 'kill'));
  }
});
test('landing on the last other cart ends the match', () => {
  const {S, c, run} = alone({x: -2.9, y: H.ground('pier', -2.9, 7), vx: 20}); S.carts.slice(2).forEach(o => Object.assign(o, {alive: false, lives: 0})); Object.assign(S.carts[1], {x: 6.4, z: 7.2, lives: 1}); run(40, still, () => S.over); assert.ok(S.over); assert.equal(S.winner, c.id);
});
test('you fly over a cart that is far enough below, and do not touch it', () => { const {S, c, run} = alone({x: 6, z: 7, y: 3, vy: 2, air: true, vx: 18}), b = S.carts[1]; Object.assign(b, {x: 9, z: 7}); run(12); assert.equal(b.spinT, 0); assert.equal(b.x, 9); assert.ok(c.x > 9); });
test('landing on a teammate only bounces', () => { const S = C.create({n: 6, mode: 'team', map: 'pier'}); S.items = []; const [a, , b] = S.carts; Object.assign(a, {x: 6, z: 7, y: 1.9, air: true, vx: 10, vz: 0, vy: -2}); Object.assign(b, {x: 7, z: 7, vx: 0, vz: 0}); for (let i = 0; i < 20; i++) C.step(S, Object.fromEntries(S.carts.map(c => [c.id, still]))); assert.equal(b.spinT, 0); assert.ok(S.ev.some(e => e.k === 'bump')); });

test('the ring closes on one half of the pier, never on the gap, and every cart starts inside it', () => {
  const seen = new Set(); for (let seed = 1; seed < 20; seed++) { const S = C.create({seed, map: 'pier'}); seen.add(S.mid[0]); assert.ok(!H.deep('pier', ...S.mid)); for (const c of S.carts) assert.ok(Math.hypot(c.x - S.mid[0], c.z - S.mid[1]) < S.zone); } assert.equal(seen.size, 2);
  for (const m of M.ids()) if (m !== 'pier') assert.deepEqual(C.create({map: m}).mid, [0, 0]);
});
test('nobody starts or comes back on a ramp or in a pit', () => {
  for (const map of M.ids()) for (const [x, z] of M.MAPS[map].spawns) assert.equal(H.ground(map, x, z), 0, map);
  for (let seed = 1; seed <= n(6, 3); seed++) { const S = C.create({seed, map: 'pier', human: -1}); while (!S.over) { C.step(S); for (const e of S.ev) if (e.k === 'spawn') assert.equal(H.ground('pier', S.carts[e.id].x, S.carts[e.id].z), 0); S.ev.length = 0; } }
});
test('bots jump the gap on purpose, mostly make it, and seldom just drive in', () => {
  let made = 0, lost = 0, matches = n(12, 3); for (let seed = 1; seed <= matches; seed++) { const S = C.create({seed, map: 'pier', human: -1}), from = {}; while (!S.over && S.t < 300) { C.step(S); for (const e of S.ev) { const c = S.carts[e.id]; if (e.k === 'jump') from[e.id] = Math.abs(c.x) < 3 ? Math.sign(c.x) : 0; if (e.k === 'land' && from[e.id] && Math.sign(c.x) === -from[e.id]) made++; if (e.k === 'kill' && e.how === 'fall' && e.by < 0) lost++; } S.ev.length = 0; } }
  assert.ok(made / matches > 4, `${made} jumps`); assert.ok(lost < made / 4, `${lost} fell by themselves`);
});
test('the crown and the power-up over the gap can be had by jumping, not by driving beside it', () => {
  for (const [y, got] of [[.9, 0], [-4, -1]]) { const S = C.create({map: 'pier', mode: 'crown'}); S.t = 5; S.items = []; for (const c of S.carts) Object.assign(c, {x: 20, z: -5 + c.id * 3}); Object.assign(S.carts[0], {x: 0, z: 7, y, air: true}); C.step(S, Object.fromEntries(S.carts.map(c => [c.id, still]))); assert.equal(S.game.own, got); }
});
test('a guest knows how high every cart is, and which half the ring closes on', () => {
  for (const seed of [1, 2, 3, 4]) { const S = C.create({seed, map: 'pier'}), G = C.create({seed: 1, map: 'pier'}); Object.assign(S.carts[2], {y: 1.5, vy: -3, air: true, ramQ: true, jumpT: .3}); N.readState(new DataView(N.packState(S, 1)), G, 0); assert.deepEqual(G.mid, S.mid); const c = G.carts[2]; assert.ok(c.air && c.ramQ && c.y === 1.5 && c.vy === -3); assert.ok(!G.carts[1].air); }
});
test('a jump over the gap pays air time once; falling in pays nothing', () => {
  const {S, c} = jump(20), l = S.ev.filter(e => e.k === 'float'); assert.equal(l.length, 1); assert.ok(l[0].pts >= 15 && l[0].pts <= 30, `${l[0].pts}`); assert.equal(c.style, l[0].pts);
  const low = jump(11); assert.ok(!low.c.alive); assert.equal(low.c.style, 0);
});
test('two carts that bump in the air both get points, teammates do not', () => {
  for (const [mode, n, k, pts] of [['ffa', 5, 1, 25], ['team', 6, 2, 0]]) {
    const S = C.create({n, mode, map: 'pier'}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: 20, z: -8 + i * 3, prot: 0})); const a = S.carts[0], b = S.carts[k]; for (const [c, x, vx] of [[a, 5, 4], [b, 7.5, -4]]) Object.assign(c, {x, z: 7, y: 2, vy: 3, vx, vz: 0, head: 0, air: true, jumpT: .35});
    for (let i = 0; i < 12; i++) C.step(S, Object.fromEntries(S.carts.map(c => [c.id, still]))); assert.equal(S.ev.filter(e => e.k === 'airbump').length, pts ? 2 : 0, mode); assert.deepEqual([a.style, b.style], [pts, pts]);
  }
});
