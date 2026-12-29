import test from 'node:test';
import assert from 'node:assert/strict';
import './bots.mjs';
import '../../../cart-net.js';
import '../../../cart-bet.js';
const C = globalThis.CartSim, B = globalThis.CartBet, N = globalThis.CartNet;

// bots play on until cart 0 is out for good, in the first match where at least `left` others are still in then
function out(mode = 'last', left = 1) {
  for (let seed = 1; ; seed++) { const S = C.create({n: 5, seed, mode}); while (!S.over && S.carts[0].lives) C.step(S); if (!S.over && S.carts.filter(c => c.lives > 0).length >= left) return S; }
}
const end = S => { while (!S.over) C.step(S); return S; };

for (const mode of ['last', 'bomb']) test(`the right bet pays once, a wrong one pays nothing: ${mode}`, () => {
  const S = out(mode), E = end(C.copy(S));
  for (const c of S.carts.filter(c => c.lives > 0)) {
    const b = B.slip(); b.open(); assert.ok(b.choose(S, c.id)); assert.equal(b.settle(S), 0); // not over yet
    assert.equal(b.settle(E), c.id === E.winner ? B.PAY : 0); assert.equal(b.settle(E), 0);
    assert.match(b.words(['You', 'A', 'B', 'C', 'D']), c.id === E.winner ? /right/ : /wrong/);
  }
});

test('you bet only when you are out, once, in time, and on a cart that is still in', () => {
  const S = out(), l = S.carts.filter(c => c.lives > 0).map(c => c.id), b = B.slip();
  assert.equal(b.choose(S, l[0]), false); b.open();
  for (const i of [0, -1, 9, NaN]) assert.equal(b.choose(S, i), false);
  assert.ok(b.choose(S, l[0])); assert.equal(b.choose(S, l[1]), false); assert.equal(b.pick, l[0]);
  const late = B.slip(); late.open(); late.tick(B.TIME + 1); assert.equal(late.choose(S, l[0]), false);
  const over = B.slip(); over.open(); assert.equal(over.choose(end(C.copy(S)), l[0]), false);
});

test('you watch your own wreck first, then the cart you bet on, and another one when it is out', () => {
  const S = out(), l = S.carts.filter(c => c.lives > 0).map(c => c.id), b = B.slip(); b.open(); b.choose(S, l[1]); assert.equal(b.watch(S), 0);
  b.tick(B.LOOK); assert.equal(b.watch(S), l[1]); S.carts[l[1]].lives = 0; assert.equal(b.watch(S), l[0]);
});

test('the arrows go round the carts that are still in, and leave the bet alone', () => {
  const S = out('last', 3), l = S.carts.filter(c => c.lives > 0).map(c => c.id), b = B.slip(); assert.ok(l.length > 2); assert.equal(b.step(S, 1), false);
  b.open(); assert.equal(b.step(S, 1), false); b.tick(B.LOOK); assert.equal(b.watch(S), l[0]); // your own wreck first
  for (const i of [...l.slice(1), l[0]]) { assert.ok(b.step(S, 1)); assert.equal(b.watch(S), i); }
  assert.ok(b.step(S, -1)); assert.equal(b.watch(S), l.at(-1)); assert.equal(b.pick, -1);
  assert.ok(b.choose(S, l[0])); assert.equal(b.watch(S), l[0]); b.step(S, 1); assert.equal(b.watch(S), l[1]); assert.equal(b.pick, l[0]);
  S.carts[l[1]].lives = 0; assert.equal(b.watch(S), l[0]); // the one you watched is out: back to your bet
  for (const i of l.slice(1)) S.carts[i].lives = 0; assert.equal(b.step(S, 1), false);
});

test('a guest online sees the same winner as the host, so the bet is right there too', () => {
  let s = 5; const p = new N.Practice({n: 5, seed: 3}, 100, {rnd: () => (s = s * 16807 % 2147483647) / 2147483647}), b = B.slip(); let truth = -1;
  for (let i = 0; !p.S.over && i < 12000; i++) { const S = p.pull(); p.step(N.REST); if (!b.on && !S.carts[0].lives) { b.open(); const h = p.host.S, w = end(C.copy(h)).winner; b.choose(S, N.swap(w, 1)); } S.ev.length = 0; }
  assert.ok(p.S.over && b.on); truth = N.swap(p.host.S.winner, 1); assert.equal(b.settle(p.S), b.pick === truth ? B.PAY : 0); assert.equal(p.S.winner, truth);
});
