// Free-for-all and Teams: endless lives, a clock, most wrecks wins.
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
import {n as simN} from './size.mjs';
const C = globalThis.CartSim, N = globalThis.CartNet, MAPS = CartMaps.ids();
const make = (mode, o = {}) => C.create({n: C.MODES[mode].carts, human: -1, mode, ...o});

for (const mode of ['ffa', 'team']) test(`${C.MODES[mode].name}: ends on time, nobody runs out of lives, and there is enough to do`, () => {
  let kills = 0, n = 0;
  for (const map of MAPS) for (let seed = 1; seed <= simN(6, 5); seed++) {
    const S = make(mode, {seed, map}); let spin = 0;
    while (!S.over && S.t < 300) { C.step(S); if (S.t < S.ring) assert.equal(S.zone, S.wide); }
    assert.ok(S.over && Math.abs(S.t - S.end) < .1, `${map} ${seed} stopped at ${S.t}`);
    for (const c of S.carts) { assert.equal(c.lives, C.LIVES); assert.ok(c.place > 0 && Number.isFinite(c.x + c.z)); }
    for (const e of S.ev) if (e.k === 'spin' || e.k === 'kill' && e.by >= 0) { spin++; if (mode === 'team') assert.notEqual(S.carts[e.id].team, S.carts[e.by].team); }
    assert.ok(spin > 5); assert.equal(S.ev.filter(e => e.k === 'over').length, 1);
    const l = C.ranks(S); assert.equal(l[0].id, S.winner);
    if (mode === 'team') { const t = l[0].team; assert.ok(C.teamKills(S, t) >= C.teamKills(S, 1 - t)); assert.deepEqual(S.carts.map(c => c.place), S.carts.map(c => c.team === t ? 1 : 2)); }
    else { assert.ok(S.carts.every(c => c.kills <= l[0].kills)); assert.deepEqual(l.map(c => c.place), [1, 2, 3, 4, 5]); }
    kills += S.carts.reduce((a, c) => a + c.kills, 0); n++;
  }
  assert.ok(kills / n > 6, `only ${(kills / n).toFixed(1)} wrecks a match`);
});

test('ramming a teammate pushes, but does not spin', () => {
  for (const [other, spins] of [[2, false], [1, true]]) {
    const S = make('team'), a = S.carts[0], b = S.carts[other]; S.carts.forEach((c, i) => Object.assign(c, {x: 20, z: -20 + i * 6, prot: 0}));
    Object.assign(a, {x: 5, z: -20, head: 0, vx: 0, vz: 18, ramT: .4}); Object.assign(b, {x: 5, z: -17.6, head: 0, vx: 0, vz: 0});
    const still = Object.fromEntries(S.carts.map(c => [c.id, N.REST])); C.step(S, still);
    assert.equal(S.ev.some(e => e.k === 'spin' && e.id === other), spins); assert.ok(b.vz > 5);
  }
});

test('a mode that does not exist becomes Last standing', () => { for (const mode of ['nope', 'toString', '__proto__', null]) assert.equal(C.create({mode}).mode, 'last'); });

test('the flag mode keeps id flag and shows CTF in the UI', () => {
  assert.equal(C.MODES.flag.name, 'CTF');
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8');
  assert.match(page, /data-k="\$\{k\}">\$\{m\.name\}/);
  assert.doesNotMatch(page, /Capture the Flag/);
});

test('with fake lag a guest is on its own team, and sees the same winner', () => {
  const p = new N.Practice({n: 6, seed: 4, skill: 1, mode: 'team'}, 100, {rnd: () => .5});
  assert.equal(p.S.carts[0].team, p.host.S.carts[1].team); assert.equal(p.S.carts[1].team, p.host.S.carts[0].team);
  for (let i = 0; !p.S.over && i < 12000; i++) { p.pull(); p.step(N.REST); p.S.ev.length = 0; }
  assert.ok(p.host.S.over); p.pull(); assert.equal(p.S.winner, N.swap(p.host.S.winner, 1));
  assert.deepEqual(C.ranks(p.S).map(c => N.swap(c.id, 1)), C.ranks(p.host.S).map(c => c.id));
});
