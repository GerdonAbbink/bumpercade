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

test('phone power-up HUD shows bigger icons and names, countdown sits below the score list, picked chips use dark text', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /@media \(max-width:1000px\)\{#power\{gap:8px\}#power div\{font-size:13px/);
  assert.match(page, /#power svg\{width:28px;height:28px\}/);
  assert.doesNotMatch(page, /#power div\{font-size:0/);
  assert.match(page, /@media \(max-height:480px\)\{#say\{top:42%/);
  assert.match(page, /\.row button\[aria-pressed=true\]\{border-color:var\(--p\);background:var\(--p\);color:#070712\}/);
});

test('short landscape keeps room bot level and extra rules, garage colours, and home links on the first screen', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const garage = readFileSync(new URL('../cart-garage.js', import.meta.url), 'utf8');
  assert.match(page, /#room #skill\{order:-2\}#room \.rm>\.vis:has\(#rules\),#room \.rm>\.vis:has\(:is\(#roomLaps,#roomGolds\)\)\{order:-1\}/);
  assert.match(page, /@media \(max-height:400px\)\{#menu\[data-page=home\]/);
  assert.match(page, /#links \.b\{min-height:44px\}#inst\{bottom:calc\(58px \+ var\(--sb\)\)/);
  assert.match(garage, /cart: \['Cart', \['color', 'skin'\]\]/);
  assert.match(garage, /wreck: \['Wreck', \['wreck'\]\]/);
  assert.match(garage, /@media \(max-height:400px\)\{#menu\[data-page=garage\]/);
});

test('landscape touch HUD keeps the face button above Ram on a short phone', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(page, /#ram\{[^}]*height:112px[^}]*bottom:calc\(44px/);
  assert.match(page, /\.touch #faces \.open\{position:absolute;right:calc\(54px \+ var\(--sr\)\);bottom:calc\(166px \+ var\(--sb\)\)/);
  // 44 + 112 Ram + 10 gap = 166; 166 + 56 face = 222. Fits 844x390 and 932x430 with the top buttons
  assert.ok(44 + 112 + 10 + 56 <= 390 - 56);
});

test('hub count only draws during a live match, not on the menu, lobby, garage or end', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), look = readFileSync(new URL('../map-look.js', import.meta.url), 'utf8');
  assert.match(page, /const live = mode === 'play' \|\| !!net && mode === 'paused'/);
  assert.match(page, /D\.tick\(S, dt, now, live\)/);
  assert.match(look, /function hubTick\(S, dt, t, on\)/);
  assert.match(look, /const H = on && S && S\.hub/);
  assert.match(look, /hubTick\(S, dt, t, on\)/);
});

test('every map has its own scene, and the files for it go on the web', () => {
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8'), web = readFileSync(new URL('../.assetsignore', import.meta.url), 'utf8').split('\n');
  assert.ok(web.includes('!map-*.js')); assert.ok(page.indexOf('"./map-scenes.js"') > 0 && page.indexOf('"./map-scenes.js"') < page.indexOf('"./map-look.js"'));
  assert.deepEqual(Object.keys(globalThis.MapScenes({}, {})).sort(), Object.keys(globalThis.CartMaps.MAPS).sort());
});

test('menu on a small phone: landscape keeps its own layout, Customize has three tabs, end and room fit the screen', () => {
  const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), page = read('index.html'), online = read('cart-online.js'), garage = read('cart-garage.js');
  for (const s of [page, garage]) assert.doesNotMatch(s, /@media \(max-width:640px\)\{/); // a small phone on its side is no upright phone
  assert.deepEqual([...page.matchAll(/<button data-tab="(\w+)"><small>/g)].map(m => m[1]), ['mode', 'map', 'more']);
  assert.match(page, /if \(p === 'pick'\) \{ \$\('pick'\)\.dataset\.tab = 'mode';/);
  assert.match(page, /#menu\[data-page=end\]\{grid-template-rows:minmax\(0,1fr\);overflow:hidden\}/);
  assert.match(online, /#menu\[data-page=room\]\{grid-template-rows:minmax\(0,1fr\);overflow:hidden\}/);
  assert.match(online, /#room #start\{position:sticky;bottom:0/);
});
