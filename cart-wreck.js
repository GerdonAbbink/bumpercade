// The wreck cam: remembers the last moments of play, so that the end of a match can show the last wreck again, slowly. No drawing.
// A film is a list of copies of the match, one for each step. Showing it plays nothing again, so it is the same for a host and a guest.
(function (root) {
  'use strict';
  const C = root.CartSim, BEFORE = 1.1, AFTER = 1.1, NEAR = 9, REST = {mx: 0, mz: 0, ram: false}; // seconds of play before and after the wreck; how far away the camera likes to be
  const steps = s => Math.round(s / C.DT);
  const AI = {tgt: -1, item: -1, leap: null, think: 0, side: 1};

  // how fast the film runs, t seconds after the wreck (below 0: before it). Slowest from the hit until the cart has burst
  const speed = t => t < -.3 ? .8 : t < .6 ? .3 : .8;

  // what the replay draws and what a roll still needs. Bot brains and style books stay out: they never show
  function snap(S) {
    return {
      t: S.t, over: S.over, winner: S.winner, zone: S.zone, mid: [...S.mid], dice: S.dice, map: S.map, mode: S.mode, ring: S.ring, end: S.end,
      tune: S.tune, skill: S.skill, human: S.human, rules: S.rules, bounty: S.bounty, rad: S.rad, lives: S.lives, wide: S.wide, guess: S.guess,
      hub: S.hub ? {...S.hub} : null, rare: S.rare, ev: S.ev.map(e => ({...e})), game: {...S.game}, fun: S.fun ? JSON.parse(JSON.stringify(S.fun)) : null,
      items: S.items.map(i => ({...i})), oil: S.oil.map(o => ({...o})), coins: (S.coins || []).map(q => ({...q})), flags: (S.flags || []).map(f => ({...f})), ball: S.ball && {...S.ball},
      blocks: [...S.blocks], walls: S.walls.map(w => w.slice()),
      carts: S.carts.map(c => { const o = {...c}; delete o.ai; delete o.paid; delete o.aired; if (o.hit) o.hit = {...o.hit}; return o; })
    };
  }
  function thaw(f) {
    const S = snap(f); S.guess = f.guess; S.carts = f.carts.map((c, i) => ({...c, ai: {...AI, side: i % 2 ? 1 : -1}, paid: {}, aired: {}, hit: c.hit ? {...c.hit} : c.hit}));
    return S;
  }

  // off: how far beside its place each cart was shown, see cart-net.js
  function still(S, off) {
    const f = snap(S);
    if (off) f.carts.forEach((c, i) => { const o = off[i]; c.x += o.x; c.y += o.y; c.z += o.z; c.bx += o.x; c.bz += o.z; c.head += o.h; });
    return f;
  }
  // the match stops at the last wreck. In the film the others roll on a bit, and nothing else happens
  function roll(f) {
    const n = thaw(f), I = {}; n.over = false; n.guess = true;
    for (const c of n.carts) { c.byT = c.out = 0; c.respT = 9; I[c.id] = REST; }
    C.step(n, I); n.ev = []; return snap(n);
  }
  function recorder() {
    let past = [], open = [], last = null, mine = null; // open: films that still need their end
    return {
      clear() { past = []; open = []; last = mine = null; },
      // after every step of play, before its events are shown
      add(S, off) {
        const f = still(S, off); open = open.filter(m => m.frames.push(f) <= m.at + steps(AFTER));
        past.push(f); if (past.length > steps(BEFORE) + 1) past.shift();
        for (const e of f.ev) if (e.k === 'kill') { last = {e, at: past.length - 1, frames: [...past]}; if (e.id === 0) mine = last; if (!open.some(m => m.frames === last.frames)) open.push(last); }
      },
      // the film to show, or null when nobody was wrecked. own: the last time that you were wrecked yourself
      take(own) {
        const m = own ? mine : last; if (!m) return null; const frames = [...m.frames];
        while (frames.length <= m.at + steps(AFTER)) frames.push(roll(frames[frames.length - 1]));
        return {e: m.e, at: m.at, frames};
      }
    };
  }
  // where the camera stands: beside the way the cart flew, inside the walls, with nothing in between. a: the way from the wreck to the camera
  function spot({e, at, frames}) {
    const S = frames[at], c = frames[Math.max(0, at - 1)].carts[e.id], by = e.by >= 0 && S.carts[e.by], fast = Math.hypot(c.vx, c.vz) > 2, way = fast || !by ? Math.atan2(c.vx, c.vz) : Math.atan2(e.x - by.x, e.z - by.z);
    let best = null, top = -1;
    for (let i = 0; i < 16; i++) {
      const a = way + Math.PI / 2 + i * Math.PI / 8, room = Math.min(NEAR, C.room(S, e.x, e.z, Math.sin(a), Math.cos(a), .6)), n = room + 4 * Math.abs(Math.sin(a - way));
      if (n > top + 1e-6) { top = n; best = {a, d: Math.max(3.5, room)}; }
    }
    return {...best, y: 3 + (NEAR - best.d) * .7}; // with little room it looks down from higher up
  }
  root.CartWreck = {BEFORE, AFTER, speed, recorder, spot, snap};
})(typeof window !== 'undefined' ? window : globalThis);
