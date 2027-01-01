// Paint: the trail, the splashes, the score, coming back, the style, and the painted floor online.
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
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, {PAINT} = G, P = G.plan('yard');
const make = (o = {}) => C.create({n: 6, human: -1, mode: 'paint', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST])), run = (S, s) => { for (let i = 0; i < s * 60 && !S.over; i++) C.step(S, still(S)); };
const square = (x, z) => P.at[Math.floor(z - P.z0) * P.w + Math.floor(x - P.x0)], color = (S, x, z) => S.paint[square(x, z)], count = S => [1, 2].map(k => S.paint.filter(v => v === k).length), right = S => assert.deepEqual([S.game.x, S.game.z], count(S));
// a blue and a pink cart in the middle, the others still at their start
function pair(o) { const S = make(o), blue = S.carts.find(c => c.team === 0), pink = S.carts.find(c => c.team === 1); Object.assign(blue, {x: 0, z: -4, head: 0, prot: 0}); Object.assign(pink, {x: 0, z: 2, prot: 0}); return {S, blue, pink}; }

test('only floor where a cart can drive is a square, and both halves are the same', () => {
  assert.ok(P.n > 3000); for (let i = 0; i < P.n; i++) assert.ok(square(-P.x[i], -P.z[i]) >= 0);
  assert.equal(square(15, 11), -1); assert.equal(square(0, 12), -1); assert.equal(square(35.5, 27.5), -1); assert.ok(square(0, 0) >= 0);
});

test('both teams start the same, on their own side, and every cart on a free spot', () => {
  for (const n of [6, 8]) for (const side of [0, 1]) { const S = make({n, side}), l = t => S.carts.filter(c => c.team === t).map(c => [c.x, c.z]); assert.deepEqual(l(0), l(1).map(p => p.map(v => 0 - v))); assert.ok(l(0).every(p => p[0] > 20)); assert.ok(S.carts.every(c => C.free(S, c.x, c.z))); assert.equal(S.zone, 99); }
});

test('a cart paints where it drives, and new paint goes over old paint', () => {
  const {S, blue, pink} = pair(); pink.x = 20; pink.z = 5; blue.vz = 12; run(S, .3); assert.ok(blue.z > -2); for (const z of [-4, -3, -2]) assert.equal(color(S, .5, z), 1); assert.equal(color(S, 4, -3), 0); right(S);
  const was = S.game.x; Object.assign(blue, {x: -20, z: -5, vz: 0}); Object.assign(pink, {x: 0, z: -3, vx: 0, vz: 0}); run(S, .05); assert.equal(color(S, .5, -3), 2); assert.ok(S.game.x < was + 8); right(S); assert.ok(pink.pts > 0);
});

test('a cart in the air does not paint', () => { const {S, blue} = pair(); Object.assign(blue, {x: 8, z: 20, air: true}); G.roll(S, C.DT); assert.equal(color(S, 8, 20), 0); });

test('a ram throws paint of who rammed around the other cart, a wreck even more', () => {
  const {S, blue, pink} = pair(); G.rammed(S, blue, pink); assert.equal(color(S, 2.5, 2), 1); assert.equal(color(S, 3.7, 2), 0); let e = S.ev.at(-1); assert.deepEqual([e.k, e.id, e.team, e.r], ['splat', blue.id, 0, PAINT.ram]);
  C.kill(S, pink, blue.id, 'crash'); assert.equal(color(S, 3.7, 2), 1); assert.equal(color(S, 5.5, 2), 0); right(S); e = S.ev.filter(e => e.k === 'splat').at(-1); assert.equal(e.r, PAINT.wreck);
});

test('a wreck without anybody else paints nothing', () => { const {S, pink} = pair(); C.kill(S, pink, -1, 'crash'); assert.ok(!S.ev.some(e => e.k === 'splat')); });

test('a wrecked cart comes back after 3 seconds, on its own side', () => {
  const {S, blue, pink} = pair(); C.kill(S, pink, blue.id, 'crash'); run(S, PAINT.back - .1); assert.ok(!pink.alive); run(S, .2); assert.ok(pink.alive); assert.ok(pink.x < -20); assert.equal(pink.lives, 3);
});

test('style for new squares, and never more than the most', () => {
  const {S, blue} = pair(), was = blue.style; G.dab(S, 0, 0, 3, 0, blue); const n = blue.pts; assert.ok(n > 20); assert.equal(blue.style - was, Math.floor(n / PAINT.every) * PAINT.pay); G.dab(S, 0, 0, 3, 0, blue); assert.equal(blue.pts, n);
  G.dab(S, 0, 0, 30, 0, blue); assert.equal(blue.style - was, PAINT.most);
});

test('the team with most paint at the end wins, however much each cart painted; the same paint is for the wrecks', () => {
  const {S, blue, pink} = pair(); G.dab(S, 0, 0, 9, 1, pink); G.dab(S, 0, 0, 9, 0, blue); G.dab(S, 20, 0, 5, 1, pink); assert.ok(pink.pts > blue.pts); S.t = S.end; run(S, .1); assert.ok(S.over); assert.ok(S.carts.every(c => c.place === (c.team ? 2 : 1)));
  const q = pair(); q.pink.kills = 1; q.S.t = q.S.end; run(q.S, .1); assert.equal(q.pink.place, 1);
});

test('bots paint most of the floor, take turns in the lead, and the count is right', () => {
  const S = make({n: 8, seed: 5}); while (!S.over) C.step(S); right(S); assert.ok(G.share(S, 0) + G.share(S, 1) > .75); assert.ok(S.carts.every(c => c.pts > 800)); assert.ok(S.carts.reduce((n, c) => n + c.bumps, 0) > 30); // they also hunt
});

test('online the whole floor comes by within about a second, and the message still fits in one packet', () => {
  const o = {n: 8, seed: 4, mode: 'paint', map: 'yard'}, S = C.create(o); for (let i = 0; i < 900; i++) C.step(S);
  const late = new N.Guest(o, 3, () => {}), b = N.packState(S, 2); assert.ok(b.byteLength < 1100); late.state(b.slice(0, b.byteLength - 2)); assert.equal(late.news, null);
  for (let t = 2; t < 62; t += 2) { late.state(N.packState(S, t)); late.pull(); } assert.deepEqual(late.S.paint, S.paint); assert.equal(G.score(late.S, 0), S.game.x);
});

test('a guest paints at once, and older news does not wash that away; a splash of the host lands too', () => {
  const o = {n: 8, seed: 4, mode: 'paint', map: 'yard'}, S = C.create(o), g = new N.Guest(o, 1, () => {}), me = g.S.carts[0]; for (let i = 0; i < 20; i++) g.step(N.REST); const k = square(me.x, me.z); assert.equal(g.S.paint[k], me.team + 1);
  for (let t = 2; t < 62; t += 2) { g.state(N.packState(S, t)); g.pull(); } assert.equal(g.S.paint[k], me.team + 1);
  g.events({at: 62, ev: [{k: 'splat', id: 2, team: 1, x: 0, z: 0, r: 3}]}); g.state(N.packState(S, 62)); g.pull(); assert.equal(color(g.S, 0, 0), 2); assert.ok(g.S.ev.some(e => e.k === 'splat'));
});
