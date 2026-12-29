// Capture the Flag: taking, dropping, saving and scoring, and bots that play it on every map.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import '../../../cart-emotes.js';
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, {FLAG} = G, {MAPS} = globalThis.CartMaps, IDS = globalThis.CartMaps.ids();
const make = (o = {}) => C.create({n: 6, human: -1, mode: 'flag', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST])), has = (S, k) => S.ev.some(e => e.k === k);
// a match on the fairground with everybody far from both flags; blue and pink are the first cart of each team
function quiet(o) {
  const S = make(o); S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 3, z: 14, vx: 0, vz: 0, prot: 0}));
  return {S, blue: S.carts.find(c => c.team === 0), pink: S.carts.find(c => c.team === 1), go(c, [x, z]) { Object.assign(c, {x, z, vx: 0, vz: 0}); S.ev.length = 0; C.step(S, still(S)); }, home: MAPS[S.map].bases};
}

for (const map of IDS) test(`Capture the Flag on ${map}: flags are taken, saved and scored, and the team with more wins`, () => {
  let up = 0, saved = 0, score = 0, time = 0; const n = simN(8, 5);
  for (let seed = 1; seed <= n; seed++) {
    const S = make({seed, map, n: seed % 2 ? 6 : 8});
    while (!S.over && S.t < 300) { C.step(S); assert.equal(S.zone, S.wide); for (const [k, f] of S.flags.entries()) if (f.own >= 0) { const c = S.carts[f.own]; assert.ok(c.alive && c.team !== k && c.spinT <= 0); } }
    assert.ok(S.over && S.t <= S.end + .1); const w = S.carts[S.winner].team, a = G.score(S, w), b = G.score(S, 1 - w);
    assert.ok(a >= b && a <= FLAG.win && (a === FLAG.win || S.t >= S.end)); assert.ok(S.carts.every(c => c.place === (c.team === w ? 1 : 2) && c.lives === C.LIVES));
    for (const e of S.ev) { if (e.k === 'flagUp') up++; if (e.k === 'flagHome' && e.by >= 0) saved++; if (e.k === 'flagIn') score++; } time += S.t;
  }
  const say = `taken ${up / n}, saved ${saved / n}, scored ${score / n}, ${time / n} s`; assert.ok(up / n > 6 && saved / n > 3 && score / n > 2.5, say); assert.ok(time / n > 45 && time / n < 172, say); // with 3 ram charges a flag gets knocked loose more often, so a match lasts longer; the clock stops it at 180
});

test('each base is free, the same for both teams, and every cart starts and comes back on its own half', () => {
  for (const map of IDS) {
    const [a, b] = MAPS[map].bases; assert.deepEqual(a, b.map(v => 0 - v)); const S = make({map, n: 8}), nearer = c => Math.hypot(c.x - a[0], c.z - a[1]) <= Math.hypot(c.x - b[0], c.z - b[1]) ? 0 : 1;
    assert.ok(C.free({...S, t: 0}, ...a) && C.free({...S, t: 0}, ...b), map); assert.equal(new Set(S.carts.map(c => c.x + '|' + c.z)).size, 8);
    for (const c of S.carts) { const d = k => Math.hypot(c.x - MAPS[map].bases[k][0], c.z - MAPS[map].bases[k][1]); assert.ok(d(c.team) <= d(1 - c.team) + 1e-6, map); }
    for (const c of S.carts) { C.kill(S, c, -1, 'crash'); c.respT = 0; C.step(S, still(S)); assert.ok(c.alive); const d = k => Math.hypot(c.x - MAPS[map].bases[k][0], c.z - MAPS[map].bases[k][1]); assert.ok(d(c.team) <= d(1 - c.team) + 1e-6, `${map} came back at the other side`); }
  }
});

test('you take the other flag, not your own, and score at your base, also when your own flag is gone', () => {
  const {S, blue, pink, go, home} = quiet();
  go(blue, home[0]); assert.equal(S.flags[0].own, -1); go(blue, home[1]); assert.equal(S.flags[1].own, blue.id); assert.ok(G.holds(S, blue) && has(S, 'flagUp'));
  go(pink, home[0]); assert.equal(S.flags[0].own, pink.id); const was = blue.style;
  go(blue, home[0]); assert.equal(blue.pts, 1); assert.equal(blue.style, was + FLAG.pay); assert.equal(S.flags[1].own, -1); assert.deepEqual([S.flags[1].x, S.flags[1].z], home[1]); assert.equal(S.flags[0].own, pink.id); assert.ok(!S.over);
});

test('the third flag of a team ends the match, whoever of them brought it', () => {
  const {S, blue, go, home} = quiet(); S.carts.filter(c => c.team === 0 && c !== blue).forEach(c => c.pts = 1); go(blue, home[1]); go(blue, home[0]);
  assert.ok(S.over && has(S, 'over')); assert.ok(S.carts.every(c => c.place === (c.team ? 2 : 1))); assert.equal(G.score(S, 0), 3);
});

test('with the same number of flags the wrecks decide', () => {
  const {S, blue, pink} = quiet(); blue.pts = pink.pts = 1; pink.kills = 4; S.t = S.end; C.step(S, still(S)); assert.ok(S.over); assert.equal(pink.place, 1); assert.equal(blue.place, 2);
  const q = quiet(); q.blue.pts = 2; q.pink.pts = 1; q.pink.kills = 9; q.S.t = q.S.end; C.step(q.S, still(q.S)); assert.equal(q.blue.place, 1);
});

