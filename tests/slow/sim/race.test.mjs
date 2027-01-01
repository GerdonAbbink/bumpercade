// The race: gates in order, laps, coming back after a wreck, and bots that get around on every race track.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet, G = globalThis.CartModes, TRACKS = CartMaps.TRACKS;
const make = (o = {}) => C.create({n: 5, human: -1, mode: 'race', ...o}), still = S => Object.fromEntries(S.carts.map(c => [c.id, N.REST]));
// some gates have a post on the middle: stand on a free piece of the line
const at = (S, g) => { if (C.free(S, g.x, g.z)) return [g.x, g.z]; for (let t = .15; t <= .85; t += .05) { const x = g.ax + (g.bx - g.ax) * t, z = g.az + (g.bz - g.az) * t; if (C.free(S, x, z)) return [x, z]; } return [g.x, g.z]; };
const jump = (S, c, g) => { const [x, z] = at(S, g); Object.assign(c, {x, z, vx: 0, vz: 0, spinT: 0}); C.step(S, still(S)); };

for (const map of TRACKS) test(`Race on ${map}: somebody finishes in about a minute, and the race goes on until all are in, or 30 seconds are over`, () => {
  let t = 0, all = 0, home = 0; const M = n(10, 3);
  for (let seed = 1; seed <= M; seed++) {
    const S = make({seed, map, skill: seed % 3, n: seed % 2 ? 5 : 8}); let first = 0; while (!S.over) { C.step(S); assert.equal(S.zone, S.wide); if (!first && S.game.at) first = S.t; }
    const l = C.ranks(S); assert.ok(first && first < S.end, `seed ${seed} took too long`); assert.ok(S.t <= first + C.MODES.race.late + .1); assert.ok(G.done(S, l[0])); assert.equal(l[0].id, S.winner); assert.deepEqual(l.map(c => c.place), l.map((_, i) => i + 1)); assert.ok(l.every((c, i) => c.lives === C.LIVES && (!i || !G.done(S, c) || c.sickAt >= l[i - 1].sickAt))); for (const c of S.carts) if (!G.done(S, c)) assert.ok(!c.alive);
    t += first; all += S.carts.length; home += S.carts.filter(c => G.done(S, c)).length;
  }
  assert.ok(t / M > 40 && t / M < 95, `${t / M} s`); assert.ok(home / all > .8, `${home} of ${all} finished`);
});

test('everybody starts behind the line, on free floor, and not on top of each other', () => {
  for (const map of TRACKS) for (const n of [5, 8]) {
    const S = make({map, n, seed: n}), g = G.gate(S, 0);
    for (const c of S.carts) { assert.ok(C.free(S, c.x, c.z), `${map} ${c.x} ${c.z}`); assert.ok((c.x - g.x) * g.dx + (c.z - g.z) * g.dz < -G.RACE.reach); assert.equal(c.pts, 0); for (const o of S.carts) assert.ok(o === c || Math.hypot(o.x - c.x, o.z - c.z) > C.RAD * 2); }
  }
});

test('gates only count in order, the last one starts 30 seconds, and who is not in by then is wrecked and not finished', () => {
  for (const map of TRACKS) {
    const S = make({map}), c = S.carts[0], total = G.goalPts(S); S.carts.slice(1).forEach(o => { o.alive = false; o.respT = 1e9; });
    jump(S, c, G.gate(S, 3)); assert.equal(c.pts, 0); for (let i = 0; i < total; i++) { assert.ok(!S.over); jump(S, c, G.gate(S, i)); assert.equal(c.pts, i + 1); if (i === 2) { jump(S, c, G.gate(S, 1)); assert.equal(c.pts, 3); } }
    assert.ok(!S.over); assert.ok(G.done(S, c)); const b = S.carts[1]; b.alive = true; for (let i = 0; i < 29 * 60; i++) C.step(S, still(S)); assert.ok(!S.over); for (let i = 0; i < 70; i++) C.step(S, still(S));
    assert.ok(S.over); assert.ok(!b.alive); assert.ok(!G.done(S, b)); assert.ok(S.ev.some(e => e.k === 'kill' && e.id === 1 && e.how === 'late')); assert.equal(S.winner, 0); assert.equal(c.place, 1); assert.equal(G.lap(S, c), S.laps); assert.equal(S.ev.filter(e => e.k === 'gate' && !e.id && e.lap).length, S.laps);
  }
});

