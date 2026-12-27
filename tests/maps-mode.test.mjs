// Race tracks stay in Race: picker, random, rooms, server, and the match itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Lobby} from '../server/lobby.js';
import {cleanMap, raceMap} from '../server/room.js';
import '../cart-maps.js';
import '../cart-style.js';
import '../cart-power.js';
import '../cart-rules.js';
import '../cart-modes.js';
import '../cart-height.js';
import '../cart-sim.js';
import '../cart-lobby.js';

const C = globalThis.CartSim, M = globalThis.CartMaps, Y = globalThis.CartLobby;
const TRACKS = M.TRACKS, MODES = Object.keys(C.MODES), ARENAS = M.ids();
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const online = readFileSync(new URL('../cart-online.js', import.meta.url), 'utf8');
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('Toy Town, Canyon Jump, Frost Pass and any raceOnly map are Race-only', () => {
  assert.deepEqual(TRACKS, ['toys', 'canyon', 'frost']);
  for (const id of TRACKS) { assert.equal(M.MAPS[id].raceOnly, true); assert.equal(M.MAPS[id].road, true); }
  for (const id of ARENAS) assert.ok(!M.MAPS[id].raceOnly && !M.MAPS[id].road);
  assert.deepEqual(M.ids('race'), [...TRACKS, ...ARENAS]);
  for (const mode of MODES.filter(m => m !== 'race')) {
    assert.deepEqual(M.ids(mode), ARENAS);
    for (const map of TRACKS) { assert.equal(M.ids(mode).includes(map), false); assert.equal(M.fit(map, mode), ARENAS[0]); }
  }
  for (const map of TRACKS) assert.equal(M.fit(map, 'race'), map);
  assert.equal(M.fit('nope', 'last'), ARENAS[0]);
});

test('every non-Race mode falls back from a race track, Race still starts on one', () => {
  for (const mode of MODES) for (const map of TRACKS) {
    const S = C.create({map, mode});
    if (mode === 'race') assert.equal(S.map, map);
    else { assert.equal(S.map, 'fair'); assert.equal(S.mode, mode); assert.ok(ARENAS.includes(S.map)); }
  }
});

test('the map picker hides race tracks unless Race is on, and a mode switch drops them', () => {
  assert.match(page, /CartMaps\.ids\(kind\)/);
  assert.match(page, /b\.hidden = b\.dataset\.m !== 'any' && !l\.includes\(b\.dataset\.m\)/);
  assert.match(page, /if \(pick !== 'any' && !l\.includes\(pick\)\) pick = 'any'/);
  assert.match(page, /if \(!l\.includes\(map\)\) map = l\[Math\.random\(\) \* l\.length \| 0\]/);
  assert.match(page, /\$\('modes'\)\.onclick = e => \{ const k = e\.target\.dataset\.k; if \(!k \|\| k === kind\) return; store\.mode = kind = k; fit\(\);/);
  assert.match(page, /m !== 'any' && !mapsNow\(\)\.includes\(m\)/);
  assert.match(page, /function play\(\) \{ fit\(\); roll\(\); round\(\); \}/);
  assert.match(page, /pick !== 'any' && mapsNow\(\)\.includes\(pick\)/);
});

test('random and quick play never take a race track for another mode', () => {
  for (const mode of MODES.filter(m => m !== 'race')) for (let i = 0; i < 40; i++) {
    const l = M.ids(mode), map = l[Math.random() * l.length | 0];
    assert.ok(ARENAS.includes(map)); assert.ok(!TRACKS.includes(map));
  }
  const mixed = [...TRACKS, ...ARENAS], modes = MODES;
  for (let t = 1.8e12; t < 1.8e12 + 600000 * 12; t += 600000) {
    for (const r of Y.openRooms(mixed, modes, t, TRACKS)) {
      if (r.mode === 'race') assert.ok(TRACKS.includes(r.map), r.map);
      else { assert.ok(ARENAS.includes(r.map), `${r.mode} ${r.map}`); assert.ok(!TRACKS.includes(r.map)); }
    }
  }
  const rooms = Y.openRooms(ARENAS, MODES, 1.8e12, TRACKS);
  assert.equal(Y.best(rooms.map(r => ({...r, players: 1, max: 8}))) != null, true);
});

test('online rooms fit the map to the mode, and a mode switch off Race drops the track', () => {
  assert.match(online, /CartMaps\.fit\(map, mode\)/);
  assert.match(online, /info\.map = fits\(G\.map, info\.mode\)/);
  assert.match(online, /map: fits\(G\.map, G\.kind\)/);
  assert.match(online, /map: fits\(String\(m\.opts\.map \|\| 'fair'\), String\(m\.opts\.mode\)\)/);
  assert.match(online, /info\.map = fits\(info\.map, info\.mode\)/);
  assert.match(online, /const l = info\.mode === 'race' \? TRACKS : MAPS/);
  for (const mode of MODES) for (const map of [...TRACKS, ...ARENAS, 'nope']) {
    const got = M.fit(map, mode);
    assert.ok(M.ids(mode).includes(got), `${mode} ${map} -> ${got}`);
    if (mode !== 'race') assert.ok(!TRACKS.includes(got));
  }
});

test('the server keeps race tracks out of every mode but Race', () => {
  for (const name of ['Toy Town', 'Canyon Jump', 'Canyon Jum', 'Frost Pass', 'toys', 'canyon', 'frost']) {
    assert.equal(raceMap(name), true);
    for (const mode of MODES.filter(m => m !== 'race')) assert.equal(cleanMap(name, mode), 'Fairground');
    assert.equal(cleanMap(name, 'race'), name === 'Canyon Jump' ? 'Canyon Jum' : name.slice(0, 10));
  }
  assert.equal(cleanMap('Fairground', 'last'), 'Fairground');
  assert.equal(cleanMap('Ice Rink', 'crown'), 'Ice Rink');
  const l = new Lobby();
  l.set({code: 'RACE', map: 'Toy Town', mode: 'race', players: 1}, 0);
  l.set({code: 'LAST', map: 'Toy Town', mode: 'last', players: 1}, 0);
  l.set({code: 'FLAG', map: 'Canyon Jump', mode: 'flag', players: 1}, 0);
  l.set({code: 'GOLD', map: 'frost', mode: 'gold', players: 1}, 0);
  const by = Object.fromEntries(l.list(0).map(r => [r.code, r]));
  assert.equal(by.RACE.map, 'Toy Town'); assert.equal(by.RACE.mode, 'race');
  assert.equal(by.LAST.map, 'Fairground'); assert.equal(by.FLAG.map, 'Fairground'); assert.equal(by.GOLD.map, 'Fairground');
  assert.match(src('server/worker.js'), /cleanMap\(m\.map, mode\)/);
  assert.match(src('server/lobby.js'), /cleanMap\(map, mode\)/);
});