test('a ram makes the flag fall; its own team saves it, the other team can take it again', () => {
  for (const save of [true, false]) {
    const {S, blue, pink, go, home} = quiet(); go(blue, home[1]);
    Object.assign(blue, {x: 5, z: -17.6, head: 0, vx: 0, vz: 0, prot: 0, immT: 0}); Object.assign(pink, {x: 5, z: -20, head: 0, vx: 0, vz: 18, ramT: .4}); S.ev.length = 0; C.step(S, still(S));
    assert.ok(blue.spinT > 0 && has(S, 'flagDrop')); const f = S.flags[1]; assert.ok(f.out && f.own < 0);
    const c = S.carts.find(o => o !== blue && o !== pink && o.team === (save ? 1 : 0)); Object.assign(pink, {x: -20, z: 0, vz: 0}); Object.assign(blue, {x: 20, z: 0, vx: 0, vz: 0});
    go(c, [f.x, f.z]); assert.ok(S.flags[1].out && S.flags[1].own < 0, 'not at once'); S.t += 1; const was = c.style; go(c, [f.x, f.z]);
    if (save) { assert.ok(!S.flags[1].out); assert.equal(c.style, was + FLAG.save); } else assert.equal(S.flags[1].own, c.id);
  }
});

test('a dropped flag goes home by itself, and at once from the deep', () => {
  const {S, blue, go, home} = quiet(); go(blue, home[1]); blue.x = -5; blue.z = -20; C.kill(S, blue, -1, 'crash'); assert.ok(S.flags[1].out && S.flags[1].own < 0);
  S.t += FLAG.home - .1; C.step(S, still(S)); assert.ok(S.flags[1].out); S.t += .2; C.step(S, still(S)); assert.deepEqual([S.flags[1].out, S.flags[1].x, S.flags[1].z], [false, ...home[1]]);
  const q = quiet({map: 'pier'}); q.go(q.blue, q.home[1]); assert.equal(q.S.flags[1].own, q.blue.id); q.blue.x = 0; q.blue.z = 0; C.kill(q.S, q.blue, -1, 'fall'); assert.ok(!q.S.flags[1].out);
});

test('same seed, same match, and a copy plays on alone', () => {
  const a = make({seed: 9}), b = make({seed: 9}); for (let i = 0; i < 900; i++) { C.step(a); C.step(b); } assert.deepEqual(a.flags, b.flags); assert.deepEqual(a.carts, b.carts);
  const c = C.copy(a), then = JSON.stringify([a.flags, a.carts]); for (let i = 0; i < 900; i++) C.step(c); assert.equal(JSON.stringify([a.flags, a.carts]), then); for (let i = 0; i < 900; i++) C.step(a); assert.deepEqual(a.flags, c.flags);
});

test('flags go over the line, seen from every cart, and a cut off message does not', () => {
  for (const map of IDS) for (const me of [0, 1, 4]) {
    const o = {n: 8, seed: 4, mode: 'flag', map}, S = C.create(o), T = C.create({...o, seed: 9}); let had = 0;
    for (let i = 0; i < 3000 && !S.over; i++) {
      C.step(S); if (i % 100) continue; const b = N.packState(S, 1); N.readState(new DataView(b), T, me); assert.deepEqual(T.mid, S.mid);
      S.flags.forEach((f, k) => { const g = T.flags[k]; if (f.own >= 0) had++; assert.equal(g.own, f.own < 0 ? -1 : N.swap(f.own, me)); assert.equal(g.out, f.out); assert.ok(Math.abs(f.x - g.x) + Math.abs(f.z - g.z) < .01); if (f.out && f.own < 0) assert.ok(Math.abs(f.home - g.home) < .11); });
      const t = new N.Guest(o, 1, () => {}); t.state(b.slice(0, b.byteLength - 1)); assert.equal(t.news, null); t.state(b); assert.ok(t.news);
    }
    assert.ok(had > 0);
  }
});

test('who comes in halfway does not get the cart with the flag, and a face hangs above the flag', () => {
  const h = new N.Host({n: 8, seed: 2, mode: 'flag'}, () => {}), want = new N.Host({n: 8, seed: 2, mode: 'flag'}, () => {}).seat(1), k = 1 - h.S.carts[want].team; h.S.t = 20; h.S.flags = h.S.flags.map((f, i) => i === k ? {...f, own: want, out: true} : f);
  assert.notEqual(h.seat(1), want); const E = globalThis.CartEmotes, o = h.S.carts.find(c => c.id && c.id !== want); assert.ok(E.height(h.S, want) > E.height(h.S, o.id));
});

test('on the pink side everything is the same: you start at the pink base and score there', () => {
  const {S, pink, go, home} = quiet({side: 1}); assert.equal(pink.id, 0); assert.ok(C.create({n: 6, mode: 'flag', side: 1}).carts[0].x < 0);
  go(pink, home[0]); assert.equal(S.flags[0].own, 0); go(pink, home[1]); assert.equal(G.score(S, 1), 1);
});
