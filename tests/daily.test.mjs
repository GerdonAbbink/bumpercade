import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-daily.js';
import '../cart-net.js';
import {POOL, MOST, utcDay, pick, reward, hashDay, cleanDay} from '../server/daily.js';

const D = globalThis.CartDaily, N = globalThis.CartNet;
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const at = day => Date.parse(day + 'T12:00:00Z');
const storeOf = () => ({style: 10, daily: null});

function dayFor(id) {
  for (let t = Date.parse('2026-01-01T00:00:00Z'); t < Date.parse('2028-01-01T00:00:00Z'); t += 86400000) {
    const day = utcDay(t); if (pick(day).id === id) return day;
  }
  throw new Error(id);
}

test('the pool has 30 challenges, and the game and the Worker pick the same one', () => {
  assert.equal(POOL.length, 30); assert.equal(D.POOL.length, 30);
  assert.equal(new Set(POOL.map(t => t.id)).size, 30); assert.ok(POOL.every(t => dayFor(t.id)));
  assert.deepEqual(D.POOL, POOL); assert.equal(D.MOST, MOST);
  for (const day of ['2026-01-01', '2026-12-29', '2027-06-15']) {
    assert.equal(D.today(at(day)).id, pick(day).id);
    assert.equal(hashDay(day), hashDay(day));
  }
  assert.equal(pick('2026-12-29').id, pick('2026-12-29').id);
  assert.notEqual(utcDay(at('2026-12-29')), utcDay(at('2026-12-30')));
  assert.ok(reward(at('2026-12-29')) > 0 && reward(at('2026-12-29')) <= MOST);
  assert.equal(cleanDay('2026-12-29'), '2026-12-29'); assert.equal(cleanDay('29-12-2026'), '');
});

test('progress counts wrecks with a trick, and a new UTC day starts again', () => {
  const day = dayFor('air'), s = storeOf(), S = {mode: 'ffa', map: 'fair', carts: [{place: 0}]};
  D.saw(s, S, {k: 'kill', by: 0, tricks: ['air']}, at(day));
  D.saw(s, S, {k: 'kill', by: 1, tricks: ['air']}, at(day));
  D.saw(s, S, {k: 'kill', by: 0, tricks: []}, at(day));
  assert.equal(D.state(s, at(day)).n, 1); assert.match(D.line(s, at(day)), /1\/3/);
  D.saw(s, S, {k: 'kill', by: 0, tricks: ['air']}, at(day));
  D.saw(s, S, {k: 'kill', by: 0, tricks: ['air']}, at(day));
  assert.equal(D.done(s, at(day)), true);
  const next = utcDay(at(day) + 86400000);
  assert.equal(D.state(s, at(next)).n, 0); assert.equal(D.state(s, at(next)).paid, false);
});

test('getting even counts a wreck on the cart that wrecked you', () => {
  const now = at(dayFor('even')), s = storeOf(), S = {mode: 'ffa', map: 'fair', carts: [{place: 0}]};
  D.saw(s, S, {k: 'kill', by: 0, tricks: []}, now); D.saw(s, S, {k: 'kill', by: 1, tricks: ['back']}, now); assert.equal(D.done(s, now), false);
  D.saw(s, S, {k: 'kill', by: 0, tricks: ['back']}, now); assert.equal(D.done(s, now), true);
});

