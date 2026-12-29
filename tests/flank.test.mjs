import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';

const T = globalThis.CartStyle, C = globalThis.CartSim;

test('flank angle: under 50 head-on, 50 to 130 side, over 130 back', () => {
  const v = {x: 0, z: 0, head: 0};
  assert.equal(T.kind(v, {x: 0, z: 2}), '');
  assert.ok(T.angle(v, {x: 0, z: 2}) < 50);
  assert.equal(T.kind(v, {x: 2, z: 0}), 'side');
  assert.ok(T.angle(v, {x: 2, z: 0}) >= 50 && T.angle(v, {x: 2, z: 0}) <= 130);
  assert.equal(T.kind(v, {x: -2, z: 0}), 'side');
  assert.equal(T.kind(v, {x: 0, z: -2}), 'back');
  assert.ok(T.angle(v, {x: 0, z: -2}) > 130);
  const edge = Math.tan(50 * Math.PI / 180);
  assert.equal(T.kind(v, {x: edge * 2 - .01, z: 2}), '');
  assert.equal(T.kind(v, {x: edge * 2 + .05, z: 2}), 'side');
});

test('a side ram pays +50 style, a back ram +30, head-on pays none, and a wreck gets no extra +100', () => {
  const hit = place => {
    const S = C.create({n: 2, seed: 1, map: 'fair'}), [w, v] = S.carts; S.t = 3;
    Object.assign(v, {x: 8, z: -8, head: 0}); Object.assign(w, place); w.ramNo++;
    const ram = T.ram(S, w, v), extra = T.flank(S, w, v); return {S, w, v, ram, extra};
  };
  const side = hit({x: 10, z: -8, head: 0});
  assert.equal(side.extra.kind, 'side'); assert.equal(side.ram + side.extra.pts, 75); assert.equal(side.w.style, 75);
  const back = hit({x: 8, z: -10, head: 0});
  assert.equal(back.extra.kind, 'back'); assert.equal(back.ram + back.extra.pts, 55); assert.equal(back.w.style, 55);
  const head = hit({x: 8, z: -6, head: 0});
  assert.equal(head.extra.kind, ''); assert.equal(head.ram, 25); assert.equal(head.w.style, 25);
  T.wreck(side.S, side.w, side.v, 'crash');
  assert.equal(side.w.style, 275); assert.ok(!T.TRICKS.flank);
});

test('the same victim pays flank again after 3 seconds, and a ball or a guess pays none', () => {
  const S = C.create({n: 2, seed: 1}), [w, v] = S.carts;
  Object.assign(v, {x: 0, z: 0, head: 0}); Object.assign(w, {x: 2, z: 0, head: 0});
  S.t = 4; assert.deepEqual(T.flank(S, w, v), {pts: 50, kind: 'side'});
  S.t = 6; assert.deepEqual(T.flank(S, w, v), {pts: 0, kind: ''});
  S.t = 7; assert.deepEqual(T.flank(S, w, v), {pts: 50, kind: 'side'});
  S.guess = true; S.t = 11; assert.deepEqual(T.flank(S, w, v), {pts: 0, kind: ''});
  S.guess = false; assert.deepEqual(T.flank(S, w, v, true), {pts: 0, kind: ''});
});
