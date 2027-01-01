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
const KINDS = [...Object.keys(P.KINDS).filter(k => !P.KINDS[k].race && !P.KINDS[k].paint && !P.KINDS[k].big), 'big'].sort(); // what the maps name
const still = Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [i, N.REST]));
// a match where everybody stands still in a far corner, without power-ups on the floor
function empty(o = {}) { const S = C.create({seed: 1, ...o}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -22 + i * 3, z: -23, prot: 0, vx: 0, vz: 0, head: 0})); return S; }
const go = (S, n, I = {}) => { for (let i = 0; i < n; i++) C.step(S, {...still, ...I}); };
// cart 0 rams cart 1
function ram(f = () => {}) { const S = empty(), [a, b] = S.carts; Object.assign(a, {x: 5, z: -20, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.4}); f(a, b, S); C.step(S, still); return {S, a, b}; }

test('every power-up lies free on the floor, away from walls, posts and starting places', () => {
  for (const m of MAPS) {
    const M = CartMaps.MAPS[m]; assert.deepEqual([...new Set(M.items.map(i => i[0]))].sort(), KINDS);
    for (const [k, x, z] of M.items) {
      for (const b of CartMaps.walls(m, (M.blocks || []).map(() => 0))) assert.ok(Math.abs(x - b[0]) > b[2] / 2 + C.RAD || Math.abs(z - b[1]) > b[3] / 2 + C.RAD, `${m} ${k} is in a wall`);
      for (const p of M.posts) assert.ok(Math.hypot(x - p[0], z - p[1]) > p[2] + C.RAD, `${m} ${k} is in a post`);
      for (const s of M.spawns) assert.ok(Math.hypot(x - s[0], z - s[1]) > 2.1, `${m} ${k} is on a starting place`);
    }
  }
  for (const m of TRACKS) {
    const M = CartMaps.MAPS[m], S = C.create({n: 5, mode: 'race', map: m}); assert.deepEqual([...new Set(M.items.map(i => i[0]))].sort(), KINDS);
    for (const [k, x, z] of M.items) {
      assert.ok(CartMaps.near(m, x, z).d > C.RAD + .5, `${m} ${k}`);
      for (const p of M.posts) assert.ok(Math.hypot(x - p[0], z - p[1]) > p[2] + C.RAD, `${m} ${k} is in a post`);
      if (k !== 'big') assert.ok(C.free(S, x, z), `${m} ${k}`); // the box on Canyon Jump lies over a gap, like on the pier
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

// cart 0 in the middle of an open floor with a gold power-up, the others where you say
function gold(k, spots, o = {}) { const S = empty({n: spots.length + 1, map: 'wash', ...o}), a = S.carts[0]; Object.assign(a, {x: 0, z: 12}); spots.forEach(([x, z], i) => Object.assign(S.carts[i + 1], {x, z: z + 12})); P.give(a, k); return {S, a}; }
const spun = S => S.ev.filter(e => e.k === 'spin' && e.by === 0).map(e => e.id);
const RAM = {0: {mx: 0, mz: 1, ram: true}};

test('shockwave: the next ram spins every enemy near, once, and never a teammate, a far cart or a new one', () => {
  const at = [[5, 0], [-5, 0], [0, -7], [18, -4]], {S, a} = gold('shock', at); C.step(S, {...still, ...RAM});
  assert.deepEqual(spun(S), [1, 2, 3]); assert.equal(a.shockT, 0); assert.equal(S.ev.filter(e => e.k === 'wave').length, 1); assert.ok(S.carts[1].vx > 5 && S.carts[2].vx < -5, 'they fly away');
  assert.equal(new Set([1, 2, 3].map(i => S.carts[i].hit.ram)).size, 1); T.wreck(S, a, S.carts[1], 'crash'); assert.ok(T.wreck(S, a, S.carts[2], 'crash').tricks.includes('two'));
  const t = gold('shock', at.slice(0, 3), {mode: 'team'}); C.step(t.S, {...still, ...RAM}); assert.deepEqual(spun(t.S), [1, 3]);
  const p = gold('shock', at.slice(0, 3)); p.S.carts[1].prot = 2; p.S.carts[2].shield = 1; C.step(p.S, {...still, ...RAM}); assert.deepEqual(spun(p.S), [3]); assert.equal(p.S.carts[2].shield, 0);
  const g = gold('shock', at); g.S.guess = true; C.step(g.S, {...still, ...RAM}); assert.deepEqual(spun(g.S), []); assert.ok(g.a.shockT > 0);
});

test('golden ram: the next 3 wrecks pay three times, and it is gone when you are wrecked', () => {
  const S = C.create({}), [a, b] = S.carts, pay = () => { a.chain = 0; a.rushT = -99; a.wreckRam = -1; b.hit = null; return T.wreck(S, a, b, 'crash'); }; P.give(a, 'golden');
  assert.deepEqual([pay(), pay(), pay(), pay()].map(r => [r.pts, r.gold || 0]), [[600, 1], [600, 1], [600, 1], [200, 0]]);
  P.give(a, 'golden'); C.kill(S, a, -1, 'crash'); assert.equal(a.goldN, 0);
});

test('boxing glove in an arena: punches who is straight ahead, again and again, but not a teammate or through a wall', () => {
  const {S, a} = gold('glove', [[0, 6]]), b = S.carts[1]; go(S, 20); assert.equal(b.spinT, 0); go(S, 8); assert.ok(b.spinT > 0 && b.vz > 5); assert.ok(a.gloveT > 9);
  Object.assign(b, {x: a.x, z: a.z + 6, vx: 0, vz: 0, spinT: 0, immT: 0}); go(S, 30); assert.equal(b.spinT, 0); go(S, 70); assert.equal(S.ev.filter(e => e.k === 'glove').length, 2);
  for (const [x, z] of [[4, 4], [0, -6], [0, 11]]) { const q = gold('glove', [[x, z]]); go(q.S, 60); assert.deepEqual(spun(q.S), [], `${x} ${z}`); }
  const t = gold('glove', [[8, -4], [0, 6]], {mode: 'team'}); go(t.S, 60); assert.deepEqual(spun(t.S), []);
});

test('the gold spot: as many as you set, never the same kind twice in a row, and all three come by', () => {
  const take = (S, n) => { const it = S.items.find(i => i.big), a = S.carts[0], got = []; S.items = [it]; for (let i = 0; i < n; i++) { S.t = it.at - .001; S.zone = 40; Object.assign(a, {x: it.x, z: it.z, y: 0, spinT: 0, alive: true}); P.step(S, C.DT); const was = S.t; S.t += .01; P.step(S, C.DT); const e = S.ev.filter(e => e.k === 'take').pop(); assert.equal(e.big, 1); got.push(e.item); assert.ok(it.at >= was + 8); } assert.ok(it.at > 1e8); assert.deepEqual(S.ev.filter(e => e.k === 'rare').map(e => e.item), got); return got; };
  for (const golds of [2, 4, 6]) for (let seed = 1; seed <= 6; seed++) { const got = take(C.create({seed, golds}), golds); got.forEach((k, i) => assert.notEqual(k, got[i - 1])); if (golds > 2) assert.deepEqual([...new Set(got)].sort(), ['glove', 'golden', 'shock']); }
  assert.equal(new Set([1, 2, 3, 4, 5, 6].map(seed => C.create({seed}).items.find(i => i.big).k)).size, 3);
  const off = C.create({golds: 0}); assert.ok(off.items.find(i => i.big).at > 1e8); assert.equal(C.create({}).golds.length, 4); for (const bad of [null, '4', 3, 99, NaN]) assert.equal(P.golds(bad), 4);
  for (const m of Object.keys(C.MODES)) assert.equal(P.hasGold(m), m !== 'race' && m !== 'ball', m);
});

test('Kingslayer: wreck the one with a gold power-up, 300 extra', () => {
  for (const key of ['shockT', 'gloveT', 'goldN']) {
    const S = C.create({}), [a, b] = S.carts; S.t = 20; b[key] = 2; T.ram(S, a, b); const r = T.wreck(S, a, b, 'crash'); assert.deepEqual(r.tricks, ['king']); assert.equal(r.pts, 500);
    b[key] = 0; b.hit = null; a.rushT = -99; a.ramNo++; T.ram(S, a, b); assert.deepEqual(T.wreck(S, a, b, 'zone').tricks, []);
  }
});

test('the rare one never comes more often than you set, and never in a small ring', () => { // the Stadium of Bumper Ball has none
  for (const mode of Object.keys(C.MODES)) { if (mode === 'race' || mode === 'ball') continue; let all = 0; for (let seed = 1; seed <= n(4, 2); seed++) {
    const pool = CartMaps.ids(mode), S = C.create({n: C.MODES[mode].carts, seed, mode, human: -1, map: pool[seed % pool.length]}); let n = 0;
    while (!S.over && S.t < 300) { C.step(S); for (const e of S.ev) if (e.k === 'take' && e.big) { n++; assert.ok(S.zone >= 20); } S.ev.length = 0; }
    assert.ok(n <= 4, `${mode} ${seed}: ${n}`); all += n;
  } assert.ok(all >= n(4, 2), `${mode}: ${all}`); } // a short match can end before anybody took one
});

test('bots pick up all kinds, on every map', () => {
  for (const map of MAPS) { const got = {}; for (let seed = 1; seed <= n(4, 2); seed++) { const S = C.create({seed, map, human: -1}); while (!S.over && S.t < 300) C.step(S); for (const e of S.ev) if (e.k === 'take') got[e.item] = 1; } assert.equal(Object.keys(got).length, Object.keys(P.KINDS).filter(k => !P.KINDS[k].race && !P.KINDS[k].paint).length, map); }
});

test('a guest sees the same power-ups, clocks and oil as the host', () => {
  const sent = [], h = new N.Host({n: 5, seed: 3}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {}), H = h.S;
  for (const k of ['shock', 'glove', 'golden']) P.give(H.carts[1], k); const spot = H.items.find(i => i.big); spot.k = spot.k === 'glove' ? 'shock' : 'glove'; P.give(H.carts[2], 'shield'); P.give(H.carts[0], 'heavy'); H.oil = Array.from({length: P.OIL.most}, (_, i) => ({x: i - 24, z: 3.25, end: H.t + 9})); H.items[0].at = 99;
  h.step(N.REST); h.step(N.REST); const buf = sent.filter(m => m instanceof ArrayBuffer).pop(); assert.ok(buf.byteLength < 1150, `${buf.byteLength} bytes does not fit in one packet`);
  g.state(buf); const S = g.pull(); assert.ok(S.carts[0].shockT > 19 && S.carts[0].gloveT > 9); assert.equal(S.carts[0].goldN, 3); assert.equal(S.items.find(i => i.big).k, spot.k); assert.equal(S.carts[2].shield, 1); assert.ok(S.carts[1].heavyT > 7);
  assert.deepEqual(S.items.map(i => P.up(S, i)), H.items.map(i => P.up(H, i))); assert.equal(S.oil.length, P.OIL.most); assert.ok(Math.abs(S.oil[3].x + 21) < .01);
  const half = new Guest2(h); half.state(buf.slice(0, buf.byteLength - 3)); assert.equal(half.news, null);
});
class Guest2 extends N.Guest { constructor(h) { super(h.opts, 1, () => {}); } }
