import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-style.js';
import '../cart-looks.js';
import '../cart-account.js';
const A = globalThis.CartAccount, L = globalThis.CartLooks;

// an account in the cloud, and a device that saves to it. lost: the save arrives, but the answer does not. off: nothing arrives
const cloud = () => ({doc: null, n: 0});
function sync(store, c, {uid = 'me', lost, off, nick} = {}) {
  A.enter(store, uid); const out = A.step(store, c.doc && structuredClone(c.doc), 'id' + c.n++, nick);
  if (out && !off) c.doc = structuredClone(out); if (out && !lost && !off) A.adopt(store, store.sync.sent); return out;
}

test('the first time, what you had goes to the account, and another device gets it', () => {
  const c = cloud(), pc = {style: 9000, own: {color: ['lime']}, look: {color: 'lime'}, vol: 30}, phone = {style: 500, vol: 80};
  sync(pc, c); sync(phone, c); sync(pc, c);
  for (const s of [pc, phone]) { assert.equal(s.style, 9500); assert.deepEqual(s.own, {color: ['lime']}); assert.equal(L.worn(s).color, 'lime'); }
  assert.equal(pc.vol, 30); assert.equal(phone.vol, 80); // settings stay with the device
});

test('two devices earn and spend at the same time, and nothing counts twice', () => {
  const c = cloud(), a = {style: 100000}, b = {}; sync(a, c); sync(b, c); assert.equal(b.style, 100000);
  a.style += 700; b.style += 40; assert.ok(L.buy(b, 'horn', 'bit')); assert.ok(L.buy(a, 'color', 'red'));
  for (let i = 0; i < 3; i++) { sync(a, c); sync(b, c); }
  assert.equal(a.style, 100000 + 740 - 20000); assert.equal(b.style, a.style); assert.deepEqual(a.own, {color: ['red'], horn: ['bit']}); assert.deepEqual(b.own, a.own); assert.equal(L.worn(b).color, 'red'); assert.equal(L.worn(a).horn, 'bit', 'two different slots');
});

test('a save whose answer got lost does not count twice, also when somebody saved after it', () => {
  const c = cloud(), a = {style: 1000}, b = {}; sync(a, c); sync(b, c);
  a.style += 500; sync(a, c, {lost: true}); a.style += 20; b.style += 3; sync(b, c); sync(a, c); sync(b, c);
  assert.equal(a.style, 1523); assert.equal(b.style, 1523); assert.equal(c.doc.style, 1523);
});

test('a save that never arrived is done again', () => {
  const c = cloud(), a = {style: 1000}; sync(a, c); a.style += 500; sync(a, c, {off: true}); a.style += 1; sync(a, c); assert.equal(c.doc.style, 1501);
});

test('what you earn while a save is on its way stays', () => {
  const c = cloud(), a = {style: 1000}; A.enter(a, 'me'); c.doc = A.step(a, null, 'x'); a.style += 25; A.adopt(a, a.sync.sent); assert.equal(a.style, 1025); sync(a, c); assert.equal(c.doc.style, 1025);
});

test('nothing changed: nothing to write', () => { const c = cloud(), a = {style: 5}; sync(a, c); assert.equal(sync(a, c), null); });

test('another account on the same device gets nothing of yours, and yours is still there later', () => {
  const mine = cloud(), other = cloud(), s = {style: 800, own: {color: ['pink']}, look: {color: 'pink'}};
  sync(s, mine); s.style += 50; // not saved yet
  sync(s, other, {uid: 'you'}); assert.equal(s.style, 0); assert.deepEqual(s.own, {}); assert.equal(L.worn(s).color, 'cyan'); s.style += 7; sync(s, other, {uid: 'you'});
  sync(s, mine); assert.equal(s.style, 850); assert.equal(mine.doc.style, 850); assert.equal(L.worn(s).color, 'pink'); assert.equal(other.doc.style, 7);
});

