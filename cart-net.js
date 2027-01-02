// Online play without the internet part: what the host sends, and how a guest hides the lag.
// The host's game runs the true match. A guest gets the truth a moment late, so it plays that truth forward with its own
// steering that the host did not see yet. So a guest sees all carts where they will be when its steering gets there.
// Wrecks, points and new lives are only ever decided by the host.
(function (root) {
  'use strict';
  const C = root.CartSim, REST = {mx: 0, mz: 0, ram: false};
  const VERSION = 29; // goes up when the messages change; a host and a guest need the same one. 14: TV rooms (TV is not a cart, manager phone, 9 connections). 16: four bigger maps. 18: Bumper Ball (17 is for the race with slipstream). 19: you pick your team at the start. 20: wider race tracks, the slipstream, the boxing glove and turbo. 21: the gold spot with glove, shockwave and golden ram, no wrecking ball. 22: no train, clean jumps or snowball in a race. 23: Paint, with 10 carts. 24: lock gates on Canal Works. 25: the Roller and the Paint bomb. 27: the turbo drives by itself. 28: no tickets on Fairground. 29: Canal Works has two islands, bridges that open and a ship
  const F = ['x', 'z', 'vx', 'vz', 'head']; // sent as they are
  // sent in two bytes, as whole steps of 1/n, so that 8 carts fit in one packet of the internet: a lost packet is then a lost message, never two
  const W = Object.entries({1000: ['spinT', 'spinDir', 'immT', 'ramT', 'ramCd', 'prot', 'out', 'byT', 'respT', 'turn', 'boostT', 'chargeT', 'heavyT', 'oilT', 'gloveT', 'shockT', 'hold', 'jumpT', 'beatT'], 30000: ['mx', 'mz'], 500: ['y', 'vy']}).flatMap(([n, l]) => l.map(k => [k, +n]));
  const B = ['lives', 'kills', 'deaths', 'bumps', 'crashes', 'place', 'chain', 'best', 'goldN'], HEAD = 24, SIZE = F.length * 4 + W.length * 2 + B.length + 7;
  const SNAP = 1, INPUT = 2, KEEP = 8, AHEAD = 36; // steering that is sent again in case a message got lost; most steps to play forward
  const swap = (i, me) => i === me ? 0 : i === 0 ? me : i; // on every screen your own cart is number 0
  const num = (v, a) => Number.isFinite(v) ? C.clamp(v, -a, a) : 0;

  const MIDS = S => C.MODES[S.mode].open ? null : root.CartMaps.MAPS[S.map].mids; // where the ring can close, if a map has more than one place
  const FINE = 500, OILB = 5, HUBB = 3, more = S => S.items.length + 1 + S.oil.length * OILB + 2 + HUBB + extra(S, S.carts.length) + purse(S) + poles(S) + orb(S) + tin(S); // after the carts: which power-ups are there and of what kind, the oil, which blocks are broken, the hub count and drop, and what the mode needs. FINE: steps per unit, so that 40 still fits in two bytes
  const extra = (S, n) => C.MODES[S.mode].game ? 20 + n * (S.mode === 'race' ? 12 : S.mode === 'paint' ? 10 : 9) : 0; // the crown, the bomb, the hunters or the coins: S.game, then points, side and time of infection of each cart, in a race its slipstream and turbo, and in Paint its Roller
  const COIN = 3, GRID = root.CartModes.GOLD.step, purse = S => S.mode === 'gold' ? 1 + S.coins.length * COIN : 0; // last, how many coins lie there, and where: 12 bits for x and 12 for z

  const FLAG = 7, poles = S => S.mode === 'flag' ? 2 * FLAG : 0; // the two flags: who has it, is it away from its base, where, and how long it still lies there
  const orb = S => S.mode === 'ball' ? 8 : 0; // the big ball: where it is, and how it rolls
  // the painted floor: each message has one piece of it, two bits for a square, and the number of the message says which. So the whole floor comes by about once a second, also for who comes in late, and a lost message does no harm
  const TIN = 40, tin = S => S.mode === 'paint' ? TIN : 0, piece = (S, tick) => (tick >> 1) % Math.ceil(S.paint.length / TIN / 4) * TIN * 4;
  const funB = S => root.CartFun ? root.CartFun.bytes(S) : 0;

  // Byte 0 of every message is left free: the room server writes there who it is for.
  function packState(S, tick) {
    const v = new DataView(new ArrayBuffer(HEAD + S.carts.length * SIZE + more(S) + funB(S)));
    v.setUint8(1, SNAP); v.setUint8(2, S.carts.length); v.setUint8(3, S.over ? 1 : 0); v.setUint32(4, tick); v.setFloat64(12, S.t); v.setInt8(20, S.winner); v.setInt8(21, S.bounty); v.setUint8(22, Math.max(0, (MIDS(S) || []).indexOf(S.mid)));
    S.carts.forEach((c, i) => {
      let o = HEAD + i * SIZE;
      for (const k of F) { v.setFloat32(o, c[k]); o += 4; }
      for (const [k, n] of W) { v.setInt16(o, C.clamp(Math.round(c[k] * n), -32767, 32767)); o += 2; }
      for (const k of B) v.setUint8(o++, c[k]);
      v.setUint32(o, c.style); v.setInt8(o + 4, c.by); v.setInt8(o + 5, c.outBy); v.setUint8(o + 6, (c.alive ? 1 : 0) | (c.slide ? 2 : 0) | (c.shield ? 4 : 0) | (c.air ? 8 : 0) | (c.ramQ ? 16 : 0) | (c.fly ? 32 : 0) | (c.team ? 64 : 0) | (c.ramUp > 1 ? 128 : 0));
    });
    const kinds = Object.keys(root.CartPower.KINDS); let o = HEAD + S.carts.length * SIZE; for (const it of S.items) v.setUint8(o++, (S.t >= it.at ? 1 : 0) | Math.max(0, kinds.indexOf(it.k)) << 1);
    v.setUint8(o++, S.oil.length); for (const q of S.oil) { v.setInt16(o, q.x * FINE); v.setInt16(o + 2, q.z * FINE); v.setUint8(o + 4, Math.ceil(Math.max(0, q.end - S.t) * 20)); o += OILB; }
    v.setUint16(o, S.blocks.reduce((n, b, i) => b ? n | 1 << i : n, 0)); o += 2;
    const drop = S.items.find(it => it.hub);
    v.setUint8(o++, S.hub ? S.hub.n : 0); v.setUint8(o++, drop && S.t >= drop.at ? 1 : 0); v.setUint8(o++, drop ? Math.max(0, kinds.indexOf(drop.k)) : 255);
    if (extra(S, 0)) {
      const G = S.game; for (const k of ['own', 'from', 'first']) v.setInt8(o++, G[k]); v.setUint8(o++, G.n); for (const k of ['x', 'z', 'at', 't']) { v.setFloat32(o, G[k]); o += 4; }
      for (const c of S.carts) { v.setFloat32(o, c.pts); v.setFloat32(o + 4, c.sickAt); v.setUint8(o + 8, c.team || 0); o += 9; if (S.mode === 'race') { v.setUint8(o, Math.round(c.draftT * 100)); v.setUint8(o + 1, Math.round(c.slingT * 100)); v.setUint8(o + 2, Math.ceil(c.turboT * 50)); o += 3; } if (S.mode === 'paint') v.setUint8(o++, Math.ceil(c.rollT * 25)); }
    }
    if (S.mode === 'gold') { v.setUint8(o++, S.coins.length); for (const q of S.coins) { const a = Math.round(q.x / GRID) + 2048, b = Math.round(q.z / GRID) + 2048; v.setUint8(o, a >> 4); v.setUint8(o + 1, (a & 15) << 4 | b >> 8); v.setUint8(o + 2, b & 255); o += COIN; } }
    if (S.mode === 'flag') for (const f of S.flags) { v.setInt8(o, f.own); v.setUint8(o + 1, f.out ? 1 : 0); v.setInt16(o + 2, f.x * FINE); v.setInt16(o + 4, f.z * FINE); v.setUint8(o + 6, C.clamp(Math.ceil((f.home - S.t) * 10), 0, 255)); o += FLAG; }
    if (S.mode === 'ball') for (const k of ['x', 'z', 'vx', 'vz']) { v.setInt16(o, Math.round(S.ball[k] * FINE)); o += 2; }
    if (S.mode === 'paint') { const at = piece(S, tick); for (let i = 0; i < TIN * 4; i++) if (S.paint[at + i]) v.setUint8(o + (i >> 2), v.getUint8(o + (i >> 2)) | S.paint[at + i] << (i & 3) * 2); o += TIN; }
    if (root.CartFun) root.CartFun.pack(v, o, S);
    return v.buffer;
  }
  // is the message as long as it says? n: number of carts
  const fits = (v, n, S) => { const o = HEAD + n * SIZE + S.items.length; if (v.byteLength <= o) return false; const e = o + 3 + v.getUint8(o) * OILB + HUBB + extra(S, n) + poles(S) + orb(S) + tin(S); if (!(v.byteLength >= e && (S.mode !== 'gold' || v.byteLength > e && v.byteLength >= e + 1 + v.getUint8(e) * COIN))) return false; if (!root.CartFun) return true; let p = e; if (S.mode === 'gold') p += 1 + v.getUint8(e) * COIN; return v.byteLength >= p + 1; };
  // writes the truth into a fresh state, seen from cart `me`
  function readState(v, S, me) {
    const id = i => i < 0 ? i : swap(i, me);
    S.over = !!v.getUint8(3); S.t = v.getFloat64(12); S.winner = id(v.getInt8(20)); S.bounty = id(v.getInt8(21)); if (MIDS(S)) S.mid = MIDS(S)[v.getUint8(22)] || S.mid;
    for (let i = 0; i < S.carts.length; i++) {
      const c = S.carts[swap(i, me)]; let o = HEAD + i * SIZE;
      for (const k of F) { c[k] = v.getFloat32(o); o += 4; }
      for (const [k, n] of W) { c[k] = v.getInt16(o) / n; o += 2; }
      for (const k of B) c[k] = v.getUint8(o++);
      c.style = v.getUint32(o); c.by = id(v.getInt8(o + 4)); c.outBy = id(v.getInt8(o + 5)); const b = v.getUint8(o + 6); c.alive = !!(b & 1); c.slide = !!(b & 2); c.shield = b & 4 ? 1 : 0; c.air = !!(b & 8); c.ramQ = !!(b & 16); c.fly = !!(b & 32); if (c.team !== undefined) c.team = b & 64 ? 1 : 0; c.ramUp = b & 128 ? 1.2 : 1;
    }
    const kinds = Object.keys(root.CartPower.KINDS); let o = HEAD + S.carts.length * SIZE; S.items = S.items.map(it => { const b = v.getUint8(o++); return {...it, k: kinds[b >> 1] || it.k, at: b & 1 ? 0 : 1e9}; });
    const n = v.getUint8(o++); S.oil = []; for (let i = 0; i < n; i++, o += OILB) S.oil.push({x: v.getInt16(o) / FINE, z: v.getInt16(o + 2) / FINE, end: S.t + v.getUint8(o + 4) / 20});
    const b = v.getUint16(o); if (S.blocks.length) C.setBlocks(S, S.blocks.map((_, i) => b >> i & 1 ? 1e9 : 0)); o += 2;
    const nHub = v.getUint8(o++), dropOn = v.getUint8(o++), dropK = v.getUint8(o++), drop = S.items.find(it => it.hub);
    if (S.hub) S.hub.n = nHub; if (drop) { drop.at = dropOn ? 0 : 1e9; if (kinds[dropK]) drop.k = kinds[dropK]; }
    if (extra(S, 0)) {
      const G = S.game = {}; for (const k of ['own', 'from', 'first']) G[k] = id(v.getInt8(o++)); G.n = v.getUint8(o++); for (const k of ['x', 'z', 'at', 't']) { G[k] = v.getFloat32(o); o += 4; }
      for (let i = 0; i < S.carts.length; i++) { const c = S.carts[swap(i, me)]; c.pts = v.getFloat32(o); c.sickAt = v.getFloat32(o + 4); if (c.team !== undefined) c.team = v.getUint8(o + 8); o += 9; if (S.mode === 'race') { c.draftT = v.getUint8(o) / 100; c.slingT = v.getUint8(o + 1) / 100; c.turboT = v.getUint8(o + 2) / 50; o += 3; } if (S.mode === 'paint') c.rollT = v.getUint8(o++) / 25; }
    }
    if (S.mode === 'gold') { const n = v.getUint8(o++); S.coins = []; for (let i = 0; i < n; i++, o += COIN) { const m = v.getUint8(o + 1); S.coins.push({x: ((v.getUint8(o) << 4 | m >> 4) - 2048) * GRID, z: (((m & 15) << 8 | v.getUint8(o + 2)) - 2048) * GRID, at: 0}); } }
    if (S.mode === 'flag') S.flags = [0, 1].map(() => { const f = {own: id(v.getInt8(o)), out: !!v.getUint8(o + 1), x: v.getInt16(o + 2) / FINE, z: v.getInt16(o + 4) / FINE, at: 0, home: S.t + v.getUint8(o + 6) / 10}; o += FLAG; return f; });
    if (S.mode === 'ball') { S.ball = {}; for (const k of ['x', 'z', 'vx', 'vz']) { S.ball[k] = v.getInt16(o) / FINE; o += 2; } }
    if (S.mode === 'paint') { const at = piece(S, v.getUint32(4)), e = Math.min(TIN * 4, S.paint.length - at); for (let i = 0; i < e; i++) if (!S.dry || S.dry[at + i] <= S.t) S.paint[at + i] = v.getUint8(o + (i >> 2)) >> (i & 3) * 2 & 3; o += TIN; } // not where this screen already painted something newer
    if (root.CartFun) root.CartFun.read(v, o, S, id);
  }

  class Host {
    // send(peer, message): text messages always arrive and in order, state messages may get lost
    constructor(opts, send) {
      this.tv = !!opts.tv; this.S = C.create({...opts, human: this.tv ? -1 : opts.human}); this.opts = opts; this.send = send; this.tick = 0; this.seats = new Map(); this.off = this.S.carts.map(() => ({x: 0, y: 0, z: 0, h: 0})); this.stalled = false;
    }
    // a guest gets the cart of a bot; returns its number, or -1 when no bot with a life is left
    // You go on with what the cart has: its lives, and in the modes with a clock its wrecks. So nobody comes in as the leader,
    // in Teams you go to the one with fewer people, and in Infected you come in as a hunter
    // a TV host is not a cart: every seat, also cart 0, can go to a phone
    seat(peer) {
      const S = this.S, used = new Set([...(this.tv ? [] : [0]), ...[...this.seats.values()].map(s => s.cart)]), teams = C.MODES[S.mode].teams, side = t => teams ? [...used].filter(i => S.carts[i].team === t).length : 0;
      const low = c => S.end && !teams ? S.mode === 'infect' ? S.t > 0 ? -c.team : 0 : c.pts * 100 + c.kills : 0, held = c => root.CartModes.holds(S, c) ? 1 : 0;
      const free = S.carts.filter(c => !used.has(c.id) && c.lives > 0).sort((a, b) => b.lives - a.lives || held(a) - held(b) || side(a.team) - side(b.team) || low(a) - low(b) || a.id - b.id);
      if (this.S.over || !free.length) return -1;
      root.CartStyle.match(free[0]); root.CartRules.bounty(this.S); // what the bot earned is not yours, and neither is its bounty
      this.seats.set(peer, {cart: free[0].id, q: [], ack: 0, last: REST, quiet: 0, long: 0}); return free[0].id;
    }
    // the match as it is now, as plain numbers: a guest needs it before the first step, to see who hunts and where the carts are
    now() { return [...new Uint8Array(packState(this.S, this.tick))]; }
    // a player picks a team before the start, see C.pick. chose: the peers that already chose, 0 is the host
    pick(peer, team, chose = []) {
      const cart = p => p === 0 && !this.tv ? 0 : this.seats.has(p) ? this.seats.get(p).cart : -1, id = cart(peer); if (id < 0) return false;
      return C.pick(this.S, id, team, chose.filter(p => p !== peer).map(cart), [...(this.tv ? [] : [0]), ...[...this.seats.values()].map(s => s.cart)]);
    }
    unseat(peer) { this.seats.delete(peer); } // a bot drives on
    input(peer, buf) {
      const s = this.seats.get(peer), v = new DataView(buf); if (!s || v.byteLength < 8 || v.getUint8(1) !== INPUT) return;
      const n = v.getUint8(2), first = v.getUint32(4); if (n > KEEP || v.byteLength < 8 + n * 9) return;
      for (let i = 0; i < n; i++) {
        const seq = first + i, o = 8 + i * 9; if (seq <= s.ack || s.q.some(q => q.seq === seq)) continue;
        s.q.push({seq, mx: num(v.getFloat32(o), 1), mz: num(v.getFloat32(o + 4), 1), ram: !!v.getUint8(o + 8)});
      }
      s.q.sort((a, b) => a.seq - b.seq); if (s.q.length > 60) s.q.splice(0, s.q.length - 60);
    }
    pull() { return this.S; }
    step(own) {
      const S = this.S, I = own ? {0: own} : {};
      for (const s of this.seats.values()) {
        let q = s.q.shift();
        s.long = s.q.length > 3 ? s.long + 1 : 0; // too much waiting is extra lag, so take two at once now and then
        if (q && s.long > 20) { const r = s.q.shift(); r.ram = r.ram || q.ram; q = r; s.long = 0; }
        if (q) { s.ack = q.seq; s.last = {mx: q.mx, mz: q.mz, ram: false}; s.quiet = 0; I[s.cart] = q; }
        else if (++s.quiet < 60) I[s.cart] = s.last; // a guest that is silent for a second gets a bot at the wheel
      }
      this.tick++; const old = S.ev.length; C.step(S, I); const ev = S.ev.slice(old).filter(e => ['ram', 'spin', 'float', 'airbump', 'clash', 'block', 'take', 'rare', 'break', 'kill', 'bounty', 'over', 'crown', 'drop', 'bomb', 'pass', 'boom', 'sick', 'coin', 'spill', 'flagUp', 'flagDrop', 'flagHome', 'flagIn', 'goal', 'save', 'kickoff', 'extra', 'splat', 'gate', 'finish', 'glove', 'wave', 'beat', 'hub', 'pop', 'puck', 'wash', 'combo', 'gull', 'fish'].includes(e.k));
      if (ev.length) { const m = {t: 'ev', at: this.tick, ev}; for (const p of this.seats.keys()) this.send(p, m); }
      if (this.tick % 2 === 0 || S.over && ev.length) { const buf = packState(S, this.tick); for (const [p, s] of this.seats) { const b = buf.slice(0); new DataView(b).setUint32(8, s.ack); this.send(p, b); } }
    }
    fade() {}
  }

  class Guest {
    constructor(opts, me, send) {
      this.S = C.create({...opts, seed: 1}); this.S.guess = true; this.me = me; this.send = send; this.seq = 0; this.wait = []; this.news = null; this.tick = -1; this.evs = []; this.quiet = 0; this.stalled = false;
      this.off = this.S.carts.map(() => ({x: 0, y: 0, z: 0, h: 0})); this.swapSpawns();
      this.log = null; // {err, hits, real} when the lag test measures
    }
    swapSpawns() { const c = this.S.carts, a = c[0], b = c[this.me]; if (a !== b) for (const k of ['x', 'z', 'head', ...(a.team === undefined ? [] : ['team'])]) [a[k], b[k]] = [b[k], a[k]]; }
    state(buf) {
      const v = new DataView(buf); if (v.byteLength < HEAD || v.getUint8(1) !== SNAP) return;
      const n = v.getUint8(2), tick = v.getUint32(4); if (n !== this.S.carts.length || !fits(v, n, this.S) || tick <= (this.news ? this.news.getUint32(4) : this.tick)) return;
      this.news = v;
    }
    // the match as it is when you come in, see Host.now
    first(l) {
      if (!Array.isArray(l) || l.length > 4096) return;
      this.state(Uint8Array.from(l).buffer); this.pull(); this.S.ev = []; for (const f of this.off) f.x = f.y = f.z = f.h = 0;
    }
    // somebody picked a team before the start: the host sends the whole match again
    regroup(l) { if (this.tick > 0 || this.news && this.news.getUint32(4) > 0) return false; this.tick = -1; this.news = null; this.first(l); return true; }
    events(m) {
      const id = i => Number.isInteger(i) && i >= 0 && i < this.S.carts.length ? swap(i, this.me) : -1;
      for (const e of m.ev) { const o = {...e}; for (const k of ['id', 'by', 'a', 'b']) if (k in o) o[k] = id(o[k]); if ('id' in o && o.id < 0) continue; this.evs.push({at: m.at, e: o}); }
    }
    // One step in which only movement is real. A cart can not be wrecked or come back here: the host says that.
    guess(S, own) {
      const I = {};
      for (const c of S.carts) { c.byT = 0; c.out = Math.min(c.out, C.OUT - 2 * C.DT); if (!c.alive) c.respT = 9; I[c.id] = c.id === 0 ? own : {mx: c.mx, mz: c.mz, ram: false}; }
      C.step(S, I);
    }
    // the newest truth, played forward; the jump that this gives goes into `off` and fades out
    pull() {
      if (!this.news) { this.stalled = ++this.quiet > 60; return this.S; }
      const v = this.news, was = this.S, S = C.copy(was); this.news = null; this.quiet = 0; this.stalled = false;
      this.tick = v.getUint32(4); const ack = v.getUint32(8); readState(v, S, this.me);
      this.wait = this.wait.filter(w => w.seq > ack);
      const back = S.carts.filter(c => c.alive && !was.carts[c.id].alive), dead = new Set(S.carts.filter(c => !c.alive).map(c => c.id));
      for (const w of S.over ? [] : this.wait.slice(-AHEAD)) this.guess(S, w);
      S.ev = [];
      S.carts.forEach((c, i) => {
        const o = was.carts[i], f = this.off[i];
        if (back.includes(c) || dead.has(i)) { f.x = f.y = f.z = f.h = 0; return; }
        const ex = o.x - c.x, ez = o.z - c.z; if (this.log) this.log.err.push(Math.hypot(ex, ez));
        f.x += ex; f.y += o.y - c.y; f.z += ez; f.h = C.wrap(f.h + o.head - c.head); if (Math.hypot(f.x, f.z) > 7) f.x = f.y = f.z = f.h = 0;
      });
      for (const c of back) S.ev.push({k: 'spawn', id: c.id});
      const now = this.evs.filter(e => e.at <= this.tick), told = v.getFloat64(12); this.evs = this.evs.filter(e => e.at > this.tick);
      for (const {e} of now) { if (e.k === 'splat' && S.mode === 'paint') root.CartModes.dab(S, e.x, e.z, e.r, e.team, null, e.y || 0, told); if (e.k === 'ram' && e.id === 0) continue; if (this.log && e.k === 'spin' && e.by === 0) this.log.real.push(this.seq); S.ev.push(e); }
      return this.S = S;
    }
    step(own) {
      const S = this.S; if (S.over || this.stalled) return;
      const w = {...(own || REST), seq: ++this.seq}; this.wait.push(w); if (this.wait.length > 120) this.wait.shift();
      if (this.seq % 2 === 0 || w.ram) this.sendInput();
      const old = S.ev.length; this.guess(S, w); const mine = S.ev.splice(old);
      for (const e of mine) {
        if (this.log && e.k === 'spin' && e.by === 0) this.log.hits.push(this.seq);
        if (e.k === 'spin' || e.k === 'clash' || e.k === 'block') S.ev.push({k: 'bump', x: e.x, z: e.z, v: 14}); // you feel the hit at once, the host says who won it
        else if (e.k === 'ram' ? e.id === 0 : e.k === 'zap' ? S.carts[e.id].spinT <= 0 : e.k !== 'break' && e.k !== 'kill' && e.k !== 'over' && e.k !== 'spawn') S.ev.push(e);
      }
    }
    sendInput() {
      const l = this.wait.slice(-KEEP), v = new DataView(new ArrayBuffer(8 + l.length * 9)); if (!l.length) return;
      v.setUint8(1, INPUT); v.setUint8(2, l.length); v.setUint32(4, l[0].seq);
      l.forEach((w, i) => { const o = 8 + i * 9; v.setFloat32(o, w.mx); v.setFloat32(o + 4, w.mz); v.setUint8(o + 8, w.ram ? 1 : 0); });
      this.send(v.buffer);
    }
    fade(dt) { const k = Math.exp(-dt * 9); for (const f of this.off) { f.x *= k; f.y *= k; f.z *= k; f.h *= k; } }
  }

  // Fake lag, alone: a host full of bots in the same page, with slow and lossy pipes in between. ms = there and back
  class Practice extends Guest {
    constructor(opts, ms, {jitter = .15, loss = .01, rnd = Math.random, me = 1} = {}) {
      super(opts, me, b => this.post(this.up, b));
      Object.assign(this, {ms, jitter, loss, rnd, up: [], down: [], time: 0});
      this.host = new Host(opts, (p, m) => this.post(this.down, m)); this.host.seats.set(1, {cart: me, q: [], ack: 0, last: REST, quiet: 0, long: 0}); this.first(this.host.now());
    }
    post(pipe, m) {
      const text = !(m instanceof ArrayBuffer); if (!text && this.rnd() < this.loss) return;
      let at = this.time + this.ms / 2 * (1 + this.rnd() * this.jitter); if (text) at = this.textAt = Math.max(at, this.textAt || 0);
      pipe.push({at, m});
    }
    take(pipe, f) { for (let i = 0; i < pipe.length;) if (pipe[i].at <= this.time) f(pipe.splice(i, 1)[0].m); else i++; }
    pull() { this.take(this.down, m => m instanceof ArrayBuffer ? this.state(m) : this.events(m)); return super.pull(); }
    step(own) { super.step(own); this.time += C.DT * 1000; this.take(this.up, b => this.host.input(1, b)); this.host.step(); this.host.S.ev.length = 0; }
  }

  root.CartNet = {VERSION, Host, Guest, Practice, packState, readState, swap, REST};
})(typeof window !== 'undefined' ? window : globalThis);
