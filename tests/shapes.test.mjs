// The outline of each map: closed, fair for everyone, inside the ring, and nobody gets through it.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-rules.js';
import '../cart-sim.js';
import '../cart-net.js';
const M = globalThis.CartMaps, C = globalThis.CartSim, P = globalThis.CartPower, N = globalThis.CartNet, MAPS = M.ids();
// a spot and a way per number, the same on every run
const ways = n => Array.from({length: n}, (_, i) => { const a = i * 2.39996; return [Math.sin(a), Math.cos(a)]; });

test('every map fits in the ring before it closes, and is the same from both sides', () => {
  for (const id of MAPS) for (const [x, z] of M.MAPS[id].edge) {
    assert.ok(Math.hypot(x, z) <= 38, `${id} ${x},${z}`);
    assert.ok(M.MAPS[id].edge.some(p => Math.hypot(p[0] + x, p[1] + z) < .01), `${id} ${x},${z} has no mirror`);
  }
  for (const id of MAPS) for (const s of M.MAPS[id].sides) { const x = s.x + s.ux * s.len / 2, z = s.z + s.uz * s.len / 2; assert.ok(M.near(id, x + s.nx * .5, z + s.nz * .5).d > 0, `${id}: inward is wrong`); assert.ok(M.near(id, x - s.nx * .5, z - s.nz * .5).d < 0); }
});

test('no two maps have the same outline, and none is a plain square', () => {
  const kinds = MAPS.map(id => { const m = M.MAPS[id]; return [16, 22, 28].map(r => ways(40).filter(([x, z]) => M.near(id, x * r, z * r).d > 0).length).join() + m.edge.length; });
  assert.equal(new Set(kinds).size, MAPS.length); for (const id of MAPS) assert.ok(M.MAPS[id].edge.length > 4, id);
});

test('power-ups lie inside the walls, and not against a red one', () => {
  for (const id of MAPS) for (const [k, x, z] of M.MAPS[id].items) { assert.ok(M.near(id, x, z).d > C.RAD + .5, `${id} ${k}`); assert.ok(M.red(id, x, z).d > 2.5, `${id} ${k} is next to a red wall`); }
});

test('a cart stays inside, however hard it is hit and into whatever corner', () => {
  for (const id of MAPS) for (const [dx, dz] of ways(72)) {
    const S = C.create({n: 2, map: id}), c = S.carts[0]; S.items = []; Object.assign(S.carts[1], {x: 0, z: 9, prot: 99}); Object.assign(c, {x: dx * 9, z: dz * 9, vx: dx * 42, vz: dz * 42, prot: 0, spinT: .9});
    for (let i = 0; i < 90; i++) { C.step(S, {0: N.REST, 1: N.REST}); assert.ok(M.near(id, c.x, c.z).d > C.RAD - .12, `${id} got out at ${c.x.toFixed(1)},${c.z.toFixed(1)}`); }
  }
});

test('a rammed cart is wrecked on every red wall, and bounces off all others', () => {
  for (const id of MAPS) for (const s of M.MAPS[id].sides) {
    const S = C.create({n: 2, map: id}), c = S.carts[0]; S.items = []; Object.assign(S.carts[1], {x: 0, z: 9, prot: 99});
    const x = s.x + s.ux * s.len / 2 + s.nx * 1.4, z = s.z + s.uz * s.len / 2 + s.nz * 1.4; Object.assign(c, {x, z, vx: -s.nx * 12, vz: -s.nz * 12, prot: 0, by: 1, byT: 2}); C.step(S, {0: N.REST, 1: N.REST}); C.step(S, {0: N.REST, 1: N.REST});
    assert.equal(c.alive, s.kind !== 1, `${id} ${x.toFixed(1)},${z.toFixed(1)}`); if (c.alive) assert.ok(c.vx * s.nx + c.vz * s.nz > 0);
  }
});

test('a rammed cart that only touches a red wall softly, or slides along it, is not wrecked', () => {
  for (const id of MAPS) for (const s of M.MAPS[id].sides) if (s.kind === 1) for (const [into, along, alive] of [[3, 0, true], [7, 0, true], [4, 14, true], [9, 0, false], [9, 9, false]]) {
    const S = C.create({n: 2, map: id}), c = S.carts[0]; S.items = []; Object.assign(S.carts[1], {x: 0, z: 9, prot: 99});
    const x = s.x + s.ux * s.len / 2 + s.nx * 1.27, z = s.z + s.uz * s.len / 2 + s.nz * 1.27; Object.assign(c, {x, z, vx: s.ux * along - s.nx * into, vz: s.uz * along - s.nz * into, prot: 0, spinT: .9, by: 1, byT: 2}); C.step(S, {0: N.REST, 1: N.REST}); C.step(S, {0: N.REST, 1: N.REST});
    assert.equal(c.alive, alive, `${id} ${into} into the wall, ${along} along it`); if (alive) assert.ok(c.vx * s.nx + c.vz * s.nz > 0, 'it bounces off');
  }
});

test('what a bot sees along a ray is where the wall is', () => {
  for (const id of MAPS) for (const [dx, dz] of ways(90)) for (const [ox, oz] of [[0, 0], [9, 3], [-4, -12]]) {
    const t = M.ray(id, ox, oz, dx, dz), w = M.near(id, ox + dx * t, oz + dz * t); assert.ok(Math.abs(w.d) < .01, `${id}: ${w.d}`);
    for (let q = 0; q < t - .1; q += .5) assert.ok(M.near(id, ox + dx * q, oz + dz * q).d > 0, `${id} sees through a wall`);
  }
});

test('oil far from the middle reaches a guest', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3, map: 'ice'}, (p, m) => sent.push(m)), g = new N.Guest(h.opts, h.seat(7), () => {}); h.S.oil = [{x: 32.9, z: -5, end: 9}]; h.step(N.REST); h.step(N.REST);
  g.state(sent.filter(m => m instanceof ArrayBuffer).pop()); assert.ok(Math.abs(g.pull().oil[0].x - 32.9) < .01);
});
