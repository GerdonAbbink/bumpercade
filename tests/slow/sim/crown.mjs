// Crown, Tag Bomb and Infected bots on one map.
// One test file per map, because the runner plays separate files side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-rules.js';
import '../../../cart-sim.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, G = globalThis.CartModes;
const make = (mode, o = {}) => C.create({n: C.MODES[mode].carts, human: -1, mode, ...o}), count = (S, k) => S.ev.filter(e => e.k === k).length;

export const checkMap = map => {
  test(`Crown on ${map}: bots fight for it, and the one who held it longest wins`, () => {
    let taken = 0, goal = 0; const seeds = n(6, 2); for (let seed = 1; seed <= seeds; seed++) {
      const S = make('crown', {seed, map}); while (!S.over && S.t < 300) C.step(S);
      assert.ok(S.over && S.t <= S.end + .1); const l = C.ranks(S); assert.equal(l[0].id, S.winner); assert.deepEqual(l.map(c => c.place), [1, 2, 3, 4, 5]);
      assert.ok(l.every(c => c.pts <= l[0].pts && c.lives === C.LIVES)); assert.ok(l[0].pts >= G.CROWN.win || S.t >= S.end); taken += count(S, 'crown'); goal += l[0].pts;
    }
    assert.ok(taken / seeds > 8, `taken ${taken} times`); assert.ok(goal / seeds > 30, `the best holds it for ${goal / seeds} s`);
  });
  test(`Tag Bomb on ${map}: only the bomb takes lives, and the match ends`, () => {
    let pass = 0, time = 0; const seeds = 12; /* one match takes 130 to 245 s, so a few say little */ for (let seed = 1; seed <= seeds; seed++) {
      const S = make('bomb', {seed, map}); while (!S.over && S.t < 400) C.step(S); assert.ok(S.over, `seed ${seed} never ended`);
      const gone = S.carts.reduce((n, c) => n + C.LIVES - c.lives, 0); assert.equal(gone, count(S, 'boom')); assert.equal(gone, S.ev.filter(e => e.k === 'kill' && e.cost).length);
      assert.deepEqual(S.carts.filter(c => c.lives > 0).map(c => c.id), [S.winner]); assert.deepEqual(S.carts.map(c => c.place).sort(), [1, 2, 3, 4, 5]); pass += count(S, 'pass'); time += S.t;
    }
    assert.ok(pass / seeds > 8, `passed ${pass} times`); assert.ok(time / seeds > 80 && time / seeds < 200, `takes ${time / seeds} s`);
  });
  test(`Infected on ${map}: wrecked carts join the hunt, and never come back clean`, () => {
    let sick = 0; const seeds = n(8, 2); for (let seed = 1; seed <= seeds; seed++) {
      const S = make('infect', {seed, map}); let hunters = 1; while (!S.over && S.t < 300) { C.step(S); const n = S.carts.filter(c => c.team).length; assert.ok(n >= hunters); hunters = n; }
      const left = G.clean(S), first = S.carts[S.game.first]; assert.ok(S.over && left.length >= 1 && S.carts.every(c => c.lives === C.LIVES)); sick += count(S, 'sick');
      for (const c of S.carts) assert.equal(c.place === 1, !c.team || c === first && left.length === 1); assert.ok(left.some(c => c.id === S.winner));
      for (const e of S.ev) if (e.k === 'spin') assert.notEqual(e.id, e.by);
    }
    assert.ok(sick / seeds > 1.5, `${sick} infected`);
  });
};
