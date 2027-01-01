import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-style.js';
import '../cart-looks.js';
import '../cart-account.js';
import {claim, undo, DAY_MOST, GUEST_MOST} from '../server/bank.js';
const A = globalThis.CartAccount, L = globalThis.CartLooks;

// an account in the cloud, and a device that saves to it. lost: the save arrives, but the answer does not. off: nothing arrives. deaf: the Worker pays, but its answer does not arrive
const cloud = () => ({doc: null, n: 0, row: null, day: '2027-01-01'});
let pays = 0;
const earn = (s, n) => { s.style += n; s.sync.owe = [...s.sync.owe || [], {id: 'm' + pays++, n}]; }; // a match, signed in
function flush(s, c, deaf) {
  let any = false; for (const i of [...s.sync.owe || []]) {
    const r = claim(c.row, {id: i.id, n: i.n, guest: !!i.guest, once: true}, c.day); if (r.why) continue; any = true;
    if (r.row) { c.row = r.row; c.doc.style += r.give; } if (!deaf) A.paid(s, i.id, r.give);
  }
  return any && !deaf;
}
// what server/bumper.rules says about style: a save can only spend
function rules(old, d) {
  const o = old || {style: 0, own: {}}, less = (a, b) => Object.keys(a.own).flatMap(k => a.own[k].filter(i => !(b.own[k] || []).includes(i)).map(i => [k, i]));
  const spent = less(d, o).reduce((n, [k, i]) => { assert.ok(L.find(k, i), 'not in the Garage: ' + i); return n + L.find(k, i).price; }, 0), back = less(o, d).reduce((n, [k, i]) => n + ((L.GONE[k] || {})[i] || 0), 0);
  assert.equal(d.style, o.style - spent + back, 'the rules refuse this save'); assert.ok(d.style >= 0);
}
function sync(store, c, {uid = 'me', lost, off, nick, deaf} = {}) {
  A.enter(store, uid); const out = A.step(store, c.doc && structuredClone(c.doc), 'id' + c.n++, nick);
  if (out) rules(c.doc, out); if (out && !off) c.doc = structuredClone(out); if (out && !lost && !off) A.adopt(store, store.sync.sent);
  if (!lost && !off && store.sync.owe) { if (flush(store, c, deaf)) sync(store, c, {uid}); } return out;
}

test('the first time, what you had goes to the account, and another device gets it', () => {
  const c = cloud(), pc = {style: 9000, own: {color: ['lime']}, look: {color: 'lime'}, vol: 30}, phone = {style: 500, vol: 80};
  sync(pc, c); sync(phone, c); sync(pc, c);
  for (const s of [pc, phone]) { assert.equal(s.style, 9500); assert.deepEqual(s.own, {color: ['lime']}); assert.equal(L.worn(s).color, 'lime'); }
  assert.equal(pc.vol, 30); assert.equal(phone.vol, 80); // settings stay with the device
});

test('two devices earn and spend at the same time, and nothing counts twice', () => {
  const c = cloud(), a = {style: 100000}, b = {}; sync(a, c); sync(b, c); assert.equal(b.style, 100000);
  earn(a, 700); earn(b, 40); assert.ok(L.buy(b, 'horn', 'bit')); assert.ok(L.buy(a, 'color', 'red'));
  for (let i = 0; i < 3; i++) { sync(a, c); sync(b, c); }
  assert.equal(a.style, 100000 + 740 - 13500); assert.equal(b.style, a.style); assert.deepEqual(a.own, {color: ['red'], horn: ['bit']}); assert.deepEqual(b.own, a.own); assert.equal(L.worn(b).color, 'red'); assert.equal(L.worn(a).horn, 'bit', 'two different slots');
});

test('a save whose answer got lost does not count twice, also when somebody saved after it', () => {
  const c = cloud(), a = {style: 1000}, b = {}; sync(a, c); sync(b, c);
  earn(a, 500); sync(a, c, {lost: true}); earn(a, 20); earn(b, 3); sync(b, c); sync(a, c); sync(b, c);
  assert.equal(a.style, 1523); assert.equal(b.style, 1523); assert.equal(c.doc.style, 1523);
});

