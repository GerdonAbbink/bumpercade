// Race and other modes use disjoint map pools: picker, random, rooms, server, and the match itself.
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
const TRACKS = M.TRACKS, MODES = Object.keys(C.MODES).filter(m => m !== 'ball' && m !== 'paint'), ARENAS = M.ids();
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const online = readFileSync(new URL('../cart-online.js', import.meta.url), 'utf8');
const src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const ARENA_NAMES = ['Fairground', 'Ice Rink', 'Car Wash', 'Pixel Arcade', 'Broken Pier', 'fair', 'ice', 'wash', 'arcade', 'pier'];

test('Race uses only Toy Town, Canyon Jump, Frost Pass; other modes use only arenas', () => {
  assert.deepEqual(TRACKS, ['toys', 'canyon', 'frost']);
  for (const id of TRACKS) { assert.equal(M.MAPS[id].raceOnly, true); assert.equal(M.MAPS[id].road, true); }
  for (const id of ARENAS) { assert.ok(!M.MAPS[id].raceOnly && !M.MAPS[id].road); assert.equal(M.MAPS[id].track, undefined); }
  for (const id of TRACKS) { assert.ok(M.MAPS[id].track); assert.ok(M.MAPS[id].track.gates.length); assert.equal(M.MAPS[id].track.laps, 3); }
  assert.deepEqual(M.ids('race'), TRACKS);
  for (const map of ARENAS) { assert.equal(M.ids('race').includes(map), false); assert.equal(M.fit(map, 'race'), TRACKS[0]); }
  for (const mode of MODES.filter(m => m !== 'race')) {
    assert.deepEqual(M.ids(mode), ARENAS);
    for (const map of TRACKS) { assert.equal(M.ids(mode).includes(map), false); assert.equal(M.fit(map, mode), ARENAS[0]); }
    for (const map of ARENAS) assert.equal(M.fit(map, mode), map);
  }
  for (const map of TRACKS) assert.equal(M.fit(map, 'race'), map);
  assert.equal(M.fit('nope', 'last'), ARENAS[0]);
  assert.equal(M.fit('nope', 'race'), TRACKS[0]);
  assert.equal(M.ids('race').some(id => ARENAS.includes(id)), false);
  assert.equal(ARENAS.some(id => TRACKS.includes(id)), false);
});

test('Race falls back from an arena to a track; every other mode falls back from a track to Fairground', () => {
  for (const mode of MODES) for (const map of [...TRACKS, ...ARENAS]) {
    const S = C.create({map, mode});
    if (mode === 'race') { assert.ok(TRACKS.includes(S.map), `${map} -> ${S.map}`); assert.ok(!ARENAS.includes(S.map)); if (TRACKS.includes(map)) assert.equal(S.map, map); else assert.equal(S.map, TRACKS[0]); }
    else { assert.ok(ARENAS.includes(S.map), `${mode} ${map} -> ${S.map}`); assert.ok(!TRACKS.includes(S.map)); if (ARENAS.includes(map)) assert.equal(S.map, map); else assert.equal(S.map, 'fair'); }
    assert.equal(S.mode, mode);
  }
  assert.equal(C.create({mode: 'race'}).map, TRACKS[0]);
});

