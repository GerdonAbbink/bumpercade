// Bumper Ball: hitting the ball, goals, own goals, kick-off, extra time, and the ball over the line.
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
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, {GOAL} = G, M = globalThis.CartMaps.MAPS.stadium;
const make = (o = {}) => C.create({n: 6, human: -1, mode: 'ball', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST])), run = (S, s) => { for (let i = 0; i < s * 60 && !S.over; i++) C.step(S, still(S)); }, has = (S, k) => S.ev.some(e => e.k === k);
// everybody out of the way, in the corners
function quiet(o) { const S = make(o); S.carts.forEach((c, i) => Object.assign(c, {x: -18 + i * 3, z: -19, vx: 0, vz: 0, prot: 0})); return {S, blue: S.carts.find(c => c.team === 0), pink: S.carts.find(c => c.team === 1)}; }
const shoot = (S, x, vx) => { S.ball = {x, z: 0, vx, vz: 0}; S.ev.length = 0; run(S, 1); };

test('both teams start the same, on their own half, with the ball in the middle', () => {
  for (const n of [6, 8]) for (const side of [0, 1]) {
    const S = make({n, side}), l = t => S.carts.filter(c => c.team === t).map(c => [c.x, c.z]); assert.deepEqual([S.ball.x, S.ball.z], [0, 0]);
    assert.deepEqual(l(0), l(1).map(p => p.map(v => 0 - v))); assert.ok(l(0).every(p => p[0] > GOAL.r + C.RAD)); assert.equal(new Set(S.carts.map(c => c.x + '|' + c.z)).size, n);
    assert.ok(S.carts.every(c => C.free(S, c.x, c.z)));
  }
});

test('a ram sends the ball away, harder than a push', () => {
  const go = ram => { const {S, blue} = quiet(); Object.assign(blue, {x: 5, z: 0, vx: -10, head: -Math.PI / 2}); if (ram) Object.assign(blue, {ramT: .45, vx: -20}); run(S, .5); assert.equal(S.game.own, blue.id); assert.ok(has(S, 'kick')); return -S.ball.vx; };
  const push = go(false), ram = go(true); assert.ok(push > 5 && ram > push * 1.5, `${push} ${ram}`);
});

test('the ball in the pink goal is a point for blue, then everybody goes back for a kick-off', () => {
  const {S, blue} = quiet(); S.game.own = S.game.from = blue.id; S.game.x = S.t; const was = blue.style; shoot(S, -28, -25);
  assert.equal(blue.pts, 1); assert.equal(blue.style, was + GOAL.pay); assert.equal(G.score(S, 0), 1); assert.equal(G.score(S, 1), 0); assert.ok(!S.over);
  run(S, GOAL.wait); assert.ok(has(S, 'kickoff')); assert.deepEqual([S.ball.x, S.ball.z, S.game.at, S.game.own], [0, 0, 0, -1]); assert.equal(S.ev.filter(e => e.k === 'goal').length, 1);
  for (const c of S.carts) assert.ok(c.team ? c.x < 0 : c.x > 0);
});

test('a kick-off after a goal takes the power-ups from everybody, clears the oil and fills every pad', () => {
  const {S, blue, pink} = quiet(), P = globalThis.CartPower; S.game.own = S.game.from = blue.id; shoot(S, -28, -25); assert.ok(S.game.at > 0);
  for (const c of S.carts) { for (const k of P.CLOCKS) c[k] = 99; c.shield = 1; c.goldN = 2; } for (const it of S.items) it.at = S.t + 99; S.oil = [{x: 0, z: 9, end: S.t + 99}]; pink.alive = false; pink.respT = 99;
  while (!has(S, 'kickoff')) C.step(S, still(S));
  for (const c of S.carts) assert.ok([...P.CLOCKS, 'shield', 'goldN'].every(k => !c[k]), `cart ${c.id}`);
  assert.equal(S.oil.length, 0); const pads = S.items.filter(it => !it.hub && !it.big); assert.ok(pads.length && pads.every(it => P.up(S, it)));
});

test('an own goal counts for the other team, but a shot that bounces off the keeper is a goal of who shot', () => {
  const {S, blue, pink} = quiet(); S.game.own = S.game.first = pink.id; shoot(S, -28, -25); const e = S.ev.find(e => e.k === 'goal'); assert.equal(e.by, pink.id); assert.equal(G.score(S, 0), 1); assert.equal(pink.pts, 0); assert.equal(S.carts[e.id].style, 0);
  const q = quiet(); Object.assign(q.S.game, {own: q.pink.id, first: q.pink.id, from: q.blue.id, x: 0}); shoot(q.S, -28, -25); const g = q.S.ev.find(e => e.k === 'goal'); assert.equal(g.by, -1); assert.equal(g.id, q.blue.id);
});

