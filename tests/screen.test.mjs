import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import '../cart-maps.js';
import '../map-scenes.js';
import {createRequire} from 'node:module';
const S = createRequire(import.meta.url)('../cart-screen.js');

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';

test('knows an iPhone and an iPad, also when they say they are a Mac', () => {
  assert.equal(S.ios({userAgent: IPHONE, maxTouchPoints: 5}), true);
  assert.equal(S.ios({userAgent: MAC, maxTouchPoints: 5}), true);
  assert.equal(S.ios({userAgent: MAC, maxTouchPoints: 0}), false);
  assert.equal(S.ios({userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9)', maxTouchPoints: 5}), false);
});

test('the full screen button only shows where it does something', () => {
  assert.equal(S.offer({can: true}), 'full');
  assert.equal(S.offer({can: true, ios: true}), 'full'); // iPad
  assert.equal(S.offer({can: false, ios: true}), 'tip'); // iPhone: tells about the home screen
  assert.equal(S.offer({can: false, ios: true, framed: true}), '');
  assert.equal(S.offer({can: false}), '');
  assert.equal(S.offer({can: true, app: true}), ''); // already an app
});

test('the home screen app has its pictures, and they go on the web', () => {
  const m = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url))), web = readFileSync(new URL('../.assetsignore', import.meta.url), 'utf8').split('\n');
  assert.equal(m.display, 'fullscreen'); assert.equal(m.orientation, 'landscape');
  for (const i of m.icons) assert.ok(existsSync(new URL('../' + i.src, import.meta.url)), i.src);
  for (const l of ['!manifest.webmanifest', '!icon-*.png', '!cart-*.js']) assert.ok(web.includes(l), l);
});

test('nothing on the page may zoom', () => {
  const src = ['index.html', 'cart-online.js'].map(f => readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
  assert.match(src, /\*\{[^}]*touch-action:pan-x pan-y\}/);
  for (const [, v] of src.matchAll(/touch-action:([^;}]+)/g)) assert.ok(/^(none|pan-x|pan-y|pan-x pan-y)$/.test(v), v); // manipulation, auto and pinch-zoom all let a pinch through
});

test('Music and Effects sliders are 44px tall, Low graphics turns antialias off, and Sound stays on the match HUD', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /\.opt input\{width:100%;height:44px/);
  assert.match(page, /antialias: !low/);
  assert.match(page, /#menu\[hidden\]~#top #fs,/);
  assert.doesNotMatch(page, /#menu\[hidden\]~#top :is\(#snd,#fs\)/);
  assert.doesNotMatch(page, /#menu\[hidden\]~#top #snd/);
});

test('GitHub Actions runs the tests on pull requests as well as pushes', () => {
  const yml = readFileSync(new URL('../.github/workflows/test.yml', import.meta.url), 'utf8');
  assert.match(yml, /on:\n  push:\n  pull_request:/);
  assert.match(yml, /npm test/);
});

test('landscape touch HUD keeps the face button above Ram on a short phone', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /#ram\{[^}]*height:112px[^}]*bottom:calc\(44px/);
  assert.match(page, /\.touch #faces \.open\{position:absolute;right:calc\(54px \+ var\(--sr\)\);bottom:calc\(166px \+ var\(--sb\)\)/);
  // 44 + 112 Ram + 10 gap = 166; 166 + 56 face = 222. Fits 844x390 and 932x430 with the top buttons
  assert.ok(44 + 112 + 10 + 56 <= 390 - 56);
});

test('every map has its own scene, and the files for it go on the web', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), web = readFileSync(new URL('../.assetsignore', import.meta.url), 'utf8').split('\n');
  assert.ok(web.includes('!map-*.js')); assert.ok(page.indexOf('"./map-scenes.js"') > 0 && page.indexOf('"./map-scenes.js"') < page.indexOf('"./map-look.js"'));
  assert.deepEqual(Object.keys(globalThis.MapScenes({}, {})).sort(), Object.keys(globalThis.CartMaps.MAPS).sort());
});
