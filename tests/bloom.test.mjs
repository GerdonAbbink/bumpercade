// The glow around lights: what shines, what hides it, and that it leaves the game as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const T = createRequire(import.meta.url)('../lib/three.min.js'); await import('../cart-bloom.js');
const B = globalThis.CartBloom, box = new T.BoxGeometry(), put = (s, m, glow) => { const o = new T.Mesh(box, m); if (glow) m.userData.glow = true; s.add(o); return o; };

test('only marked lights shine, solid things hide them, see-through things do neither', () => {
  const s = new T.Scene(), M = o => new T.MeshBasicMaterial(o);
  assert.equal(B.kind(put(s, M({}), true)), 'light'); assert.equal(B.kind(put(s, M({}))), 'solid'); assert.equal(B.kind(put(s, M({transparent: true}))), ''); assert.equal(B.kind(s), '');
});
test('with the glow off it draws once; with it on everything is put back, also the camera', () => {
  const s = new T.Scene(), cam = new T.PerspectiveCamera(), seen = []; let to = null; put(s, new T.MeshBasicMaterial(), true); put(s, new T.MeshBasicMaterial());
  const R = {autoClear: true, render: (q, c) => seen.push([q === s ? c.layers.mask : 'flat', !!q.overrideMaterial]), setRenderTarget: t => to = t, clear() {}, getDrawingBufferSize: v => v.set(900, 600)}, draw = B(T, R, s, cam);
  draw(false); assert.deepEqual(seen, [[1, false]]); seen.length = 0; draw(true);
  assert.deepEqual(seen.slice(0, 3), [[1, false], [2, true], [4, false]]); assert.equal(seen.length, 8); assert.equal(cam.layers.mask, 1); assert.equal(s.overrideMaterial, null); assert.equal(R.autoClear, true); assert.equal(to, null);
  for (const o of s.children) assert.ok(o.layers.mask & 1); seen.length = 0; s.children[0].visible = false; draw(true); assert.equal(seen.length, 1); // no light in sight: nothing extra
});