test('stopping a shot at your own goal pays', () => {
  const {S, blue, pink} = quiet(); Object.assign(blue, {x: 30, z: 0, head: -Math.PI / 2}); S.game.own = pink.id; shoot(S, 20, 15); assert.ok(has(S, 'save')); assert.equal(blue.style, GOAL.save); assert.equal(G.score(S, 1), 0);
});

test('the third goal wins, for the whole team', () => {
  const {S, blue} = quiet(); S.carts.filter(c => c.team === 0)[1].pts = GOAL.win - 1; S.game.own = S.game.from = blue.id; shoot(S, -28, -25); assert.ok(S.over); assert.ok(S.carts.every(c => c.place === (c.team ? 2 : 1)));
});

test('the same score at the end gives extra time: the next goal wins, or else the wrecks', () => {
  const {S, pink} = quiet(); S.t = S.end - .01; run(S, 1); assert.ok(!S.over && has(S, 'extra')); S.game.own = S.game.first = pink.id; shoot(S, 28, 25); assert.ok(S.over); assert.equal(pink.place, 1);
  const q = quiet(); q.pink.kills = 2; q.S.t = q.S.end + GOAL.extra - .1; run(q.S, 1); assert.ok(q.S.over); assert.equal(q.pink.place, 1);
  const w = quiet(); w.blue.pts = 1; w.S.t = w.S.end; run(w.S, .1); assert.ok(w.S.over); assert.equal(w.blue.place, 1);
});

test('the ball never leaves the field, however hard it is hit, and never lies still in a corner with bots around', () => {
  const inside = b => globalThis.CartMaps.near('stadium', b.x, b.z).d > GOAL.r - .6;
  for (let a = 0; a < 6.3; a += .37) { const {S} = quiet(); S.ball = {x: 0, z: 0, vx: Math.cos(a) * GOAL.most, vz: Math.sin(a) * GOAL.most}; for (let i = 0; i < 180; i++) { C.step(S, still(S)); assert.ok(inside(S.ball), `${a}`); } }
  const S = make({seed: 3}); let at = S.ball, t = 0; for (let i = 0; i < 60 * 60 && !S.over; i++) { C.step(S); assert.ok(inside(S.ball)); if (Math.hypot(S.ball.x - at.x, S.ball.z - at.z) > 2) { at = S.ball; t = S.t; } assert.ok(S.t - t < 9, `${at.x} ${at.z}`); }
});

test('changing team and coming in halfway work, also for who touched the ball last', () => {
  const S = make({human: 0}); assert.ok(C.pick(S, 0, 1)); assert.equal(S.carts[0].team, 1); S.game.own = S.game.from = 0; S.carts.forEach((c, i) => Object.assign(c, {x: -18 + i * 3, z: -19})); S.ball = {x: -28, z: 0, vx: -25, vz: 0}; S.ev.length = 0; run(S, 1); const e = S.ev.find(e => e.k === 'goal'); assert.equal(S.carts[e.id].team, 0);
  const h = new N.Host({n: 8, seed: 2, mode: 'ball'}, () => {}); assert.ok(h.seat(1) > 0);
});

test('same seed, same match; a copy plays on alone', () => {
  const a = make({seed: 5}), b = make({seed: 5}); for (let i = 0; i < 600; i++) { C.step(a); C.step(b); } assert.deepEqual(a.ball, b.ball);
  const c = C.copy(a), then = JSON.stringify([a.ball, a.game]); for (let i = 0; i < 300; i++) C.step(c); assert.equal(JSON.stringify([a.ball, a.game]), then); for (let i = 0; i < 300; i++) C.step(a); assert.deepEqual(a.ball, c.ball);
});

test('the ball goes over the line, a cut off message does not, and it fits in one packet', () => {
  const o = {n: 8, seed: 4, mode: 'ball', map: 'stadium'}, S = C.create(o), T = C.create({...o, seed: 9}); for (let i = 0; i < 400; i++) C.step(S);
  const b = N.packState(S, 1); assert.ok(b.byteLength < 1000); N.readState(new DataView(b), T, 3); for (const k of ['x', 'z', 'vx', 'vz']) assert.ok(Math.abs(S.ball[k] - T.ball[k]) < .003, k); assert.equal(T.game.own, S.game.own < 0 ? -1 : N.swap(S.game.own, 3));
  const g = new N.Guest(o, 1, () => {}); g.state(b.slice(0, b.byteLength - 2)); assert.equal(g.news, null); g.state(b); assert.ok(g.news);
});
