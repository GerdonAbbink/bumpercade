// The bounty on the leader, and the extra rules of a room.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-modes.js';
import '../../../cart-rules.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, T = globalThis.CartStyle, N = globalThis.CartNet, R = globalThis.CartRules, MAPS = CartMaps.ids();
const chains = (S, l) => { S.carts.forEach((c, i) => c.chain = l[i]); R.bounty(S); return S.bounty; };
const still = Object.fromEntries([0, 1, 2, 3, 4].map(i => [i, N.REST]));

test('the bounty is on the longest chain, from two wrecks on, and the first one keeps it', () => {
  const S = C.create({}); assert.equal(chains(S, [1, 1, 0, 0, 0]), -1); assert.equal(chains(S, [1, 2, 0, 0, 0]), 1);
  assert.equal(chains(S, [2, 2, 0, 0, 0]), 1); assert.equal(chains(S, [3, 2, 0, 0, 0]), 0); assert.deepEqual(S.ev.map(e => [e.k, e.id]), [['bounty', 1], ['bounty', 0]]);
  S.carts[0].alive = false; assert.equal(chains(S, [3, 2, 0, 0, 0]), 1); assert.equal(chains(S, [0, 0, 0, 0, 0]), -1);
});

test('wrecking the leader pays 300 more, once, and only then', () => {
  for (const [leader, pts, tricks] of [[1, 500, ['bounty']], [2, 200, []]]) {
    const S = C.create({seed: 1}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 6, z: -22, prot: 0, vx: 0, vz: 0}));
    Object.assign(S.carts[0], {x: 0, z: 17, head: 0}); Object.assign(S.carts[1], {x: 0, z: 20.5, head: 0}); S.carts[leader].chain = 2; R.bounty(S); assert.equal(S.bounty, leader);
    for (let i = 0; i < 90; i++) C.step(S, {...still, 0: {mx: 0, mz: 1, ram: i === 0}});
    const k = S.ev.find(e => e.k === 'kill'); assert.deepEqual([k.id, k.pts, k.tricks], [1, pts, tricks]); assert.equal(S.bounty, leader === 1 ? -1 : 2);
  }
  assert.deepEqual(T.names(['bounty']), ['Bounty']);
});

test('in every bot match the bounty is on a living cart with the longest chain, and it shows up often enough', () => {
  let had = 0, paid = 0; const n = simN(24, 8);
  for (let seed = 1; seed <= n; seed++) {
    const S = C.create({n: 5, seed, human: -1, map: MAPS[seed % MAPS.length], mode: seed % 2 ? 'last' : 'ffa'});
    while (!S.over && S.t < 300) { C.step(S); const b = S.carts[S.bounty], top = Math.max(...S.carts.filter(c => c.alive).map(c => c.chain)); if (!b) assert.ok(top < 2); else assert.ok(b.alive && b.chain === top); }
    had += S.ev.some(e => e.k === 'bounty'); paid += S.ev.filter(e => e.k === 'kill' && e.tricks.includes('bounty')).length;
  }
  assert.ok(had > n * .7, `only in ${had} of ${n}`); assert.ok(paid > n * .3, `claimed ${paid} times`);
});

test('rules from another player: only names that exist', () => {
  assert.deepEqual(R.clean(['one', 'nope', 'ice', '__proto__', 'ice']), ['ice', 'one']); for (const bad of [null, 'ice', {ice: 1}, 7]) assert.deepEqual(R.clean(bad), []);
  assert.deepEqual(C.create({rules: ['toString']}).rules, {}); assert.equal(C.create({rules: 'tiny'}).rad, C.RAD);
});

