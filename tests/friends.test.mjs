import test from 'node:test';
import assert from 'node:assert/strict';
import '../cart-friends.js';
const F = globalThis.CartFriends, T = 1e12;

test('the code of a room only goes to friends when the room is public', () => {
  assert.deepEqual(F.place({room: true, pub: true, code: 'AB2C'}), {at: 'pub', code: 'AB2C'});
  assert.deepEqual(F.place({room: true, pub: false, code: 'AB2C', hidden: true}), {at: 'priv', code: ''});
  assert.deepEqual(F.place({match: true, code: null}), {at: 'bots', code: ''}); assert.deepEqual(F.place({}), {at: 'home', code: ''}); assert.deepEqual(F.place({match: true, hidden: true}), {at: 'off', code: ''});
});
test('who is silent too long is offline, and strange answers are too', () => {
  assert.equal(F.now({at: 'home', code: '', t: T - 60000}, T).at, 'home'); assert.equal(F.now({at: 'pub', code: 'AB2C', t: T - F.GONE}, T).at, 'off');
  for (const h of [null, undefined, {at: 'x', t: T}, {at: 'home'}]) assert.deepEqual(F.now(h, T), {at: 'off', code: ''});
  assert.equal(F.now({at: 'priv', code: 'AB2C', t: T}, T).code, '');
});
test('the list: questions first, then public matches, and the rest under it', () => {
  const doc = (u, name, more) => ({id: F.pair('me', u), who: ['me', u].sort(), names: {me: 'Me', [u]: name}, from: 'me', ok: true, ...more});
  const docs = [doc('a', 'Ann'), doc('b', 'Bob'), doc('c', 'Cas'), doc('d', 'Dee', {ok: false, from: 'd'}), doc('z', 'Zed', {ok: false}), doc('e', 'Eve')], h = (at, code = '') => ({at, code, t: T});
  const l = F.rows(docs, 'me', {b: h('priv'), c: h('pub', 'AB2C'), e: h('pub', 'FULL'), z: h('home')}, T, [{code: 'AB2C', map: 'Ice Rink', players: 2, max: 8}, {code: 'FULL', map: 'Car Wash', players: 8, max: 8}]);
  assert.deepEqual(l.map(r => [r.name, r.at, r.text, r.code, r.full]), [['Dee', 'ask', 'Friend request', '', false], ['Cas', 'pub', 'In public match, Ice Rink', 'AB2C', false], ['Eve', 'pub', 'In public match, Car Wash', 'FULL', true], ['Bob', 'priv', 'In private match', '', false], ['Ann', 'off', 'Offline', '', false], ['Zed', 'sent', 'Has not answered yet', '', false]]);
});
test('a friendship has one place, whoever asks', () => assert.equal(F.pair('b', 'a'), F.pair('a', 'b')));
