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
const C = globalThis.CartSim, N = globalThis.CartNet;
const make = (mode, o = {}) => C.create({n: C.MODES[mode].carts, human: -1, mode, ...o});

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
