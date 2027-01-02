// BumperCade online: connects players by room code. It never runs a match, the host's game does that.
// /room/CODE?role=host|guest&name=X&who=ID is a WebSocket. /ice gives the addresses for a direct link.
// /lobbies is the list of public rooms. /pay awards match style, and once style from before you signed in, when FIREBASE_SERVICE_ACCOUNT is set. How much: bank.js. /daily awards the daily challenge once a UTC day (POST), or only says if you had it today (GET). /nick looks up a nickname. /badges keeps the badges of an account. /activity counts how much is played (POST) and gives the sums for activity.html (GET).
// The game itself is on GitHub Pages. Other paths go there, or 404.
import {DurableObject} from 'cloudflare:workers';
import {cap, cleanCode, cleanId, cleanMap, cleanMode, cleanNick, cleanUid, freeId} from './room.js';
import {Lobby} from './lobby.js';
import {originOk, corsHeaders, tryBank} from './origin.js';
import {take, clientIp} from './limit.js';
import {MOST, PROJECT, parseSa, payBody, googleToken, verifyIdToken, addStyle, readName, nameKey} from './pay.js';
import {claim, undo} from './bank.js';
import {utcDay, reward, boostPay} from './daily.js';
import {cleanBadges, addBadges} from './badges.js';
import {cleanHit, add, seen, count, when, lastDays} from './activity.js';

const STUN = [{urls: 'stun:stun.cloudflare.com:3478'}, {urls: 'stun:stun.l.google.com:19302'}];
const PLAY = 'https://bumpercade.nl/';

const json = (request, body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', ...corsHeaders(request)}});

// The relay login is optional: without the two secrets players still get a direct link, or go through the room itself
async function ice(env) {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {method: 'POST', headers: {Authorization: 'Bearer ' + env.TURN_KEY_API_TOKEN, 'Content-Type': 'application/json'}, body: '{"ttl":7200}'});
    const d = r.ok && await r.json();
    return d && Array.isArray(d.iceServers) && d.iceServers.length ? d.iceServers : STUN;
  } catch (e) { return STUN; }
}

const lobbyOn = env => !!(env && env.LOBBY);
const roomsOn = env => !!(env && env.ROOMS);
const lobby = env => env.LOBBY.get(env.LOBBY.idFromName('all'));
const saOf = env => parseSa(env.FIREBASE_SERVICE_ACCOUNT);
const noRooms = request => json(request, {ok: false, error: 'no rooms'}, 503);

async function limited(env, request, kind) {
  if (!lobbyOn(env)) return false;
  try { return !await lobby(env).allow(clientIp(request), kind); } catch (e) { return false; }
}

async function adminToken(env) {
  const sa = saOf(env); if (!sa) return '';
  return googleToken(sa);
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return null; }
}

function bearer(request) {
  const h = request.headers.get('Authorization') || '';
  return h.startsWith('Bearer ') ? h.slice(7) : '';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), room = url.pathname.match(/^\/room\/([^/]+)$/);
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: corsHeaders(request)});
    if (url.pathname === '/health') return json(request, {ok: true, game: 'bumpercade', pay: !!saOf(env), nick: !!saOf(env)});
    const known = room || ['/ice', '/lobbies', '/pay', '/daily', '/nick', '/badges', '/activity'].includes(url.pathname);
    if (!known) {
      if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) return Response.redirect(PLAY, 302);
      return json(request, {ok: false, error: 'not found'}, 404);
    }
    if (!originOk(request)) return json(request, {ok: false, error: 'forbidden'}, 403);
    if (url.pathname === '/lobbies') {
      if (!lobbyOn(env)) return noRooms(request);
      if (await limited(env, request, 'lobby')) return json(request, {ok: false, error: 'slow down'}, 429);
      return json(request, {ok: true, lobbies: await lobby(env).list()});
    }
    if (url.pathname === '/nick') return nickLookup(request, env);
    if (url.pathname === '/pay') return award(request, env);
    if (url.pathname === '/daily') return dailyPay(request, env);
    if (url.pathname === '/badges') return badges(request, env);
    if (url.pathname === '/activity') return activity(request, env);
    if (!room) return json(request, {iceServers: await ice(env)});
    if (!roomsOn(env)) return noRooms(request);
    const code = cleanCode(room[1]);
    if (!code) return json(request, {ok: false, error: 'bad room code'}, 400);
    if (request.headers.get('Upgrade') !== 'websocket') return json(request, {ok: false, error: 'expected websocket'}, 426);
    const host = url.searchParams.get('role') === 'host';
    if (await limited(env, request, host ? 'room' : 'join')) return json(request, {ok: false, error: 'slow down'}, 429);
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  }
};