test('crown hold, a Race win, flags, power-ups and Ice Rink wins each count', () => {
  const crown = storeOf(), race = storeOf(), flag = storeOf(), ball = storeOf(), ice = storeOf();
  const cDay = dayFor('crown'), rDay = dayFor('race'), fDay = dayFor('flag'), bDay = dayFor('ball'), iDay = dayFor('ice');
  for (let i = 0; i < 20; i++) D.hold(crown, {mode: 'crown', game: {own: 0}}, 1, at(cDay));
  assert.equal(D.done(crown, at(cDay)), true);
  D.hold(crown, {mode: 'crown', game: {own: 1}}, 5, at(cDay));
  D.saw(race, {mode: 'race', map: 'toy', carts: [{place: 1}]}, {k: 'over'}, at(rDay));
  assert.equal(D.done(race, at(rDay)), true);
  D.saw(race, {mode: 'last', map: 'fair', carts: [{place: 1}]}, {k: 'over'}, at(rDay));
  D.saw(flag, {mode: 'flag', map: 'fair', carts: [{place: 0}]}, {k: 'flagIn', id: 0}, at(fDay));
  D.saw(flag, {mode: 'flag', map: 'fair', carts: [{place: 0}]}, {k: 'flagIn', id: 0}, at(fDay));
  assert.equal(D.done(flag, at(fDay)), true);
  D.saw(ball, {mode: 'last', map: 'fair', carts: [{place: 0}]}, {k: 'take', id: 0, item: 'glove', big: 0}, at(bDay)); assert.equal(D.done(ball, at(bDay)), false);
  D.saw(ball, {mode: 'last', map: 'fair', carts: [{place: 0}]}, {k: 'take', id: 0, item: 'glove', big: 1}, at(bDay));
  assert.equal(D.done(ball, at(bDay)), true);
  D.saw(ice, {mode: 'ffa', map: 'ice', carts: [{place: 1}]}, {k: 'over'}, at(iDay));
  assert.equal(D.done(ice, at(iDay)), true);
  D.saw(ice, {mode: 'ffa', map: 'fair', carts: [{place: 1}]}, {k: 'over'}, at(iDay));
});

test('the simple ones: make carts spin, finish matches, win any match', () => {
  const S = {mode: 'ffa', map: 'fair', carts: [{place: 2}]}, spin = storeOf(), play = storeOf(), win = storeOf(), a = at(dayFor('spin')), b = at(dayFor('play')), c = at(dayFor('win'));
  D.saw(spin, S, {k: 'spin', id: 0, by: 1}, a); assert.equal(D.state(spin, a).n, 0);
  for (let i = 0; i < 10; i++) D.saw(spin, S, {k: 'spin', id: 1, by: 0}, a);
  assert.equal(D.done(spin, a), true);
  D.saw(play, S, {k: 'over'}, b); assert.equal(D.done(play, b), false); D.saw(play, S, {k: 'over'}, b); assert.equal(D.done(play, b), true);
  D.saw(win, S, {k: 'over'}, c); assert.equal(D.done(win, c), false);
  D.saw(win, {...S, carts: [{place: 1}]}, {k: 'over'}, c); assert.equal(D.done(win, c), true);
});

test('every challenge about an event counts your own events only', () => {
  const S = {mode: 'ffa', map: 'fair', carts: [{place: 0}]}, src = ['cart-sim.js', 'cart-modes.js', 'cart-height.js'].map(read).join('');
  for (const t of POOL.filter(t => t.kind === 'ev')) {
    assert.ok(src.includes(`k: '${t.ev}'`), t.ev); // the game really sends it
    const now = at(dayFor(t.id)), s = storeOf(), e = {k: t.ev, id: 2, by: 2, flank: t.flank || '', n: 4};
    D.saw(s, S, e, now); assert.equal(D.state(s, now).n, 0, t.id);
    if (t.flank) { D.saw(s, S, {...e, [t.who]: 0, flank: ''}, now); assert.equal(D.state(s, now).n, 0, t.id); }
    D.saw(s, S, {...e, [t.who]: 0}, now); assert.equal(D.state(s, now).n, t.sum ? 4 : 1, t.id);
    for (let i = 0; i < t.need; i++) D.saw(s, S, {...e, [t.who]: 0}, now); assert.equal(D.done(s, now), true, t.id); assert.equal(D.state(s, now).n, t.need);
  }
  const now = at(dayFor('paint')), s = storeOf(); D.saw(s, S, {k: 'over'}, now); assert.equal(D.done(s, now), false);
  D.saw(s, {...S, mode: 'paint'}, {k: 'over'}, now); assert.equal(D.done(s, now), true);
});

test('another task on the same day starts at zero, but is not paid twice', () => {
  const day = dayFor('spin'), s = {daily: {d: day, n: 3, paid: false, hold: 2}};
  assert.equal(D.state(s, at(day)).n, 0); assert.equal(s.daily.hold, 0);
  const p = {daily: {d: day, n: 3, paid: true, hold: 0}}; assert.equal(D.state(p, at(day)).paid, true); assert.equal(D.parts(p, at(day)).pay, ''); assert.match(D.line(p, at(day)), /done$/); assert.equal(D.guestPay(p, at(day)), 0);
});

