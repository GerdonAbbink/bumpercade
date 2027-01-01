import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
const mat = (c, o = {}) => new T.MeshBasicMaterial({color: c, ...o}), mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const D = {flat: mat, glow: mat, add: {}, mesh, box: (a, b, c) => new T.BoxGeometry(a, b, c), paint: () => new T.Texture(), disc: null};
const scene = new T.Scene(), make = globalThis.CartBody.maker(T, scene, D), fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false});
const cart = look => { const v = make(0x22f0ff); v.wear(look); v.g.position.set(0, 0, 0); return v; };

test('each cart plays its own wreck, not the killer effect', () => {
  const over = cart({wreck: 'over'}); fx.death(over, {kill: 'confetti', id: 0});
  assert.equal(over.act.name, 'over'); assert.equal(over.act.kill, '');
  const boom = cart({wreck: 'confetti'}); fx.death(boom, {kill: 'pixel', id: 2});
  assert.equal(boom.act.name, 'pop'); assert.equal(boom.act.kill, 'confetti');
  const old = cart({wreck: 'burst'}); fx.death(old, {kill: 'confetti', id: 1}); // from before Burst left
  assert.equal(old.act.name, 'pop'); assert.equal(old.act.kill, '');
  const parts = cart({wreck: 'parts'}); fx.death(parts, {kill: 'pixel', id: 7});
  assert.equal(parts.act.name, 'parts'); assert.equal(parts.act.kill, '');
});

test('a bot with no look uses pop', () => {
  const v = cart(null); fx.death(v, {kill: 'confetti', id: 3});
  assert.equal(v.look.wreck, 'pop'); assert.equal(v.act.name, 'pop'); assert.equal(v.act.kill, '');
});

test('a garage preview shows the look on that cart', () => {
  const v = cart({wreck: 'pixel'}); fx.death(v, {kill: ''});
  assert.equal(v.act.name, 'pop'); assert.equal(v.act.kill, 'pixel');
});

test('the match plays the wreck of the cart that went down, and cheers that cart confetti', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /FX\.death\(dead, \{kill: by \? by\.kill : '', sunk, id: e\.id\}\)/);
  assert.match(page, /dead\.look\.wreck === 'confetti'/);
  assert.doesNotMatch(page, /e\.id === 0 && dead\.look\.wreck === 'confetti'/);
});

test('the garage wreck tab is one shelf, previewed on your cart', () => {
  const garage = readFileSync(new URL('../cart-garage.js', import.meta.url), 'utf8');
  assert.match(garage, /wreck: \['Wreck', \['wreck'\]\]/);
  assert.match(garage, /Your wreck: everyone sees it when you go down/);
  assert.doesNotMatch(garage, /What the others get when you wreck them/);
  assert.doesNotMatch(garage, /How you go down/);
  assert.match(garage, /slot === 'wreck'/);
  assert.match(garage, /FX\.death\(v, \{kill: '', id: 0\}\)/);
});

test('online looks keep the wreck field after clean', () => {
  const L = globalThis.CartLooks;
  assert.equal(L.clean({wreck: 'confetti', kill: 'burst', death: 'pop'}).wreck, 'confetti');
  assert.equal(L.clean({kill: 'pixel'}).wreck, 'pixel');
  const online = readFileSync(new URL('../cart-online.js', import.meta.url), 'utf8');
  assert.match(online, /LK\.clean\(m\.look\)/);
  assert.match(online, /LK\.clean\(G\.look\(\)\)/);
});

test('less motion still plays every wreck and every spawn that you wear', () => {
  const calm = globalThis.CartFx(T, new T.Scene(), D, {calm: () => true, low: () => false}), L = globalThis.CartLooks;
  for (const {id} of L.ITEMS.wreck) {
    const v = cart({wreck: id}); calm.death(v, {kill: '', id: 0}); const big = !['pop', 'parts', 'over'].includes(id);
    assert.equal(v.act.name, big ? 'pop' : id); assert.equal(v.act.kill, big ? id : '');
    for (let i = 0; i < 60; i++) { calm.pose(v, 1 / 60); calm.tick(1 / 60); } assert.ok(v.act.over, id);
  }
  for (const {id} of L.ITEMS.spawn) {
    const v = cart({spawn: id}); calm.spawn(v); assert.equal(v.act.name, id);
    for (let i = 0; i < 40; i++) { calm.pose(v, 1 / 60); calm.tick(1 / 60); } assert.equal(v.act, null); assert.ok(v.all.visible, id);
  }
});