async function nickLookup(request, env) {
  if (request.method !== 'GET' && request.method !== 'POST') return json(request, {ok: false, error: 'method'}, 405);
  if (await limited(env, request, 'nick')) return json(request, {ok: false, error: 'slow down'}, 429);
  if (!saOf(env)) return json(request, {ok: false, error: 'off'}, 503);
  const url = new URL(request.url), body = request.method === 'POST' ? await readJson(request) : null;
  const key = nameKey(body && body.name || url.searchParams.get('name'));
  if (!key) return json(request, {ok: false, error: 'bad name'}, 400);
  const uid = await verifyIdToken(bearer(request), saOf(env).project_id || PROJECT);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  try {
    const token = await adminToken(env), col = tryBank(request) ? 'bumperTryNames' : 'bumperNames';
    const row = await readName(token, saOf(env).project_id || PROJECT, col, key);
    return row ? json(request, {ok: true, uid: row.uid, name: row.name}) : json(request, {ok: false, error: 'none'}, 404);
  } catch (e) { return json(request, {ok: false, error: 'lookup'}, 502); }
}

async function award(request, env) {
  if (request.method !== 'POST') return json(request, {ok: false, error: 'method'}, 405);
  if (await limited(env, request, 'pay')) return json(request, {ok: false, error: 'slow down'}, 429);
  if (!saOf(env)) return json(request, {ok: false, off: true, error: 'off'}, 503);
  if (!lobbyOn(env)) return noRooms(request);
  const body = payBody(await readJson(request)); if (!body) return json(request, {ok: false, error: 'bad pay'}, 400);
  const sa = saOf(env), uid = await verifyIdToken(bearer(request), sa.project_id || PROJECT);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  const tryB = tryBank(request), n = body.once ? body.n : Math.min(MOST, boostPay(body.n, body.mode) + body.bet), pay = {id: body.match, n, guest: body.guest, once: body.once};
  let got = null;
  try {
    got = await lobby(env).claim(uid, pay, tryB); if (got.why) return json(request, {ok: false, error: got.why}, 409);
    if (got.again || !got.give) return json(request, {ok: true, n: got.give});
    const style = await addStyle(await adminToken(env), sa.project_id || PROJECT, tryB ? 'bumperTry' : 'bumper', uid, got.give);
    return json(request, {ok: true, style, n: got.give});
  } catch (e) { if (got && got.give && !got.again) try { await lobby(env).unclaim(uid, pay, got.give, got.day, tryB); } catch (x) {} return json(request, {ok: false, error: 'pay'}, 502); }
}

// Signed-in daily reward. Date is the Worker's UTC day. Amount is today's pool pay, never what the client sent. Once per uid per day.
// GET only asks: {done, day}. It never pays.
async function dailyPay(request, env) {
  const ask = request.method === 'GET'; if (!ask && request.method !== 'POST') return json(request, {ok: false, error: 'method'}, 405);
  if (await limited(env, request, 'daily')) return json(request, {ok: false, error: 'slow down'}, 429);
  if (!saOf(env)) return json(request, {ok: false, off: true, error: 'off'}, 503);
  if (!lobbyOn(env)) return noRooms(request);
  const sa = saOf(env), uid = await verifyIdToken(bearer(request), sa.project_id || PROJECT);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  const day = utcDay(), tryB = tryBank(request);
  if (ask) try { return json(request, {ok: true, done: await lobby(env).dailyDone(uid, day, tryB), day}); } catch (e) { return json(request, {ok: false, error: 'daily'}, 502); }
  const n = reward(); if (!n) return json(request, {ok: false, error: 'bad pay'}, 400);
  try {
    const got = await lobby(env).daily(uid, day, tryB); if (!got) return json(request, {ok: false, error: 'already paid'}, 409);
    const token = await adminToken(env), col = tryB ? 'bumperTry' : 'bumper';
    const style = await addStyle(token, sa.project_id || PROJECT, col, uid, n);
    return json(request, {ok: true, style, n, day});
  } catch (e) { try { await lobby(env).undaily(uid, day, tryB); } catch (x) {} return json(request, {ok: false, error: 'pay'}, 502); }
}

// {add: [ids]}: new badges for this account, or none to only ask. Gives all it has. No style here
async function badges(request, env) {
  if (request.method !== 'POST') return json(request, {ok: false, error: 'method'}, 405);
  if (await limited(env, request, 'badges')) return json(request, {ok: false, error: 'slow down'}, 429);
  if (!saOf(env)) return json(request, {ok: false, off: true, error: 'off'}, 503);
  const body = await readJson(request), sa = saOf(env), project = sa.project_id || PROJECT, uid = await verifyIdToken(bearer(request), project);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  try { return json(request, {ok: true, badges: await addBadges(await adminToken(env), project, tryBank(request) ? 'bumperTryBadges' : 'bumperBadges', uid, cleanBadges(body && body.add))}); }
  catch (e) { return json(request, {ok: false, error: 'badges'}, 502); }
}