test('the map picker shows only the maps of the mode, and a mode switch coerces the pick', () => {
  assert.match(page, /CartMaps\.ids\(kind\)/);
  assert.match(page, /\[\.\.\.CartMaps\.TRACKS, \.\.\.CartMaps\.FIELDS, \.\.\.CartMaps\.YARDS, \.\.\.CartMaps\.ids\(\)\]/);
  assert.match(page, /b\.hidden = b\.dataset\.m !== 'any' && !l\.includes\(b\.dataset\.m\)/);
  assert.match(page, /if \(pick !== 'any' && !l\.includes\(pick\)\) pick = 'any'/);
  assert.match(page, /if \(!l\.includes\(map\)\) map = l\[Math\.random\(\) \* l\.length \| 0\]/);
  assert.match(page, /\$\('modes'\)\.onclick = e => \{ const k = e\.target\.dataset\.k; if \(!k \|\| k === kind\) return; store\.mode = kind = k; fit\(\);/);
  assert.match(page, /m !== 'any' && !mapsNow\(\)\.includes\(m\)/);
  assert.match(page, /function play\(\) \{ fit\(\); roll\(\); round\(\); \}/);
  assert.match(page, /pick !== 'any' && mapsNow\(\)\.includes\(pick\)/);
});

test('random in Race picks only tracks; other modes never take a race track', () => {
  for (let i = 0; i < 40; i++) {
    const l = M.ids('race'), map = l[Math.random() * l.length | 0];
    assert.ok(TRACKS.includes(map)); assert.ok(!ARENAS.includes(map));
  }
  for (const mode of MODES.filter(m => m !== 'race')) for (let i = 0; i < 40; i++) {
    const l = M.ids(mode), map = l[Math.random() * l.length | 0];
    assert.ok(ARENAS.includes(map)); assert.ok(!TRACKS.includes(map));
  }
  const mixed = [...TRACKS, ...ARENAS], modes = MODES;
  for (let t = 1.8e12; t < 1.8e12 + 600000 * 12; t += 600000) {
    for (const r of Y.openRooms(mixed, modes, t, TRACKS)) {
      if (r.mode === 'race') { assert.ok(TRACKS.includes(r.map), r.map); assert.ok(!ARENAS.includes(r.map)); }
      else { assert.ok(ARENAS.includes(r.map), `${r.mode} ${r.map}`); assert.ok(!TRACKS.includes(r.map)); }
    }
  }
  const rooms = Y.openRooms(ARENAS, MODES, 1.8e12, TRACKS);
  assert.equal(Y.best(rooms.map(r => ({...r, players: 1, max: 8}))) != null, true);
});

test('online rooms fit the map to the mode: Race keeps a track, other modes keep an arena', () => {
  assert.match(online, /CartMaps\.fit\(map, mode\)/);
  assert.match(online, /info\.map = fits\(G\.map, info\.mode\)/);
  assert.match(online, /map: fits\(G\.map, G\.kind\)/);
  assert.match(online, /map: fits\(String\(m\.opts\.map \|\| 'fair'\), String\(m\.opts\.mode\)\)/);
  assert.match(online, /info\.map = fits\(info\.map, info\.mode\)/);
  assert.match(online, /const l = CartMaps\.ids\(info\.mode\)/);
  for (const mode of MODES) for (const map of [...TRACKS, ...ARENAS, 'nope']) {
    const got = M.fit(map, mode);
    assert.ok(M.ids(mode).includes(got), `${mode} ${map} -> ${got}`);
    if (mode === 'race') { assert.ok(TRACKS.includes(got)); assert.ok(!ARENAS.includes(got)); }
    else { assert.ok(ARENAS.includes(got)); assert.ok(!TRACKS.includes(got)); }
  }
});

test('the server keeps Race on tracks and every other mode on arenas', () => {
  for (const name of ['Toy Town', 'Canyon Jump', 'Canyon Jum', 'Frost Pass', 'toys', 'canyon', 'frost']) {
    assert.equal(raceMap(name), true);
    for (const mode of MODES.filter(m => m !== 'race')) assert.equal(cleanMap(name, mode), 'Fairground');
    assert.equal(cleanMap(name, 'race'), name === 'Canyon Jump' ? 'Canyon Jum' : name.slice(0, 10));
  }
  for (const name of ARENA_NAMES) {
    assert.equal(cleanMap(name, 'race'), 'Toy Town');
    for (const mode of MODES.filter(m => m !== 'race')) assert.equal(cleanMap(name, mode), name.slice(0, 10));
  }
  assert.equal(cleanMap('Fairground', 'last'), 'Fairground');
  assert.equal(cleanMap('Ice Rink', 'crown'), 'Ice Rink');
  assert.equal(cleanMap('Fairground', 'race'), 'Toy Town');
  const l = new Lobby();
  l.set({code: 'RACEXX', map: 'Toy Town', mode: 'race', players: 1}, 0);
  l.set({code: 'ARENXX', map: 'Fairground', mode: 'race', players: 1}, 0);
  l.set({code: 'RINKXX', map: 'Ice Rink', mode: 'race', players: 1}, 0);
  l.set({code: 'LASTXX', map: 'Toy Town', mode: 'last', players: 1}, 0);
  l.set({code: 'FLAGXX', map: 'Canyon Jump', mode: 'flag', players: 1}, 0);
  l.set({code: 'GOLDXX', map: 'frost', mode: 'gold', players: 1}, 0);
  const by = Object.fromEntries(l.list(0).map(r => [r.code, r]));
  assert.equal(by.RACEXX.map, 'Toy Town'); assert.equal(by.RACEXX.mode, 'race');
  assert.equal(by.ARENXX.map, 'Toy Town'); assert.equal(by.RINKXX.map, 'Toy Town');
  assert.equal(by.LASTXX.map, 'Fairground'); assert.equal(by.FLAGXX.map, 'Fairground'); assert.equal(by.GOLDXX.map, 'Fairground');
  assert.match(src('server/worker.js'), /cleanMap\(m\.map, mode\)/);
  assert.match(src('server/lobby.js'), /cleanMap\(map, mode\)/);
  assert.match(src('cart-sim.js'), /map: fit\(map, mode\)/);
});

test('Bumper Ball has a field of its own, in the game, in rooms and on the server', () => {
  const F = M.FIELDS; assert.deepEqual(M.ids('ball'), F); assert.ok(!F.some(id => ARENAS.includes(id) || TRACKS.includes(id)));
  for (const map of [...ARENAS, ...TRACKS, ...F, 'nope']) assert.equal(C.create({map, mode: 'ball', n: 6}).map, F.includes(map) ? map : F[0]);
  for (const mode of MODES) for (const map of F) assert.ok(M.ids(mode).includes(M.fit(map, mode)) && !F.includes(M.fit(map, mode)));
  for (const map of [...ARENAS, ...TRACKS, ...F]) assert.ok(M.ids(M.modeOf(map)).includes(map));
  assert.equal(cleanMap('Stadium', 'ball'), 'Stadium'); assert.equal(cleanMap('Ice Rink', 'ball'), 'Stadium'); assert.equal(cleanMap('Toy Town', 'ball'), 'Stadium'); assert.equal(cleanMap('Stadium', 'last'), 'Fairground'); assert.equal(cleanMap('Stadium', 'race'), 'Toy Town');
  assert.match(online, /map: fits\(r\.map, r\.mode\)/);
});

test('Paint has a yard of its own, in the game, in rooms and on the server', () => {
  const Y = M.YARDS; assert.deepEqual(M.ids('paint'), Y); for (const map of [...ARENAS, ...TRACKS, ...M.FIELDS, ...Y, 'nope']) assert.equal(C.create({map, mode: 'paint', n: 6}).map, Y.includes(map) ? map : Y[0]);
  for (const mode of [...MODES, 'ball']) for (const map of Y) assert.ok(M.ids(mode).includes(M.fit(map, mode)) && !Y.includes(M.fit(map, mode))); for (const map of Y) assert.equal(M.modeOf(map), 'paint');
  assert.equal(cleanMap('Paint Yard', 'paint'), 'Paint Yard'); assert.equal(cleanMap('Stadium', 'paint'), 'Paint Yard'); assert.equal(cleanMap('Paint Yard', 'ball'), 'Stadium'); assert.equal(cleanMap('Paint Yard', 'last'), 'Fairground'); assert.equal(cleanMap('Paint Yard', 'race'), 'Toy Town');
});
