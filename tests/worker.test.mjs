import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {originOk, corsHeaders, tryBank} from '../server/origin.js';
import {take, LIMITS, clientIp} from '../server/limit.js';
import {cleanCode, CODE, cleanNick, nickOk} from '../server/room.js';
import {cleanPay, payBody, parseSa, MOST, nameKey, cleanUid, cleanMatch, addStyle} from '../server/pay.js';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

const req = (origin, url = 'https://bumpercade.gerdon262.workers.dev/lobbies') => ({url, headers: {get: k => k === 'Origin' ? origin : k === 'CF-Connecting-IP' ? '1.2.3.4' : null}});

test('browser calls need an allowed Origin; a missing Origin is refused', () => {
  assert.equal(originOk(req('https://gerdonabbink.github.io')), true);
  assert.equal(originOk(req('https://bumpercade.nl')), true);
  for (const o of ['http://bumpercade.nl', 'https://bumpercade.nl.evil.example', 'https://evilbumpercade.nl']) assert.equal(originOk(req(o)), false, o);
  assert.equal(originOk(req('https://bumpercade.gerdon262.workers.dev')), true);
  assert.equal(originOk(req('http://localhost:8787')), true);
  assert.equal(originOk(req('http://127.0.0.1:8787')), true);
  assert.equal(originOk(req('https://evil.example')), false);
  assert.equal(originOk(req(null)), false);
  assert.equal(originOk(req('')), false);
  const h = corsHeaders(req('https://gerdonabbink.github.io'));
  assert.equal(h['Access-Control-Allow-Origin'], 'https://gerdonabbink.github.io');
  assert.equal(corsHeaders(req(null))['Access-Control-Allow-Origin'], undefined);
  assert.equal(tryBank(req('http://localhost:8787')), true);
  assert.equal(tryBank(req('https://gerdonabbink.github.io')), false);
  assert.equal(tryBank(req('https://bumpercade.nl')), false);
  assert.equal(corsHeaders(req('https://bumpercade.nl'))['Access-Control-Allow-Origin'], 'https://bumpercade.nl');
});

test('token buckets refill and then refuse', () => {
  const m = new Map(), t0 = 1e6;
  for (let i = 0; i < LIMITS.lobby.cap; i++) assert.equal(take(m, '1.1.1.1', 'lobby', t0), true);
  assert.equal(take(m, '1.1.1.1', 'lobby', t0), false);
  assert.equal(take(m, '8.8.8.8', 'lobby', t0), true);
  assert.equal(take(m, '1.1.1.1', 'lobby', t0 + LIMITS.lobby.refill), true);
  assert.equal(take(m, '1.1.1.1', 'nope', t0), false);
  assert.equal(clientIp(req('https://gerdonabbink.github.io')), '1.2.3.4');
});

test('room codes are 6 characters', () => {
  assert.equal(CODE, 6);
  assert.equal(cleanCode('ab2c12'), 'AB2C12');
  assert.equal(cleanCode('AB2C'), '');
  assert.equal(nickOk('Go'), false); assert.equal(cleanNick('Go'), 'Player'); assert.equal(cleanNick('Bumper42'), 'Bumper42');
});

