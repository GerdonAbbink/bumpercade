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
const square = (x, z) => P.at[Math.floor(z - P.z0) * P.w + Math.floor(x - P.x0)], color = (S, x, z) => S.paint[square(x, z)], H = globalThis.CartHeight, {MAPS, YARDS} = globalThis.CartMaps, count = S => [1, 2].map(k => S.paint.filter(v => v === k).length), right = S => assert.deepEqual([S.game.x, S.game.z], count(S));
// a blue and a pink cart in the middle, the others still at their start
function pair(o) { const S = make(o), blue = S.carts.find(c => c.team === 0), pink = S.carts.find(c => c.team === 1); Object.assign(blue, {x: 0, z: -4, head: 0, prot: 0}); Object.assign(pink, {x: 0, z: 2, prot: 0}); return {S, blue, pink}; }

test('only floor where a cart can drive is a square, and both halves are the same', () => {
  assert.ok(P.n > 3000); for (let i = 0; i < P.n; i++) if (!P.y[i]) assert.ok(square(-P.x[i], -P.z[i]) >= 0);
  assert.equal(square(15, 11), -1); assert.equal(square(0, 12), -1); assert.equal(square(37.5, 32.5), -1); assert.ok(square(0, 0) >= 0);
});

test('both teams start the same, on their own side, and every cart on a free spot', () => {
  for (const n of [6, 8, 10]) for (const side of [0, 1]) { const S = make({n, side}), l = t => S.carts.filter(c => c.team === t).map(c => [c.x, c.z]); assert.deepEqual(l(0), l(1).map(p => p.map(v => 0 - v))); assert.ok(l(0).every(p => p[0] > 20)); assert.ok(S.carts.every(c => C.free(S, c.x, c.z))); assert.equal(S.zone, 99); }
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
  for (let t = 2; t < 66; t += 2) { late.state(N.packState(S, t)); late.pull(); } assert.deepEqual(late.S.paint, S.paint); assert.equal(G.score(late.S, 0), S.game.x);
});

test('a guest paints at once, and older news does not wash that away; a splash of the host lands too', () => {
  const o = {n: 8, seed: 4, mode: 'paint', map: 'yard'}, S = C.create(o), g = new N.Guest(o, 1, () => {}), me = g.S.carts[0]; for (let i = 0; i < 20; i++) g.step(N.REST); const k = square(me.x, me.z); assert.equal(g.S.paint[k], me.team + 1);
  for (let t = 2; t < 62; t += 2) { g.state(N.packState(S, t)); g.pull(); } assert.equal(g.S.paint[k], me.team + 1);
  g.events({at: 62, ev: [{k: 'splat', id: 2, team: 1, x: 0, z: 0, r: 3}]}); g.state(N.packState(S, 62)); g.pull(); assert.equal(color(g.S, 0, 0), 2); assert.ok(g.S.ev.some(e => e.k === 'splat'));
});

/* ---------- the Roller and the Paint bomb ---------- */
const W = globalThis.CartPower, put = (S, c, k) => { const it = S.items.find(i => i.k === k); Object.assign(c, {x: it.x, z: it.z, y: H.rest(S.map, it.x, it.z), vx: 0, vz: 0, prot: 0}); return it; };

test('the Roller makes your line twice as wide for 8 seconds, and a wreck takes it away', () => {
  const {S, blue, pink} = pair(); pink.x = 25; const far = () => color(S, blue.x + 2, blue.z); run(S, .05); assert.equal(far(), 0); put(S, blue, 'roller'); run(S, .05); assert.ok(blue.rollT > 7.9); assert.equal(far(), 1); right(S);
  run(S, 8); assert.equal(blue.rollT, 0); Object.assign(blue, {x: 0, z: -8}); run(S, .05); assert.equal(far(), 0); W.give(blue, 'roller'); C.kill(S, blue, -1, 'crash'); assert.equal(blue.rollT, 0);
});

test('the Paint bomb goes off at once, over pink too, and comes back after 30 seconds', () => {
  const {S, blue, pink} = pair(), it = S.items.find(i => i.k === 'splash'); G.dab(S, it.x, it.z, 3, 1, pink); put(S, blue, 'splash'); pink.x = 25; run(S, .02);
  assert.equal(color(S, it.x + 5, it.z), 1); assert.equal(color(S, it.x + 1, it.z), 1); assert.equal(color(S, it.x - 7, it.z), 0); right(S); assert.ok(blue.pts > 90); assert.ok(Object.keys(blue).every(k => k !== 'undefined'));
  const e = S.ev.filter(e => e.k === 'splat'); assert.deepEqual(e.map(e => [e.id, e.team, e.r]), [[blue.id, 0, 6]]); assert.ok(pink.spinT <= 0); assert.ok(Math.abs(it.at - S.t - 30) < .1);
});

