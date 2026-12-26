// BumperCade online: connects players by room code. It never runs a match, the host's game does that.
// /room/CODE?role=host|guest&name=X is a WebSocket. /ice gives the addresses for a direct link. All else is the game page.
import {MAX_PEERS, cleanCode, cleanName, freeId} from './room.js';

const STUN = [{urls: 'stun:stun.cloudflare.com:3478'}, {urls: 'stun:stun.l.google.com:19302'}];
const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});

// Only our own page may use this, or a page on your own computer
function originOk(request) {
  const o = request.headers.get('Origin');
  if (!o) return true;
  try { const u = new URL(o); return u.host === new URL(request.url).host || u.hostname === 'localhost' || u.hostname === '127.0.0.1'; } catch (e) { return false; }
}

// The relay login is optional: without the two secrets players still get a direct link, or go through the room itself
async function ice(env) {
  if (!env.TURN_KEY_ID || !env.TURN_KEY_API_TOKEN) return STUN;
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(env.TURN_KEY_ID)}/credentials/generate-ice-servers`, {method: 'POST', headers: {Authorization: 'Bearer ' + env.TURN_KEY_API_TOKEN, 'Content-Type': 'application/json'}, body: '{"ttl":7200}'});
    const d = r.ok && await r.json();
    return d && Array.isArray(d.iceServers) && d.iceServers.length ? d.iceServers : STUN;
  } catch (e) { return STUN; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url), room = url.pathname.match(/^\/room\/([^/]+)$/);
    if (url.pathname === '/health') return json({ok: true, game: 'bumpercade'});
    if (!room && url.pathname !== '/ice') return json({ok: false, error: 'not found'}, 404);
    if (!originOk(request)) return json({ok: false, error: 'forbidden'}, 403);
    if (!room) return json({iceServers: await ice(env)});
    const code = cleanCode(room[1]);
    if (!code) return json({ok: false, error: 'bad room code'}, 400);
    if (request.headers.get('Upgrade') !== 'websocket') return json({ok: false, error: 'expected websocket'}, 426);
    return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
  }
};

// One room. Who is in it lives on the sockets themselves, so the room can sleep between messages.
// Peer 0 is the host. Text = JSON {to, ...}, passed on as {from, ...}. Binary = first byte is the peer, the rest is passed on.
export class RoomDO {
  constructor(ctx) {
    this.ctx = ctx;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  peers() { return this.ctx.getWebSockets().map(ws => ({ws, ...ws.deserializeAttachment()})).filter(p => p.id >= 0 && p.ws.readyState === 1); }

  async fetch(request) {
    const url = new URL(request.url), host = url.searchParams.get('role') === 'host', name = cleanName(url.searchParams.get('name'));
    const [client, ws] = Object.values(new WebSocketPair()), all = this.peers(), boss = all.find(p => p.id === 0);
    const id = host ? 0 : freeId(all.map(p => p.id)), no = host ? boss && 'taken' : !boss ? 'no-room' : id < 0 && 'full';
    this.ctx.acceptWebSocket(ws);
    if (no) { ws.serializeAttachment({id: -1}); ws.send(JSON.stringify({t: 'no', why: no})); ws.close(4001, no); return new Response(null, {status: 101, webSocket: client}); }
    ws.serializeAttachment({id, name});
    ws.send(JSON.stringify({t: 'hello', id, max: MAX_PEERS}));
    if (!host) boss.ws.send(JSON.stringify({t: 'join', from: id, name}));
    return new Response(null, {status: 101, webSocket: client});
  }

  webSocketMessage(ws, data) {
    const {id} = ws.deserializeAttachment() || {}; if (!(id >= 0)) return;
    const text = typeof data === 'string'; if ((text ? data.length : data.byteLength) > 32768) return;
    let to = 0, out;
    if (text) {
      let m; try { m = JSON.parse(data); } catch (e) { return; }
      if (!m || typeof m !== 'object' || ['hello', 'join', 'left', 'no'].includes(m.t)) return; // those come from the room only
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

  webSocketClose(ws) { this.gone(ws); }
  webSocketError(ws) { this.gone(ws); }
  gone(ws) {
    const {id} = ws.deserializeAttachment() || {}; if (!(id >= 0)) return;
    ws.serializeAttachment({id: -1}); // count each goodbye once
    const rest = this.peers().filter(p => p.ws !== ws);
    if (id === 0) for (const p of rest) { p.ws.serializeAttachment({id: -1}); try { p.ws.close(4000, 'host-left'); } catch (e) {} }
    else { const boss = rest.find(p => p.id === 0); if (boss) try { boss.ws.send(JSON.stringify({t: 'left', from: id})); } catch (e) {} }
    try { ws.close(1000); } catch (e) {}
  }
}
