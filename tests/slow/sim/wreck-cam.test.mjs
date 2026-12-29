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
import '../../../cart-wreck.js';
import {n} from './size.mjs';
const C = globalThis.CartSim, M = globalThis.CartMaps, N = globalThis.CartNet, W = globalThis.CartWreck, LONG = Math.round((W.BEFORE + W.AFTER) / C.DT) + 1;

// bots play a whole match, the tape runs along
function match(o) {
  const S = C.create(o), tape = W.recorder(), kills = [];
  for (let i = 0; !S.over && i < 30000; i++) { C.step(S); tape.add(S); kills.push(...S.ev.filter(e => e.k === 'kill')); S.ev.length = 0; }
  assert.ok(S.over); return {S, tape, kills};
}
const all = f => f.frames.every(q => q.carts.every(c => Number.isFinite(c.x + c.y + c.z + c.head)));

for (const map of M.ids()) test(`the film shows the last wreck of the match, and the camera sees it: ${map}`, () => {
  for (const mode of ['last', 'team', 'bomb']) for (let seed = 1; seed <= n(3, 1); seed++) {
    const {S, tape, kills} = match({n: C.MODES[mode].carts, seed, map, mode}), before = JSON.stringify(S), f = tape.take(false), e = kills.pop();
    assert.deepEqual(f.e, e); assert.equal(f.frames.length, LONG); assert.ok(all(f));
    assert.ok(f.frames[f.at - 1].carts[e.id].alive && !f.frames[f.at].carts[e.id].alive);
    for (let i = 1; i < LONG; i++) for (const c of f.frames[i].carts) { const o = f.frames[i - 1].carts[c.id]; if (c.alive && o.alive) assert.ok(Math.hypot(c.x - o.x, c.z - o.z) < 2.5, 'a cart jumps'); }
    const q = W.spot(f), x = e.x + Math.sin(q.a) * q.d * .8, z = e.z + Math.cos(q.a) * q.d * .8;
    assert.ok(q.d >= 3.5 && M.near(map, x, z).d > 0, `camera outside the map, seed ${seed}`);
    assert.equal(JSON.stringify(S), before); // the real match does not change
  }
});

test('when you are out first, you see your own wreck, with what came after it', () => {
  const {tape, kills} = match({n: 5, seed: 2}), mine = kills.filter(e => e.id === 0).pop(), f = tape.take(true);
  assert.deepEqual(f.e, mine); assert.equal(f.frames.length, LONG);
});

test('no wreck, no film; and a new match starts with an empty tape', () => {
  const tape = W.recorder(), S = C.create({seed: 1}); C.step(S); tape.add(S); assert.equal(tape.take(false), null);
  const m = match({n: 5, seed: 1}); assert.ok(m.tape.take(false)); m.tape.clear(); assert.equal(m.tape.take(false), null);
});

test('a guest with lag gets a film too', () => {
  let s = 5; const p = new N.Practice({n: 5, seed: 3}, 100, {rnd: () => (s = s * 16807 % 2147483647) / 2147483647}), tape = W.recorder(); let last = null;
  for (let i = 0; !p.S.over && i < 12000; i++) { const S = p.pull(); p.step(N.REST); tape.add(p.S, p.off); last = S.ev.filter(e => e.k === 'kill').pop() || last; S.ev.length = 0; }
  const f = tape.take(false); assert.ok(p.S.over && f && all(f)); assert.deepEqual(f.e, last); assert.equal(f.frames.length, LONG);
});

test('a film frame is smaller than a full match copy, and still shows the carts', () => {
  const S = C.create({n: 5, seed: 2, map: 'fair'}); for (let i = 0; i < 180; i++) C.step(S);
  S.carts[0].ai.leap = {x: 3, z: 4}; S.carts[0].paid[1] = 9;
  const full = JSON.stringify(C.copy(S)), thin = JSON.stringify(W.snap(S)), f = W.snap(S);
  assert.ok(thin.length < full.length, `${thin.length} vs ${full.length}`);
  assert.equal(f.carts[0].ai, undefined); assert.equal(f.carts[0].paid, undefined);
  assert.equal(f.carts.length, S.carts.length); assert.equal(f.carts[0].x, S.carts[0].x); assert.equal(f.items.length, S.items.length);
  const {tape} = match({n: 5, seed: 2}), film = tape.take(false);
  assert.ok(film.frames.every(q => q.carts.every(c => Number.isFinite(c.x + c.z + c.head))));
  assert.ok(JSON.stringify(film.frames[0]).length < full.length);
});

test('it is slow around the hit and short as a whole', () => {
  let t = 0; for (let i = 0; i < LONG; i++) t += C.DT / W.speed(i * C.DT - W.BEFORE);
  assert.ok(W.speed(0) < .5 && t > 3 && t < 6, `${t} seconds`);
});

test('Race has no wreck cam, and the film still reads who wrecked whom', () => {
  const page = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8'), fn = page.match(/function startFilm\(\) \{[\s\S]*?\n\}/)[0], code = fn.replace(/\/\/.*$/gm, '');
  assert.match(code, /if \(S\.mode === 'race'\) return false/); assert.match(code, /const \{id, by\} = f\.e/); assert.match(code, /NAMES\[id\]/);
});
