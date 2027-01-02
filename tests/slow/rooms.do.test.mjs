// Durable Object room tests: RoomDO + LobbyDO through the Worker. Run with npm run test:rooms.
import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync, sign} from 'node:crypto';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Miniflare, Response} from 'miniflare';
import {LIMITS} from '../../server/limit.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const HOST = 'https://bumpercade.gerdon262.workers.dev';
const PAGES = 'https://gerdonabbink.github.io';

let mf;
const KEY = generateKeyPairSync('rsa', {modulusLength: 2048}), enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function idToken(sub) {
  const t = Math.floor(Date.now() / 1000), data = enc({alg: 'RS256', kid: 'k1'}) + '.' + enc({aud: 'beamcade-valtrix', iss: 'https://securetoken.google.com/beamcade-valtrix', sub, iat: t, exp: t + 600});
  return data + '.' + sign('sha256', Buffer.from(data), KEY.privateKey).toString('base64url');
}

before(async () => {
  mf = new Miniflare({
    scriptPath: join(root, 'server/worker.js'),
    modules: true,
    modulesRules: [{type: 'ESModule', include: ['**/*.js']}],
    compatibilityDate: '2025-12-01',
    durableObjects: {
      ROOMS: {className: 'RoomDO', useSQLite: true},
      LOBBY: {className: 'LobbyDO', useSQLite: true}
    },
    cf: false,
    outboundService: () => Response.json({keys: [{...KEY.publicKey.export({format: 'jwk'}), kid: 'k1', alg: 'RS256'}]}) // the keys of Google, but ours
  });
  await mf.ready;
});
after(async () => { await mf.dispose(); });

const hdr = (origin, ip) => ({
  ...(origin === undefined ? {} : {Origin: origin}),
  'CF-Connecting-IP': ip,
  Upgrade: 'websocket'
});

async function call(path, {origin = PAGES, ip = '9.9.9.9', method = 'GET'} = {}) {
  return mf.dispatchFetch(HOST + path, {method, headers: {Origin: origin, 'CF-Connecting-IP': ip}});
}

function inbox(ws) {
  const q = [], waiters = [];
  ws.addEventListener('message', ev => {
    let data = ev.data;
    if (typeof data === 'string') try { data = JSON.parse(data); } catch (e) {}
    const i = waiters.findIndex(w => w.pred(data));
    if (i >= 0) waiters.splice(i, 1)[0].ok(data); else q.push(data);
  });
  return {
    next(pred = () => true, ms = 4000) {
      const hit = q.findIndex(pred);
      if (hit >= 0) return Promise.resolve(q.splice(hit, 1)[0]);
      return new Promise((ok, bad) => {
        const t = setTimeout(() => bad(new Error('ws timeout')), ms);
        waiters.push({pred, ok: d => { clearTimeout(t); ok(d); }});
      });
    }
  };
}

function closed(ws, ms = 4000) {
  return new Promise((ok, bad) => {
    const t = setTimeout(() => bad(new Error('close timeout')), ms);
    ws.addEventListener('close', ev => { clearTimeout(t); ok(ev); });
  });
}

async function open(path, {origin = PAGES, ip = '8.8.8.8'} = {}) {
  const res = await mf.dispatchFetch(HOST + path, {headers: hdr(origin, ip)});
  if (res.status !== 101 || !res.webSocket) return {res, ws: null, box: null};
  const ws = res.webSocket; ws.accept();
  return {res, ws, box: inbox(ws)};
}

test('Origin check: missing or foreign Origin is refused; Pages and localhost pass', async () => {
  const miss = await mf.dispatchFetch(HOST + '/lobbies', {headers: {'CF-Connecting-IP': '1.0.0.1'}});
  assert.equal(miss.status, 403);
  assert.equal((await call('/lobbies', {origin: 'https://evil.example', ip: '1.0.0.2'})).status, 403);
  const ok = await call('/lobbies', {origin: PAGES, ip: '1.0.0.3'});
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).ok, true);
  assert.equal((await call('/health', {origin: 'https://evil.example'})).status, 200);
  const local = await mf.dispatchFetch(HOST + '/lobbies', {headers: {Origin: 'http://localhost:8787', 'CF-Connecting-IP': '1.0.0.4'}});
  assert.equal(local.status, 200);
});

