// Power-ups: where they lie, what each one does, bots, and online.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-look.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, P = globalThis.CartPower, T = globalThis.CartStyle, N = globalThis.CartNet, L = globalThis.CartLook, MAPS = CartMaps.ids();
const TRACKS = CartMaps.TRACKS;
const still = Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [i, N.REST]));
// a match where everybody stands still in a far corner, without power-ups on the floor
function empty(o = {}) { const S = C.create({seed: 1, ...o}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -22 + i * 3, z: -23, prot: 0, vx: 0, vz: 0, head: 0})); return S; }
const go = (S, n, I = {}) => { for (let i = 0; i < n; i++) C.step(S, {...still, ...I}); };
// cart 0 rams cart 1
function ram(f = () => {}) { const S = empty(), [a, b] = S.carts; Object.assign(a, {x: 5, z: -20, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.4}); f(a, b, S); C.step(S, still); return {S, a, b}; }

test('every power-up lies free on the floor, away from walls, posts and starting places', () => {
  for (const m of MAPS) {
    const M = CartMaps.MAPS[m]; assert.deepEqual([...new Set(M.items.map(i => i[0]))].sort(), Object.keys(P.KINDS).filter(k => !P.KINDS[k].race).sort());
    for (const [k, x, z] of M.items) {
      for (const b of CartMaps.walls(m, (M.blocks || []).map(() => 0))) assert.ok(Math.abs(x - b[0]) > b[2] / 2 + C.RAD || Math.abs(z - b[1]) > b[3] / 2 + C.RAD, `${m} ${k} is in a wall`);
      for (const p of M.posts) assert.ok(Math.hypot(x - p[0], z - p[1]) > p[2] + C.RAD, `${m} ${k} is in a post`);
      for (const s of M.spawns) assert.ok(Math.hypot(x - s[0], z - s[1]) > 2.1, `${m} ${k} is on a starting place`);
    }
  }
  for (const m of TRACKS) {
    const M = CartMaps.MAPS[m], S = C.create({n: 5, mode: 'race', map: m}); assert.deepEqual([...new Set(M.items.map(i => i[0]))].sort(), Object.keys(P.KINDS).filter(k => !P.KINDS[k].race).sort());
    for (const [k, x, z] of M.items) {
      assert.ok(CartMaps.near(m, x, z).d > C.RAD + .5, `${m} ${k}`);
      for (const p of M.posts) assert.ok(Math.hypot(x - p[0], z - p[1]) > p[2] + C.RAD, `${m} ${k} is in a post`);
      if (k !== 'ball') assert.ok(C.free(S, x, z), `${m} ${k}`); // the rare one on Canyon Jump lies over a gap, like on the pier
    }
  }
});

test('power-ups lie far apart', () => {
  for (const m of MAPS) { const l = CartMaps.MAPS[m].items; l.forEach((a, i) => l.slice(i + 1).forEach(b => { const d = Math.hypot(a[1] - b[1], a[2] - b[2]); assert.ok(d > 10.9, `${m}: ${a[0]} and ${b[0]} are ${d.toFixed(1)} apart`); })); }
});

test('touch it and you have it, 20 seconds later it is back, and a wreck takes all away', () => {
  const S = empty(), a = S.carts[0]; S.items = [{k: 'boost', x: 5, z: -20, n: 0, at: 0}]; Object.assign(a, {x: 5, z: -20}); C.step(S, still);
  assert.ok(a.boostT > 7.9); assert.equal(S.ev.find(e => e.k === 'take').item, 'boost'); assert.ok(!P.up(S, S.items[0])); a.x = -22;
  S.t += 19; assert.ok(!P.up(S, S.items[0])); S.t += 1.1; assert.ok(P.up(S, S.items[0]));
  Object.assign(a, {shield: 1, x: 5, z: 29.5, vz: 9, by: 1, byT: 2}); C.step(S, still); assert.ok(!a.alive); for (const k of [...P.CLOCKS, 'shield']) assert.equal(a[k], 0);
});

test('speed boost is about 30% faster, overcharge fills the ram twice as fast', () => {
  const run = T => { const S = empty(), a = S.carts[0]; Object.assign(a, {x: 6, z: -25, boostT: T}); go(S, 100, {0: {mx: 0, mz: 1}}); return a.vz; }, r = run(8) / run(0); assert.ok(r > 1.27 && r < 1.33, r);
  const S = empty(); S.carts[0].ramCd = S.carts[1].ramCd = 2; S.carts[0].chargeT = 9; go(S, 61); assert.ok(S.carts[0].ramCd <= 0); assert.ok(S.carts[1].ramCd > .9);
});

test('with a speed boost every tight corner tilts, soft and to the same side as a ram', () => {
  const c = {vx: 0, vz: 13, ramT: 0, spinT: 0, turn: C.TURN, boostT: 5}, a = L.want(c, C.TUNE, 6) / L.DEG; assert.ok(a > 10 && a <= 12); assert.ok(L.want({...c, boostT: 0}, C.TUNE, 6) / L.DEG <= 2.01); assert.equal(L.want({...c, turn: 0}, C.TUNE, 6), 0);
});

test('a shield blocks one ram, the next one lands', () => {
  const {S, a, b} = ram((a, b) => b.shield = 1); assert.equal(b.spinT, 0); assert.equal(b.shield, 0); assert.ok(a.vz < 0, 'the attacker bounces off'); assert.ok(S.ev.some(e => e.k === 'block' && e.id === 1 && e.by === 0));
  assert.ok(ram().b.spinT > 0);
});

