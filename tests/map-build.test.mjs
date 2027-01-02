import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const T = globalThis.THREE = createRequire(import.meta.url)('../lib/three.min.js');
// a canvas that takes every drawing call and draws nothing
const pen = () => new Proxy({}, {get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({width: 10}) : /^create.*Gradient$/.test(k) ? () => ({addColorStop() {}}) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({data: new Uint8ClampedArray(a.at(-1) * a.at(-2) * 4)}) : () => {}});
let broken = false; globalThis.window = globalThis; globalThis.document = {createElement: () => { const g = pen(); return {width: 0, height: 0, getContext: () => broken ? null : g}; }};
for (const f of ['cart-maps', 'cart-power', 'cart-height', 'cart-baked', 'cart-bake', 'map-baked-fair', 'map-baked-ice', 'map-baked-wash', 'map-baked-pier', 'map-baked-arcade', 'map-baked-canal', 'map-scenes', 'map-look']) await import(`../${f}.js`);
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

test('every power-up has a sign, and the things on the floor can be built', async () => {
  for (const f of ['map-baked-floor', 'cart-modes', 'cart-power-look', 'cart-race-look', 'cart-mode-look']) await import(`../${f}.js`);
  const scene = new T.Scene(), D = globalThis.MapLook(T, scene), B = globalThis.CartBaked, L = globalThis.CartPowerLook;
  for (const k in globalThis.CartPower.KINDS) assert.ok(B['floor/' + k], `no sign for ${k}`);
  const [shape] = D.things('floor', ['rim', 0xffffff], ['boost', L.COL.boost]); assert.equal(shape.attributes.color.count, shape.attributes.position.count); assert.equal(shape.attributes.color.getX(0), 1); assert.ok(shape.attributes.color.getX(shape.attributes.color.count - 1) < .1);
  const PW = L.look(T, scene, D, []), S = {map: 'fair', mode: 'last', t: 5, mid: [0, 0], zone: 99, oil: [], carts: [], items: Object.keys(globalThis.CartPower.KINDS).map((k, i) => ({k, x: i, z: 0, at: 0}))};
  PW.floor(S, .1, 5, false); S.mode = 'race'; PW.floor(S, .1, 5, true); assert.ok(globalThis.CartModeLook.look(T, scene, D).tick);
});
test('copies of a baked thing keep a working shader without small bumps (Graphics on Low)', () => {
  const [, m] = globalThis.MapLook(T, new T.Scene()).things('floor', ['coin', 0xffffff]), s = {uniforms: {}, vertexShader: T.ShaderLib.standard.vertexShader, fragmentShader: T.ShaderLib.standard.fragmentShader}; m.onBeforeCompile(s);
  assert.match(s.vertexShader, /#if defined\(USE_INSTANCING\) && defined\(USE_TANGENT\)\ntransformedTangent/); // without a tangent that line would break the shader, and all copies are gone
});