test('double knockback, tiny carts, all ice and one life do what they say', () => {
  assert.equal(C.create({rules: ['knock']}).tune.knock, C.TUNE.knock * 2); assert.equal(C.create({}).tune.knock, C.TUNE.knock);
  assert.ok(C.create({rules: ['one']}).carts.every(c => c.lives === 1)); assert.ok(C.create({mode: 'ffa', rules: ['one']}).carts.every(c => c.lives === C.LIVES));
  for (const map of MAPS) { const S = C.create({map, rules: ['ice'], seed: 2}); for (let i = 0; i < 3000 && !S.over; i++) { C.step(S); for (const c of S.carts) if (c.alive && c.on) assert.ok(['ice', 'fresh'].includes(c.on), `${map}: ${c.on}`); } assert.ok(!S.ev.some(e => e.k === 'rain' || e.k === 'bell')); }
  // tiny carts fit past each other, and touch the wall later
  const S = C.create({rules: ['tiny']}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 2, z: -20, vx: 0, vz: 0})); C.step(S, still); assert.ok(!S.ev.some(e => e.k === 'bump')); assert.equal(S.carts[1].x, -18);
  Object.assign(S.carts[0], {x: 0, z: 27, vx: 0, vz: 9}); C.step(S, still); assert.ok(Math.abs(CartMaps.near(S.map, S.carts[0].x, S.carts[0].z).d - S.rad) < .2);
});

for (const rules of [['knock'], ['tiny'], ['ice'], ['one'], ['knock', 'tiny', 'ice', 'one']]) test(`bots can play with ${rules.join(' + ')}, on every map`, () => {
  let time = 0, by = 0, all = 0; const n = simN(8, 5);
  for (const map of MAPS) for (let seed = 1; seed <= n; seed++) {
    const S = C.create({n: 5, seed, human: -1, map, rules}); while (!S.over && S.t < 300) { C.step(S); for (const c of S.carts) assert.ok(!c.alive || CartMaps.near(map, c.x, c.z).d > S.rad - .15, `${map} ${seed}: a cart left the arena`); }
    assert.ok(S.over, `${map} ${seed} never ended`); time += S.t; for (const e of S.ev) if (e.k === 'kill') { all++; by += e.by >= 0; }
  }
  const t = time / n / MAPS.length; if (process.env.SHOW) console.log(rules, t.toFixed(0), 's', (by / all).toFixed(2), 'by a ram');
  assert.ok(t > 20 && t < 130, `average match is ${t.toFixed(0)} s`); assert.ok(by / all > .6, `only ${by} of ${all} wrecks by a ram`);
});

test('a guest plays with the rules of the host, and sees the same bounty', () => {
  const rules = ['knock', 'tiny', 'one'], p = new N.Practice({n: 5, seed: 4, skill: 1, rules}, 100, {rnd: () => .5}); let seen = 0;
  assert.equal(p.S.rad, p.host.S.rad); assert.equal(p.S.tune.knock, p.host.S.tune.knock); assert.equal(p.S.carts[0].lives, 1);
  const h = new N.Host({n: 5, seed: 3, rules}, () => {}), g = new N.Guest(h.opts, 1, () => {}); h.S.carts[1].chain = 3; R.bounty(h.S); g.state(N.packState(h.S, 5)); assert.equal(g.pull().bounty, 0);
  h.S.carts[0].chain = 4; R.bounty(h.S); g.state(N.packState(h.S, 6)); assert.equal(g.pull().bounty, 1); h.S.bounty = -1; g.state(N.packState(h.S, 7)); assert.equal(g.pull().bounty, -1);
  const q = new N.Practice({n: 5, seed: 6, skill: 1}, 100, {rnd: () => .5}); for (let i = 0; !q.S.over && i < 12000; i++) { q.pull(); q.step(N.REST); seen += q.S.ev.filter(e => e.k === 'bounty').length; q.S.ev.length = 0; }
  assert.ok(seen > 0, 'the guest never heard of a bounty');
});

test('whoever takes the cart of a bot does not get its bounty', () => {
  const h = new N.Host({n: 5, seed: 3}, () => {}); h.S.carts[1].chain = 3; R.bounty(h.S); assert.equal(h.S.bounty, 1); assert.equal(h.seat(7), 1); assert.equal(h.S.bounty, -1);
});

test('Crown, Tag Bomb and Infected have no bounty, they have their own target', () => {
  for (const mode of ['crown', 'bomb', 'infect']) { const S = C.create({n: C.MODES[mode].carts, mode, seed: 3, human: -1}); while (!S.over && S.t < 300) { C.step(S); assert.equal(S.bounty, -1); } assert.ok(S.over); }
});