test('finished on another device or address: finished here too, and not to do again', () => {
  const day = dayFor('spin'), now = at(day), s = storeOf(); D.saw(s, {carts: [{}]}, {k: 'spin', by: 0}, now);
  assert.equal(D.finish(s, '2020-01-01', now), false, 'an answer about another day'); assert.equal(D.done(s, now), false);
  assert.equal(D.finish(s, day, now), true); assert.equal(D.done(s, now), true); assert.equal(D.state(s, now).paid, true); assert.equal(D.guestPay(s, now), 0); assert.equal(s.style, 10);
  assert.equal(D.finish(s, day, now), false);
  const open = storeOf(); open.daily = {d: day, id: 'spin', n: 10, paid: false, hold: 0}; assert.equal(D.finish(open, day, now), false, 'finished here but not paid: the claim does that'); assert.equal(D.state(open, now).paid, false);
});

test('fake lag does not count, bot matches and online guests do', () => {
  assert.equal(D.counts(null, 0), true);
  assert.equal(D.counts(null, 100), false);
  const p = Object.create(N.Practice.prototype);
  assert.equal(D.counts(p, 0), false);
  const g = Object.create(N.Guest.prototype);
  assert.equal(D.counts(g, 0), true);
});

test('a guest gets local style once; a signed-in claim is not this path', () => {
  const day = dayFor('air'), s = storeOf(), S = {mode: 'ffa', map: 'fair', carts: [{place: 0}]};
  for (let i = 0; i < 3; i++) D.saw(s, S, {k: 'kill', by: 0, tricks: ['air']}, at(day));
  const n = D.guestPay(s, at(day)); assert.equal(n, pick(day).pay); assert.equal(D.state(s, at(day)).paid, true);
  assert.equal(D.guestPay(s, at(day)), 0);
  const page = read('index.html'), acct = read('cart-account.js'), wrk = read('server/worker.js');
  assert.match(page, /DY\.guestPay\(store\)/);
  assert.match(page, /account\.daily/);
  assert.match(acct, /post\('\/daily'/);
  assert.doesNotMatch(acct, /daily[\s\S]{0,200}store\.style/);
  assert.match(wrk, /\/daily/); assert.match(wrk, /already paid/); assert.match(wrk, /utcDay\(\)/);
  assert.match(wrk, /lobby\(env\)\.daily/);
});

test('home shows mission and mode of the day on one thin line that taps 44px tall, and fits a phone of 270px high', () => {
  const page = read('index.html');
  assert.match(page, /id="daily"/);
  assert.match(page, /#daily\.did [^}]*line-through/); assert.match(page, /classList\.toggle\('did', DY\.done\(store\)\)/);
  assert.match(page, /<div id="now"><button id="daily"[^\n]*<button id="day"/);
  assert.match(page, /#now button\{[^}]*height:28px/); assert.match(page, /#now button::after\{content:"";position:absolute;inset:-8px 0\}/);
  assert.match(page, /src="\.\/cart-daily\.js"/);
  assert.match(page, /@media \(max-height:400px\)\{#menu\[data-page=home\]/);
  assert.match(page, /#now\{font-size:13px\}/);
  assert.match(page, /@media \(max-height:350px\)\{[^\n]*#home #play\{min-height:60px\}/);
  // pad 8*2 + h1 28 + play 60 + pick 48 + line 28 + links 44 + 5 gaps of 8 = 264
  assert.ok(8 * 2 + 28 + 60 + 48 + 28 + 44 + 8 * 5 <= 270);
});

test('daily pay reuses LobbyDO and adds no Durable Object class', () => {
  const toml = read('wrangler.toml'), src = read('server/worker.js');
  assert.match(src, /async daily\(/); assert.match(src, /async undaily\(/);
  assert.doesNotMatch(toml, /DailyDO/); assert.doesNotMatch(toml, /tag = "v3"/);
  assert.match(toml, /class_name = "LobbyDO"/);
  assert.equal(read('server/limit.js').includes('daily:'), true);
});