// POST: the page says that somebody is here, or starts or ends a match. GET: the sums. The limit is checked in the same call, because every player calls each minute.
// Only one account may see the sums: the first that signs in on activity.html and says {k: 'own'}. It is kept under 'owner'
async function activity(request, env) {
  const post = request.method === 'POST'; if (!post && request.method !== 'GET') return json(request, {ok: false, error: 'method'}, 405);
  if (!lobbyOn(env)) return noRooms(request);
  const body = post ? await readJson(request) : null, own = !!body && body.k === 'own', hit = post && !own ? cleanHit(body) : null; if (post && !own && !hit) return json(request, {ok: false, error: 'bad hit'}, 400);
  if (hit && tryBank(request)) return json(request, {ok: true}); // a test address never counts
  try {
    if (!hit) {
      if (await limited(env, request, 'activity')) return json(request, {ok: false, error: 'slow down'}, 429);
      const uid = await verifyIdToken(bearer(request)); if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
      const d = await lobby(env).activity(uid, own); return json(request, {ok: !d.error, ...d}, d.error ? 403 : 200);
    }
    const got = await lobby(env).hit(clientIp(request), hit);
    return got ? json(request, {ok: true, ...got}) : json(request, {ok: false, error: 'slow down'}, 429);
  } catch (e) { return json(request, {ok: false, error: 'activity'}, 502); }
}

// One room. Who is in it lives on the sockets themselves, so the room can sleep between messages.
// Peer 0 is the host. Text = JSON {to, ...}, passed on as {from, ...}. Binary = first byte is the peer, the rest is passed on.
export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  peers() { return this.ctx.getWebSockets().map(ws => ({ws, ...ws.deserializeAttachment()})).filter(p => p.id >= 0 && p.ws.readyState === 1); }

  async fetch(request) {
    const url = new URL(request.url), host = url.searchParams.get('role') === 'host', name = cleanNick(url.searchParams.get('name')), who = cleanId(url.searchParams.get('who')), uid = cleanUid(url.searchParams.get('uid'));
    const [client, ws] = Object.values(new WebSocketPair()), all = this.peers(), boss = all.find(p => p.id === 0);
    const tv = host ? url.searchParams.get('tv') === '1' : !!(boss && boss.tv), max = cap(boss ? boss.mode : url.searchParams.get('mode'), tv);
    const id = host ? 0 : freeId(all.map(p => p.id), max), no = host ? boss && 'taken' : !boss ? 'no-room' : who && (boss.out || []).includes(who) ? 'kicked' : id < 0 && 'full';
    this.ctx.acceptWebSocket(ws);
    if (no) { ws.serializeAttachment({id: -1}); ws.send(JSON.stringify({t: 'no', why: no})); ws.close(4001, no); return new Response(null, {status: 101, webSocket: client}); }
    ws.serializeAttachment({id, name, who, uid, try: tryBank(request), code: cleanCode(url.pathname.split('/')[2]), tv});
    ws.send(JSON.stringify(tv ? {t: 'hello', id, max, tv: true} : {t: 'hello', id, max}));
    if (!host) { boss.ws.send(JSON.stringify({t: 'join', from: id, name})); await this.tell(); }
    return new Response(null, {status: 101, webSocket: client});
  }

  // keeps the public list right. Private is the default: a room is only listed after its host said so
  async tell(host = this.peers().find(p => p.id === 0)) {
    if (!host || !host.pub) return;
    try { await lobby(this.env).set({code: host.code, map: host.map, mode: host.mode, players: this.peers().length}); } catch (e) {}
  }
  async hide(host) { try { await lobby(this.env).drop(host.code); } catch (e) {} }

  async webSocketMessage(ws, data) {
    const {id} = ws.deserializeAttachment() || {}; if (!(id >= 0)) return;
    const text = typeof data === 'string'; if ((text ? data.length : data.byteLength) > 32768) return;
    let to = 0, out;
    if (text) {
      let m; try { m = JSON.parse(data); } catch (e) { return; }
      if (!m || typeof m !== 'object' || ['hello', 'join', 'left', 'no'].includes(m.t)) return; // those come from the room only
      if (m.t === 'meta') { // the host says if the room is public, and calls again every 20 seconds
        if (id !== 0) return;
        const was = ws.deserializeAttachment(), mode = cleanMode(m.mode), now = {...was, pub: m.pub === true, map: cleanMap(m.map, mode), mode}; ws.serializeAttachment(now);
        if (now.pub) await this.tell(); else if (was.pub) await this.hide(was);
        return;
      }
      if (m.t === 'kick') { if (id === 0) await this.kick(ws, m.id); return; }
      if (id === 0) to = m.to;
      delete m.to; out = JSON.stringify({...m, from: id});
    } else {
      const b = new Uint8Array(data); if (!b.length) return;
      if (id === 0) to = b[0];
      b[0] = id; out = data;
    }
    if (to === id) return;
    const p = this.peers().find(q => q.id === to); if (p) try { p.ws.send(out); } catch (e) {}
  }

  // The host removes a player, who can not come back as long as this room is open. The list is kept on the host's socket
  async kick(boss, id) {
    const p = this.peers().find(q => q.id === id && id !== 0); if (!p) return;
    const was = boss.deserializeAttachment(); if (p.who) boss.serializeAttachment({...was, out: [...was.out || [], p.who].slice(-30)});
    try { p.ws.close(4002, 'kicked'); } catch (e) {}
    await this.gone(p.ws);
  }

  webSocketClose(ws) { return this.gone(ws); }
  webSocketError(ws) { return this.gone(ws); }
  async gone(ws) {
    const me = ws.deserializeAttachment() || {}, {id} = me; if (!(id >= 0)) return;
    ws.serializeAttachment({id: -1}); // count each goodbye once
    const rest = this.peers().filter(p => p.ws !== ws);
    if (id === 0) for (const p of rest) { p.ws.serializeAttachment({id: -1}); try { p.ws.close(4000, 'host-left'); } catch (e) {} }
    else { const boss = rest.find(p => p.id === 0); if (boss) try { boss.ws.send(JSON.stringify({t: 'left', from: id})); } catch (e) {} }
    try { ws.close(1000); } catch (e) {}
    if (id === 0) { if (me.pub) await this.hide(me); } else await this.tell();
  }
}