test('a wrecked cart comes back at its last gate and looks the right way', () => {
  for (const map of TRACKS) for (let n = 0; n < CartMaps.MAPS[map].track.gates.length; n++) {
    const S = make({map}), c = S.carts[0]; c.pts = n + 1; C.kill(S, c, -1, 'crash'); while (!c.alive) C.step(S, still(S));
    const g = G.gate(S, n), t = ((c.x - g.ax) * (g.bx - g.ax) + (c.z - g.az) * (g.bz - g.az)) / g.len ** 2; assert.ok(t > 0 && t < 1 && Math.hypot(c.x - g.ax - (g.bx - g.ax) * t, c.z - g.az - (g.bz - g.az) * t) < .5, `${map} gate ${n}`);
    assert.ok(Math.cos(c.head - Math.atan2(g.dx, g.dz)) > .99); assert.equal(c.pts, n + 1); assert.equal(c.lives, C.LIVES);
  }
});

test('who is behind drives a little faster, never much', () => {
  const S = make(), [a, b] = S.carts; a.pts = 3; assert.equal(G.speed(S, a), 1); assert.ok(G.speed(S, b) > 1); a.pts = 40; assert.equal(G.speed(S, b), 1 + G.RACE.slow[1]);
});

test('other modes still start and come back where they did', () => { const S = C.create({mode: 'ffa'}); assert.deepEqual([S.carts[0].x, S.carts[0].z], CartMaps.MAPS.fair.spawns[0]); assert.equal(G.back(S, S.carts[0]), null); });

test('every race pad is a mystery box on the road, also for a guest', () => {
  for (const map of TRACKS) {
    const S = make({map}), g = new N.Guest({n: 5, mode: 'race', map}, 1, () => {});
    assert.ok(S.items.length); assert.ok(S.items.every(it => it.box && CartMaps.near(map, it.x, it.z).d > C.RAD + .5), map);
    assert.deepEqual(g.S.items.map(i => [i.x, i.z, i.box]), S.items.map(i => [i.x, i.z, i.box]));
    assert.ok(S.items.every(it => !it.big && Object.hasOwn(P.KINDS, it.k))); assert.equal(S.items.length, CartMaps.MAPS[map].items.length);
  }
});

const P = globalThis.CartPower;
const grab = (S, i = 0) => {
  const it = S.items[i], c = S.carts[0];
  S.carts.slice(1).forEach(o => { o.alive = false; o.respT = 1e9; });
  Object.assign(c, {x: it.x, z: it.z, y: 0, vx: 0, vz: 0, spinT: 0, prot: 0, hold: 0});
  C.step(S, still(S));
  return S.ev.find(e => e.k === 'take');
};

test('race pads are mystery boxes, up from the start, and a pickup rolls from the pool', () => {
  for (const map of TRACKS) {
    const S = make({map, seed: 3});
    assert.ok(S.items.length); assert.ok(S.items.every(it => it.box && P.up(S, it) && !P.rare(it)));
    const e = grab(S); assert.ok(e); assert.ok(Object.hasOwn(P.KINDS, e.item)); assert.ok(Object.hasOwn(P.LUCK, e.item));
    const K = P.KINDS[e.item]; assert.ok(S.carts[0][K.key] > 0);
    assert.ok(!P.up(S, S.items[0])); S.t += 20.1; assert.ok(P.up(S, S.items[0])); assert.ok(S.items[0].box);
  }
});

test('same seed, same race pickup; other seeds can roll another kind', () => {
  const take = seed => { const S = make({map: 'toys', seed, n: 2, human: 0}); return grab(S).item; };
  assert.equal(take(11), take(11));
  const kinds = new Set(Array.from({length: 40}, (_, i) => take(i + 1)));
  assert.ok(kinds.size > 1, [...kinds]);
  for (const k of kinds) { assert.ok(Object.hasOwn(P.KINDS, k)); assert.ok(Object.hasOwn(P.LUCK, k), k); }
});

test('a race mystery roll never gives a shockwave or golden ram, and the arena has the gold spot', () => {
  const kinds = new Set();
  for (let seed = 1; seed <= 80; seed++) kinds.add(P.roll(make({map: 'toys', seed, n: 2, human: 0})));
  assert.ok(!kinds.has('shock') && !kinds.has('golden')); assert.ok([...kinds].every(k => Object.hasOwn(P.KINDS, k) && Object.hasOwn(P.LUCK, k)));
  const A = C.create({n: 2, seed: 1, map: 'fair'}); assert.ok(A.items.some(it => it.big && !it.box && P.KINDS[it.k].big));
});