test('a heavy bumper pushes harder, and hardly moves when hit', () => {
  const v = ram().b.vz; assert.ok(ram(a => a.heavyT = 5).b.vz > v * 1.3); assert.ok(ram((a, b) => b.heavyT = 5).b.vz < v * .5);
});

test('oil: a trail for 3 seconds that is slippery and dries up', () => {
  const S = empty(), a = S.carts[0], b = S.carts[1]; Object.assign(a, {x: 17, z: -20, oilT: 3}); go(S, 150, {0: {mx: 0, mz: 1}}); assert.ok(S.oil.length > 8 && S.oil.length <= P.OIL.most);
  const q = S.oil[2]; Object.assign(b, {x: q.x, z: q.z, vz: 15, ramT: .3}); C.step(S, still); assert.equal(b.on, 'oil'); assert.ok(b.slide);
  go(S, 700); assert.equal(S.oil.length, 0);
});

test('wrecking ball: driving in a circle swings it into a cart, but never into a teammate', () => {
  for (const mode of ['last', 'team']) {
    const S = empty({n: 6, mode, map: 'wash'}), a = S.carts[0]; S.carts.forEach((c, i) => { if (i) Object.assign(c, {x: i * 4, z: 24}); }); Object.assign(a, {x: 0, z: 0}); P.give(a, 'ball');
    let far = 0;
    for (let i = 0; i < 600; i++) { const w = i / 30, v = Math.hypot(a.bvx, a.bvz) || 1; const o = S.carts[1 + (i / 60 | 0) % 2]; if (i > 100 && i % 60 === 0) Object.assign(o, {x: a.bx + a.bvx / v * 2.5, z: a.bz + a.bvz / v * 2.5, vx: 0, vz: 0, spinT: 0, immT: 0, shield: 0}); C.step(S, {...still, 0: {mx: Math.sin(w), mz: Math.cos(w)}}); far = Math.max(far, Math.hypot(a.bx - a.x, a.bz - a.z)); }
    const hit = S.ev.filter(e => e.k === 'spin' && e.by === 0); assert.ok(far < P.BALL.chain + 1.5, `chain is ${far}`); assert.ok(hit.length > 0, 'no hit');
    if (mode === 'team') assert.ok(hit.every(e => S.carts[e.id].team !== a.team));
  }
});

test('Kingslayer: wreck the one with the wrecking ball, 300 extra', () => {
  const S = C.create({}), [a, b] = S.carts; S.t = 20; b.ballT = 5; T.ram(S, a, b); const r = T.wreck(S, a, b, 'crash'); assert.deepEqual(r.tricks, ['king']); assert.equal(r.pts, 500);
  b.ballT = 0; b.hit = null; a.rushT = -99; a.ramNo++; T.ram(S, a, b); assert.deepEqual(T.wreck(S, a, b, 'zone').tricks, []);
});

test('the rare one comes twice at most, and never in a small ring', () => { // the Stadium of Bumper Ball has none
  for (const mode of Object.keys(C.MODES)) { if (mode === 'race' || mode === 'ball') continue; let all = 0; for (let seed = 1; seed <= n(4, 2); seed++) {
    const pool = CartMaps.ids(mode), S = C.create({n: C.MODES[mode].carts, seed, mode, human: -1, map: pool[seed % pool.length]}); let n = 0;
    while (!S.over && S.t < 300) { C.step(S); for (const e of S.ev) if (e.k === 'take' && P.KINDS[e.item].rare) { n++; assert.ok(S.zone >= 20); } S.ev.length = 0; }
    assert.ok(n <= 2, `${mode} ${seed}: ${n}`); all += n;
  } assert.ok(all >= n(4, 2), `${mode}: ${all}`); } // a short match can end before anybody took one
});

test('bots pick up all kinds, on every map', () => {
  for (const map of MAPS) { const got = {}; for (let seed = 1; seed <= n(4, 2); seed++) { const S = C.create({seed, map, human: -1}); while (!S.over && S.t < 300) C.step(S); for (const e of S.ev) if (e.k === 'take') got[e.item] = 1; } assert.equal(Object.keys(got).length, Object.keys(P.KINDS).filter(k => !P.KINDS[k].race).length, map); }
});

test('a guest sees the same power-ups, clocks, ball and oil as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {}), H = h.S;
  P.give(H.carts[1], 'ball'); P.give(H.carts[2], 'shield'); P.give(H.carts[0], 'heavy'); H.oil = Array.from({length: P.OIL.most}, (_, i) => ({x: i - 24, z: 3.25, end: H.t + 9})); H.items[0].at = 99;
  h.step(N.REST); h.step(N.REST); const buf = sent.filter(m => m instanceof ArrayBuffer).pop(); assert.ok(buf.byteLength < 1150, `${buf.byteLength} bytes does not fit in one packet`);
  g.state(buf); const S = g.pull(); assert.ok(Math.abs(S.carts[0].bx - H.carts[1].bx) < 1e-3); assert.ok(S.carts[0].ballT > 11); assert.equal(S.carts[2].shield, 1); assert.ok(S.carts[1].heavyT > 7);
  assert.deepEqual(S.items.map(i => P.up(S, i)), H.items.map(i => P.up(H, i))); assert.equal(S.oil.length, P.OIL.most); assert.ok(Math.abs(S.oil[3].x + 21) < .01);
  const half = new Guest2(h); half.state(buf.slice(0, buf.byteLength - 3)); assert.equal(half.news, null);
});
class Guest2 extends N.Guest { constructor(h) { super(h.opts, 1, () => {}); } }
