import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for (const f of ['maps', 'style', 'power', 'modes', 'rules', 'height', 'fun', 'sim', 'parade']) await import(`../cart-${f}.js`);
const C = globalThis.CartSim, M = globalThis.CartMaps, HT = globalThis.CartHeight, P = globalThis.CartParade, page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const SPOT = new Function(`return ${page.match(/const SPOT = (\{.*?\});/)[1]}`)();

// the same floor check and the same home view (16:9) as in index.html
function run(map, seconds, seed = 7) {
  const S = C.create({map, mode: M.modeOf(map)}), D = M.MAPS[map], g = D.track && D.track.gates[0], way = g ? [g.dx, g.dz] : null, dice = {dice: seed};
  const p = P.make({spot: SPOT[map], way, rand: () => C.rand(dice), free: (x, z) => C.free(S, x, z) && Math.abs(HT.ground(map, x, z, 0)) < .01 && !(D.decks || []).some(d => !d[5] && HT.inside(d, x, z))});
  const half = Math.tan(31 * Math.PI / 180) * 16 / 9, e = f => (f - .1) * 2 * half, view = {left: e(0), right: e(.74), stage: e(.6), you: 2, most: 4, call: true}, n0 = {in: 0, hit: 0, wreck: 0, you: 0, ram: 0, bump: 0}; let busy = 0, along = 0, all = 0, most = 0;
  for (let t = 0; t < seconds * 60; t++) {
    S.t += 1 / 60; for (const q of p.step(1 / 60, view)) n0[q.k]++; most = Math.max(most, p.cars.length); let see = 0;
    for (const o of p.cars) { assert.ok(Number.isFinite(o.x + o.z + o.h + o.vx + o.vz)); const a = p.from(o.x, o.z), q = a.d + 5.6; if (!o.dead && a.d > 0 && a.l > view.left * q && a.l < view.stage * q) { see++; if (way && o.job === 'go' && !o.spin) { along += o.vx * way[0] + o.vz * way[1] > 0; all++; } } }
    busy += see > 0;
  }
  return {...n0, busy: busy / seconds / 60, most, way, along: along / all};
}
for (const map in SPOT) test(`${map}: carts come by behind the menu, and now and then one bumps you`, () => {
  const r = run(map, 120); if (process.env.SHOW) console.log(map, JSON.stringify(r));
  assert.ok(r.in > 20, 'they keep coming'); assert.ok(r.most <= 4); assert.ok(r.you >= 2, 'your cart is bumped'); assert.ok(r.busy > .25, 'something to see');
  if (r.way) assert.ok(r.along > .9, 'they race past'); else { assert.ok(r.hit >= 2, 'they ram'); assert.ok(r.wreck >= 2, 'and wreck'); }
});
