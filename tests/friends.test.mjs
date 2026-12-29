import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-friends.js';
const F = globalThis.CartFriends, T = 1e12;

test('the code of a room only goes to friends when the room is public', () => {
  assert.deepEqual(F.place({room: true, pub: true, code: 'AB2C12'}), {at: 'pub', code: 'AB2C12'});
  assert.deepEqual(F.place({room: true, pub: false, code: 'AB2C12', hidden: true}), {at: 'priv', code: ''});
  assert.deepEqual(F.place({room: true, pub: true, code: 'AB2C'}), {at: 'priv', code: ''});
  assert.deepEqual(F.place({match: true, code: null}), {at: 'bots', code: ''}); assert.deepEqual(F.place({}), {at: 'home', code: ''}); assert.deepEqual(F.place({match: true, hidden: true}), {at: 'off', code: ''});
});
test('who is silent too long is offline, and strange answers are too', () => {
  assert.equal(F.now({at: 'home', code: '', t: T - 60000}, T).at, 'off'); assert.equal(F.now({at: 'home', code: '', t: T - 10000}, T).at, 'home');
  assert.equal(F.now({at: 'pub', code: 'AB2C12', t: T - F.GONE}, T).at, 'off');
  for (const h of [null, undefined, {at: 'x', t: T}]) assert.deepEqual(F.now(h, T), {at: 'off', code: ''});
  assert.equal(F.now({at: 'home'}, T).at, 'home'); // a timestamp that is not ready yet still counts as here
  assert.equal(F.now({at: 'priv', code: 'AB2C', t: T}, T).code, '');
});
test('firestore time can be a Timestamp, seconds, or a number', () => {
  assert.equal(F.millis(T), T); assert.equal(F.millis({toMillis: () => T}), T); assert.equal(F.millis({seconds: 1000, nanoseconds: 5e8}), 1000500);
  assert.equal(F.millis(null), 0); assert.equal(F.millis({}), 0);
});
test('the list: questions first, then public matches, and the rest under it', () => {
  const doc = (u, name, more) => ({id: F.pair('me', u), who: ['me', u].sort(), names: {me: 'Me', [u]: name}, from: 'me', ok: true, ...more});
  const docs = [doc('a', 'Ann'), doc('b', 'Bob'), doc('c', 'Cas'), doc('d', 'Dee', {ok: false, from: 'd'}), doc('z', 'Zed', {ok: false}), doc('e', 'Eve')], h = (at, code = '') => ({at, code, t: T});
  const l = F.rows(docs, 'me', {b: h('priv'), c: h('pub', 'AB2C12'), e: h('pub', 'FULLXX'), z: h('home')}, T, [{code: 'AB2C12', map: 'Ice Rink', players: 2, max: 8}, {code: 'FULLXX', map: 'Car Wash', players: 8, max: 8}]);
  assert.deepEqual(l.map(r => [r.name, r.at, r.text, r.code, r.full]), [['Dee', 'ask', 'Friend request', '', false], ['Cas', 'pub', 'In public match, Ice Rink', 'AB2C12', false], ['Eve', 'pub', 'In public match, Car Wash', 'FULLXX', true], ['Bob', 'priv', 'In private match', '', false], ['Ann', 'off', 'Offline', '', false], ['Zed', 'sent', 'Has not answered yet', '', false]]);
});
test('a friendship has one place, whoever asks', () => assert.equal(F.pair('b', 'a'), F.pair('a', 'b')));
test('friend notes: a new question, then yes; the first look only shows questions that wait', () => {
  const ask = {id: 'a_me', who: ['a', 'me'], names: {a: 'Ann', me: 'Me'}, from: 'a', ok: false};
  const ok = {...ask, ok: true}, sent = {id: 'me_z', who: ['me', 'z'], names: {me: 'Me', z: 'Zed'}, from: 'me', ok: false};
  assert.deepEqual(F.notes(null, [ask, sent, ok], 'me').map(n => [n.kind, n.name]), [['ask', 'Ann']]);
  assert.deepEqual(F.notes([ask], [ok], 'me'), [{kind: 'ok', id: 'a_me', uid: 'a', name: 'Ann'}]);
  assert.deepEqual(F.notes([ok], [ok], 'me'), []);
});
test('a room invite is for you, with a real code, and only for a short time', () => {
  const inv = {id: F.inviteId('me', 'a'), from: 'a', to: 'me', name: 'Ann', code: 'AB2C12', t: T};
  assert.equal(F.inviteLive(inv, T, 'me'), true); assert.equal(F.inviteLive({...inv, t: T - F.INV}, T, 'me'), false);
  assert.equal(F.inviteLive({...inv, to: 'zed'}, T, 'me'), false); assert.equal(F.inviteLive({...inv, code: 'no'}, T, 'me'), false);
  assert.deepEqual(F.invites([inv, {...inv, id: 'x', t: T - F.INV - 1}], T, 'me'), [{id: inv.id, from: 'a', name: 'Ann', code: 'AB2C12'}]);
  assert.equal(F.inviteId('me', 'a'), 'me_a');
});
test('Join on a room invite joins that room at once', () => {
  const got = [];
  assert.equal(F.inviteJoin({code: 'ab2c12'}, c => got.push(c)), true);
  assert.deepEqual(got, ['AB2C12']);
  assert.equal(F.inviteJoin({code: 'no'}, c => got.push(c)), false);
  assert.equal(F.inviteJoin({code: 'AB2C'}, c => got.push(c)), false);
  assert.equal(F.inviteJoin({code: 'AB2C12'}, null), false);
  assert.deepEqual(got, ['AB2C12']);
});
test('presence is looked at every few seconds, not every half minute', () => {
  assert.ok(F.LOOK <= 5000); assert.ok(F.BEAT <= 15000); assert.ok(F.GONE > F.BEAT * 2);
});
test('the rules let friends read presence and room invites, and nobody else', () => {
  const r = readFileSync(new URL('../server/bumper.rules', import.meta.url), 'utf8');
  for (const s of ['bumperInvites', 'bumperTryInvites', 'bumperInvite(', 'bumperSee(', 'allow get: if bumperSee', 'bumperIs(names, d.from, d.name)']) assert.ok(r.includes(s), s);
});
