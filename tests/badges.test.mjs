import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-modes.js';
import '../cart-badges.js';
import {IDS, cleanBadges, addBadges} from '../server/badges.js';

const B = globalThis.CartBadges, MODES = Object.keys(globalThis.CartModes.MODES), read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const kill = (...tricks) => ({k: 'kill', id: 1, by: 0, tricks}), play = (store, evs = [], end = {}) => { const t = B.tally(); evs.forEach(e => B.saw(t, e)); return B.commit(store, t, end); };

test('the game and the Worker know the same badges', () => { assert.deepEqual(B.IDS, IDS); assert.deepEqual(cleanBadges(['air', 'nope', 'air', 3, 'wreck']), ['wreck', 'air']); assert.deepEqual(cleanBadges('air'), []); });

test('wrecks, tricks and side hits count, only your own', () => {
  const s = {}; assert.deepEqual(play(s, [{k: 'kill', id: 0, by: 1, tricks: ['air']}, {k: 'kill', id: 2, by: 1, tricks: ['air']}, {k: 'kill', id: 1, by: -1}]), []);
  assert.deepEqual(play(s, [kill('air')]), ['wreck', 'air']); assert.deepEqual(play(s, [kill('air')]), []); // once
  const goal = id => ({k: 'goal', id, by: -1}); play(s, Array(9).fill(goal(1))); assert.equal(B.at(s, 'goal'), 0); play(s, Array(4).fill(goal(0))); assert.equal(B.at(s, 'goal'), 4); assert.deepEqual(play(s, [goal(0)]), ['goal']);
  const hit = flank => ({k: 'spin', id: 1, by: 0, flank}); play(s, Array(20).fill(hit('back'))); assert.equal(B.at(s, 'side'), 0); assert.deepEqual(play(s, Array(10).fill(hit('side'))), ['side']);
});

test('a tally that is paid twice in a match counts once', () => { const s = {}, t = B.tally(); B.saw(t, {k: 'goal', id: 0, by: -1}); B.commit(s, t); B.commit(s, t); assert.equal(B.at(s, 'goal'), 1); });

test('On fire needs 5 wrecks in one life, where a wreck pays x3', async () => {
  await import('../cart-style.js'); const S = globalThis.CartStyle; assert.equal(S.mult(B.LIFE), 3); assert.ok(S.mult(B.LIFE - 1) < 3);
  const s = {}; assert.deepEqual(play(s, [], {best: 4}), []); assert.deepEqual(play(s, [], {best: 5}), ['fire']);
});

test('wins: first, every mode, Paint, and only online ones for Team player', () => {
  const s = {}; assert.deepEqual(play(s, [], {won: 'last'}), ['win']); assert.deepEqual(play(s, [], {won: 'paint'}), ['paint']); assert.equal(B.at(s, 'team'), 0);
  const rest = MODES.filter(m => !['last', 'paint'].includes(m)); for (const m of rest.slice(1)) assert.deepEqual(play(s, [], {won: m}), []);
  assert.deepEqual(play(s, [], {won: rest[0]}), ['all']); for (let i = 0; i < 9; i++) play(s, [], {won: 'last', online: true}); assert.deepEqual(play(s, [], {won: 'last', online: true}), ['team']);
});

test('the daily mission counts once a day', () => { const s = {}; for (let i = 1; i < 7; i++) { B.day(s, 'd' + i); B.day(s, 'd' + i); } assert.equal(B.at(s, 'daily'), 6); assert.deepEqual(B.day(s, 'd7'), ['daily']); });

test('news shows once, and a broken save is made good', () => {
  const s = {badges: {got: ['air', 'hack'], n: {wreck: 'x'}, modes: 5, news: null}}; assert.deepEqual(B.state(s).got, ['air']); play(s, [kill()]); assert.deepEqual(B.news(s), ['wreck']); assert.deepEqual(B.news(s), []);
});

test('badges of a guest go to the first account, and never to the next one', () => {
  const s = {}; play(s, [kill('air')]); B.enter(s, 'ann'); assert.deepEqual(B.unsent(s), ['wreck', 'air']); B.join(s, ['wreck', 'air', 'win']); assert.deepEqual(B.unsent(s), []); assert.ok(B.has(s, 'win'));
  B.enter(s, 'bob'); assert.deepEqual(B.state(s).got, []); play(s, [kill()]); assert.deepEqual(B.unsent(s), ['wreck']);
  B.enter(s, 'ann'); assert.deepEqual(B.state(s).got, ['wreck', 'win', 'air']); assert.equal(s.badges.park.ann, undefined); assert.equal(s.badges.park.bob.park, undefined); B.enter(s, 'bob'); assert.deepEqual(B.state(s).got, ['wreck']);
});

test('the Worker adds with one write that two devices can not spoil, and only asks when there is nothing new', async () => {
  const real = globalThis.fetch, sent = []; globalThis.fetch = async (url, o = {}) => { sent.push([o.method || 'GET', url, o.body]); return new Response(JSON.stringify({fields: {got: {arrayValue: {values: [{stringValue: 'win'}, {stringValue: 'old'}]}}}})); };
  try {
    assert.deepEqual(await addBadges('t', 'p', 'bumperBadges', 'u1', ['win']), ['win']); assert.equal(sent.length, 2); assert.match(sent[0][1], /documents:commit$/); assert.match(sent[0][2], /appendMissingElements/); assert.match(sent[1][1], /bumperBadges\/u1$/);
    sent.length = 0; await addBadges('t', 'p', 'bumperBadges', 'u1', []); assert.deepEqual(sent.map(i => i[0]), ['GET']);
  } finally { globalThis.fetch = real; }
});

test('no badge pays style, and the rules do not open the place of the badges', () => {
  for (const f of ['cart-badges.js', 'server/badges.js']) assert.doesNotMatch(read(f), /store\.style|addStyle/);
  assert.doesNotMatch(read('server/bumper.rules'), /Badges/);
  const page = read('index.html'); assert.match(page, /net instanceof CartNet\.Practice\) return; medals\(E\)/); // fake lag and a TV never count
});

test('the Profile page holds the badges and the sign in, the Garage and Settings do not', () => {
  const page = read('index.html'), part = id => page.split(`<section class="page" id="${id}"`)[1].split('</section>')[0];
  assert.match(part('me'), /id="acct"[\s\S]*id="badges"/); assert.doesNotMatch(part('set'), /acct/); assert.doesNotMatch(read('cart-garage.js'), /badges/i);
  assert.match(part('home'), /id="meB">Profile</); assert.match(page, /<button id="setB" aria-label="Settings">/);
});
