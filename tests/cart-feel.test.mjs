import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-look.js';
const C = globalThis.CartSim, L = globalThis.CartLook, deg = r => r / L.DEG;

// one cart at full speed that holds the stick at `steer` degrees; returns what happened over a ram's length
function corner({steer, ram}) {
  const S = C.create({n: 2, seed: 1}), [c, other] = S.carts, lean = {a: 0, v: 0};
  Object.assign(c, {x: -20, z: -20, head: 0, vx: 0, vz: 11}); Object.assign(other, {x: 24, z: 24, prot: 99});
  const out = {ahead: 0, tilt: 0}, a = steer * L.DEG;
  for (let i = 0; i < 27; i++) {
    C.step(S, {0: {mx: Math.sin(a), mz: Math.cos(a), ram: ram && i === 0}, 1: {mx: 0, mz: 0}});
    out.ahead = Math.max(out.ahead, Math.abs(deg(C.wrap(c.head - Math.atan2(c.vx, c.vz)))));
    out.tilt = Math.max(out.tilt, Math.abs(deg(L.step(lean, L.want(c, S.tune, 6), C.DT))));
  }
  return {...out, nose: deg(c.head), travel: deg(Math.atan2(c.vx, c.vz))};
}

test('a ram can take a tight corner, on both sides', () => {
  for (const s of [1, -1]) {
    const r = corner({steer: 90 * s, ram: true});
    assert.ok(r.travel * s > 55, `only turned ${r.travel.toFixed(0)} degrees`);
    assert.ok(r.ahead > 8 && r.ahead < 18, `nose is ${r.ahead.toFixed(0)} degrees ahead of the slide`);
  }
});

test('tight ram corners tilt softly, normal corners barely, straight rams not at all', () => {
  const tight = corner({steer: 90, ram: true}).tilt, normal = corner({steer: 90, ram: false}).tilt;
  assert.ok(tight > 4 && tight < 7.5, `tight ram: ${tight.toFixed(1)}`);
  assert.ok(normal < 2.6, `normal: ${normal.toFixed(1)}`);
  assert.equal(corner({steer: 0, ram: true}).tilt, 0);
});

test('the tilt leans to the outside of the corner', () => {
  const c = {vx: 0, vz: 14, ramT: .3, spinT: 0, turn: C.TUNE.ramTurn}; // turning left, so the right side goes down
  assert.ok(L.want(c, C.TUNE, 6) > 0);
});

test('a tilted cart never passes 12 degrees and settles after one small wobble, also at 20 frames a second', () => {
  for (const dt of [1 / 120, 1 / 60, 1 / 20]) {
    const s = {a: 0, v: 0}; let top = 0, low = 0;
    for (let t = 0; t < .5; t += dt) top = Math.max(top, L.step(s, L.CAP, dt));
    for (let t = 0; t < 1; t += dt) low = Math.min(low, L.step(s, 0, dt));
    assert.ok(deg(top) <= 12.001);
    assert.ok(deg(low) < -.5 && deg(low) > -4, `wobble ${deg(low).toFixed(1)}`);
    assert.ok(Math.abs(deg(s.a)) < .2, `still ${deg(s.a).toFixed(2)} after a second`);
  }
});
