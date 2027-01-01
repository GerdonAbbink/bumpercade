// Bots play whole matches. Catches a change that makes matches endless, too short, or wrecks too rare.
// One test file per map and bot level, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-fun.js';
import '../../../cart-sim.js';
import {n, full} from './size.mjs';
const C = globalThis.CartSim;

export function match(seed, skill, map = 'fair') {
  const S = C.create({n: 5, seed, skill, human: -1, map}), wrecks = {crash: 0, zone: 0, fall: 0};
  while (!S.over && S.t < 300) C.step(S);
  for (const e of S.ev) if (e.k === 'kill') wrecks[e.how]++;
  return {S, wrecks};
}

export const checkLevel = (name, skill, map = 'fair') => test(`${name} bots on ${CartMaps.MAPS[map].name}: matches end, and rams decide them`, () => {
  const N = n(40, 16); let time = 0, crash = 0, zone = 0;
  for (let seed = 1; seed <= N; seed++) {
    const {S, wrecks} = match(seed, skill, map);
    assert.ok(S.over, `seed ${seed} never ended`);
    for (const c of S.carts) assert.ok(Number.isFinite(c.x + c.z + c.vx + c.vz + c.head), `seed ${seed} lost cart ${c.id}`);
    time += S.t; crash += wrecks.crash + wrecks.fall; zone += wrecks.zone;
  }
  // 16 matches wander more than 40, so small gets a slightly wider average window
  const lo = full ? 55 : 50, hi = full ? 130 : 140;
  assert.ok(time / N > lo && time / N < hi, `average match is ${(time / N).toFixed(1)} s`);
  assert.ok(crash > zone, `red walls ${crash}, ring ${zone}`);
});

