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
  assert.equal(Y.shareUrl('AB2C', pages), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C');
  assert.equal(Y.shareUrl('AB2C', {...pages, href: 'https://gerdonabbink.github.io/bumpercade'}), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C');
  assert.equal(Y.shareUrl('AB2C', {...pages, href: 'https://gerdonabbink.github.io/bumpercade/index.html?lag=50'}), 'https://gerdonabbink.github.io/bumpercade/?room=AB2C');
  assert.equal(Y.shareUrl('ZZ99', {href: 'https://bumpercade.gerdon262.workers.dev/'}), 'https://bumpercade.gerdon262.workers.dev/?room=ZZ99');
  const online = read('cart-online.js');
  assert.match(online, /Y\.workerBase\(location\)/); assert.match(online, /Y\.shareUrl\(R\.code, location\)/);
  assert.doesNotMatch(online, /base = location\.origin/); assert.doesNotMatch(online, /`\$\{base\}\/\?room=/);
});

test('the Worker lets GitHub Pages call lobby and room endpoints', () => {
  const src = read('server/worker.js');
  for (const h of ['Access-Control-Allow-Origin', 'Access-Control-Allow-Methods', 'Access-Control-Allow-Headers']) assert.ok(src.includes(h), h);
  assert.match(src, /request\.method === 'OPTIONS'/);
  assert.match(src, /https:\/\/gerdonabbink\.github\.io/);
  const start = src.indexOf("const PAGES"), end = src.indexOf('const json');
  const {originOk, corsHeaders} = new Function(src.slice(start, end) + '; return {originOk, corsHeaders};')();
  const req = (origin, url = 'https://bumpercade.gerdon262.workers.dev/lobbies') => ({url, headers: {get: k => k === 'Origin' ? origin : null}});
  assert.equal(originOk(req('https://gerdonabbink.github.io')), true);
  assert.equal(originOk(req('https://bumpercade.gerdon262.workers.dev')), true);
  assert.equal(originOk(req('http://localhost:8787')), true);
  assert.equal(originOk(req('https://evil.example')), false);
  const h = corsHeaders(req('https://gerdonabbink.github.io'));
  assert.equal(h['Access-Control-Allow-Origin'], 'https://gerdonabbink.github.io');
  assert.equal(h['Access-Control-Allow-Methods'], 'GET,POST,OPTIONS');
  assert.equal(h['Access-Control-Allow-Headers'], 'Content-Type, Authorization');
  assert.equal(corsHeaders(req('https://evil.example'))['Access-Control-Allow-Origin'], undefined);
});