test('a save that never arrived is done again', () => {
  const c = cloud(), a = {style: 1000}; sync(a, c); earn(a, 500); sync(a, c, {off: true}); earn(a, 1); sync(a, c); assert.equal(c.doc.style, 1501);
});

test('what you earn while a save is on its way stays', () => {
  const c = cloud(), a = {style: 1000}; A.enter(a, 'me'); c.doc = A.step(a, null, 'x'); earn(a, 25); A.adopt(a, a.sync.sent); assert.equal(a.style, 1025); sync(a, c); assert.equal(c.doc.style, 1025);
});

test('nothing changed: nothing to write', () => { const c = cloud(), a = {style: 5}; sync(a, c); assert.equal(sync(a, c), null); });

test('another account on the same device gets nothing of yours, and yours is still there later', () => {
  const mine = cloud(), other = cloud(), s = {style: 800, own: {color: ['pink']}, look: {color: 'pink'}};
  sync(s, mine); earn(s, 50); // not saved yet
  sync(s, other, {uid: 'you'}); assert.equal(s.style, 0); assert.deepEqual(s.own, {}); assert.equal(L.worn(s).color, 'cyan'); earn(s, 7); sync(s, other, {uid: 'you'});
  sync(s, mine); assert.equal(s.style, 850); assert.equal(mine.doc.style, 850); assert.equal(L.worn(s).color, 'pink'); assert.equal(other.doc.style, 7);
});

test('a skin that left the shop stays gone, and is paid back once', () => {
  const c = cloud(), s = {style: 10, own: {skin: ['lava']}}; c.doc = {style: 10, own: {skin: ['lava']}, look: {}, ids: []}; A.enter(s, 'me'); s.sync.base = A.tidy(c.doc); L.payBack(s); sync(s, c); assert.equal(L.payBack(s), false); assert.equal(c.doc.style, 250010); assert.deepEqual(c.doc.own.skin, []);
});

test('makes something good out of anything, and never goes over what the rules take', () => {
  for (const x of [null, 3, 'x', [], {style: -4, own: [], look: 'x'}, {style: NaN, own: {skin: 'gold', color: [1, null]}, look: {skin: 3}}]) { const t = A.tidy(x); assert.equal(t.style, 0); assert.equal(Object.keys(t.look).length, 0); }
  assert.equal(A.tidy({style: 1e12}).style, 1e8); const c = cloud(), s = {style: 1}; for (let i = 0; i < 50; i++) { L.wear(s, 'color', 'cyan'); s.look.color = i % 2 ? 'cyan' : 'x'; sync(s, c); } assert.equal(c.doc.ids.length, 20);
});

