import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanHit, add, seen, count, when, lastDays, STALE, MOST_MAPS} from '../server/activity.js';
import '../cart-activity.js';
import '../cart-maps.js';
const A = globalThis.CartActivity, id = 'abcdefgh1234', start = {k: 'start', id, mode: 'race', map: 'toys', how: 'online'};

test('only known things are counted', () => {
  for (const b of [null, {}, {k: 'x', id}, {k: 'open', id: '<b>'}, {...start, mode: 'hack'}, {...start, map: '__proto__'}, {...start, how: 'x'}]) assert.equal(cleanHit(b), null);
  for (const map of Object.keys(globalThis.CartMaps.MAPS)) assert.ok(cleanHit({...start, map}), map);
  assert.equal(cleanHit({k: 'open', id, fresh: true}).fresh, false); // new only counts together with the first time today
});
test('a day adds up', () => {
  let r; for (const b of [{k: 'open', id, day: true, fresh: true}, start, {k: 'beat', id, play: true}, {k: 'beat', id}, {...start, k: 'end'}]) r = add(r, cleanHit(b), 20);
  assert.deepEqual([r.open, r.players, r.fresh, r.start, r.end, r.min, r.hours[20], r.modes, r.maps, r.how], [1, 1, 1, 1, 1, 1, 1, {race: 1}, {toys: 1}, {online: 1}]);
  const abc = 'abcdefghijklmnopqrstuvwxyz'; for (let i = 0; i < 99; i++) r = add(r, {...start, map: 'm' + abc[i / 26 | 0] + abc[i % 26]}, 1); assert.equal(Object.keys(r.maps).length, MOST_MAPS);
});
test('who is here now goes away after silence', () => {
  const l = seen(seen({}, {id, play: false}, 0), {id: 'zzzzzzzz', play: true}, 1000); assert.deepEqual([count(l, 1000).here, count(l, STALE + 500).here], [2, 1]);
});
test('live: what somebody plays, since when, and gone when the page closes', () => {
  const go = (l, k, play, t) => seen(l, {...start, k, play}, t); let l = go({}, 'open', false, 0); assert.deepEqual(count(l, 2000).list, [{sec: 2}]);
  l = go(go(l, 'start', true, 5000), 'beat', true, 60000); assert.deepEqual(count(l, 65000), {here: 1, play: 1, list: [{sec: 60, mode: 'race', map: 'toys', how: 'online'}]});
  assert.equal(count(go(l, 'back', false, 70000), 70000).play, 0); assert.equal(count(go(l, 'bye', true, 70000), 70000).here, 0);
});
test('a day is a Dutch day, also on the night the clock changes', () => {
  assert.deepEqual(when(Date.UTC(2027, 0, 2, 23, 30)), {day: '2027-01-03', hour: 0}); assert.equal(A.today(Date.UTC(2027, 0, 2, 23, 30)), '2027-01-03');
  const l = lastDays(Date.UTC(2027, 2, 28, 22, 30), 3); assert.deepEqual(l, ['2027-03-27', '2027-03-28', '2027-03-29']);
});
test('a device counts once a day, and is only new when it never played', async () => {
  assert.deepEqual(A.first(null, false, 'd'), {day: true, fresh: true}); assert.deepEqual(A.first(null, true, 'd'), {day: true}); assert.deepEqual(A.first('d', true, 'd'), {});
  const kept = {}, sent = [], real = globalThis.setInterval; let up = false; globalThis.setInterval = () => 0;
  const c = A.start({known: false, playing: () => false, doc: {addEventListener() {}}, box: {getItem: k => kept[k] ?? null, setItem: (k, v) => kept[k] = v}, post: async b => { sent.push(b); return up; }}); globalThis.setInterval = real;
  await c.match({mode: 'race', map: 'toys'}, 'bots'); up = true; await c.match({mode: 'race', map: 'toys'}, 'bots'); await c.done({mode: 'race', map: 'toys'}, 'bots');
  assert.deepEqual(sent.map(b => !!b.day), [true, true, true, false]); assert.ok(sent.every(b => cleanHit(b))); // not counted yet without an answer
  kept[A.OFF] = '1'; await c.done({mode: 'race', map: 'toys'}, 'bots'); assert.equal(sent.length, 4);
});