test('a bot leaves a Paint bomb where nearly all is its own already', () => { const {S, blue, pink} = pair(), it = S.items.find(i => i.k === 'splash'); G.dab(S, it.x, it.z, 7, 0, blue); assert.equal(G.fresh(S, blue, it, 6), 0); assert.equal(G.fresh(S, pink, it, 6), 1); });

test('both lie on every paint map, fair and apart, and never in another mode', () => {
  for (const map of Object.keys(MAPS)) for (const k of ['roller', 'splash']) {
    const l = MAPS[map].items, mine = l.filter(i => i[0] === k); assert.equal(mine.length, YARDS.includes(map) ? 2 : 0, map); if (!mine.length) continue;
    assert.deepEqual(mine[0].slice(1), mine[1].slice(1).map(v => 0 - v)); for (const a of mine) for (const b of l) if (a !== b) assert.ok(Math.hypot(a[1] - b[1], a[2] - b[2]) > 10.9, `${map}: ${a} and ${b}`);
  }
  for (const k of ['roller', 'splash']) { const S = C.create({map: 'fair'}); W.pop(S, k); assert.ok(!S.ev.some(e => e.k === 'pop')); assert.ok(!Object.hasOwn(W.LUCK, k)); }
});

test('bots take both on every map', () => { for (const map of YARDS) { const S = C.create({n: 10, seed: 3, human: -1, mode: 'paint', map}), got = {}; while (!S.over) C.step(S); for (const e of S.ev) if (e.k === 'take') got[e.item] = (got[e.item] || 0) + 1; assert.ok(got.roller > 1 && got.splash > 1, `${map} ${JSON.stringify(got)}`); right(S); if (process.env.SHOW) console.log(map, got, G.share(S, 0).toFixed(2), G.share(S, 1).toFixed(2)); } });

test('a guest sees who has the Roller and paints as wide, and 10 carts still fit in one packet', () => {
  const o = {n: 10, seed: 4, mode: 'paint', map: 'canal'}, S = C.create(o), g = new N.Guest(o, 1, () => {}); W.give(S.carts[1], 'roller'); W.give(S.carts[4], 'roller'); const b = N.packState(S, 2); assert.ok(b.byteLength < 1100, `${b.byteLength}`); g.state(b); g.pull();
  assert.deepEqual(g.S.carts.filter(c => c.rollT > 7.9).map(c => c.id), [0, 4]); g.step(N.REST); const me = g.S.carts[0], Q = G.plan('canal'); assert.ok(Q.x.some((x, i) => Math.hypot(x - me.x, Q.z[i] - me.z) > 2 && Math.abs(Q.y[i] - me.y) < 1 && g.S.paint[i] === me.team + 1));
});

/* ---------- the high floors ---------- */
const at = (map, x, z, y = 0, o = {}) => { const S = make({map}), c = S.carts[0]; S.carts.forEach((q, i) => { if (i) Object.assign(q, {alive: false, respT: 99}); }); Object.assign(c, {x, z, y, prot: 0, hold: 0, ...o}); return {S, c}; }, drive = (S, mx, mz, s) => { for (let i = 0; i < s * 60; i++) C.step(S, {0: {mx, mz, ram: false}}); };

test('every paint map is fair, and starts, items and squares are where a cart can be', () => {
  assert.equal(YARDS.length, 3); for (const map of YARDS) {
    const M = MAPS[map], Q = G.plan(map); for (const side of [0, 1]) { const S = C.create({n: 10, mode: 'paint', map, side}); for (const c of S.carts) { assert.ok(C.free(S, c.x, c.z), `${map} ${c.x} ${c.z}`); assert.equal(c.y, H.ground(map, c.x, c.z)); } assert.ok(S.carts.every(c => c.x > 0 === !c.team)); }
    const S = C.create({mode: 'paint', map}); for (const [k, x, z] of M.items) assert.ok(C.free(S, x, z), `${map} ${k}`);
    const all = new Set(Q.x.map((x, i) => [x, Q.y[i].toFixed(2), Q.z[i]].join())); Q.x.forEach((x, i) => assert.ok(all.has([0 - x, Q.y[i].toFixed(2), 0 - Q.z[i]].join()), map)); assert.ok(Q.y.some(y => y > 2)); assert.ok(M.decks.every(d => d[4] < H.DROP));
  }
});

test('you drive up every ramp without a ram, and paint the deck there', () => {
  for (const map of YARDS) for (const r of MAPS[map].ramps) { const {S, c} = at(map, r[0] - r[4] * (r[2] / 2 + 1.5), r[1] - r[5] * (r[3] / 2 + 1.5), 0, {head: Math.atan2(r[4], r[5])}); if (H.shut(map, 0).includes(MAPS[map].ramps.indexOf(r))) S.t = MAPS[map].locks.every + 1; drive(S, r[4], r[5], 2.2); assert.equal(c.y, r[7], `${map} ${r}`); assert.ok(!c.air); const Q = G.plan(map); assert.ok(Q.y.some((y, i) => y === r[7] && S.paint[i] === c.team + 1)); }
});

