// BumperCade online: connects players by room code. It never runs a match, the host's game does that.
// /room/CODE?role=host|guest&name=X&who=ID is a WebSocket. /ice gives the addresses for a direct link.
// /lobbies is the list of public rooms. All else is the game page.
import {DurableObject} from 'cloudflare:workers';
import {MAX_PEERS, cleanCode, cleanId, cleanMap, cleanMode, cleanName, freeId} from './room.js';
import {Lobby} from './lobby.js';

const STUN = [{urls: 'stun:stun.cloudflare.com:3478'}, {urls: 'stun:stun.l.google.com:19302'}];
const PAGES = 'https://gerdonabbink.github.io';

// GitHub Pages is the game. This Worker is the room server, so those pages may call it
function originOk(request) {
  const o = request.headers.get('Origin');
  if (!o) return true;
  try {
    const u = new URL(o);
    return u.origin === PAGES || u.host === new URL(request.url).host || u.hostname === 'localhost' || u.hostname === '127.0.0.1';
  } catch (e) { return false; }
}
function corsHeaders(request) {
  const o = request.headers.get('Origin') || '', h = {
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  };
  if (o && originOk(request)) h['Access-Control-Allow-Origin'] = o;
  else if (!o) h['Access-Control-Allow-Origin'] = PAGES;
  return h;
}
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

const lobby = env => env.LOBBY.get(env.LOBBY.idFromName('all'));

export default {
  async fetch(request, env) {
    const url = new URL(request.url), room = url.pathname.match(/^\/room\/([^/]+)$/);
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: corsHeaders(request)});
    if (url.pathname === '/health') return json(request, {ok: true, game: 'bumpercade'});
    if (!room && url.pathname !== '/ice' && url.pathname !== '/lobbies') return json(request, {ok: false, error: 'not found'}, 404);
    if (!originOk(request)) return json(request, {ok: false, error: 'forbidden'}, 403);
    if (url.pathname === '/lobbies') return json(request, {ok: true, lobbies: await lobby(env).list()});
    if (!room) return json(request, {iceServers: await ice(env)});
    const code = cleanCode(room[1]);
    if (!code) return json(request, {ok: false, error: 'bad room code'}, 400);
    if (request.headers.get('Upgrade') !== 'websocket') return json(request, {ok: false, error: 'expected websocket'}, 426);
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  }
};

// One room. Who is in it lives on the sockets themselves, so the room can sleep between messages.
// Peer 0 is the host. Text = JSON {to, ...}, passed on as {from, ...}. Binary = first byte is the peer, the rest is passed on.
export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  peers() { return this.ctx.getWebSockets().map(ws => ({ws, ...ws.deserializeAttachment()})).filter(p => p.id >= 0 && p.ws.readyState === 1); }

  async fetch(request) {
    const url = new URL(request.url), host = url.searchParams.get('role') === 'host', name = cleanName(url.searchParams.get('name')), who = cleanId(url.searchParams.get('who'));
    const [client, ws] = Object.values(new WebSocketPair()), all = this.peers(), boss = all.find(p => p.id === 0);
    const id = host ? 0 : freeId(all.map(p => p.id)), no = host ? boss && 'taken' : !boss ? 'no-room' : who && (boss.out || []).includes(who) ? 'kicked' : id < 0 && 'full';
    this.ctx.acceptWebSocket(ws);
    if (no) { ws.serializeAttachment({id: -1}); ws.send(JSON.stringify({t: 'no', why: no})); ws.close(4001, no); return new Response(null, {status: 101, webSocket: client}); }
    ws.serializeAttachment({id, name, who, code: cleanCode(url.pathname.split('/')[2])});
    ws.send(JSON.stringify({t: 'hello', id, max: MAX_PEERS}));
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

// One for everybody: which public rooms are there
export class LobbyDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.lobby = new Lobby(await ctx.storage.get('rooms') || []); });
  }
  async save() { await this.ctx.storage.put('rooms', [...this.lobby.rooms.values()]); }
  async set(room) { this.lobby.set(room); await this.save(); }
  async drop(code) { this.lobby.drop(code); await this.save(); }
  list() { return this.lobby.list().map(({at, ...r}) => r); }
}
