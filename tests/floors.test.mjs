import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
const M = globalThis.CartMaps, C = globalThis.CartSim, DEG = Math.PI / 180, still = {mx: 0, mz: 0};
const go = (deg, ram = false) => ({mx: Math.sin(deg * DEG), mz: Math.cos(deg * DEG), ram});

// one cart alone on a map; the other one stands far away and can not be hit
function alone(map, at) {
  const S = C.create({n: 2, map}), [c, o] = S.carts;
  Object.assign(c, {vx: 0, vz: 0, head: 0, ...at}); Object.assign(o, {x: 9, z: -18, prot: 99});
  return {S, c, run(n, I) { for (let i = 0; i < n; i++) C.step(S, {0: typeof I === 'function' ? I(i) : I, 1: still}); }};
}
const travel = c => Math.atan2(c.vx, c.vz) / DEG, speed = c => Math.hypot(c.vx, c.vz);

test('ramming over the wet: turning only turns the cart, until dry floor', () => {
  const {c, run} = alone('wash', {x: 32, z: 0, head: -90 * DEG, vx: -11}); // from the end of a bay, over the wet, back to the middle
  run(3, go(-90, true)); run(8, go(-90));
  assert.ok(c.slide, 'should slide'); const before = travel(c), v = speed(c);
  run(15, go(0));
  assert.ok(c.slide && Math.abs(c.head) < .1, 'the nose should have turned');
  assert.ok(Math.abs(travel(c) - before) < 3, `went ${(travel(c) - before).toFixed(1)} degrees off its line`);
  assert.ok(speed(c) > v * .8, 'should keep most of its speed');
  run(45, go(0)); // out of the bay the rubber grips again
  assert.ok(!c.slide && Math.abs(travel(c)) < 45, `still going ${travel(c).toFixed(0)} degrees`);
});

test('driving over the wet without a ram is loose, but you can steer', () => {
  const turned = map => { const {c, run} = alone(map, {x: -6, z: map === 'wash' ? 24 : 21, head: 90 * DEG, vx: 9}); run(30, go(180)); return travel(c) - 90; };
  const wet = turned('wash'), dry = turned('fair');
  assert.ok(wet > 15 && wet < dry * .8, `wet ${wet.toFixed(0)}, dry ${dry.toFixed(0)}`);
});

test('ice: about twice as long to get going and to stop', () => {
  const time = map => {
    const {c, run} = alone(map, {x: -6, z: -18}); let up = 0, down = 0;
    while (c.vz < 7 && up < 400) { run(1, go(0)); up++; }
    Object.assign(c, {x: -6, z: -8, vx: 0, vz: 8, head: 0}); while (c.vz > 4 && down < 400) { run(1, still); down++; }
    return {up, down};
  };
  const ice = time('ice'), dry = time('fair');
  for (const k of ['up', 'down']) assert.ok(ice[k] / dry[k] > 1.6 && ice[k] / dry[k] < 2.8, `${k}: ice ${ice[k]}, dry ${dry[k]}`);
});

test('mats grip, snow stops you, and the ice behind the machine is fresh', () => {
  const at = (x, z, t = 0) => M.floorAt('ice', x, z, t);
  assert.deepEqual([at(12, 0), at(29, 14), at(6, 6)], ['dry', 'snow', 'ice']);
  const now = M.machine('ice', 20), old = M.machine('ice', 17);
  assert.equal(at(old.x, old.z, 20), 'fresh'); assert.equal(at(old.x, old.z, 30), 'ice');
  assert.ok(Math.hypot(now.x - old.x, now.z - old.z) > 5);
});

test('the ice machine drives one closed loop without jumps, and shoves carts aside', () => {
  let p = M.machine('ice', 0); for (let t = 0; t < 100; t += .1) { const q = M.machine('ice', t); assert.ok(Math.hypot(q.x - p.x, q.z - p.z) < .5, `jump at ${t}`); p = q; }
  const m = M.machine('ice', 1), {c, run} = alone('ice', {x: m.x + 3, z: m.z + .3}); run(240, still);
  const n = M.machine('ice', 4); assert.ok(Math.hypot(c.x - n.x, c.z - n.z) > 2.5, 'the cart is inside the machine');
});

test('sprinklers: a bell first, then the wet grows and shrinks back', () => {
  assert.equal(M.floorAt('wash', 0, 18.5, 39), 'dry'); assert.equal(M.floorAt('wash', 0, 18.5, 43), 'wet'); assert.equal(M.floorAt('wash', 0, 18.5, 50), 'dry');
  const {S, run} = alone('wash', {x: 0, z: 0}); S.t = 30; const seen = []; for (let i = 0; i < 900; i++) { S.zone = 40; S.carts[0].out = 0; run(1, still); for (const e of S.ev) if (e.k === 'bell' || e.k === 'rain') seen.push([e.k, Math.round(S.t)]); S.ev.length = 0; }
  assert.deepEqual(seen, [['bell', 38], ['rain', 40]]);
});

test('every cart starts on free floor, and no start is better than its mirror', () => {
  for (const [id, m] of M.ids().map(k => [k, M.MAPS[k]])) for (const [x, z] of m.spawns) {
    assert.ok(m.spawns.some(p => Math.hypot(p[0] + x, p[1] + z) < .01), id); assert.ok(M.near(id, x, z).d > C.RAD, `${id} ${x},${z} is outside`);
    assert.ok(M.walls(id, (m.blocks || []).map(() => 0)).every(b => Math.abs(x - b[0]) > b[2] / 2 + C.RAD || Math.abs(z - b[1]) > b[3] / 2 + C.RAD) && m.posts.every(p => Math.hypot(x - p[0], z - p[1]) > p[2] + C.RAD), `${id} ${x},${z}`);
  }
});

test('oil slips on the spot and a little after it, until it has worn off the tires', () => {
  const wide = oil => { // straight on for 6 steps, then hard to the left: how far does the cart still go straight on
    const {S, c, run} = alone('fair', {x: 14, z: -16, vz: 11}); S.items = []; if (oil) S.oil = [{x: 14, z: -15.5, end: 99}]; const grip = [];
    for (let i = 0; i < 90; i++) { run(1, go(i < 6 ? 0 : -90)); if (c.on === 'dry') grip.push(c.fGrip); } return {far: c.z + 16, grip};
  };
  const dry = wide(false), oil = wide(true), T = globalThis.CartPower.OIL.tires * 60; assert.ok(oil.far > dry.far * 1.1 && oil.far < dry.far * 1.4, `${oil.far} against ${dry.far}`);
  assert.ok(oil.grip[3] < 2, 'still slips just off the spot'); assert.ok(oil.grip[Math.round(T / 2)] > oil.grip[3]); assert.ok(oil.grip[Math.round(T + 12)] > 3.8, 'the oil should be gone');
});

test('water is less slippery than oil, in a ram too', () => {
  const F = M.FLOOR; for (const [wet, oil] of [['wet', 'oil'], ['slide', 'skid']]) for (const k of ['drag', 'grip', 'ram']) assert.ok(F[wet][k] > F[oil][k] * 1.3, `${wet} ${k}`);
});