// One for everybody: which public rooms are there, rate limits per IP, how much each player got, and one daily per player per UTC day
export class LobbyDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.buckets = new Map();
    ctx.blockConcurrencyWhile(async () => { this.lobby = new Lobby(await ctx.storage.get('rooms') || []); });
  }
  async save() { await this.ctx.storage.put('rooms', [...this.lobby.rooms.values()]); }
  async set(room) { this.lobby.set(room); await this.save(); }
  async drop(code) { this.lobby.drop(code); await this.save(); }
  list() { return this.lobby.list().map(({at, ...r}) => r); }
  allow(ip, kind) { return take(this.buckets, String(ip || 'unknown'), kind); }
  // how much is played: see activity.js. One row a day, 's:' + day, and who is here now under 'now'
  async hit(ip, hit) {
    if (!this.allow(ip, 'hit')) return null;
    const {day, hour} = when(), k = 's:' + day, old = await this.ctx.storage.get([k, 'now']);
    const put = {now: seen(old.get('now'), hit)}; if (!['beat', 'back', 'bye'].includes(hit.k) || hit.k === 'beat' && hit.play || hit.day) put[k] = add(old.get(k), hit, hour);
    await this.ctx.storage.put(put); return {};
  }
  async activity(uid, own) {
    let owner = await this.ctx.storage.get('owner'); if (!owner && own) await this.ctx.storage.put('owner', owner = uid);
    if (owner !== uid) return {error: owner ? 'not yours' : 'free'};
    const days = lastDays(), rows = await this.ctx.storage.get(days.map(d => 's:' + d));
    return {now: count(await this.ctx.storage.get('now')), days: days.map(day => ({day, ...rows.get('s:' + day)}))};
  }
  // pay: see bank.js
  async claim(uid, pay, tryB) {
    uid = cleanUid(uid); if (!uid) return {why: 'auth'};
    const k = 'u:' + (tryB ? 't:' : '') + uid, day = utcDay(), out = claim(await this.ctx.storage.get(k), pay, day); if (!out.row) return out;
    await this.ctx.storage.put(k, out.row); return {give: out.give, day};
  }
  async unclaim(uid, pay, give, day, tryB) {
    uid = cleanUid(uid); if (!uid) return;
    const k = 'u:' + (tryB ? 't:' : '') + uid; await this.ctx.storage.put(k, undo(await this.ctx.storage.get(k), pay, give, day));
  }
  async daily(uid, day, tryB) {
    uid = cleanUid(uid); day = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''; if (!uid || !day) return false;
    const k = 'd:' + (tryB ? 't:' : '') + uid + ':' + day; if (await this.ctx.storage.get(k)) return false;
    await this.ctx.storage.put(k, 1); return true;
  }
  async dailyDone(uid, day, tryB) { return !!await this.ctx.storage.get('d:' + (tryB ? 't:' : '') + cleanUid(uid) + ':' + day); }
  async undaily(uid, day, tryB) {
    uid = cleanUid(uid); day = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''; if (!uid || !day) return;
    await this.ctx.storage.delete('d:' + (tryB ? 't:' : '') + uid + ':' + day);
  }
}