test('a race bot skips a mystery box while it already holds a power-up', () => {
  const S = make({map: 'toys', n: 2, human: 0, seed: 2}), c = S.carts[1], it = S.items[0];
  Object.assign(c, {x: it.x, z: it.z + 2}); c.ai.think = 0; C.bot(S, c, 0); assert.ok(c.ai.item >= 0);
  P.give(c, 'boost'); c.ai.think = 0; C.bot(S, c, 0); assert.equal(c.ai.item, -1);
});

test('arena pickups stay the kind that lies there', () => {
  const S = C.create({n: 2, seed: 1, map: 'fair'}), it = S.items.find(i => i.k === 'boost'), c = S.carts[0];
  assert.ok(!it.box); S.carts[1].alive = false; S.carts[1].respT = 1e9;
  Object.assign(c, {x: it.x, z: it.z, vx: 0, vz: 0, prot: 0, hold: 0}); C.step(S, {0: N.REST, 1: N.REST});
  assert.equal(S.ev.find(e => e.k === 'take').item, 'boost'); assert.ok(c.boostT > 7);
});

test('host rolls the race pickup; guest does not, and both end with the same power-up', () => {
  const sent = [], h = new N.Host({n: 8, seed: 5, mode: 'race', map: 'frost'}, (p, m) => sent.push(m)), me = h.seat(7), g = new N.Guest(h.opts, me, () => {});
  assert.equal(me, 1); g.first(h.now());
  assert.ok(h.S.items.every(it => it.box)); assert.ok(g.S.items.every(it => it.box));
  const it = h.S.items[0];
  h.S.carts.forEach((c, i) => { if (i) { c.alive = false; c.respT = 1e9; } });
  Object.assign(h.S.carts[0], {x: it.x, z: it.z, y: 0, vx: 0, vz: 0, spinT: 0, prot: 0, hold: 0});
  Object.assign(g.S.carts[0], {x: it.x, z: it.z, y: 0, vx: 0, vz: 0, prot: 0, hold: 0});
  const dice = g.S.dice; g.step(N.REST); assert.equal(g.S.dice, dice); assert.ok(!g.S.ev.some(e => e.k === 'take'));
  h.step(N.REST); h.step(N.REST);
  const ev = sent.find(m => m && m.t === 'ev' && m.ev.some(e => e.k === 'take')); assert.ok(ev);
  const got = ev.ev.find(e => e.k === 'take').item; assert.ok(Object.hasOwn(P.KINDS, got)); assert.ok(Object.hasOwn(P.LUCK, got));
  const buf = sent.filter(m => m instanceof ArrayBuffer).pop(); assert.ok(buf); g.events(ev); g.state(buf); const S = g.pull();
  const host = h.S.carts[0], guest = S.carts[N.swap(0, me)], K = P.KINDS[got];
  assert.ok(host[K.key] > 0); assert.ok(Math.abs(guest[K.key] - host[K.key]) < .05);
});

test('the race tracks are only for Race, and no other mode uses them', () => {
  assert.deepEqual(TRACKS, ['toys', 'canyon', 'frost']); assert.deepEqual(CartMaps.ids('race'), TRACKS);
  for (const map of TRACKS) {
    assert.equal(CartMaps.MAPS[map].raceOnly, true);
    for (const mode of Object.keys(C.MODES)) assert.equal(C.create({map, mode}).map, mode === 'race' ? map : CartMaps.ids(mode)[0]);
    const S = make({map}), M = CartMaps.MAPS[map]; assert.ok(M.road); assert.equal(M.track.laps, 3); assert.equal(S.laps, 3);
    for (const c of S.carts) assert.ok(C.free(S, c.x, c.z), `${map} start`);
  }
  for (const map of CartMaps.ids()) assert.equal(C.create({map, mode: 'race'}).map, TRACKS[0]);
});

