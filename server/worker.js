// BumperCade online: connects players by room code. It never runs a match, the host's game does that.
// /room/CODE?role=host|guest&name=X&who=ID is a WebSocket. /ice gives the addresses for a direct link.
// /lobbies is the list of public rooms. /pay awards match style when FIREBASE_SERVICE_ACCOUNT is set. /daily awards the daily challenge once a UTC day. /nick looks up a nickname.
// The game itself is on GitHub Pages. Other paths go there, or 404.
import {DurableObject} from 'cloudflare:workers';
import {MAX_PEERS, MAX_TV, cleanCode, cleanId, cleanMap, cleanMode, cleanNick, cleanUid, freeId} from './room.js';
import {Lobby} from './lobby.js';
import {originOk, corsHeaders, tryBank} from './origin.js';
import {take, clientIp} from './limit.js';
import {PROJECT, GAP, parseSa, payBody, googleToken, verifyIdToken, addStyle, readName, nameKey, cleanMatch, cleanPay} from './pay.js';
import {utcDay, reward, boostPay} from './daily.js';

const STUN = [{urls: 'stun:stun.cloudflare.com:3478'}, {urls: 'stun:stun.l.google.com:19302'}];
const PLAY = 'https://gerdonabbink.github.io/bumpercade/';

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
    const known = room || ['/ice', '/lobbies', '/pay', '/daily', '/nick'].includes(url.pathname);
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
  if (!lobbyOn(env) || !roomsOn(env)) return noRooms(request);
  const body = payBody(await readJson(request)); if (!body) return json(request, {ok: false, error: 'bad pay'}, 400);
  const sa = saOf(env), uid = await verifyIdToken(bearer(request), sa.project_id || PROJECT);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  const code = cleanCode(body.code);
  if (!body.bots) {
    if (!code) return json(request, {ok: false, error: 'bad room code'}, 400);
    let inRoom = false; try { inRoom = await env.ROOMS.get(env.ROOMS.idFromName(code)).hasUid(uid); } catch (e) {}
    if (!inRoom) return json(request, {ok: false, error: 'not in room'}, 403);
  }
  try {
    const n = Math.min(50000, boostPay(body.n, body.mode) + (body.bet || 0)); if (!n) return json(request, {ok: false, error: 'bad pay'}, 400);
    const got = await lobby(env).claim(uid, body.match, body.bots, n); if (!got) return json(request, {ok: false, error: 'already paid'}, 409);
    const token = await adminToken(env), col = tryBank(request) ? 'bumperTry' : 'bumper';
    const style = await addStyle(token, sa.project_id || PROJECT, col, uid, n);
    return json(request, {ok: true, style, n});
  } catch (e) { try { await lobby(env).unclaim(uid, body.match); } catch (x) {} return json(request, {ok: false, error: 'pay'}, 502); }
}

// Signed-in daily reward. Date is the Worker's UTC day. Amount is today's pool pay, never what the client sent. Once per uid per day.
async function dailyPay(request, env) {
  if (request.method !== 'POST') return json(request, {ok: false, error: 'method'}, 405);
  if (await limited(env, request, 'daily')) return json(request, {ok: false, error: 'slow down'}, 429);
  if (!saOf(env)) return json(request, {ok: false, off: true, error: 'off'}, 503);
  if (!lobbyOn(env)) return noRooms(request);
  const sa = saOf(env), uid = await verifyIdToken(bearer(request), sa.project_id || PROJECT);
  if (!uid) return json(request, {ok: false, error: 'auth'}, 401);
  const day = utcDay(), n = reward(); if (!n) return json(request, {ok: false, error: 'bad pay'}, 400);
  const tryB = tryBank(request);
  try {
    const got = await lobby(env).daily(uid, day, tryB); if (!got) return json(request, {ok: false, error: 'already paid'}, 409);
    const token = await adminToken(env), col = tryB ? 'bumperTry' : 'bumper';
    const style = await addStyle(token, sa.project_id || PROJECT, col, uid, n);
    return json(request, {ok: true, style, n, day});
  } catch (e) { try { await lobby(env).undaily(uid, day, tryB); } catch (x) {} return json(request, {ok: false, error: 'pay'}, 502); }
}

