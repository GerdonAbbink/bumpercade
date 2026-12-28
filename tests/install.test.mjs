import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const need = createRequire(import.meta.url), I = need('../cart-install.js'), W = need('../sw.js');
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the install card shows only where it helps', () => {
  assert.equal(I.card({phone: true, ask: {}}), 'ask'); // Android
  assert.equal(I.card({phone: true}), ''); // Android that can not install, or has it already
  assert.equal(I.card({phone: true, ios: true}), 'how');
  assert.equal(I.card({ask: {}}), ''); // PC
  for (const o of ['app', 'framed', 'no']) for (const p of [{ios: true}, {ask: {}}]) assert.equal(I.card({phone: true, ...p, [o]: true}), '', o);
});

test('everything the page loads is kept for playing without internet, and goes on the web', () => {
  const page = read('index.html'), files = W.parts(page), web = read('.assetsignore').split('\n');
  for (const f of ['lib/three.min.js', 'cart-sim.js', 'cart-online.js', 'cart-garage.js', 'cart-drivers.js', 'cart-race-look.js', 'map-look.js', 'manifest.webmanifest', 'lib/chakra-petch-latin-700-normal.woff2']) assert.ok(files.includes(f), f);
  assert.equal(files.filter(f => f.endsWith('.js')).length, [...page.matchAll(/<script src=/g)].length);
  for (const f of files) { assert.ok(existsSync(new URL('../' + f, import.meta.url)), f); assert.equal(W.mine('https://x.dev/' + f, 'https://x.dev/'), f); }
  assert.ok(web.includes('!sw.js'));
});

test('rooms and other addresses are left alone', () => {
  const of = u => W.mine(u, 'https://x.dev/');
  assert.equal(of('https://x.dev/'), './'); assert.equal(of('https://x.dev/index.html'), './'); assert.equal(of('https://x.dev/?lag=100'), './');
  for (const u of ['https://x.dev/ice', 'https://x.dev/lobbies', 'https://x.dev/health', 'https://x.dev/room/ABCD', 'https://x.dev/sw.js', 'https://www.gstatic.com/a.js']) assert.equal(of(u), '', u);
});

test('under /bumpercade/ the service worker still finds the game files', () => {
  const home = 'https://gerdonabbink.github.io/bumpercade/', of = u => W.mine(u, home);
  assert.equal(of(home), './'); assert.equal(of(home + 'index.html'), './');
  assert.equal(of(home + 'cart-sim.js'), 'cart-sim.js'); assert.equal(of(home + 'lib/three.min.js'), 'lib/three.min.js');
  assert.equal(of(home + 'manifest.webmanifest'), 'manifest.webmanifest');
  for (const u of [home + 'ice', home + 'lobbies', 'https://bumpercade.gerdon262.workers.dev/lobbies', 'https://gerdonabbink.github.io/cart-sim.js']) assert.equal(of(u), '', u);
});