test('a fast strip on a race track speeds you up, Frost Pass bends are ice, Canyon Jump pits wreck', () => {
  const go = (map, x, z, head, n = 90) => { const S = C.create({n: 2, map, mode: 'race'}), c = S.carts[0]; Object.assign(S.carts[1], {x: 0, z: 0, prot: 99}); Object.assign(c, {x, z, head, vx: 0, vz: 0, prot: 0}); const I = {mx: Math.sin(head), mz: Math.cos(head), ram: false}; for (let i = 0; i < n; i++) C.step(S, {0: I, 1: N.REST}); return Math.hypot(c.vx, c.vz); };
  assert.equal(CartMaps.floorAt('toys', 18, 36.5, 0), 'fast'); assert.ok(go('toys', 18, 36.5, Math.PI / 2) > go('toys', 18, 30, Math.PI / 2) + 1);
  assert.equal(CartMaps.floorAt('frost', 47, 13, 0), 'ice'); assert.equal(CartMaps.floorAt('frost', 8, 37, 0), 'dry');
  const S = make({map: 'canyon', n: 2}), c = S.carts[0]; S.carts[1].alive = false; S.carts[1].respT = 1e9; Object.assign(c, {x: 17, z: 36, y: 0, vx: 0, vz: 0, air: false, prot: 0});
  for (let i = 0; i < 180 && c.alive; i++) C.step(S, still(S)); assert.ok(!c.alive); assert.ok(S.ev.some(e => e.k === 'kill' && e.id === 0 && e.how === 'fall'));
});

test('race laps default to 3, and only 1, 2, 3 or 5 count', () => {
  assert.deepEqual(G.LAPS, [1, 2, 3, 5]); assert.equal(G.LAPS0, 3);
  for (const n of [1, 2, 3, 5]) assert.equal(G.laps(n), n);
  for (const n of [0, 4, 6, 9, -1, 3.5, 'nope', null, undefined, NaN]) assert.equal(G.laps(n), 3);
  assert.equal(make().laps, 3); assert.equal(make({laps: 1}).laps, 1); assert.equal(make({laps: 5}).laps, 5); assert.equal(make({laps: 4}).laps, 3);
  const S = make({map: 'toys', laps: 2}); assert.equal(G.nLaps(S), 2); assert.equal(G.goalPts(S), 2 * CartMaps.MAPS.toys.track.gates.length + 1);
});

test('a shorter or longer race finishes after that many laps', () => {
  for (const laps of [1, 2, 5]) {
    const S = make({map: 'toys', laps}), c = S.carts[0], total = G.goalPts(S); S.carts.slice(1).forEach(o => { o.alive = false; o.respT = 1e9; });
    for (let i = 0; i < total; i++) { jump(S, c, G.gate(S, i)); assert.equal(c.pts, i + 1); }
    assert.ok(G.done(S, c)); assert.equal(G.lap(S, c), laps); assert.equal(S.ev.filter(e => e.k === 'gate' && !e.id && e.lap).length, laps);
  }
});

test('bots still finish a 1-lap race and a 5-lap race', () => {
  for (const laps of [1, 5]) {
    const S = make({map: 'toys', seed: 2, laps, n: 5}); let first = 0;
    while (!S.over) { C.step(S); if (!first && S.game.at) first = S.t; }
    assert.ok(first && first < S.end, `${laps} laps took too long`); assert.ok(G.done(S, C.ranks(S)[0])); assert.equal(S.laps, laps);
  }
});

test('a guest plays the lap count of the host', () => {
  const h = new N.Host({n: 5, seed: 3, mode: 'race', map: 'frost', laps: 5}, () => {}), g = new N.Guest(h.opts, 1, () => {});
  assert.equal(h.S.laps, 5); assert.equal(g.S.laps, 5); assert.equal(G.goalPts(g.S), G.goalPts(h.S));
  const d = new N.Guest({n: 5, mode: 'race', map: 'toys'}, 1, () => {}); assert.equal(d.S.laps, 3);
});

