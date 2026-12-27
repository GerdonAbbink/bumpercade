// The race: gates in order, laps, coming back after a wreck, and bots that get around on every map.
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
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, MAPS = Object.keys(CartMaps.MAPS);
const make = (o = {}) => C.create({n: 5, human: -1, mode: 'race', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST]));
// puts a cart on the line of a gate, beside the middle if a post stands there
const jump = (S, c, g) => { const [x, z] = [.5, .25, .75].map(t => [g.ax + (g.bx - g.ax) * t, g.az + (g.bz - g.az) * t]).sort((a, b) => C.free(S, ...b) - C.free(S, ...a))[0]; Object.assign(c, {x, z, vx: 0, vz: 0, spinT: 0}); C.step(S, still(S)); };

for (const map of MAPS) test(`Race on ${map}: somebody finishes in about a minute, and the race goes on until all are in, or 30 seconds are over`, () => {
  let t = 0, all = 0, home = 0; const M = 10;
  for (let seed = 1; seed <= M; seed++) {
    const S = make({seed, map, skill: seed % 3, n: seed % 2 ? 5 : 8}); let first = 0; while (!S.over) { C.step(S); assert.equal(S.zone, S.wide); if (!first && S.game.at) first = S.t; }
    const l = C.ranks(S); assert.ok(first && first < S.end, `seed ${seed} took too long`); assert.ok(S.t <= first + C.MODES.race.late + .1); assert.ok(G.done(S, l[0])); assert.equal(l[0].id, S.winner); assert.deepEqual(l.map(c => c.place), l.map((_, i) => i + 1)); assert.ok(l.every((c, i) => c.lives === C.LIVES && (!i || !G.done(S, c) || c.sickAt >= l[i - 1].sickAt))); for (const c of S.carts) if (!G.done(S, c)) assert.ok(!c.alive);
    t += first; all += S.carts.length; home += S.carts.filter(c => G.done(S, c)).length;
  }
  assert.ok(t / M > 40 && t / M < 95, `${t / M} s`); assert.ok(home / all > .8, `${home} of ${all} finished`);
});

test('everybody starts behind the line, on free floor, and not on top of each other', () => {
  for (const map of MAPS) for (const n of [5, 8]) {
    const S = make({map, n, seed: n}), g = G.gate(S, 0);
    for (const c of S.carts) { assert.ok(C.free(S, c.x, c.z), `${map} ${c.x} ${c.z}`); assert.ok((c.x - g.x) * g.dx + (c.z - g.z) * g.dz < -G.RACE.reach); assert.equal(c.pts, 0); for (const o of S.carts) assert.ok(o === c || Math.hypot(o.x - c.x, o.z - c.z) > C.RAD * 2); }
  }
});

test('gates only count in order, the last one starts 30 seconds, and who is not in by then is wrecked and not finished', () => {
  for (const map of MAPS) {
    const S = make({map}), c = S.carts[0], total = G.goalPts(S); S.carts.slice(1).forEach(o => { o.alive = false; o.respT = 1e9; });
    jump(S, c, G.gate(S, 3)); assert.equal(c.pts, 0); for (let i = 0; i < total; i++) { assert.ok(!S.over); jump(S, c, G.gate(S, i)); assert.equal(c.pts, i + 1); if (i === 2) { jump(S, c, G.gate(S, 1)); assert.equal(c.pts, 3); } }
    assert.ok(!S.over); assert.ok(G.done(S, c)); const b = S.carts[1]; b.alive = true; for (let i = 0; i < 29 * 60; i++) C.step(S, still(S)); assert.ok(!S.over); for (let i = 0; i < 70; i++) C.step(S, still(S));
    assert.ok(S.over); assert.ok(!b.alive); assert.ok(!G.done(S, b)); assert.ok(S.ev.some(e => e.k === 'kill' && e.id === 1 && e.how === 'late')); assert.equal(S.winner, 0); assert.equal(c.place, 1); assert.equal(G.lap(S, c), CartMaps.MAPS[map].track.laps); assert.equal(S.ev.filter(e => e.k === 'gate' && !e.id && e.lap).length, CartMaps.MAPS[map].track.laps);
  }
});

test('a wrecked cart comes back at its last gate and looks the right way', () => {
  for (const map of MAPS) for (let n = 0; n < CartMaps.MAPS[map].track.gates.length; n++) {
    const S = make({map}), c = S.carts[0]; c.pts = n + 1; C.kill(S, c, -1, 'crash'); while (!c.alive) C.step(S, still(S));
    const g = G.gate(S, n), t = ((c.x - g.ax) * (g.bx - g.ax) + (c.z - g.az) * (g.bz - g.az)) / g.len ** 2; assert.ok(t > 0 && t < 1 && Math.hypot(c.x - g.ax - (g.bx - g.ax) * t, c.z - g.az - (g.bz - g.az) * t) < .5, `${map} gate ${n}`);
    assert.ok(Math.cos(c.head - Math.atan2(g.dx, g.dz)) > .99); assert.equal(c.pts, n + 1); assert.equal(c.lives, C.LIVES);
  }
});

test('who is behind drives a little faster, never much', () => {
  const S = make(), [a, b] = S.carts; a.pts = 3; assert.equal(G.speed(S, a), 1); assert.ok(G.speed(S, b) > 1); a.pts = 40; assert.equal(G.speed(S, b), 1 + G.RACE.slow[1]);
});

test('other modes still start and come back where they did', () => { const S = C.create({mode: 'ffa'}); assert.deepEqual([S.carts[0].x, S.carts[0].z], CartMaps.MAPS.fair.spawns[0]); assert.equal(G.back(S, S.carts[0]), null); });

test('the rare power-up lies on the road, also for a guest', () => {
  for (const map of MAPS) { const S = make({map}), it = S.items.find(i => i.k === 'ball'), g = new N.Guest({n: 5, mode: 'race', map}, 1, () => {}); assert.ok(C.free(S, it.x, it.z), map); assert.deepEqual([g.S.items.find(i => i.k === 'ball')].map(i => [i.x, i.z])[0], [it.x, it.z]); }
});
