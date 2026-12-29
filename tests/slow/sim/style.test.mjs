import test from 'node:test';
import assert from 'node:assert/strict';
import '../../../cart-maps.js';
import '../../../cart-style.js';
import '../../../cart-power.js';
import '../../../cart-rules.js';
import '../../../cart-modes.js';
import '../../../cart-height.js';
import '../../../cart-sim.js';
import '../../../cart-net.js';
import {full} from './size.mjs';
const C = globalThis.CartSim, T = globalThis.CartStyle, N = globalThis.CartNet;
const still = {mx: 0, mz: 0, ram: false}, all = I => ({0: still, 1: still, 2: still, 3: still, 4: still, ...I});

// a match in which cart 0 stands in front of cart 1, and 1 stands in front of the red wall
function duel(o = {}) {
  const S = C.create({seed: 1, ...o}); S.items = []; S.carts.forEach((c, i) => Object.assign(c, {x: -20 + i * 6, z: -22, prot: 0, vx: 0, vz: 0}));
  const [a, b] = S.carts, set = () => { Object.assign(a, {x: 0, z: 17, head: 0, ramCd: 0, vx: 0, vz: 0, ramT: 0}); Object.assign(b, {x: 0, z: 20.5, head: 0, vx: 0, vz: 0, spinT: 0, immT: 0, prot: 0}); };
  set(); return {S, a, b, set, go() { for (let i = 0; i < 90; i++) C.step(S, all({0: {mx: 0, mz: 1, ram: i === 0}})); }};
}
// wrecks without driving: cart k rammed v at time t, and v crashes
function wreck(S, k, v, t, how = 'crash') { S.t = t; S.carts[k].ramNo++; T.ram(S, S.carts[k], S.carts[v]); return T.wreck(S, S.carts[k], S.carts[v], how); }

test('a ram into the red wall pays 25, then 200 for the wreck', () => {
  const {S, a, go} = duel(); go(); const k = S.ev.find(e => e.k === 'kill'), spin = S.ev.find(e => e.k === 'spin');
  assert.deepEqual([k.id, k.by, k.how, k.pts, k.mult, k.tricks], [1, 0, 'crash', 200, 1, []]);
  assert.equal(spin.flank, 'back'); assert.equal(spin.pts, 55); assert.equal(a.style, 255); assert.equal(a.chain, 1); // 25 ram + 30 back, wreck still 200
});

test('every wreck in the same life pays more, up to x3, and a new life starts again', () => {
  const S = C.create({}), x = []; for (let i = 0; i < 7; i++) x.push(wreck(S, 0, 1 + i % 4, i * 10).mult);
  assert.deepEqual(x, [1, 1.5, 2, 2.5, 3, 3, 3]); assert.equal(S.carts[0].best, 7);
  T.life(S.carts[0]); assert.equal(T.next(S.carts[0]), 1); assert.equal(S.carts[0].best, 7); assert.ok(S.carts[0].style > 0);
});

test('the example in the notes: second wreck in a life, red wall, 2 seconds after the first, is 450', () => {
  const S = C.create({}); wreck(S, 0, 1, 10); assert.deepEqual(wreck(S, 0, 2, 12), {pts: 450, mult: 1.5, tricks: ['rush']});
});

test('the same victim pays ram points once every 3 seconds', () => {
  const S = C.create({}), [a, b, c] = S.carts; S.t = 5; assert.equal(T.ram(S, a, b), 25); S.t = 7; assert.equal(T.ram(S, a, b), 0); assert.equal(T.ram(S, a, c), 25); S.t = 8; assert.equal(T.ram(S, a, b), 25);
});

test('tricks: each one counts when it should', () => {
  const one = f => { const S = C.create({}), [a, b] = S.carts; S.t = 20; a.ramNo++; f(S, a, b); return T.wreck(S, a, b, 'crash').tricks; };
  assert.deepEqual(one((S, a, b) => T.ram(S, a, b)), []);
  assert.deepEqual(one((S, a, b) => { a.arc = -.8; T.ram(S, a, b); }), ['side']);
  assert.deepEqual(one((S, a, b) => { a.slide = true; T.ram(S, a, b); }), ['slip']);
  assert.deepEqual(one((S, a, b) => { T.ram(S, a, b); b.pin = true; }), ['pin']);
  assert.deepEqual(one((S, a, b) => { a.foe = 1; T.ram(S, a, b); }), ['back']);
  assert.deepEqual(one((S, a, b) => { T.ram(S, a, b); S.zone = 5; a.x = 9; }), ['photo']);
  assert.deepEqual(one((S, a, b) => { T.ram(S, a, b); T.ram(S, a, S.carts[2]); T.wreck(S, a, S.carts[2], 'zone'); }), ['two', 'rush']);
});

