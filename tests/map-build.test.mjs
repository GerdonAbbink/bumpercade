import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const T = globalThis.THREE = createRequire(import.meta.url)('../lib/three.min.js');
// a canvas that takes every drawing call and draws nothing
const pen = () => new Proxy({}, {get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({width: 10}) : /^create.*Gradient$/.test(k) ? () => ({addColorStop() {}}) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({data: new Uint8ClampedArray(a.at(-1) * a.at(-2) * 4)}) : () => {}});
let broken = false; globalThis.window = globalThis; globalThis.document = {createElement: () => { const g = pen(); return {width: 0, height: 0, getContext: () => broken ? null : g}; }};
for (const f of ['cart-maps', 'cart-power', 'cart-height', 'cart-baked', 'cart-bake', 'map-baked-fair', 'map-baked-arcade', 'map-scenes', 'map-look']) await import(`../${f}.js`);
const MAPS = globalThis.CartMaps.MAPS, ids = Object.keys(MAPS);
// what a map adds to the scene, and how much of that you see
const start = () => { const scene = new T.Scene(); scene.fog = new T.Fog(0, 1, 2); const D = globalThis.MapLook(T, scene), base = new Set(scene.children); return {D, maps: () => scene.children.filter(o => !base.has(o)), seen: () => scene.children.filter(o => !base.has(o) && o.visible)}; };

test('every map can be built, and you only ever see one', () => {
  const {D, maps, seen} = start();
  for (const round of [1, 2]) for (const id of ids) { D.show(id); assert.equal(seen().length, 1, `${id}, round ${round}`); }
  assert.equal(maps().length, ids.length);
});
test('a map that breaks halfway leaves nothing behind in the next one', () => {
  const {D, maps, seen} = start(); D.show('fair'); const [fair] = seen();
  broken = true; try { assert.throws(() => D.show('pier')); } finally { broken = false; }
  assert.ok(seen().length === 1 && seen()[0] === fair, 'the old map should stay');
  D.show('wash'); assert.equal(seen().length, 1); D.show('pier'); assert.equal(seen().length, 1); assert.equal(maps().length, 3);
});