test('a nickname only comes from the account, and the first one stays', () => {
  const c = cloud(), a = {style: 1, nick: 'Made up'}, b = {style: 1}; sync(a, c); assert.equal(a.nick, undefined); assert.equal(c.doc.look.nick, undefined);
  sync(a, c, {nick: 'Turbo'}); assert.equal(a.nick, 'Turbo'); assert.equal(c.doc.look.nick, 'Turbo'); assert.deepEqual(Object.keys(c.doc).sort(), ['ids', 'look', 'own', 'style']);
  sync(b, c, {nick: 'Other'}); assert.equal(b.nick, 'Turbo'); b.nick = 'Trick'; sync(b, c); assert.equal(b.nick, 'Turbo'); assert.equal(c.doc.look.nick, 'Turbo');
  earn(b, 50000); L.buy(b, 'color', 'red'); sync(b, c); sync(a, c); assert.equal(a.nick, 'Turbo'); assert.equal(L.worn(a).color, 'red'); assert.equal('nick' in (a.look || {}), false); assert.equal(sync(a, c), null);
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

test('a hacked bank gives nothing: the account takes the guest limit once, and what it can not pay goes back', () => {
  const c = cloud(), s = {style: 9e7, own: {skin: ['rainbow', 'galaxy', 'nope'], color: ['lime']}}; sync(s, c);
  assert.equal(c.doc.style, GUEST_MOST - 3500); assert.deepEqual(c.doc.own.color, ['lime']); assert.deepEqual(c.doc.own.skin || [], []); assert.equal(s.style, c.doc.style); assert.equal(L.owns(s, 'skin', 'rainbow'), false);
  s.style = 5e7; sync(s, c); sync(s, c); assert.equal(c.doc.style, GUEST_MOST - 3500); assert.equal(s.style, c.doc.style);
  s.own.skin = ['gold', 'pixel']; sync(s, c); sync(s, c); assert.ok(c.doc.style <= GUEST_MOST - 3500); assert.deepEqual(s.own, c.doc.own); assert.equal(s.style, c.doc.style);
});
test('an honest guest keeps style and things, also the ones from while signed out', () => {
  const c = cloud(), s = {style: 9000, own: {skin: ['chrome'], horn: ['bit']}}; sync(s, c); assert.equal(s.style, 9000); assert.deepEqual(c.doc.own, {horn: ['bit'], skin: ['chrome']}); assert.equal(c.doc.style, 9000);
  s.sync.off = true; s.style += 6000; L.buy(s, 'color', 'lime'); sync(s, c); assert.equal(s.style, 11500); assert.equal(c.doc.style, 11500); assert.ok(L.owns(s, 'color', 'lime'));
});
test('over the day limit: style and things stay here, and the account gets them the next day', () => {
  const c = cloud(), s = {style: 0}; sync(s, c); for (let i = 0; i < 7; i++) earn(s, 50000); assert.ok(L.buy(s, 'skin', 'rainbow'));
  sync(s, c); assert.equal(c.doc.style, DAY_MOST); assert.equal(s.style, 0); assert.ok(L.owns(s, 'skin', 'rainbow')); assert.equal(s.sync.owe.length, 1);
  c.day = '2027-01-02'; sync(s, c); assert.equal(c.doc.style, 0); assert.equal(s.style, 0); assert.deepEqual(c.doc.own.skin, ['rainbow']); assert.equal(s.sync.owe, undefined);
});
test('a pay whose answer got lost is sent again and counts once', () => {
  const c = cloud(), s = {style: 700}; sync(s, c); earn(s, 500); sync(s, c, {deaf: true}); assert.equal(s.sync.owe.length, 1); sync(s, c); sync(s, c);
  assert.equal(s.style, 1200); assert.equal(c.doc.style, 1200);
  const d = cloud(), g = {style: 20000, own: {skin: ['chrome']}}; sync(g, d, {deaf: true}); sync(g, d); assert.equal(g.style, 20000); assert.deepEqual(d.doc.own.skin, ['chrome']);
});
test('from before the lock: what the Worker had already paid does not come twice', () => {
  const c = cloud(); c.doc = {style: 1500, own: {}, look: {}, ids: []}; const s = {style: 1500, sync: {uid: 'me', base: {style: 1000, own: {}, look: {}}, serverPay: true}}; sync(s, c); assert.equal(s.style, 1500); assert.equal(c.doc.style, 1500);
});
test('a test address may still add style itself', () => {
  const s = {style: 3000000}; A.enter(s, 'me'); const a = A.step(s, null, 'a', '', true); assert.equal(a.style, 3000000); s.style += 10; A.adopt(s, s.sync.sent); assert.equal(s.style, 3000010);
  L.buy(s, 'skin', 'gold'); assert.equal(A.step(s, a, 'b', '', true).style, 2900010); A.adopt(s, s.sync.sent); assert.equal(s.style, 2900010); assert.equal(s.sync.owe, undefined);
});
test('a claim that could not be saved is taken back', () => {
  const p = {id: 'x1', n: 900, once: true}, r = claim(null, p, 'd'), u = undo(r.row, p, r.give, 'd'); assert.equal(u.n, 0); assert.equal(claim(u, p, 'd').give, 900);
});
