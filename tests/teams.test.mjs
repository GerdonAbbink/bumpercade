// Picking a team in the 10 seconds before a match. Blue is team 0 and pink is team 1 on every screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-net.js';
import '../cart-teams.js';
const C = globalThis.CartSim, N = globalThis.CartNet, T = globalThis.CartTeams, KINDS = Object.keys(C.MODES).filter(k => C.MODES[k].teams), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const spots = S => S.carts.map(c => [c.team, c.x, c.z].join()).sort();

test('modes with teams wait 10 seconds and then count down 3, the others only count down', () => { for (const k of Object.keys(C.MODES)) assert.equal(T.wait(k), KINDS.includes(k) ? 13 : 3); });

test('you trade places with a bot before the start, and never in a running match', () => {
  for (const mode of KINDS) {
    const S = C.create({n: 6, mode, seed: 2, side: 0}), was = spots(S);
    assert.ok(C.pick(S, 0, 1)); assert.equal(S.carts[0].team, 1); assert.deepEqual(spots(S), was); assert.ok(C.pick(S, 0, 1)); assert.equal(S.carts[0].team, 1);
    for (const bad of [2, -1, '1', null, undefined]) assert.equal(C.pick(S, 0, bad), false);
    C.step(S); assert.equal(C.pick(S, 0, 0), false); assert.equal(S.carts[0].team, 1);
  }
  assert.equal(C.pick(C.create({mode: 'ffa'}), 0, 1), false);
});

test('in a room everybody gets the team they pick, 4 a team at most, and guests see the same teams', () => {
  for (const mode of KINDS) for (const side of [0, 1]) for (const wants of [[0, 0, 0, 0, 1, 1, 1, 1], [1, 1, 1, 1, 0, 0, 0, 0], [1, 0, 1, 0, 1], [1, 1, 1]]) {
    const o = {n: 8, seed: 3, mode, side}, h = new N.Host(o, () => {}), P = T.picks(() => 4), was = spots(h.S), guests = wants.slice(1).map((_, i) => new N.Guest(o, h.seat(i + 1), () => {})); guests.forEach(g => g.first(h.now()));
    wants.forEach((t, p) => { assert.ok(P.can(p, t)); assert.ok(h.pick(p, t, P.list().filter(([, x]) => x === t).map(([k]) => k))); P.set(p, t); guests.forEach(g => assert.ok(g.regroup(h.now()))); });
    wants.forEach((t, p) => assert.equal(h.S.carts[p ? h.seats.get(p).cart : 0].team, t)); assert.deepEqual(spots(h.S), was);
    guests.forEach(g => g.S.carts.forEach((c, k) => { const q = h.S.carts[N.swap(k, g.me)]; assert.equal(c.team, q.team); assert.ok(Math.hypot(c.x - q.x, c.z - q.z) < .01); }));
    if (P.count(1) === 4) assert.equal(P.can(99, 1), false);
    h.step(); assert.equal(h.pick(1, 1 - wants[1]), false);
  }
});

test('who does not pick is spread over both teams, also when a friend picks', () => {
  const h = new N.Host({n: 8, mode: 'team', side: 1}, () => {}); for (let p = 1; p < 4; p++) h.seat(p); const on = t => [0, 1, 2, 3].filter(p => h.S.carts[p ? h.seats.get(p).cart : 0].team === t).length;
  assert.equal(on(0), 2); assert.ok(h.pick(0, 0)); assert.equal(on(0), 2); assert.equal(h.S.carts[0].team, 0);
});

test('a TV host has no team, and a guest does not go back in time', () => {
  const h = new N.Host({n: 8, mode: 'team', tv: true}, () => {}), me = h.seat(1); assert.equal(h.pick(0, 1), false); assert.ok(h.pick(1, 1)); assert.equal(h.S.carts[me].team, 1);
  const g = new N.Guest(h.opts, me, () => {}), old = h.now(); for (let i = 0; i < 4; i++) h.step(); g.first(h.now()); assert.equal(g.regroup(old), false);
});

test('picks from another player are checked, and all: everybody has chosen', () => {
  const P = T.picks(() => 4); P.read([[1, 1], [2, 5], 'x', ['3', 1], null, [4, 0]]); assert.deepEqual(P.list(), [[1, 1], [4, 0]]); assert.equal(P.all([1, 4]), true); assert.equal(P.all([1, 2]), false); assert.equal(P.all([]), false); P.read('no'); assert.equal(P.list().length, 0);
});

test('no team choice in the menu or in a running match', () => {
  const page = read('index.html'), online = read('cart-online.js'); for (const s of [page, online]) assert.doesNotMatch(s, /toSide|inSide|sideRow/);
  assert.match(page, /begin\(TM\.wait\(S\.mode\)\)/); assert.match(online, /!\(G\.count > TM\.SOON\)/); assert.ok(page.indexOf('cart-modes.js"') < page.indexOf('cart-teams.js"'));
});

test('the screen lists everybody under the team they are on: you first, bots last', () => {
  const S = C.create({n: 6, mode: 'team', side: 1}), l = T.teams(S, ['x', 'Hex', 'Ann', 'Nova', 'Bo', 'Zed'], new Map([[0, false], [2, true], [1, true]]));
  assert.deepEqual(l[1], [{name: 'You', k: 'wait'}, {name: 'Ann', k: 'on'}, {name: 'Bo', k: 'bot'}]); assert.deepEqual(l[0], [{name: 'Hex', k: 'on'}, {name: 'Nova', k: 'bot'}, {name: 'Zed', k: 'bot'}]);
});

test('Bumper Ball: the last cart of a team starts at its goal, also after a pick', () => {
  const M = globalThis.CartModes, h = new N.Host({n: 8, mode: 'ball', side: 0}, () => {}); for (let p = 1; p < 8; p++) h.seat(p); const S = h.S, last = p => h.seats.get(p).cart === 7, who = [1, 2, 3, 4, 5, 6, 7].find(last);
  assert.ok(h.pick(who, 1 - S.carts[7].team)); for (const t of [0, 1]) { const l = S.carts.filter(c => c.team === t), k = M.keeper(S, t), [x, z] = globalThis.CartMaps.MAPS[S.map].bases[t], d = c => Math.hypot(c.x - x, c.z - z); assert.equal(l.length, 4); assert.ok(l.every(c => d(k) <= d(c) + 1e-6)); }
});

test('while you pick a team the mouse is free and does not turn the view', () => {
  const page = read('index.html'); assert.match(page, /!touch && !choosing\(\) && [^;]*turn\(e\.movementX/); assert.match(page, /if \(choosing\(\)\) \{ if \(locked\) document\.exitPointerLock\(\); \} else if \(!tvOn\(\)\) lock\(\)/);
  assert.match(page, /say\('Go'[^;]*; if \(!touch && !tvOn\(\)\) lock\(\)/); // and it is caught at the start
  assert.match(page, /const choosing = \(\) => cd > TM\.SOON &&/); assert.match(page, /n === TM\.SOON && mode === 'play' && !touch && !tvOn\(\)\) lock\(\)/); // or already in the countdown after the pick
});