test('a cart that is wrecked itself still gets points, but no chain', () => {
  const S = C.create({}), a = S.carts[0]; S.t = 9; T.ram(S, a, S.carts[1]); a.alive = false; const r = T.wreck(S, a, S.carts[1], 'crash'); assert.equal(r.pts, 200); assert.equal(a.chain, 0);
});

test('first place gets 1,000, and the bank never takes the same style twice', () => {
  const S = C.create({}); S.carts[2].place = 1; T.win(S); assert.deepEqual(S.carts.map(c => c.style), [0, 0, 1000, 0, 0]);
  assert.equal(T.due({style: 700}, 0), 700); assert.equal(T.due({style: 1200}, 700), 500); assert.equal(T.due({style: 1200}, 1200), 0);
  assert.equal(T.due({style: 4e9}, 0), T.MOST); assert.equal(T.due({style: NaN}, 0), 0); assert.equal(T.bank('x'), 0); assert.equal(T.bank(-4), 0);
});

test('names of tricks that another player sends are checked', () => { assert.deepEqual(T.names(['pin', 'toString', 5, '<b>']), ['Pinball']); assert.deepEqual(T.names('pin'), []); });

test('online: only the host counts, the guest sees the same style in the end', () => {
  for (const seed of full ? [2, 5] : [2]) {
    const p = new N.Practice({n: 5, seed, skill: 1}, 100, {rnd: () => .5}), brain = C.create({n: 5, seed}); let last = 0;
    for (let i = 0; !p.S.over && i < 12000; i++) {
      const S = p.pull(); assert.ok(S.carts[0].style >= last, 'style went down'); last = S.carts[0].style;
      brain.t = S.t; brain.zone = S.zone; brain.items = S.items; S.carts.forEach((c, k) => brain.carts[k] = {...c, ai: brain.carts[k].ai});
      p.step(S.carts[0].alive ? C.bot(brain, brain.carts[0], C.DT) : N.REST); S.ev.length = 0;
    }
    assert.ok(p.S.over);
    p.host.S.carts.forEach((c, i) => { const g = p.S.carts[N.swap(i, 1)]; assert.deepEqual([g.style, g.chain, g.best], [c.style, c.chain, c.best]); });
    assert.ok(p.host.S.carts.some(c => c.style >= 1000));
  }
});

test('a guest who takes the cart of a bot starts at zero', () => {
  const h = new N.Host({n: 5, seed: 3}, () => {}); h.S.carts.forEach(c => { c.style = 900; c.chain = 3; }); const i = h.seat(4); assert.equal(h.S.carts[i].style, 0); assert.equal(h.S.carts[i].chain, 0);
});

test('air time pays when you land, from half a second, but not when you land spinning', () => {
  const S = C.create({}), c = S.carts[0]; assert.deepEqual([.4, .5, .7, 1].map(t => T.fly(S, c, t)), [0, 15, 20, 30]); assert.equal(c.style, 65);
  c.spinT = 1; assert.equal(T.fly(S, c, 1), 0); c.spinT = 0; S.guess = true; assert.equal(T.fly(S, c, 1), 0); assert.equal(c.style, 65);
});

test('a ram out of a jump pays 25 extra, and the same victim only once every 3 seconds', () => {
  const S = C.create({}), [a, b] = S.carts; b.prot = 0; S.t = 5; a.jumpT = .3; assert.equal(T.ram(S, a, b), 50); S.t = 7; assert.equal(T.ram(S, a, b), 0); S.t = 8; assert.equal(T.ram(S, a, b), 50); assert.equal(a.style, 100);
  S.t = 20; assert.equal(T.ram(S, a, b, true), 25, 'the ball does not jump'); a.jumpT = 0; assert.equal(T.bump(S, a, b), 0); a.jumpT = .3; b.prot = 1; assert.equal(T.bump(S, a, b), 0);
});