test('match pay is capped, and a service account JSON is read or refused', () => {
  assert.equal(MOST, 50000);
  assert.equal(cleanPay(12.9), 12); assert.equal(cleanPay(50000), 50000); assert.equal(cleanPay(50001), 0); assert.equal(cleanPay(0), 0); assert.equal(cleanPay(-3), 0);
  assert.deepEqual(payBody({n: 20, match: 'abcd', code: 'AB2C12'}), {n: 20, match: 'abcd', once: false, guest: false, mode: '', bet: 0});
  assert.deepEqual(payBody({n: 20, match: 'abcd', code: 'AB2C12', mode: 'gold', bet: 40}), {n: 20, match: 'abcd', once: false, guest: false, mode: 'gold', bet: 40});
  assert.equal(payBody({n: 20, match: 'x'}), null); assert.equal(payBody({n: 60000, match: 'abcd', once: true}), null); assert.equal(payBody({n: 60000, match: 'abcd', guest: true}), null);
  assert.deepEqual(payBody({n: 60000, match: 'abcd', once: true, guest: true}), {n: 60000, match: 'abcd', once: true, guest: true, mode: '', bet: 0});
  assert.equal(parseSa(''), null); assert.equal(parseSa('{'), null);
  assert.equal(parseSa({client_email: 'a@b', private_key: 'k', project_id: 'beamcade-valtrix'}).client_email, 'a@b');
  assert.equal(cleanUid('abc'), ''); assert.ok(cleanUid('abcdefghij'));
  assert.equal(cleanMatch('ab'), ''); assert.equal(cleanMatch('match_1'), 'match_1');
  assert.equal(nameKey('Tur bo'), nameKey('t.u_r-BO'));
});

test('the Worker deploy uses only the existing Durable Objects', () => {
  const toml = read('wrangler.toml'), src = read('server/worker.js');
  assert.match(toml, /class_name = "RoomDO"/); assert.match(toml, /class_name = "LobbyDO"/);
  assert.doesNotMatch(toml, /GateDO/); assert.doesNotMatch(toml, /tag = "v3"/);
  assert.doesNotMatch(toml, /previews\.durable_objects/);
  assert.match(toml, /tag = "v1"/); assert.match(toml, /tag = "v2"/);
  assert.match(src, /export class LobbyDO/); assert.match(src, /allow\(ip, kind\)/);
  assert.match(src, /error: 'no rooms'/); assert.match(src, /503/);
  assert.doesNotMatch(src, /GateDO/); assert.doesNotMatch(src, /env\.GATE/);
});

test('the Worker is API only; game files stay on GitHub Pages', () => {
  const toml = read('wrangler.toml'), src = read('server/worker.js'), readme = read('README.md');
  assert.doesNotMatch(toml, /\[assets\]/);
  assert.match(toml, /API only/);
  assert.match(toml, /https:\/\/gerdonabbink\.github\.io\/bumpercade\//);
  assert.match(src, /\/health/); assert.match(src, /\/lobbies/); assert.match(src, /\/pay/); assert.match(src, /\/daily/); assert.match(src, /\/nick/); assert.match(src, /\/room\//);
  assert.match(src, /Response\.redirect\(PLAY, 302\)/);
  assert.match(src, /https:\/\/gerdonabbink\.github\.io\/bumpercade\//);
  assert.match(src, /error: 'not found'/);
  assert.doesNotMatch(src, /ASSETS/); assert.doesNotMatch(src, /env\.ASSETS/);
  assert.match(readme, /\*\*Play:\*\* https:\/\/gerdonabbink\.github\.io\/bumpercade\//);
  assert.match(readme, /GitHub Pages is the only host for the game files/);
  assert.match(readme, /API Worker/);
  assert.match(readme, /Worker is API only/);
});

test('adding style looks again when somebody saved in between, and touches nothing but style', async () => {
  const real = globalThis.fetch, sent = []; let style = 1000, at = 'a', busy = true;
  globalThis.fetch = async (url, o = {}) => {
    if (o.method !== 'PATCH') return new Response(JSON.stringify({updateTime: at, fields: {style: {integerValue: String(style)}, own: {mapValue: {}}}}));
    if (busy) { busy = false; style = 400; at = 'b'; } // a buy, right between look and save
    const q = new URL(url).searchParams; if (q.get('currentDocument.updateTime') !== at) return new Response('{}', {status: 400});
    assert.equal(q.get('updateMask.fieldPaths'), 'style'); sent.push(JSON.parse(o.body)); return new Response('{}');
  };
  try { assert.equal(await addStyle('t', 'p', 'bumper', 'abcdefghij', 50), 450); assert.deepEqual(sent, [{fields: {style: {integerValue: '450'}}}]); } finally { globalThis.fetch = real; }
});
