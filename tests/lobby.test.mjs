import test from 'node:test';
import assert from 'node:assert/strict';
import {Lobby, STALE} from '../server/lobby.js';
import '../cart-lobby.js';
const Y = globalThis.CartLobby;

test('the public list: most people first, silent rooms go away, bad codes never come in', () => {
  const l = new Lobby(); l.set({code: 'AAAA', map: 'Ice', players: 1}, 0); l.set({code: 'BBBB', map: '<b>', players: 99}, 1000); l.set({code: 'x', players: 1}, 0);
  assert.deepEqual(l.list(1000).map(r => [r.code, r.map, r.players]), [['BBBB', 'b', 8], ['AAAA', 'Ice', 1]]);
  assert.equal(l.list(STALE + 500).length, 1); l.drop('bbbb'); assert.equal(l.list(STALE + 500).length, 0);
});
test('open rooms are the same for everybody, and new the next day', () => {
  const t = 1.8e12, a = Y.openRooms(['fair', 'ice', 'wash'], ['last', 'crown', 'team'], t); assert.deepEqual(a, Y.openRooms(['fair', 'ice', 'wash'], ['last', 'crown', 'team'], t));
  assert.equal(new Set(a.map(r => r.map)).size, 3); assert.equal(new Set(a.map(r => r.mode)).size, 3); assert.equal(new Set(a.map(r => r.code)).size, 3); assert.equal(Y.openRooms(['fair'], ['last'], t).length, 3);
  assert.notDeepEqual(a.map(r => r.code), Y.openRooms(['fair'], ['last'], t + 864e5).map(r => r.code));
});
test('open rooms keep race tracks for Race, never for another mode', () => {
  const tracks = ['toys', 'canyon', 'frost'], maps = [...tracks, 'fair', 'ice', 'wash', 'arcade', 'pier'];
  for (let t = 1.8e12; t < 1.8e12 + 600000 * 8; t += 600000) for (const r of Y.openRooms(maps, ['last', 'race', 'flag', 'gold'], t, tracks)) {
    if (r.mode === 'race') { assert.ok(tracks.includes(r.map)); assert.ok(!['fair', 'ice', 'wash', 'arcade', 'pier'].includes(r.map)); } else assert.ok(!tracks.includes(r.map));
  }
});
test('there are always three rooms with a seat; quick play takes the one with most people', () => {
  const o = Y.openRooms(['fair'], ['last']), full = {code: 'FULL', players: 5, max: 5}, two = {code: 'TWOO', players: 2, max: 5};
  assert.equal(Y.fill([], o).length, 3); assert.equal(Y.fill([full, two], o).length, 2); assert.equal(Y.fill([{...o[0], players: 1, max: 5}], o).some(r => r.code === o[0].code), false);
  assert.equal(Y.best([full, {code: 'ONEE', players: 1, max: 5}, two]).code, 'TWOO'); assert.equal(Y.best([full]), null);
});
test('the record counts your wrecks, lives and wins', () => {
  const r = Y.record(undefined); let run = 0; for (const e of [{k: 'kill', by: 0, id: 2}, {k: 'kill', by: 0, id: 3}, {k: 'kill', by: 1, id: 0}, {k: 'kill', by: 0, id: 1}, {k: 'over', id: 0}]) run = Y.count(r, run, e);
  assert.deepEqual(r, {wins: 1, kills: 3, deaths: 1, streak: 2}); assert.equal(Y.kd(r), '3.00');
  Y.count(r, 0, {k: 'over', id: 2}, true); assert.equal(r.wins, 2); // a teammate was the best, but your team won

});
test('every device gets a number that the server takes', () => { for (const r of [0, .5, .9999]) assert.match(Y.device(() => r), /^[a-z0-9]{12}$/); });
test('a room query prefills once and never overwrites what you typed', () => {
  assert.equal(Y.roomQuery('?room=ab2c'), 'AB2C'); assert.equal(Y.roomQuery('room=ZZ99&lag=50'), 'ZZ99');
  assert.equal(Y.roomQuery('?room=no'), ''); assert.equal(Y.roomQuery(''), ''); assert.equal(Y.roomQuery('?lag=50'), '');
  assert.equal(Y.roomField({typed: null, held: '', query: '?room=AB2C', used: false}), 'AB2C');
  assert.equal(Y.roomField({typed: 'WXYZ', held: 'AB2C', query: '?room=AB2C', used: false}), 'WXYZ');
  assert.equal(Y.roomField({typed: '', held: 'AB2C', query: '?room=AB2C', used: true}), '');
  assert.equal(Y.roomField({typed: null, held: 'WXYZ', query: '?room=AB2C', used: true}), 'WXYZ');
  assert.equal(Y.roomField({typed: null, held: '', query: '?room=AB2C', used: true}), '');
});