// One room. Who is in it lives on the sockets themselves, so the room can sleep between messages.
// Peer 0 is the host. Text = JSON {to, ...}, passed on as {from, ...}. Binary = first byte is the peer, the rest is passed on.
export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  peers() { return this.ctx.getWebSockets().map(ws => ({ws, ...ws.deserializeAttachment()})).filter(p => p.id >= 0 && p.ws.readyState === 1); }
  hasUid(uid) { uid = cleanUid(uid); return !!uid && this.peers().some(p => p.uid === uid); }

  async fetch(request) {
    const url = new URL(request.url), host = url.searchParams.get('role') === 'host', name = cleanNick(url.searchParams.get('name')), who = cleanId(url.searchParams.get('who')), uid = cleanUid(url.searchParams.get('uid'));
    const [client, ws] = Object.values(new WebSocketPair()), all = this.peers(), boss = all.find(p => p.id === 0);
    const tv = host ? url.searchParams.get('tv') === '1' : !!(boss && boss.tv), cap = tv ? MAX_TV : MAX_PEERS;
    const id = host ? 0 : freeId(all.map(p => p.id), cap), no = host ? boss && 'taken' : !boss ? 'no-room' : who && (boss.out || []).includes(who) ? 'kicked' : id < 0 && 'full';
    this.ctx.acceptWebSocket(ws);
    if (no) { ws.serializeAttachment({id: -1}); ws.send(JSON.stringify({t: 'no', why: no})); ws.close(4001, no); return new Response(null, {status: 101, webSocket: client}); }
    ws.serializeAttachment({id, name, who, uid, try: tryBank(request), code: cleanCode(url.pathname.split('/')[2]), tv});
    ws.send(JSON.stringify(tv ? {t: 'hello', id, max: cap, tv: true} : {t: 'hello', id, max: cap}));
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
      if (m.t === 'pay') { if (id === 0) await this.hostPay(m); return; } // host reports match pay; the Worker writes the bank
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

  // Host says how much each peer earned. Caps at MOST, only for players still in this room, once per match id
  async hostPay(m) {
    const sa = parseSa(this.env.FIREBASE_SERVICE_ACCOUNT); if (!sa) return;
    const match = cleanMatch(m.match); if (!match) return;
    const rows = Array.isArray(m.rows) ? m.rows.slice(0, MAX_TV) : [];
    let token = '';
    try { token = await googleToken(sa); } catch (e) { return; }
    if (!token) return;
    const host = this.peers().find(p => p.id === 0), col = host && host.try ? 'bumperTry' : 'bumper';
    for (const row of rows) {
      const peer = this.peers().find(p => p.id === (row && row.id | 0)), n = cleanPay(row && row.n), uid = peer && cleanUid(peer.uid);
      if (!uid || !n) continue;
      try {
        const give = await lobby(this.env).claim(uid, match, false, n); if (!give) continue;
        await addStyle(token, sa.project_id || PROJECT, col, uid, give);
      } catch (e) { try { await lobby(this.env).unclaim(uid, match); } catch (x) {} }
    }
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

// One for everybody: which public rooms are there, rate limits per IP, one award per player per match, and one daily per player per UTC day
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
  async claim(uid, match, bots, n) {
    uid = cleanUid(uid); match = cleanMatch(match); n = Math.floor(+n) || 0; if (!uid || !match || n < 1) return 0;
    const seen = 'm:' + uid + ':' + match, had = await this.ctx.storage.get(seen) || 0; if (had >= 50000) return 0;
    const last = await this.ctx.storage.get('t:' + uid) || 0, wait = bots ? GAP * 2 : GAP;
    if (!had && Date.now() - last < wait) return 0;
    const give = Math.min(n, 50000 - had);
    await this.ctx.storage.put(seen, had + give); await this.ctx.storage.put('t:' + uid, Date.now());
    return give;
  }
  async unclaim(uid, match) {
    uid = cleanUid(uid); match = cleanMatch(match); if (!uid || !match) return;
    await this.ctx.storage.delete('m:' + uid + ':' + match);
  }
  async daily(uid, day, tryB) {
    uid = cleanUid(uid); day = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''; if (!uid || !day) return false;
    const k = 'd:' + (tryB ? 't:' : '') + uid + ':' + day; if (await this.ctx.storage.get(k)) return false;
    await this.ctx.storage.put(k, 1); return true;
  }
  async undaily(uid, day, tryB) {
    uid = cleanUid(uid); day = /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''; if (!uid || !day) return;
    await this.ctx.storage.delete('d:' + (tryB ? 't:' : '') + uid + ':' + day);
  }
}