test('room codes must be 6 letters or digits', async () => {
  for (const bad of ['AB2C', 'ABCDE', 'ABCDEFG', 'AB/C12', '****']) {
    const r = await mf.dispatchFetch(HOST + '/room/' + encodeURIComponent(bad) + '?role=host&name=Host', {headers: hdr(PAGES, '2.0.0.1')});
    assert.equal(r.status, 400, bad);
  }
  const noWs = await call('/room/AB2C12?role=host&name=Host', {ip: '2.0.0.2'});
  assert.equal(noWs.status, 426);
  const host = await open('/room/ab2c12?role=host&name=Host', {ip: '2.0.0.3'});
  assert.equal(host.res.status, 101);
  assert.deepEqual(await host.box.next(m => m.t === 'hello'), {t: 'hello', id: 0, max: 8});
  host.ws.close();
});

test('join and leave: guest hello, host sees join and left', async () => {
  const host = await open('/room/JOIN01?role=host&name=Hosty', {ip: '3.0.0.1'});
  assert.equal((await host.box.next(m => m.t === 'hello')).id, 0);
  const guest = await open('/room/JOIN01?role=guest&name=Guest', {ip: '3.0.0.2'});
  const hello = await guest.box.next(m => m.t === 'hello');
  assert.equal(hello.id, 1); assert.equal(hello.max, 8);
  assert.deepEqual(await host.box.next(m => m.t === 'join'), {t: 'join', from: 1, name: 'Guest'});
  const left = host.box.next(m => m.t === 'left');
  guest.ws.close();
  assert.deepEqual(await left, {t: 'left', from: 1});
  const gone = closed(host.ws);
  host.ws.close();
  await gone;
});

test('a guest can not open a room that has no host, and a second host is refused', async () => {
  const lonely = await open('/room/NOHOST?role=guest&name=Guest', {ip: '4.0.0.1'});
  assert.equal(lonely.res.status, 101);
  assert.deepEqual(await lonely.box.next(m => m.t === 'no'), {t: 'no', why: 'no-room'});
  const host = await open('/room/TAKEN1?role=host&name=Host', {ip: '4.0.0.2'});
  await host.box.next(m => m.t === 'hello');
  const two = await open('/room/TAKEN1?role=host&name=Other', {ip: '4.0.0.3'});
  assert.deepEqual(await two.box.next(m => m.t === 'no'), {t: 'no', why: 'taken'});
  host.ws.close();
});

test('a TV room is full at the TV plus 8 phones', async () => {
  const host = await open('/room/TVROOM?role=host&name=TVHost&tv=1', {ip: '5.1.0.1'});
  const hello = await host.box.next(m => m.t === 'hello');
  assert.equal(hello.id, 0); assert.equal(hello.max, 9); assert.equal(hello.tv, true);
  const guests = [];
  for (let i = 1; i <= 8; i++) {
    const g = await open('/room/TVROOM?role=guest&name=G' + i, {ip: '5.1.0.' + (i + 1)});
    const h = await g.box.next(m => m.t === 'hello');
    assert.equal(h.id, i); assert.equal(h.max, 9);
    guests.push(g);
    await host.box.next(m => m.t === 'join' && m.from === i);
  }
  const extra = await open('/room/TVROOM?role=guest&name=Late', {ip: '5.1.0.20'});
  assert.deepEqual(await extra.box.next(m => m.t === 'no'), {t: 'no', why: 'full'});
  host.ws.close();
  for (const g of guests) try { g.ws.close(); } catch (e) {}
});

test('a Paint room takes 10 people, and is full again when the mode changes back', async () => {
  const host = await open('/room/PAINT1?role=host&name=Host', {ip: '5.2.0.1'}); await host.box.next(m => m.t === 'hello');
  const guests = [], join = async i => { const g = await open('/room/PAINT1?role=guest&name=G' + i, {ip: '5.2.0.' + (i + 1)}); guests.push(g); return g.box.next(m => m.t === 'hello' || m.t === 'no'); };
  host.ws.send(JSON.stringify({t: 'meta', pub: false, map: 'Paint Yard', mode: 'paint'})); await new Promise(r => setTimeout(r, 50));
  for (let i = 1; i < 10; i++) { const h = await join(i); assert.equal(h.id, i); assert.equal(h.max, 10); }
  assert.deepEqual(await join(20), {t: 'no', why: 'full'});
  host.ws.send(JSON.stringify({t: 'meta', pub: false, map: 'Ice Rink', mode: 'last'})); guests[0].ws.close(); await host.box.next(m => m.t === 'left'); assert.deepEqual(await join(21), {t: 'no', why: 'full'});
  host.ws.close(); for (const g of guests) try { g.ws.close(); } catch (e) {}
});

