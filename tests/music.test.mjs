import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
await import('../cart-music.js'); await import('../cart-maps.js');
const M = globalThis.CartMusic, all = Array.from({length: M.STEPS}, (_, s) => M.notes(s)), pcs = c => M.CHORD[c].map(n => M.PC[n]);

test('every bar has 16 steps, so the band never stumbles', () => {
  for (const [i, b] of M.SONG.entries()) for (const k of ['bass', 'tune', 'solo']) if (b[k]) assert.equal(b[k].length, 16, `${k} in bar ${i + 1}`);
});

test('the song goes round without a gap', () => {
  assert.deepEqual(M.notes(M.STEPS + 5), M.notes(5));
  assert.ok(all.every((l, s) => s % 4 || l.length), 'something sounds on every beat');
});

test('bass starts each bar on a note of the chord, chords and second line stay in it', () => {
  for (const [s, l] of all.entries()) for (const e of l) if (['chords', 'second'].includes(e.k) || e.k === 'bass' && s % 16 === 0) assert.ok(pcs(M.chordAt(s)).includes(e.n % 12), `${e.k} on step ${s}`);
});

test('a tune note that is held is never a wrong note against the chord', () => {
  const home = [0, 2, 4, 5, 7, 9, 10, 11]; // D dorian with a flat six for the Bb
  for (const [s, l] of all.entries()) for (const e of l) if (['tune', 'solo'].includes(e.k) && e.d >= 3) assert.ok([...home, ...pcs(M.chordAt(s))].includes(e.n % 12), `${e.k} on step ${s}`);
});

test('notes for the hits are notes of the chord, from low to high', () => {
  for (const c of Object.keys(M.CHORD)) { const l = M.from(c, 60); assert.equal(l.length, 12); l.forEach((n, i) => { assert.ok(pcs(c).includes(n % 12)); assert.ok(n >= 60 && (!i || n > l[i - 1])); }); }
});

test('the fight decides who plays', () => {
  const on = o => Object.entries(M.mix(o)).filter(([, v]) => v).map(([k]) => k).sort().join();
  assert.equal(on({scene: 'menu'}), 'bass,chords,snap,tune');
  assert.equal(on({scene: 'play', x: 1}), 'bass,chords,drums,tune');
  assert.equal(on({scene: 'play', x: 2}), 'bass,chords,claps,drums,second,tune');
  assert.equal(on({scene: 'play', x: 3}), 'bass,chords,claps,drums,second,solo,tune');
  assert.equal(on({scene: 'play', x: 1, duel: true}), 'bass,drums');
  assert.equal(on({scene: 'play', x: 3, down: true}), 'bass,chords');
});

test('every map has its own instruments, and the page loads the band', () => {
  for (const m of Object.keys(globalThis.CartMaps.MAPS)) assert.ok(M.OUTFIT[m], m);
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'); for (const f of ['cart-music.js', 'cart-sfx.js']) assert.ok(page.includes(`<script src="./${f}">`), f);
});

test('the band sits behind the hits: quieter layers, a warmer top, notes that ring into the next', () => {
  for (const [k, v] of Object.entries(M.LOUD)) assert.ok(v > 0 && v <= .36, `${k} ${v}`);
  assert.ok(M.LOUD.drums <= .36 && M.LOUD.tune <= .22 && M.LOUD.bass <= .32);
  assert.ok(M.OPEN > 4000 && M.OPEN <= 8000);
  for (const k of ['bass', 'tune', 'solo', 'chords', 'second']) assert.ok(M.HOLD[k] > 1, k);
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /\['mus', 'Music'/); assert.match(page, /tuneVol/); assert.match(page, /band\.volume\(loudBand\(\)\)/); assert.match(page, /\$\('mus'\)\.oninput/);
});
