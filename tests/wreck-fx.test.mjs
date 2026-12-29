import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
const mat = (c, o = {}) => new T.MeshBasicMaterial({color: c, ...o}), mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const D = {flat: mat, glow: mat, add: {}, mesh, box: (a, b, c) => new T.BoxGeometry(a, b, c), paint: () => new T.Texture(), disc: null};
const scene = new T.Scene(), make = globalThis.CartBody.maker(T, scene, D), fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false});
const fancy = {death: 'over', kill: 'confetti'}, cart = id => { const v = make(0x22f0ff); v.wear(fancy); v.g.position.set(0, 0, 0); return v; };

test('the local cart keeps its equipped wreck effect', () => {
  const v = cart(); fx.death(v, {kill: 'confetti', id: 0});
  assert.equal(v.act.name, 'over'); assert.equal(v.act.kill, 'confetti');
});

test('non-local wrecks use the default effect, even when that cart wears a fancy look', () => {
  for (const id of [1, 2, 7]) {
    const v = cart(); fx.death(v, {kill: 'confetti', id});
    assert.equal(v.act.name, 'pop', `cart ${id} death`); assert.equal(v.act.kill, 'burst', `cart ${id} kill`);
  }
  const alone = cart(); fx.death(alone, {kill: '', id: 3});
  assert.equal(alone.act.name, 'pop'); assert.equal(alone.act.kill, '');
});

test('a garage preview with no cart id still shows the look on that cart', () => {
  const v = cart(); fx.death(v, {kill: 'pixel'});
  assert.equal(v.act.name, 'over'); assert.equal(v.act.kill, 'pixel');
});

test('the match, and the wreck cam, pass the cart that went down', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /FX\.death\(dead, \{kill: by \? by\.kill : '', sunk, id: e\.id\}\)/);
  assert.match(page, /e\.id === 0 && by\.kill === 'confetti'/);
});