test('a room is full at 8 people', async () => {
  const host = await open('/room/FULL88?role=host&name=Host', {ip: '5.0.0.1'});
  await host.box.next(m => m.t === 'hello');
  const guests = [];
  for (let i = 1; i < 8; i++) {
    const g = await open('/room/FULL88?role=guest&name=G' + i, {ip: '5.0.0.' + (i + 1)});
    const hello = await g.box.next(m => m.t === 'hello');
    assert.equal(hello.id, i);
    guests.push(g);
    await host.box.next(m => m.t === 'join' && m.from === i);
  }
  const extra = await open('/room/FULL88?role=guest&name=Late', {ip: '5.0.0.20'});
  assert.deepEqual(await extra.box.next(m => m.t === 'no'), {t: 'no', why: 'full'});
  host.ws.close();
  for (const g of guests) try { g.ws.close(); } catch (e) {}
});

test('LobbyDO lists a public room and drops it when the host leaves', async () => {
  const host = await open('/room/PUB123?role=host&name=Host', {ip: '6.0.0.1'});
  await host.box.next(m => m.t === 'hello');
  host.ws.send(JSON.stringify({t: 'meta', pub: true, map: 'Ice Rink', mode: 'last'}));
  let list = [];
  for (let i = 0; i < 20 && !list.some(r => r.code === 'PUB123'); i++) {
    await new Promise(r => setTimeout(r, 50));
    list = (await (await call('/lobbies', {ip: '6.0.0.2'})).json()).lobbies;
  }
  const row = list.find(r => r.code === 'PUB123');
  assert.ok(row); assert.equal(row.players, 1); assert.equal(row.map, 'Ice Rink');
  const guest = await open('/room/PUB123?role=guest&name=Guest', {ip: '6.0.0.3'});
  await guest.box.next(m => m.t === 'hello');
  await host.box.next(m => m.t === 'join');
  list = (await (await call('/lobbies', {ip: '6.0.0.4'})).json()).lobbies;
  assert.equal(list.find(r => r.code === 'PUB123').players, 2);
  host.ws.close();
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 50));
    list = (await (await call('/lobbies', {ip: '6.0.0.5'})).json()).lobbies;
    if (!list.some(r => r.code === 'PUB123')) break;
  }
  assert.equal(list.some(r => r.code === 'PUB123'), false);
});

test('LobbyDO keeps what each player got: a day limit, a guest limit, and no pay twice', async () => {
  const ns = await mf.getDurableObjectNamespace('LOBBY'), l = ns.get(ns.idFromName('pay-test')), uid = 'payuid0001', pay = (id, n, guest = false) => ({id, n, guest, once: true});
  assert.equal((await l.claim(uid, pay('aaaa', 50000), false)).give, 50000);
  const again = await l.claim(uid, pay('aaaa', 50000), false); assert.equal(again.again, true); assert.equal(again.give, 50000);
  for (const id of ['bbbb', 'cccc', 'dddd', 'eeee', 'ffff']) assert.equal((await l.claim(uid, pay(id, 50000), false)).give, 50000);
  assert.equal((await l.claim(uid, pay('gggg', 1), false)).why, 'day limit');
  assert.equal((await l.claim(uid, pay('gggg', 1), true)).give, 1, 'the test bank counts apart');
  assert.equal((await l.claim(uid, pay('hhhh', 9e6, true), false)).give, 250000); assert.equal((await l.claim(uid, pay('iiii', 9e6, true), false)).give, 0);
  const got = await l.claim('payuid0002', pay('aaaa', 700), false); await l.unclaim('payuid0002', pay('aaaa', 700), got.give, got.day, false);
  assert.equal((await l.claim('payuid0002', pay('aaaa', 700), false)).again, undefined);
});

test('daily needs POST or GET, Origin, and the service account; preview without Lobby is 503', async () => {
  const miss = await mf.dispatchFetch(HOST + '/daily', {method: 'POST', headers: {'CF-Connecting-IP': '8.0.0.1'}});
  assert.equal(miss.status, 403);
  const put = await mf.dispatchFetch(HOST + '/daily', {method: 'PUT', headers: {Origin: PAGES, 'CF-Connecting-IP': '8.0.0.2'}});
  assert.equal(put.status, 405);
  const get = await mf.dispatchFetch(HOST + '/daily', {headers: {Origin: PAGES, 'CF-Connecting-IP': '8.0.0.4'}});
  assert.equal(get.status, 503);
  const off = await mf.dispatchFetch(HOST + '/daily', {method: 'POST', headers: {Origin: PAGES, 'CF-Connecting-IP': '8.0.0.3', 'Content-Type': 'application/json'}, body: '{}'});
  assert.equal(off.status, 503);
  assert.equal((await off.json()).error, 'off');
});

