import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-fun.js';
import '../cart-sim.js';
import '../cart-net.js';

const Tv = createRequire(import.meta.url)('../cart-tv.js'), N = globalThis.CartNet;
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('TV mode is only for a desktop landscape screen, never a phone', () => {
  assert.equal(Tv.desk({w: 1280, h: 800, coarse: false, ua: 'Mozilla/5.0', touch: 0}), true);
  assert.equal(Tv.desk({w: 1920, h: 1080, coarse: false, ua: 'Mozilla/5.0', touch: 0}), true);
  assert.equal(Tv.desk({w: 1023, h: 700, coarse: false}), false);
  assert.equal(Tv.desk({w: 1280, h: 800, coarse: true, touch: 5}), false);
  assert.equal(Tv.desk({w: 1280, h: 800, coarse: false, touch: 10}), true);
  assert.equal(Tv.desk({w: 800, h: 1280, coarse: false}), false);
  assert.equal(Tv.desk({w: 1920, h: 1080, coarse: true, ua: 'Mozilla/5.0 (SMART-TV; Linux; Tizen 6.0)', touch: 0}), true);
});

test('two wrecks within 3 seconds count as a double wreck', () => {
  assert.equal(Tv.rush([1], 1.2), false);
  assert.equal(Tv.rush([1, 3.5], 3.5), true);
  assert.equal(Tv.rush([1, 4.1], 4.1), false);
});

test('the arena cam sits high and turns, the race cam keeps the pack', () => {
  const a = Tv.arenaEye(0, 40), b = Tv.arenaEye(10, 40), lobby = Tv.lobbyEye(0, 40);
  assert.ok(a.y > 10); assert.ok(Math.hypot(a.x, a.z) > 20); assert.notEqual(a.x, b.x);
  assert.ok(Math.abs(a.y / Math.hypot(a.x, a.z) - lobby.y / Math.hypot(lobby.x, lobby.z)) < .05);
  const carts = [{id: 0, alive: true, x: -10, z: 0, head: 0, pts: 1, place: 2}, {id: 1, alive: true, x: 12, z: 4, head: 1, pts: 3, place: 1}];
  const p = Tv.packEye(carts, 0, -1); assert.ok(p.y > 10); assert.ok(Math.hypot(p.x - p.lx, p.z - p.lz) > 20);
  const peek = Tv.packEye(carts, 0, 1); assert.ok(peek.y < 12);
  assert.equal(Tv.peek(0, [0, 1]) >= 0, true);
  assert.equal(Tv.peek(Tv.PEEK_FOR + .1, [0, 1]), -1);
});

test('the TV lobby cam sits lower and to the side, still on the arena', () => {
  const a = Tv.lobbyEye(0, 40), b = Tv.lobbyEye(10, 40);
  assert.ok(a.y > 10); assert.ok(Math.hypot(a.x, a.z) > 20);
  assert.notEqual(a.x, b.x); assert.equal(a.lx, 0); assert.equal(a.lz, 0); assert.equal(a.ly, 5.5);
});

test('a TV host does not keep cart 0, a phone can take it', () => {
  const h = new N.Host({n: 8, seed: 2, tv: true}, () => {});
  assert.equal(h.tv, true); assert.equal(h.S.human, -1);
  const a = h.seat(1), b = h.seat(2);
  assert.equal(a, 0); assert.notEqual(b, a);
  const used = new Set([a, b]); for (let p = 3; p <= 8; p++) used.add(h.seat(p));
  assert.equal(used.size, 8); assert.equal(h.seat(9), -1);
});

test('the page has TV mode on desktop, hub count only in a match, VERSION 14', () => {
  const page = read('index.html'), look = read('map-look.js'), online = read('cart-online.js'), net = read('cart-net.js');
  assert.match(page, /id="tvB"/); assert.match(page, /TV mode/); assert.match(page, /body\.desk #tvB\{display:block\}/);
  assert.match(page, /cart-tv\.js/); assert.match(page, /D\.tick\(S, dt, now, live\)/);
  assert.match(page, /CartTv\.lobbyEye\(now, S\.wide \|\| 40\)/);
  assert.match(page, /p === 'home' \|\| p === 'tv' \? \.40 : \.27/);
  assert.match(page, /tvOn\(\) && !stage \? 'tv'/);
  assert.match(look, /const H = on && S && S\.hub/);
  assert.match(online, /tvHost/); assert.match(online, /info\.mgr/); assert.match(online, /t: 'go'/);
  assert.match(online, /laps: lapsOn\(\)/); assert.match(online, /if \(tv && host && !G\.net && H\) ended\(\)/);
  assert.match(online, /if \(tv && host\) \{ if \(!G\.net && H\) \{ ended\(\); draw\(\); \} return; \}/);
  assert.match(online, /id="tvSlots"/); assert.match(online, /Manager/); assert.match(online, /Mode of the day/);
  assert.match(online, /fillTvLobby/); assert.match(online, /LK\.colors/);
  assert.doesNotMatch(online, /body\.tv #hud,body\.tv #top,body\.tv #film/);
  assert.match(net, /VERSION = 14/);
  assert.match(read('server/worker.js'), /searchParams\.get\('tv'\) === '1'/);
  assert.match(read('cart-room.js'), /tv=1/);
});