test('customize and rooms pick laps, guests see them, auto rooms stay on 3, and taps stay 44px', () => {
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8'), online = readFileSync(new URL('../../../cart-online.js', import.meta.url), 'utf8');
  assert.match(page, /id="inLaps"/); assert.match(page, /id="laps"/); assert.match(page, /CartModes\.LAPS/); assert.match(page, /laps: CartModes\.laps\(store\.laps\)|laps = CartModes\.laps\(store\.laps\)/);
  assert.match(page, /:is\(#laps,#golds\) button\{flex:1;min-height:44px;height:44px\}/);
  assert.match(page, /get laps\(\) \{ return laps; \}/);
  assert.match(page, /CartModes\.nLaps\(S\)/);
  assert.match(online, /id: 'roomLaps'/); assert.match(online, /MD\.LAPS/); assert.match(online, /laps: lapsOn\(\)/); assert.match(online, /laps: m\.opts\.laps/);
  assert.match(online, /laps: MD\.laps\(i\.laps\)/); assert.match(online, /Laps: \$\{lapsOn\(\)\}/);
  assert.match(online, /:is\(#roomLaps,#roomGolds\) button\{flex:1;min-height:44px;height:44px\}/);
  assert.match(online, /info\.auto \? 0 : G\.skill/); // auto rooms keep easy bots and default laps
  assert.doesNotMatch(page, /Race is three laps|Three laps|three laps/);
});

// two carts one behind the other on the long straight of Toy Town, both at full gas
const chase = (gap, side = 0) => {
  const S = make({map: 'toys', n: 2}), [a, b] = S.carts; for (const c of [a, b]) Object.assign(c, {z: 34, head: Math.PI / 2, vx: 10, vz: 0, prot: 9, pts: 1});
  a.x = -30; b.x = -30 + gap; a.z += side; return {S, a, b, go: n => { for (let i = 0; i < n; i++) C.step(S, {0: {mx: 1, mz: 0, ram: false}, 1: {mx: 1, mz: 0, ram: false}}); }};
};
test('the slipstream: a second close behind somebody shoots you forward and past', () => {
  const {S, a, b, go} = chase(6); assert.equal(G.lead(S, a), b); assert.equal(G.lead(S, b), null);
  go(62); assert.ok(S.ev.some(e => e.k === 'sling' && e.id === 0)); assert.ok(a.slingT > 0 && G.speed(S, a) > 1.3); a.z += 3; go(108); assert.ok(a.x > b.x, `${a.x} ${b.x}`); assert.equal(b.slingT, 0);
});
test('no slipstream from too far, from beside, from who comes the other way, or through a wall; a spin ends it', () => {
  for (const [gap, side] of [[12, 0], [6, 3.5]]) { const {S, a} = chase(gap, side); assert.equal(G.lead(S, a), null); }
  const t = chase(6); t.b.vx = -10; assert.equal(G.lead(t.S, t.a), null);
  const s = chase(6); s.go(30); assert.ok(s.a.draftT > .3); s.a.spinT = .5; s.go(1); assert.equal(s.a.draftT, 0);
  const w = make({map: 'toys', n: 2}), [a, b] = w.carts; Object.assign(a, {x: 0, z: 28, head: Math.PI, vx: 0, vz: -9}); Object.assign(b, {x: 0, z: 19, vx: 0, vz: -9}); assert.equal(G.lead(w, a), null);
});
test('a box gives the last cart speed more often, and the first one a shield or oil', () => {
  const S = make({map: 'toys', n: 5}); S.carts.forEach((c, i) => c.pts = 10 - i); const count = c => { const o = {}; for (let i = 0; i < 400; i++) { const k = P.roll(S, c); o[k] = (o[k] || 0) + 1; } return o; }, first = count(S.carts[0]), last = count(S.carts[4]);
  assert.ok(last.boost > first.boost * 2); assert.ok(first.shield > last.shield * 2); assert.ok(first.oil > last.oil * 2);
});
test('the slipstream reaches a guest', () => {
  const S = make({map: 'toys'}), T = make({map: 'toys'}); S.carts[2].draftT = .5; S.carts[3].slingT = 1.2; N.readState(new DataView(N.packState(S, 1)), T, 0); assert.equal(T.carts[2].draftT, .5); assert.equal(T.carts[3].slingT, 1.2);
});
test('every road is a cart wider than it was', () => { for (const [map, w] of [['toys', 13], ['canyon', 13], ['frost', 14]]) for (const g of CartMaps.MAPS[map].track.gates) assert.ok(Math.abs(g.len - w - 2 * C.RAD) < 1e-6); });
test('the boxing glove punches the cart straight ahead, once; a shield stops it, and a guest never decides it', () => {
  const {S, a, b, go} = chase(7); b.prot = 0; P.give(a, 'glove'); go(20); assert.equal(b.spinT, 0); go(6); assert.equal(a.gloveT, 0); assert.ok(b.spinT > 0); assert.equal(b.by, 0); assert.ok(b.vx < 9); assert.equal(S.ev.filter(e => e.k === 'glove').length, 1); go(60); assert.ok(a.x > b.x - 2.6);
  const s = chase(7); s.b.prot = 0; s.b.shield = 1; s.a.gloveT = 5; s.go(1); assert.equal(s.b.spinT, 0); assert.equal(s.b.shield, 0); assert.equal(s.a.gloveT, 0);
  const g = chase(7); g.b.prot = 0; g.a.gloveT = 5; g.S.guess = true; g.go(1); assert.equal(g.b.spinT, 0); assert.ok(g.a.gloveT > 0);
  const T = make({map: 'toys'}), H = make({map: 'toys'}); H.carts[1].gloveT = 10; N.readState(new DataView(N.packState(H, 1)), T, 0); assert.equal(T.carts[1].gloveT, 10);
});
test('far behind the next cart: turbo and never a glove. Close behind: a glove, and sometimes turbo. In front: never turbo', () => {
  const S = make({map: 'toys', n: 5}), odds = c => { const o = {glove: 0, turbo: 0}; for (let i = 0; i < 500; i++) { const k = P.roll(S, c); o[k] = (o[k] || 0) + 1; } return o; }; S.carts.forEach((c, i) => Object.assign(c, {pts: 12, x: 20 - i * 4, z: 34})); const last = S.carts[4], near = odds(last);
  assert.ok(near.glove > 100 && near.turbo > 20 && near.turbo < 130, JSON.stringify(near)); last.x = -20; const far = odds(last); assert.equal(far.glove, 0); assert.ok(far.turbo > 150); last.x = 4; last.pts = 9; assert.equal(odds(last).glove, 0); assert.equal(odds(S.carts[0]).turbo, 0);
});
test('turbo is much faster than gas alone, ends by itself, and reaches a guest', () => {
  const run = t => { const {a, go} = chase(30); a.turboT = t; go(150); return a; }, x = run(0), y = run(2); assert.ok(y.x > x.x + 9, `${y.x} ${x.x}`); assert.equal(y.turboT, 0);
  const H = make({map: 'toys'}), T = make({map: 'toys'}); H.carts[1].turboT = 3.5; N.readState(new DataView(N.packState(H, 1)), T, 0); assert.equal(T.carts[1].turboT, 3.5);
});
test('with turbo the cart drives itself around every track, whatever the player does, and then the player has the wheel again', () => {
  for (const map of TRACKS) { const L = CartMaps.MAPS[map].track.gates.length; for (let g = 0; g < L; g++) for (const I of [N.REST, {mx: -1, mz: 0, ram: false}]) {
    const S = make({map, n: 2, seed: g + 1}), [c, o] = S.carts, q = G.gate(S, g); o.alive = false; o.respT = 1e9; Object.assign(c, {pts: L + g, x: q.x - q.dx * 3, z: q.z - q.dz * 3, vx: q.dx * 9, vz: q.dz * 9, head: Math.atan2(q.dx, q.dz), turboT: 3.5});
    for (let i = 0; i < 212; i++) C.step(S, {0: I}); assert.ok(c.alive && c.pts >= L + g + 2, `${map} gate ${g}: ${c.pts - L - g}`); assert.equal(c.turboT, 0); C.step(S, {0: I}); assert.equal(c.mx, I.mx); assert.equal(c.mz, I.mz);
  } }
});
test('a guest drives its turbo the same way as the host', () => {
  const p = new N.Practice({n: 5, mode: 'race', map: 'toys', seed: 3}, 100, {loss: 0, jitter: 0}), h = p.host.S.carts[1]; for (let i = 0; i < 60; i++) { p.pull(); p.step(N.REST); }
  h.turboT = 3.5; p.log = {err: [], hits: [], real: []}; for (let i = 0; i < 180; i++) { p.pull(); if (i === 20) p.log.err.length = 0; p.step(N.REST); } const own = p.log.err.filter((_, i) => i % 5 === 0).sort((a, b) => a - b); assert.ok(own[own.length * .9 | 0] < .5, `${own[own.length * .9 | 0]}`);
});
test('everybody but the first can get turbo, and it is less likely the more you are in front', () => {
  const S = make({map: 'toys', n: 5}); S.carts.forEach((c, i) => Object.assign(c, {pts: 12 - i, x: i * 5 - 10, z: 34})); const l = S.carts.map(c => { let n = 0; for (let i = 0; i < 4000; i++) if (P.roll(S, c) === 'turbo') n++; return n; });
  assert.equal(l[0], 0); for (let i = 1; i < 5; i++) assert.ok(l[i] > l[i - 1], l.join());
});
