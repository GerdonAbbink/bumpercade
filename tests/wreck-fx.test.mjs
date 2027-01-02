import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const load = createRequire(import.meta.url), T = globalThis.THREE = load('../lib/three.min.js');
for (const f of ['cart-looks', 'cart-baked', 'cart-baked-chrome', 'cart-baked-duck', 'cart-baked-gold', 'cart-baked-teacup', 'cart-baked-galaxy', 'cart-baked-rainbow', 'cart-baked-tops', 'cart-baked-robot', 'cart-baked-cat', 'cart-baked-pixel', 'cart-bake', 'cart-model', 'cart-drivers', 'cart-skins', 'cart-sparks', 'cart-body', 'cart-fx']) await import(`../${f}.js`);
const mat = (c, o = {}) => new T.MeshBasicMaterial({color: c, ...o}), mesh = (g, m, x, y, z, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const D = {flat: mat, glow: mat, add: {}, mesh, box: (a, b, c) => new T.BoxGeometry(a, b, c), paint: () => new T.Texture(), disc: null};
const scene = new T.Scene(), make = globalThis.CartBody.maker(T, scene, D), fx = globalThis.CartFx(T, scene, D, {calm: () => false, low: () => false});
const cart = look => { const v = make(0x22f0ff); v.wear(look); v.g.position.set(0, 0, 0); return v; };

test('each cart plays its own wreck, not the killer effect', () => {
  const over = cart({wreck: 'over'}); fx.death(over, {kill: 'confetti', id: 0});
  assert.equal(over.act.name, 'over'); assert.equal(over.act.kill, '');
  const boom = cart({wreck: 'confetti'}); fx.death(boom, {kill: 'pixel', id: 2});
  assert.equal(boom.act.name, 'bang'); assert.equal(boom.act.kill, 'confetti');
  const old = cart({wreck: 'pop'}); fx.death(old, {kill: 'confetti', id: 1}); // from before Pop left
  assert.equal(old.act.kill, 'burst');
  const parts = cart({wreck: 'parts'}); fx.death(parts, {kill: 'pixel', id: 7});
  assert.equal(parts.act.name, 'parts'); assert.equal(parts.act.kill, '');
});

test('a bot with no look uses burst', () => {
  const v = cart(null); fx.death(v, {kill: 'confetti', id: 3});
  assert.equal(v.look.wreck, 'burst'); assert.equal(v.act.kill, 'burst');
});

test('a garage preview shows the look on that cart', () => {
  const v = cart({wreck: 'pixel'}); fx.death(v, {kill: ''});
  assert.equal(v.act.name, 'bang'); assert.equal(v.act.kill, 'pixel');
});

test('the match plays the wreck of the cart that went down, and confetti has no sound of its own for now', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /FX\.death\(dead, \{kill: by \? by\.kill : '', sunk, id: e\.id\}\)/);
  assert.doesNotMatch(page, /'confetti'/);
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
    const v = cart({wreck: id}); calm.death(v, {kill: '', id: 0}); const big = !['parts', 'over'].includes(id);
    assert.equal(v.act.name, !big ? id : id === 'burst' ? 'pop' : 'bang'); assert.equal(v.act.kill, big ? id : '');
    for (let i = 0; i < 90; i++) { calm.pose(v, 1 / 60); calm.tick(1 / 60); } assert.ok(v.act.over, id);
  }
  for (const {id} of L.ITEMS.spawn) {
    const v = cart({spawn: id}); calm.spawn(v); assert.equal(v.act.name, id);
    for (let i = 0; i < 40; i++) { calm.pose(v, 1 / 60); calm.tick(1 / 60); } assert.equal(v.act, null); assert.ok(v.all.visible, id);
  }
});

// how many sparks fly: the first pool of boxes, the ones with some size
const sparks = s => { const m = s.children.find(o => o.isInstancedMesh && o.count === 260), q = new T.Matrix4(); let n = 0; for (let i = 0; i < 260; i++) { m.getMatrixAt(i, q); if (Math.abs(q.determinant()) > 1e-9) n++; } return n; };
test('only the burst wreck bursts, and pieces never go back to the middle', () => {
  for (const [wreck, some] of [['parts', false], ['over', false], ['confetti', false], ['pixel', false], ['burst', true]]) {
    const s = new T.Scene(), f = globalThis.CartFx(T, s, D, {calm: () => false, low: () => false}), v = cart({wreck}); let most = 0, far = 0; f.death(v, {kill: 'burst', id: 0});
    for (let i = 0; i < 100; i++) {
      f.pose(v, 1 / 60); f.tick(1 / 60); most = Math.max(most, sparks(s));
      if (!i && (wreck === 'confetti' || wreck === 'pixel')) assert.equal(v.all.visible, false); // gone at once, no hop first
      if (wreck === 'parts') { assert.equal(v.bits.scale.x, 1); const p = v.bits.children[1].position, d = Math.hypot(p.x, p.z); assert.ok(d >= far - 1e-6); far = d; }
    }
    assert.equal(most > 0, some, wreck); assert.ok(v.act.over);
  }
});

test('flames come from a hit and from the burning ram bumper, and go out again', () => {
  const hot = scene.children.find(o => o.geometry.isInstancedBufferGeometry), v = cart({});
  for (let i = 0; i < 90; i++) fx.tick(1 / 60);
  assert.equal(hot.visible, false);
  fx.hit(0, .8, 0, 18, 9, 1.3); fx.tick(1 / 60);
  assert.equal(hot.geometry.instanceCount, 19); // the flames and one flash
  for (let i = 0; i < 90; i++) fx.tick(1 / 60);
  assert.equal(hot.visible, false);
  let most = 0; for (let i = 0; i < 240; i++) { fx.ember(v, 0, .4, 0, 0, 0, 9, 1 / 60); fx.tick(1 / 60); most = Math.max(most, hot.geometry.instanceCount); }
  assert.ok(most > 4 && most < 30, `${most} at once`); // small flames, not a big fire
});
