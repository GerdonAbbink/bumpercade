import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import '../cart-lobby.js';

const need = createRequire(import.meta.url), W = need('../sw.js'), Y = globalThis.CartLobby;
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const root = f => new URL('../' + f, import.meta.url);

test('GitHub Pages gets .nojekyll and subpath-safe game files', () => {
  assert.ok(existsSync(root('.nojekyll')));
  const page = read('index.html'), man = JSON.parse(read('manifest.webmanifest'));
  assert.equal(man.start_url, './'); assert.equal(man.scope, './'); assert.ok(!String(man.id || '').startsWith('/'));
  for (const i of man.icons) assert.ok(!i.src.startsWith('/'), i.src);
  const files = W.parts(page);
  for (const f of files) { assert.ok(!f.startsWith('/'), f); assert.ok(existsSync(root(f)), f); }
  assert.match(page, /href="\.\/manifest\.webmanifest"/); assert.match(page, /src="\.\/lib\/three\.min\.js"/);
  assert.match(page, /url\(\.\/lib\/chakra-petch-latin-500-normal\.woff2\)/);
  assert.doesNotMatch(page, /(?:href|src)="\/[^/]/); assert.doesNotMatch(page, /url\(\//);
  assert.match(read('cart-install.js'), /serviceWorker\.register\('\.\/sw\.js'\)/);
});

test('GitHub Pages talks to the Worker; the Worker and localhost keep their own address', () => {
  const pages = {hostname: 'gerdonabbink.github.io', origin: 'https://gerdonabbink.github.io', href: 'https://gerdonabbink.github.io/bumpercade/'};
  assert.equal(Y.workerBase(pages), 'https://bumpercade.gerdon262.workers.dev');
  assert.equal(Y.workerBase({hostname: 'example.com', origin: 'https://example.com'}), Y.WORKER);
  assert.equal(Y.workerBase({hostname: 'bumpercade.gerdon262.workers.dev', origin: 'https://bumpercade.gerdon262.workers.dev'}), 'https://bumpercade.gerdon262.workers.dev');
  assert.equal(Y.workerBase({hostname: 'localhost', origin: 'http://localhost:8787'}), 'http://localhost:8787');
  assert.equal(Y.workerBase({hostname: '127.0.0.1', origin: 'http://127.0.0.1:8787'}), 'http://127.0.0.1:8787');
  assert.equal(Y.shareUrl('AB2C12', pages), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C12');
  assert.equal(Y.shareUrl('AB2C12', {...pages, href: 'https://gerdonabbink.github.io/bumpercade'}), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C12');
  assert.equal(Y.shareUrl('AB2C12', {...pages, href: 'https://gerdonabbink.github.io/bumpercade/index.html?lag=50'}), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C12');
  assert.equal(Y.shareUrl('ZZ99YY', {href: 'https://bumpercade.gerdon262.workers.dev/'}), 'https://bumpercade.gerdon262.workers.dev/?room=ZZ99YY');
  const own = {hostname: 'bumpercade.nl', origin: 'https://bumpercade.nl', href: 'https://bumpercade.nl/'};
  assert.equal(Y.workerBase(own), Y.WORKER); assert.equal(Y.shareUrl('AB2C12', own), 'https://bumpercade.nl/?room=AB2C12');
  assert.match(read('index.html'), /PAGES = \['bumpercade\.nl'/); // without it there is no sign in there
  const online = read('cart-online.js');
  assert.match(online, /Y\.workerBase\(location\)/); assert.match(online, /Y\.shareUrl\(R\.code, location\)/);
  assert.doesNotMatch(online, /base = location\.origin/); assert.doesNotMatch(online, /`\$\{base\}\/\?room=/);
});

test('the Worker lets GitHub Pages call lobby and room endpoints', () => {
  const src = read('server/worker.js'), origin = read('server/origin.js');
  for (const h of ['Access-Control-Allow-Origin', 'Access-Control-Allow-Methods', 'Access-Control-Allow-Headers']) assert.ok(origin.includes(h), h);
  assert.match(src, /request\.method === 'OPTIONS'/);
  assert.match(origin, /https:\/\/gerdonabbink\.github\.io/);
});

test('play URL is GitHub Pages; Worker is the API', () => {
  const readme = read('README.md'), page = read('index.html');
  assert.match(readme, /https:\/\/gerdonabbink\.github\.io\/bumpercade\//);
  assert.match(readme, /https:\/\/bumpercade\.gerdon262\.workers\.dev/);
  assert.match(page, /og:url" content="https:\/\/gerdonabbink\.github\.io\/bumpercade\/"/);
  assert.match(readme, /Many maps/);
  for (const src of [page, readme]) {
    assert.doesNotMatch(src, /\b(?:Eight|Nine|Four|Five|Three) maps\b/i);
    assert.doesNotMatch(src, /\b(?:eight|nine|four|five|three) maps\b/);
    assert.doesNotMatch(src, /\b(?:Nine|nine) modes\b/);
    assert.doesNotMatch(src, /Race is three laps|Three laps|three laps/);
  }
  assert.match(page, /<title>BumperCade<\/title>/);
  assert.match(page, /name="description" content="Bumper Car Arena Game"/);
  assert.match(page, /property="og:title" content="BumperCade"/);
  assert.match(page, /property="og:description" content="Bumper Car Arena Game"/);
  assert.match(page, /name="twitter:title" content="BumperCade"/);
  assert.match(page, /name="twitter:description" content="Bumper Car Arena Game"/);
  assert.doesNotMatch(page, /many maps and modes/);
});
