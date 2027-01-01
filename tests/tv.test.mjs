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

const MAPS = globalThis.CartMaps.MAPS;
// where a point is on the screen: -1 to 1 both ways
function onScreen(q, [x, y, z], aspect = 16 / 9) {
  const F = [q.lx - q.x, q.ly - q.y, q.lz - q.z], n = Math.hypot(...F), [a, b, c] = F.map(v => v / n), h = Math.hypot(a, c), d = [x - q.x, y - q.y, z - q.z], t = Math.tan(31 * Math.PI / 180), f = d[0] * a + d[1] * b + d[2] * c;
  assert.ok(f > 0); return [(-d[0] * c + d[2] * a) / h / f / t / aspect, (-d[0] * a * b / h + d[1] * h - d[2] * c * b / h) / f / t];
}
const inside = (q, l, w = 1, aspect) => l.every(p => { const [x, y] = onScreen(q, p, aspect); return Math.abs(x) <= w && Math.abs(y) <= 1; });

test('every map has its own TV angle, with the whole map on the screen all the time', () => {
  for (const [id, M] of Object.entries(MAPS)) {
    assert.ok(Tv.ANGLE[id], id);
    for (let t = 0; t < 120; t += 7) for (const aspect of [16 / 9, 4 / 3, 21 / 9]) {
      const q = Tv.arenaEye(t, id, M, {aspect}); assert.ok(inside(q, Tv.outline(M), 1, aspect), id + t);
      assert.ok(inside(Tv.lobbyEye(t, id, M, {free: .38, aspect}), Tv.outline(M), .38, aspect), id + ' lobby');
    }
  }
});

test('the TV cam comes closer when the ring closes, and keeps the ring on the screen', () => {
  const far = Tv.arenaEye(5, 'pier', MAPS.pier, {zone: 52, mid: [13, 0]}), near = Tv.arenaEye(5, 'pier', MAPS.pier, {zone: 9, mid: [13, 0]});
  assert.ok(near.y < far.y * .8); assert.ok(inside(near, [[13, 0, 9], [13, 0, -9], [22, 0, 0], [4, 0, 0]]));
});

test('the race cam keeps all carts on the screen, peeks at one, and moves softly', () => {
  const carts = [{id: 0, alive: true, x: -40, z: 30, head: 0}, {id: 1, alive: true, x: 42, z: -30, head: 1}, {id: 2, alive: false, x: 300, z: 0, head: 0}];
  for (const id of globalThis.CartMaps.TRACKS) assert.ok(inside(Tv.packEye(carts, 9, -1, id, MAPS[id]), [[-40, 0, 30], [42, 0, -30]]));
  assert.ok(Tv.packEye(carts, 0, 1, 'toys', MAPS.toys).y < 12);
  assert.ok(Tv.packEye([], 0, -1, 'toys', MAPS.toys).y > 20);
  assert.equal(Tv.peek(0, [0, 1]) >= 0, true);
  assert.equal(Tv.peek(Tv.PEEK_FOR + .1, [0, 1]), -1);
  const a = {x: 0, y: 0, z: 0, lx: 0, ly: 0, lz: 0}, b = {x: 10, y: 10, z: 10, lx: 0, ly: 0, lz: 0}, m = Tv.ease(a, b, .05, false);
  assert.ok(m.x > 0 && m.x < 2); assert.equal(Tv.ease(a, b, .05, true).x, 10); assert.equal(Tv.ease(null, b, .05).x, 10);
});

test('a TV host does not keep cart 0, a phone can take it', () => {
  const h = new N.Host({n: 8, seed: 2, tv: true}, () => {});
  assert.equal(h.tv, true); assert.equal(h.S.human, -1);
  const a = h.seat(1), b = h.seat(2);
  assert.equal(a, 0); assert.notEqual(b, a);
  const used = new Set([a, b]); for (let p = 3; p <= 8; p++) used.add(h.seat(p));
  assert.equal(used.size, 8); assert.equal(h.seat(9), -1);
});

test('the page has TV mode on desktop, hub count only in a match, VERSION 26', () => {
  const page = read('index.html'), look = read('map-look.js'), online = read('cart-online.js'), net = read('cart-net.js');
  assert.match(page, /id="tvB"/); assert.match(page, /TV mode/); assert.match(page, /body\.desk #tvB\{display:block\}/);
  assert.match(page, /cart-tv\.js/); assert.match(page, /D\.tick\(S, dt, now, live\)/);
  assert.match(page, /CartTv\.lobbyEye\(now, S\.map/);
  assert.match(page, /aside\(tvFill \? 'tv'/); // only the lobby moves to the left, a match is in the middle
  assert.match(look, /const H = on && S && S\.hub/);
  assert.match(online, /tvHost/); assert.match(online, /info\.mgr/); assert.match(online, /t: 'go'/);
  assert.match(online, /laps: lapsOn\(\), golds: goldsOn\(\)/); assert.match(online, /if \(tv && host && !G\.net && H\) ended\(\)/);
  assert.match(online, /if \(tv && host\) \{ if \(!G\.net && H\) \{ ended\(\); draw\(\); \} return; \}/);
  assert.match(online, /id="tvSlots"/); assert.match(online, /Manager/); assert.match(online, /Mode of the day/);
  assert.match(online, /fillTvLobby/); assert.match(online, /LK\.colors/);
  assert.doesNotMatch(online, /body\.tv #hud,body\.tv #top,body\.tv #film/);
  assert.match(net, /VERSION = 26/);
  assert.match(read('server/worker.js'), /searchParams\.get\('tv'\) === '1'/);
  assert.match(read('cart-room.js'), /tv=1/);
});

test('TV mode has a way back: a button and Esc, twice with phones in the room', () => {
  const online = read('cart-online.js');
  assert.match(online, /id="tvBack"/); assert.match(online, /\$\('tvBack'\)\.onclick = tvLeave/);
  assert.match(online, /e\.code === 'Escape'[^\n]*tvLeave\(\)/);
  assert.match(online, /if \(!phonesIn\(\)\.length \|\| sureT\) return leave\(\)/);
});
