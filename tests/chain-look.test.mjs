import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../cart-style.js';

// the page script needs a browser, so take only the part that draws a chain, and give it nothing but what it may use
const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), at = page.search(/^const .*K = new THREE.Color\(\);$/m), code = page.slice(at, page.indexOf('\n}\n', at) + 3);

test('a cart with any chain can be drawn, also at x3', () => {
  class Color { set(c) { this.c = c; return this; } lerp(o) { assert.ok(o instanceof Color); return this; } }
  assert.ok(at > 0 && code.includes('function chainLook')); let fire = 0;
  const draw = new Function('THREE', 'ST', 'calm', 'FX', code + 'return chainLook;')({Color}, globalThis.CartStyle, false, {ember: () => fire++});
  for (let chain = 0; chain < 8; chain++) for (let i = 0; i < 40; i++) {
    const v = {shM: {color: new Color()}, halo: {material: {}, scale: {setScalar() {}}}}; draw({chain, spinT: 0, x: 0, z: 0}, v, 0, i, .016);
    assert.equal(v.shM.color.c, chain >= 4 ? 0xff7a1a : chain >= 2 ? 0xd9ff00 : 0xffffff, `chain ${chain}`);
  }
  assert.ok(fire > 0);
});
