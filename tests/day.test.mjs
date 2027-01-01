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
import '../cart-day.js';
import '../cart-lobby.js';
import {DAY_MODES, modeOf, boostPay, utcDay, hashDay} from '../server/daily.js';

const D = globalThis.CartDay, Y = globalThis.CartLobby, C = globalThis.CartSim;
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const at = day => Date.parse(day + 'T12:00:00Z');

test('mode of the day is the same pick for the game and the Worker, from the UTC date', () => {
  assert.deepEqual(D.MODES, DAY_MODES);
  assert.deepEqual(D.MODES, Object.keys(C.MODES));
  for (const day of ['2026-01-01', '2026-12-29', '2027-06-15']) {
    assert.equal(D.mode(at(day)), modeOf(day));
    assert.equal(D.mode(at(day)), DAY_MODES[hashDay(day) % DAY_MODES.length]);
  }
  assert.equal(modeOf('2026-12-29'), modeOf('2026-12-29'));
  assert.notEqual(utcDay(at('2026-12-29')), utcDay(at('2026-12-30')));
  assert.ok(DAY_MODES.includes('race'));
});

test('the Worker adds 25% only when the mode matches the day', () => {
  const day = '2026-12-29', m = modeOf(day), other = DAY_MODES.find(k => k !== m);
  assert.equal(boostPay(100, m, day), 125);
  assert.equal(boostPay(100, other, day), 100);
  assert.equal(boostPay(100, '', day), 100);
  assert.equal(D.boost(100, m, at(day)), 125);
  assert.equal(D.boost(100, other, at(day)), 100);
  assert.equal(D.on(m, at(day)), true);
});

test('only the button of the mode of the day gets the bonus badge', () => {
  const t = at('2027-01-01'), got = D.MODES.filter(m => D.tag(m, t));
  assert.deepEqual(got, [D.mode(t)]); assert.equal(D.tag(got[0], t), '+25%');
  assert.match(read('index.html'), /DAY\.tag\(b\.dataset\.k\)/);
});

test('the first always-open room runs the mode of the day', () => {
  const modes = Object.keys(C.MODES), maps = ['fair', 'ice', 'wash', 'arcade', 'pier'];
  for (const day of ['2026-12-29', '2026-12-30', '2027-01-01']) {
    const t = at(day), rooms = Y.openRooms(maps, modes, t);
    assert.equal(rooms[0].mode, D.mode(t), day);
    assert.equal(rooms.length, 3);
  }
});

test('home shows the mode of the day next to the daily challenge, and /pay checks the mode', () => {
  const page = read('index.html'), wrk = read('server/worker.js'), acct = read('cart-account.js');
  assert.match(page, /id="day"/);
  assert.match(page, /src="\.\/cart-day\.js"/);
  assert.match(page, /DAY\.line/);
  assert.match(wrk, /boostPay\(body\.n, body\.mode\)/);
  assert.match(page, /DAY\.boost\(Math\.floor/); assert.match(page, /account\.award\(n \+ b\)/); assert.match(acct, /once: true/); // the page sends the style with the mode of the day in it
  assert.match(read('cart-online.js'), /Today/);
});

test('match end shows where extra style came from: the mode of the day and the challenge you did', () => {
  const day = '2026-12-29', m = modeOf(day), other = DAY_MODES.find(k => k !== m), did = {say: 'Win a match', pay: 800};
  assert.deepEqual(D.extras(D.boost(1000, m, at(day)), 1000, null), [{say: 'Mode of the day, +25%', n: 250}]);
  assert.deepEqual(D.extras(D.boost(1000, other, at(day)), 1000, null), []);
  assert.deepEqual(D.extras(0, 1000, null), []); // a practice match pays nothing
  assert.deepEqual(D.extras(1000, 1000, did), [{say: 'Daily done: Win a match', n: 800}]);
  assert.equal(D.extras(1250, 1000, did).length, 2);
});