test('a skin that left the shop stays gone, and is paid back once', () => {
  const c = cloud(), s = {style: 10, own: {skin: ['lava']}}; sync(s, c); L.payBack(s); sync(s, c); assert.equal(L.payBack(s), false); assert.equal(c.doc.style, 250010); assert.deepEqual(c.doc.own.skin, []);
});

test('makes something good out of anything, and never goes over what the rules take', () => {
  for (const x of [null, 3, 'x', [], {style: -4, own: [], look: 'x'}, {style: NaN, own: {skin: 'gold', color: [1, null]}, look: {skin: 3}}]) { const t = A.tidy(x); assert.equal(t.style, 0); assert.equal(Object.keys(t.look).length, 0); }
  assert.equal(A.tidy({style: 1e12}).style, 1e8); const c = cloud(), s = {style: 1}; for (let i = 0; i < 50; i++) { s.style++; sync(s, c); } assert.equal(c.doc.ids.length, 20);
});

test('a nickname only comes from the account, and the first one stays', () => {
  const c = cloud(), a = {style: 1, nick: 'Made up'}, b = {style: 1}; sync(a, c); assert.equal(a.nick, undefined); assert.equal(c.doc.look.nick, undefined);
  sync(a, c, {nick: 'Turbo'}); assert.equal(a.nick, 'Turbo'); assert.equal(c.doc.look.nick, 'Turbo'); assert.deepEqual(Object.keys(c.doc).sort(), ['ids', 'look', 'own', 'style']);
  sync(b, c, {nick: 'Other'}); assert.equal(b.nick, 'Turbo'); b.nick = 'Trick'; sync(b, c); assert.equal(b.nick, 'Turbo'); assert.equal(c.doc.look.nick, 'Turbo');
  b.style += 50000; L.buy(b, 'color', 'red'); sync(b, c); sync(a, c); assert.equal(a.nick, 'Turbo'); assert.equal(L.worn(a).color, 'red'); assert.equal('nick' in (a.look || {}), false); assert.equal(sync(a, c), null);
});

test('a nickname whose answer got lost is still yours, and another account does not get it', () => {
  const c = cloud(), d = cloud(), s = {style: 1}; sync(s, c); sync(s, c, {nick: 'Late', lost: true}); assert.equal(s.nick, undefined); sync(s, c); assert.equal(s.nick, 'Late');
  sync(s, d, {uid: 'you'}); assert.equal(s.nick, undefined); sync(s, c); assert.equal(s.nick, 'Late');
});

test('nicknames that look the same count as the same', () => {
  assert.equal(A.key('Turbo'), A.key('turbo')); assert.equal(A.key('Tur bo'), 'turbo'); assert.equal(A.key('ab'), ''); assert.equal(A.cleanNick('<b>Zoë</b> the Great'), 'bZobtheGre'); assert.notEqual(A.key('Turbo'), A.key('Turbo2'));
  assert.equal(A.ok('Bumper'), true); assert.equal(A.ok('ab'), false); assert.equal(A.ok('Turbo!'), false); assert.equal(A.ok('abcd'), true);
});
test('a default nickname is Bumper plus 4 digits, and it is valid', () => {
  assert.equal(A.fresh(() => 0), 'Bumper0000'); assert.equal(A.fresh(() => 0.9999), 'Bumper9999');
  for (let i = 0; i < 20; i++) assert.equal(A.ok(A.fresh()), true);
  assert.equal(A.oldKey('Tur bo'), 'turbo');
});
test('an invalid saved nickname is dropped from the account save', () => {
  const s = {style: 10, look: {nick: 'ab', color: 'lime'}, nick: 'ab'};
  const t = A.tidy(s); assert.equal(t.look.nick, undefined); assert.equal(t.look.color, 'lime');
  const c = cloud(); sync({style: 10, look: {nick: 'Go'}, nick: 'Go'}, c); assert.equal(c.doc.look.nick, undefined);
});