test('from the floor a deck is a wall, and going over its edge is a landing, never a wreck', () => {
  const a = at('sky', 9, -14, 0, {head: 0}); drive(a.S, 0, 1, 2); assert.equal(a.c.y, 0); assert.ok(a.c.z < -7);
  const b = at('sky', 9, 0, 4, {head: 0}); drive(b.S, 0, 1, 2); assert.ok(b.c.alive); assert.equal(b.c.y, 0); assert.ok(b.c.z > 8); assert.ok(b.S.ev.some(e => e.k === 'land'));
});

test('you drive over and under a bridge, and the paint of both floors stays apart', () => {
  const Q = G.plan('canal'), n = (S, hi) => Q.y.filter((y, i) => S.paint[i] && Math.abs(Q.x[i]) < 2 && Math.abs(Q.z[i] - 12) < 3 && (hi ? y === 3 : y === 0)).length;
  const u = at('canal', 0, 5, 0, {head: 0}); drive(u.S, 0, 1, 1.6); assert.equal(u.c.y, 0); assert.ok(u.c.z > 15.5); assert.ok(n(u.S, false) > 5); assert.equal(n(u.S, true), 0);
  const o = at('canal', 17, 12, 3, {head: -Math.PI / 2}); drive(o.S, -1, 0, 4); assert.equal(o.c.y, 3); assert.ok(o.c.x < -10); assert.ok(n(o.S, true) > 5); assert.equal(n(o.S, false), 0);
});

test('bots use the high floors on every map, and never stay stuck', () => {
  for (const map of YARDS) {
    const S = C.create({n: 10, seed: 2, human: -1, mode: 'paint', map}), Q = G.plan(map), spot = S.carts.map(c => ({x: c.x, z: c.z, t: 0})); while (!S.over) { C.step(S); S.carts.forEach((c, i) => { const q = spot[i]; if (!c.alive || Math.hypot(c.x - q.x, c.z - q.z) > 3) spot[i] = {x: c.x, z: c.z, t: S.t}; else assert.ok(S.t - q.t < 12, `${map}: stuck at ${c.x} ${c.y} ${c.z}`); }); }
    const hi = Q.y.map((y, i) => y > 2 ? i : -1).filter(i => i >= 0); assert.ok(hi.filter(i => S.paint[i]).length > hi.length * .25, map); assert.ok(G.share(S, 0) + G.share(S, 1) > .6, map);
  }
});

test('the lock gates of Canal Works shut two ramps in turn, and never lock a bank', () => {
  const M = MAPS.canal, {every, bell, sets} = M.locks, side = i => M.ramps[i][4];
  assert.deepEqual(sets.flat().sort(), [0, 1, 2, 3]);
  for (const t of [0, every + 1, every * 2 + 1]) { const no = H.shut('canal', t), open = [0, 1, 2, 3].filter(i => !no.includes(i)); assert.equal(no.length, 2); assert.deepEqual(open.map(side).sort(), [-1, 1]); } // one way up to each bank, always
  assert.deepEqual(H.shut('canal', 1), H.shut('canal', every * 2 + 1)); assert.notDeepEqual(H.shut('canal', 1), H.shut('canal', every + 1)); assert.deepEqual(H.shut('yard', 50), []);
  // up the middle ramp while it is open, and not while it is shut; the corner ramps the other way around
  for (const [z, first] of [[0, true], [26.5, false]]) for (const late of [false, true]) { const {S, c} = at('canal', 0, z, 0, {head: Math.PI / 2}); S.t = late ? every + 1 : 1; drive(S, 1, 0, 3); assert.equal(c.y === 3, first !== late, `${z} ${late} ${c.y}`); }
  // over the bridge at any time
  for (const t of [1, every + 1]) { const {S, c} = at('canal', 17, 12, 3, {head: -Math.PI / 2}); S.t = t; drive(S, -1, 0, 4); assert.equal(c.y, 3); assert.ok(c.x < -10); }
  // it closes on a cart: out to the canal, not stuck
  const {S, c} = at('canal', 3.9, 0, 0, {head: 0}); S.t = every; S.ev.length = 0; C.step(S, still(S)); for (let i = 0; i < 30; i++) C.step(S, still(S)); assert.ok(c.alive); assert.ok(Math.abs(c.x - 3.9) > .4 + S.rad - .05);
  const B = make({map: 'canal'}), heard = []; B.t = every - bell - .5; for (let i = 0; i < 300; i++) { B.ev.length = 0; C.step(B, still(B)); heard.push(...B.ev.filter(e => e.k === 'bell' || e.k === 'lock').map(e => e.k)); } assert.deepEqual(heard, ['bell', 'lock']);
});
