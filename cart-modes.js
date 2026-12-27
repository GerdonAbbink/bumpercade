// The modes, and the rules that only some of them have: the crown, the bomb, the hunters, and the coins. No drawing.
// S.game holds all of it as plain numbers, and S.coins what lies on the floor, so a copy or an online message can carry it. Loaded before cart-sim.js, which calls this.
(function (root) {
  'use strict';
  // carts: how many drive. end: seconds a match takes, with endless lives; without it you have lives. ring: when it starts to close, shut: when it stops at 14 wide (else at the end of the match).
  // few: lives with more than 6 carts, because each life takes a whole bomb. rare: when a rare power-up comes. goal: what you read before the start. game: has rules in this file. teams: blue against pink, and you can pick your side. pts: what c.pts counts, if you see it on the board
  const LONG = {ring: 150, end: 180, rare: [30, 95]};
  const MODES = {
    last: {name: 'Last standing', carts: 5, ring: 30, rare: [15, 45], goal: 'Ram them into the red'},
    ffa: {name: 'Free-for-all', carts: 5, ...LONG, goal: 'Most wrecks wins'},
    team: {name: 'Teams', carts: 6, ...LONG, teams: true, goal: 'Most wrecks wins'},
    crown: {name: 'Crown', carts: 5, ...LONG, game: true, pts: 'Crown', goal: 'Hold the crown for 45 seconds'},
    bomb: {name: 'Tag Bomb', carts: 5, ring: 60, shut: 120, few: 2, rare: [30, 95], game: true, goal: 'Got the bomb? Ram someone to pass it'},
    infect: {name: 'Infected', carts: 6, ring: 40, end: 60, rare: [20, 45], game: true, goal: 'Wrecked is infected. Last clean cart wins'},
    gold: {name: 'Gold Rush', carts: 5, ring: 90, end: 120, rare: [20, 70], game: true, pts: 'Coins', goal: 'Most coins wins. Ram them for more'}
  };
  const TEAMS = ['Blue', 'Pink']; // the names of team 0 and 1, the same on every screen
  const CROWN = {win: 45, reach: 2.3, wait: .6, safe: 1}; // wait: seconds in which nobody can take a crown that just fell. safe: seconds in which nobody can ram you right after you took it
  const BOMB = {first: 3, next: 3, fuse: 16, least: 8, quicker: 1, pass: 3, fast: 1.12, blast: 8, push: 13}; // each new bomb is a bit quicker. pass: you always get at least this long
  const HUNT = {fast: 1.1, clean: 1.08}; // how fast the first hunter is as long as it is alone, and how fast a clean cart is once there are more hunters
  // start: coins you begin with. floor: coins that lie there at the start, and new ones only come while there are fewer. every: seconds between new coins, with 5 carts. most: never more on the floor
  // ram, wreck: which part of your coins you drop, and the least and the most. wait: seconds before a dropped coin can be taken. step: coins lie on a fine grid, so that an online message can say exactly where
  const GOLD = {start: 5, floor: 12, every: 1, most: 40, ram: [.2, 2, 8], wreck: [.5, 3, 15], wait: .5, reach: 2, step: .02};
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clean = S => S.carts.filter(c => c.team === 0);

  // own: who has the crown or the bomb. from: who passed the bomb. x, z: where the crown lies. at: when it can be taken, or when the next bomb comes. t: seconds left on the bomb. n: bombs so far. first: the first hunter
  function match(S) {
    S.game = {own: -1, from: -1, first: -1, x: 0, z: 0, at: 0, t: 0, n: 0}; S.coins = []; for (const c of S.carts) { c.pts = 0; c.sickAt = -1; }
    if (S.mode === 'crown') home(S);
    if (S.mode === 'bomb') S.game.at = BOMB.first;
    if (S.mode === 'gold') { for (const c of S.carts) c.pts = GOLD.start; for (let i = 0; i < GOLD.floor; i++) mint(S); S.game.at = GOLD.every; }
    if (S.mode === 'infect') { const i = S.game.first = Math.min(S.carts.length - 1, root.CartSim.rand(S) * S.carts.length | 0); S.carts.forEach(c => c.team = c.id === i ? 1 : 0); S.carts[i].sickAt = 0; } // 0 is clean, 1 hunts. Two of the same kind only push each other
  }
  // the crown starts where the wrecking ball lies: near the middle, and every cart can get there
  function home(S) { const it = root.CartMaps.MAPS[S.map].items.find(i => i[0] === 'ball'); Object.assign(S.game, {own: -1, x: it[1], z: it[2]}); }
  const rethink = S => { for (const c of S.carts) c.ai.think = 0; };
  const inWall = (S, x, z) => root.CartHeight.deep(S.map, x, z) || (S.walls || root.CartMaps.MAPS[S.map].boxes).some(b => Math.abs(x - b[0]) < b[2] / 2 && Math.abs(z - b[1]) < b[3] / 2);

  /* ---------- the coins ---------- */
  // S.coins: {x, z, at}, at is when it can be taken. Never changed inside, only replaced, so a copy keeps its own
  const lies = (S, x, z) => Math.hypot(x - S.mid[0], z - S.mid[1]) < S.zone - 2 && root.CartSim.free(S, x, z);
  function toss(S, x, z) { const g = v => Math.round(v / GOLD.step) * GOLD.step; S.coins = [...S.coins, {x: g(x), z: g(z), at: S.t + GOLD.wait}]; }
  // a new coin, somewhere free and not next to a cart
  function mint(S) {
    const w = Math.min(S.zone, root.CartMaps.MAPS[S.map].span), r = () => (root.CartSim.rand(S) * 2 - 1) * w;
    for (let i = 0; i < 30; i++) { const x = S.mid[0] + r(), z = S.mid[1] + r(); if (Math.max(Math.abs(x), Math.abs(z)) > 40 || !lies(S, x, z) || S.carts.some(c => c.alive && far(c, {x, z}) < 4)) continue; toss(S, x, z); return true; }
    return false;
  }
  // v drops a part of its coins around it. Where they can not lie, they roll towards the middle; a coin without any place stays with v
  function spill(S, v, [part, least, most]) {
    const n = Math.min(v.pts, Math.max(least, Math.min(most, Math.ceil(v.pts * part))), GOLD.most - S.coins.length); let out = 0;
    for (let k = 0; k < n; k++) for (let i = 0; i < 30; i++) {
      const a = root.CartSim.rand(S) * Math.PI * 2, d = 2 + root.CartSim.rand(S) * 3.5, p = Math.max(0, i - 5) / 24, x = v.x + (S.mid[0] - v.x) * p + Math.sin(a) * d, z = v.z + (S.mid[1] - v.z) * p + Math.cos(a) * d;
      if (lies(S, x, z)) { toss(S, x, z); out++; break; }
    }
    v.pts -= out; if (out) { rich(S); S.ev.push({k: 'spill', id: v.id, n: out, x: v.x, z: v.z}); }
  }
  // game.own: who has the most coins, or -1 when nobody has more than all others
  function rich(S) { const top = Math.max(...S.carts.map(c => c.pts)), l = S.carts.filter(c => c.pts === top); S.game.own = l.length === 1 ? l[0].id : -1; }
  function dig(S) {
    const G = S.game;
    if (S.t >= G.at) { // now and then: a new coin, and coins that nobody can get any more go somewhere else
      G.at = S.t + GOLD.every * 5 / S.carts.length; const ok = S.coins.filter(q => Math.hypot(q.x - S.mid[0], q.z - S.mid[1]) < S.zone - 1 && !inWall(S, q.x, q.z)), lost = S.coins.length - ok.length;
      if (lost) S.coins = ok; for (let i = 0; i < lost; i++) mint(S); if (S.coins.length < GOLD.floor) mint(S);
    }
    const got = new Map(); for (const q of S.coins) {
      if (S.t < q.at) continue; let c = null, d = GOLD.reach;
      for (const o of S.carts) { const e = far(o, q); if (e < d && o.alive && o.spinT <= 0 && Math.abs(o.y - root.CartHeight.rest(S.map, q.x, q.z)) < root.CartHeight.TALL) { d = e; c = o; } }
      if (c) got.set(q, c);
    }
    if (!got.size) return; S.coins = S.coins.filter(q => !got.has(q));
    for (const c of new Set(got.values())) { const n = [...got.values()].filter(o => o === c).length; c.pts += n; S.ev.push({k: 'coin', id: c.id, n}); } rich(S);
  }

  // once per step, after the carts moved
  function step(S, dt) {
    const G = S.game, C = root.CartSim; if (S.guess || S.over) return;
    if (S.mode === 'crown') {
      if (G.own >= 0) { const c = S.carts[G.own]; c.pts += dt; if (c.pts >= CROWN.win) C.timeUp(S); return; }
      if (far(G, {x: S.mid[0], z: S.mid[1]}) > S.zone - 2 || inWall(S, G.x, G.z)) home(S); // never where nobody can get it
      if (S.t < G.at) return;
      const c = S.carts.filter(c => c.alive && c.spinT <= 0 && far(c, G) < CROWN.reach && Math.abs(c.y - root.CartHeight.rest(S.map, G.x, G.z)) < root.CartHeight.TALL).sort((a, b) => far(a, G) - far(b, G))[0]; if (!c) return;
      G.own = c.id; c.prot = CROWN.safe; rethink(S); S.ev.push({k: 'crown', id: c.id});
    }
    if (S.mode === 'gold') dig(S);
    if (S.mode === 'bomb') {
      if (G.own >= 0) { if ((G.t -= dt) <= 0) C.kill(S, S.carts[G.own], G.from, 'bomb'); return; }
      if (S.t < G.at) return;
      const l = S.carts.filter(c => c.alive); if (!l.length) return;
      const c = l[Math.min(l.length - 1, C.rand(S) * l.length | 0)]; Object.assign(G, {own: c.id, from: -1, t: Math.max(BOMB.least, BOMB.fuse - G.n * BOMB.quicker), n: G.n + 1});
      c.prot = 0; rethink(S); S.ev.push({k: 'bomb', id: c.id});
    }
  }
  // w rammed v into a spin
  function rammed(S, w, v) {
    const G = S.game; if (S.guess) return;
    if (S.mode === 'gold') spill(S, v, GOLD.ram);
    if (S.mode === 'crown' && G.own === v.id) drop(S, v);
    if (S.mode === 'bomb' && G.own === w.id) { Object.assign(G, {own: v.id, from: w.id, t: Math.max(G.t, BOMB.pass)}); v.ramCd = 0; rethink(S); S.ev.push({k: 'pass', id: v.id, by: w.id}); } // the new one can hit back as soon as it stops spinning
  }
  function drop(S, v) { Object.assign(S.game, {own: -1, x: v.x, z: v.z, at: S.t + CROWN.wait}); rethink(S); S.ev.push({k: 'drop', id: v.id}); }
  // does this wreck take a life? With the bomb around, only the cart that has it can lose one
  const costs = (S, v) => !S.end && (S.mode !== 'bomb' || S.game.own === v.id);
  // v was wrecked
  function lost(S, v) {
    const G = S.game;
    if (S.mode === 'gold') spill(S, v, GOLD.wreck);
    if (S.mode === 'crown' && G.own === v.id) drop(S, v);
    if (S.mode === 'bomb' && G.own === v.id) { // however it was wrecked, the bomb goes off and throws the others back
      Object.assign(G, {own: -1, from: -1, t: 0, at: S.t + BOMB.next}); S.ev.push({k: 'boom', id: v.id, x: v.x, z: v.z});
      for (const o of S.carts) { const d = far(o, v) || .01; if (!o.alive || d > BOMB.blast) continue; const p = BOMB.push * (1 - d / BOMB.blast) / d; o.vx += (o.x - v.x) * p; o.vz += (o.z - v.z) * p; }
    }
    if (S.mode === 'infect' && v.team === 0) { v.team = 1; v.sickAt = S.t; rethink(S); S.ev.push({k: 'sick', id: v.id}); if (clean(S).length <= 1) root.CartSim.timeUp(S); }
  }
  const speed = (S, c) => {
    if (S.mode === 'bomb') return S.game.own === c.id ? BOMB.fast : 1;
    if (S.mode !== 'infect') return 1;
    const alone = clean(S).length === S.carts.length - 1; return c.team === 0 ? alone ? 1 : HUNT.clean : alone ? HUNT.fast : 1;
  };

  // who is better, a or b? 0 when this mode has nothing to say about it
  function better(S, a, b) {
    if (S.mode === 'crown' || S.mode === 'gold') return b.pts - a.pts;
    if (S.mode !== 'infect') return 0;
    const n = c => c.team === 0 ? 2 : huntWon(S, c) ? 1 : 0; return n(b) - n(a) || (n(a) ? 0 : b.kills - a.kills || b.sickAt - a.sickAt);
  }
  const huntWon = (S, c) => c.id === S.game.first && clean(S).length <= 1; // the first hunter also wins, if it leaves only one clean cart
  const won = (S, c) => S.mode === 'infect' && (c.team === 0 || huntWon(S, c));

  /* ---------- what the bots need to know ---------- */
  // less is a better target
  function like(S, c, o) {
    if (S.mode === 'crown') return o.id === S.game.own ? -16 : 0;
    if (S.mode === 'gold') return -Math.min(16, o.pts * .5);
    if (S.mode === 'bomb') return S.game.own === c.id ? 0 : o.id === S.game.own ? 8 : 0;
    return 0;
  }
  // where to drive first, or null
  const goal = (S, c) => S.mode === 'gold' ? pick(S, c) : S.mode === 'crown' && S.game.own < 0 ? S.game : null;
  // the nearest coin, or null when there is somebody close to ram first
  function pick(S, c) {
    const T = S.carts[c.ai.tgt]; if (T && T.alive && T.pts > 0 && T.prot <= 0 && c.ramCd <= .3 && far(T, c) < 10) return null;
    let best = null, bd = 18; for (const q of S.coins) { const d = far(q, c); if (d < bd) { bd = d; best = q; } } return best;
  }
  // which way to run, or null: away from everyone who is after this cart
  function flee(S, c) {
    const near = S.mode === 'crown' ? S.game.own === c.id ? 14 : 0 : S.mode === 'bomb' ? S.game.own === c.id ? 0 : 11 : S.mode === 'infect' && c.team === 0 ? 9 : 0; if (!near) return null;
    let x = 0, z = 0;
    for (const o of S.carts) {
      if (o === c || !o.alive || o.spinT > 0 || S.mode === 'bomb' && o.id !== S.game.own || S.mode === 'infect' && o.team === 0) continue;
      const d = far(o, c) || .01; if (d > near) continue; const w = (near - d) / near / d; x += (c.x - o.x) * w; z += (c.z - o.z) * w;
    }
    if (!x && !z) return null;
    const w = root.CartMaps.near(S.map, c.x, c.z), k = Math.max(0, 1 - w.d / 12) * .5, r = Math.max(1, S.zone); return {x: x - (c.x - S.mid[0]) / r * .3 + w.nx * k, z: z - (c.z - S.mid[1]) / r * .3 + w.nz * k}; // and not into a corner
  }
  const rush = (S, c) => S.mode === 'bomb' && S.game.own === c.id; // any ram will do, it does not have to end in a red wall
  root.CartModes = {TEAMS, MODES, CROWN, BOMB, HUNT, GOLD, match, step, rammed, costs, lost, speed, better, won, clean, like, goal, flee, rush};
})(typeof window !== 'undefined' ? window : globalThis);
