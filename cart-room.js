// The internet part: one room, players linked straight to the host. Knows nothing about carts.
// Text messages always go through the room server: in order, never lost. Binary ones (where the carts are) go straight
// to the other player when that link is open, and through the room server when it is not.
(function (root) {
  'use strict';
  const FULL = 65536; // more than this still waiting to go out: skip a state message, a newer one follows

  // on: {open(id), join(id, name), left(id), data(id, message), close(why)}
  function room({base, code, host, name, who, uid, tv, on}) {
    const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/room/${code}?role=${host ? 'host' : 'guest'}&name=${encodeURIComponent(name)}&who=${who}${uid ? '&uid=' + encodeURIComponent(uid) : ''}${host && tv ? '&tv=1' : ''}`), links = new Map();
    let me = -1, done = false, ping = 0, iceList; ws.binaryType = 'arraybuffer';
    const servers = fetch(base + '/ice').then(r => r.json()).then(d => iceList = d.iceServers).catch(() => iceList = []);
    const text = (to, m) => { if (ws.readyState === 1) ws.send(JSON.stringify({...m, to})); };
    const end = why => { if (done) return; done = true; clearInterval(ping); for (const l of links.values()) if (l.pc) l.pc.close(); links.clear(); try { ws.close(); } catch (e) {} on.close(why); };

    async function link(id) { // host: called for every guest. guest: called on the first offer
      const l = {pc: null, dc: null, early: []}; links.set(id, l); await servers; if (done || links.get(id) !== l || !root.RTCPeerConnection) return l;
      const pc = l.pc = new RTCPeerConnection({iceServers: iceList});
      pc.onicecandidate = e => e.candidate && text(id, {t: 'ice', c: e.candidate});
      pc.onconnectionstatechange = () => { if (host && pc.connectionState === 'failed') pc.restartIce(); };
      const use = dc => { l.dc = dc; dc.binaryType = 'arraybuffer'; dc.onmessage = e => on.data(id, e.data); };
      if (host) { pc.onnegotiationneeded = async () => { try { await pc.setLocalDescription(); text(id, {t: 'sdp', d: pc.localDescription}); } catch (e) {} }; use(pc.createDataChannel('state', {ordered: false, maxRetransmits: 0})); }
      else pc.ondatachannel = e => use(e.channel);
      return l;
    }
    let turn = Promise.resolve(); // signals one by one, in the order they came
    async function signal(id, m) {
      const l = links.get(id) || (host ? null : await link(id)), pc = l && l.pc; if (!pc) return;
      if (m.t === 'sdp') { await pc.setRemoteDescription(m.d); for (const c of l.early.splice(0)) await pc.addIceCandidate(c); if (m.d.type === 'offer') { await pc.setLocalDescription(); text(id, {t: 'sdp', d: pc.localDescription}); } }
      else if (pc.remoteDescription) await pc.addIceCandidate(m.c); else l.early.push(m.c);
    }

    const drop = id => { const l = links.get(id); if (l && l.pc) l.pc.close(); links.delete(id); };
    ws.onopen = () => ping = setInterval(() => ws.readyState === 1 && ws.send('ping'), 20000);
    ws.onclose = e => end(['host-left', 'kicked'].includes(e.reason) ? e.reason : me < 0 ? 'unreachable' : 'lost');
    ws.onmessage = e => {
      if (typeof e.data !== 'string') return on.data(new Uint8Array(e.data)[0], e.data);
      if (e.data === 'pong') return;
      const m = JSON.parse(e.data), id = m.from;
      if (m.t === 'hello') { me = m.id; on.open(me); }
      else if (m.t === 'no') end(m.why);
      else if (m.t === 'join') { drop(id); link(id); on.join(id, m.name); }
      else if (m.t === 'left') { drop(id); on.left(id); }
      else if (m.t === 'sdp' || m.t === 'ice') turn = turn.then(() => signal(id, m)).catch(() => {});
      else on.data(id, m);
    };
    return {
      code,
      direct: id => { const l = links.get(id); return !!l && !!l.dc && l.dc.readyState === 'open' && l.pc.connectionState === 'connected'; },
      send(id, m) {
        if (!(m instanceof ArrayBuffer)) return text(id, m);
        if (this.direct(id)) { const dc = links.get(id).dc; if (dc.bufferedAmount < FULL) dc.send(m); return; }
        if (ws.readyState === 1 && ws.bufferedAmount < FULL) { new Uint8Array(m)[0] = id; ws.send(m); }
      },
      tell(m) { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, // for the room server itself
      leave() { on.close = () => {}; end('bye'); }
    };
  }
  root.CartRoom = {room};
})(window);