test('LobbyDO knows if an account had the daily today, and asking does not use it up', async () => {
  const ns = await mf.getDurableObjectNamespace('LOBBY'), l = ns.get(ns.idFromName('daily-test')), uid = 'dayuid0001', day = '2027-01-01';
  assert.equal(await l.dailyDone(uid, day, false), false); assert.equal(await l.daily(uid, day, false), true);
  assert.equal(await l.dailyDone(uid, day, false), true); assert.equal(await l.daily(uid, day, false), false);
  assert.equal(await l.dailyDone(uid, '2027-01-02', false), false); assert.equal(await l.dailyDone(uid, day, true), false); assert.equal(await l.dailyDone('dayuid0002', day, false), false);
  await l.undaily(uid, day, false); assert.equal(await l.dailyDone(uid, day, false), false);
});

test('LobbyDO rate limits host, join, and lobby calls per IP', async () => {
  const ipHost = '7.0.0.1';
  for (let i = 0; i < LIMITS.room.cap; i++) {
    const code = 'H' + String(i).padStart(5, '0');
    const h = await open('/room/' + code + '?role=host&name=Host', {ip: ipHost});
    assert.equal(h.res.status, 101, code);
    h.ws.close();
  }
  const blocked = await mf.dispatchFetch(HOST + '/room/H99999?role=host&name=Host', {headers: hdr(PAGES, ipHost)});
  assert.equal(blocked.status, 429);

  const host = await open('/room/JOINLM?role=host&name=Host', {ip: '7.0.0.2'});
  await host.box.next(m => m.t === 'hello');
  const ipJoin = '7.0.0.3';
  for (let i = 0; i < LIMITS.join.cap; i++) {
    const g = await open('/room/JOINLM?role=guest&name=G', {ip: ipJoin});
    assert.equal(g.res.status, 101);
    const msg = await g.box.next();
    if (msg.t === 'hello') { await host.box.next(m => m.t === 'join'); g.ws.close(); await host.box.next(m => m.t === 'left'); }
  }
  const joinBlocked = await mf.dispatchFetch(HOST + '/room/JOINLM?role=guest&name=G', {headers: hdr(PAGES, ipJoin)});
  assert.equal(joinBlocked.status, 429);
  host.ws.close();

  const ipLobby = '7.0.0.4';
  for (let i = 0; i < LIMITS.lobby.cap; i++) assert.equal((await call('/lobbies', {ip: ipLobby})).status, 200);
  assert.equal((await call('/lobbies', {ip: ipLobby})).status, 429);
});

test('activity: calls are counted and come back as sums; a test address and rubbish are not', async () => {
  const post = (body, origin = PAGES) => mf.dispatchFetch(HOST + '/activity', {method: 'POST', headers: {Origin: origin, 'CF-Connecting-IP': '7.7.0.1'}, body: JSON.stringify(body)}), id = 'abcdefgh1234';
  assert.equal((await post({k: 'open', id, day: true, fresh: true})).status, 200); assert.equal((await post({k: 'start', id, mode: 'race', map: 'toys', how: 'bots'})).status, 200);
  assert.equal((await post({k: 'open', id}, 'http://localhost:8787')).status, 200); assert.equal((await post({k: 'rubbish', id})).status, 400);
  const as = (who, own) => mf.dispatchFetch(HOST + '/activity', {method: own ? 'POST' : 'GET', headers: {Origin: PAGES, 'CF-Connecting-IP': '7.7.0.2', ...who && {Authorization: 'Bearer ' + idToken(who)}}, body: own ? '{"k":"own"}' : undefined});
  assert.equal((await call('/activity', {ip: '7.7.0.3'})).status, 401); assert.equal((await as('', true)).status, 401); // only with an account
  assert.equal((await (await as('owneraccount')).json()).error, 'free'); assert.equal((await as('owneraccount', true)).status, 200);
  for (const own of [false, true]) { const no = await as('otheraccount', own); assert.equal(no.status, 403); assert.deepEqual(await no.json(), {ok: false, error: 'not yours'}); } // the first one keeps it
  const d = await (await as('owneraccount')).json(), t = d.days.at(-1);
  assert.equal(d.days.length, 30); assert.deepEqual([d.now.here, d.now.play, d.now.list[0].mode], [1, 1, 'race']); assert.deepEqual([t.open, t.players, t.fresh, t.start, t.modes], [1, 1, 1, 1, {race: 1}]);
});
