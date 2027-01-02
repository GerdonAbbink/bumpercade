// The modes, and the rules that only some of them have: the crown, the bomb, the hunters, the coins, the flags, the big ball, and the paint. No drawing.
// S.game holds all of it as plain numbers, S.coins what lies on the floor, S.flags the two flags, S.ball the ball, and S.paint the painted floor, so a copy or an online message can carry it. Loaded before cart-sim.js, which calls this.
(function (root) {
  'use strict';
  // carts: how many drive. end: seconds a match takes, with endless lives; without it you have lives. ring: when it starts to close, shut: when it stops at 14 wide (else at the end of the match).
  // open: the ring never closes, and is so wide that nobody meets it
  // most: carts online, if that is not 8. few: lives with more than 6 carts, because each life takes a whole bomb. gold: between which seconds the gold power-ups come. goal: what you read before the start. game: has rules in this file. teams: blue against pink, and you can pick your side. pts: what c.pts counts, if you see it on the board.
  const LONG = {ring: 150, end: 180, gold: [20, 140]};
  const MODES = {
    last: {name: 'Last standing', carts: 5, ring: 30, gold: [12, 52], goal: 'Ram them into the red'},
    ffa: {name: 'Free-for-all', carts: 5, ...LONG, goal: 'Most wrecks wins'},
    team: {name: 'Teams', carts: 6, ...LONG, teams: true, goal: 'Most wrecks wins'},
    crown: {name: 'Crown', carts: 5, ...LONG, game: true, pts: 'Crown', goal: 'Hold the crown for 45 seconds'},
    bomb: {name: 'Tag Bomb', carts: 5, ring: 60, shut: 120, few: 2, gold: [20, 95], game: true, goal: 'Got the bomb? Ram someone to pass it'},
    infect: {name: 'Infected', carts: 6, ring: 40, end: 60, gold: [12, 50], game: true, goal: 'Wrecked is infected. Last clean cart wins'},
    gold: {name: 'Gold Rush', carts: 5, ring: 90, end: 120, gold: [15, 100], game: true, pts: 'Coins', goal: 'Most coins wins. Ram them for more'},
    flag: {name: 'CTF', carts: 6, end: 180, gold: [20, 150], teams: true, open: true, game: true, pts: 'Flags', goal: 'Bring their flag to your base. 3 flags wins'},
    ball: {name: 'Bumper Ball', carts: 6, end: 180, teams: true, open: true, game: true, pts: 'Goals', goal: 'Ram the ball into their goal. 3 goals wins'},
    paint: {name: 'Paint', carts: 10, most: 10, end: 180, gold: [20, 150], teams: true, open: true, game: true, pts: 'Paint', goal: 'Drive to paint the floor. Most paint wins'},
    race: {name: 'Race', carts: 5, open: true, end: 240, game: true, pts: 'Finish', late: 30, goal: 'Follow the lit gates. First to finish wins'} // late: seconds that the others get after the first one finished. end: only for when nobody gets there
  };
  const TEAMS = ['Blue', 'Pink']; // the names of team 0 and 1, the same on every screen
  const MOST = 10, seats = mode => Object.hasOwn(MODES, mode) && MODES[mode].most || 8; // carts in an online match; MOST: in any mode
  const CROWN = {win: 45, reach: 2.3, wait: .6, safe: 1}; // wait: seconds in which nobody can take a crown that just fell. safe: seconds in which nobody can ram you right after you took it
  const BOMB = {first: 3, next: 3, fuse: 16, least: 8, quicker: 1, pass: 3, fast: 1.12, blast: 8, push: 13}; // each new bomb is a bit quicker. pass: you always get at least this long
  const HUNT = {fast: 1.1, clean: 1.08}; // how fast the first hunter is as long as it is alone, and how fast a clean cart is once there are more hunters
  // start: coins you begin with. floor: coins that lie there at the start, and new ones only come while there are fewer. every: seconds between new coins, with 5 carts. most: never more on the floor
  // ram, wreck: which part of your coins you drop, and the least and the most. wait: seconds before a dropped coin can be taken. step: coins lie on a fine grid, so that an online message can say exactly where
  const GOLD = {start: 5, floor: 12, every: 1, most: 40, ram: [.1, 2, 8], wreck: [.3, 3, 15], wait: .5, reach: 2, step: .02};
  // reach: how near you have to be to take or bring back a flag. base: how near your own base you score. slow: how fast a cart with a flag is. wait: seconds before a dropped flag can be taken
  // home: seconds until a dropped flag goes home by itself. pay, save: the style for a flag, and for bringing back your own
  const FLAG = {win: 3, reach: 2.4, base: 3.4, slow: .92, wait: .6, home: 12, pay: 300, save: 50};
  // r: how big the ball is. mass: how heavy, a cart is 1. drag: how fast it slows down. e: how hard it bounces off a cart, wall: off a wall. ram: what a ram adds. most: never faster than this
  // shot: a goal is only an own goal when the other team did not touch the ball for so many seconds
  // wait: seconds between a goal and the next kick-off. hold: seconds in which nobody can drive then. extra: seconds of extra time with the same score, the next goal wins. pay, save: the style for a goal, and for stopping one
  const GOAL = {win: 3, r: 2.4, mass: .9, drag: .45, e: .55, wall: .75, ram: 7, most: 32, shot: 3, wait: 2.2, hold: .7, extra: 60, pay: 300, save: 100};
  // trail: half the width of the line you paint. ram, wreck: how far the paint flies after a ram and a wreck. back: seconds until a wrecked cart comes back
  // every, pay, most: so much style for so many newly painted squares, and the most of it in a match. look: how far around a spot a bot counts the squares it can paint
  const PAINT = {trail: 1.3, ram: 3, wreck: 4.5, back: 3, every: 10, pay: 5, most: 300, look: 4};
  // reach: how close to the line of a gate counts. row, lane: how far apart the carts stand at the start. slow: how much faster you are for each gate that you are behind the leader, and at most
  // draft: the slipstream. Drive close behind somebody (within far, not further beside it than side, both faster than fast) for time seconds, and you shoot forward for last seconds, at speed. tow: how much faster you are while it fills
  const RACE = {reach: 1.6, row: 3.4, lane: 3.1, slow: [.012, .08], draft: {far: 10, side: 1.9, fast: 5, time: 1, last: 1.8, speed: 1.5, tow: 1.04}};
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clean = S => S.carts.filter(c => c.team === 0);

  // own: who has the crown or the bomb. from: who passed the bomb. x, z: where the crown lies. at: when it can be taken, or when the next bomb comes. t: seconds left on the bomb. n: bombs so far. first: the first hunter
  function match(S) {
    S.game = {own: -1, from: -1, first: -1, x: 0, z: 0, at: 0, t: 0, n: 0}; S.coins = []; S.flags = S.mode === 'flag' ? [0, 1].map(k => atBase(S, k)) : []; S.ball = null; S.paint = S.mode === 'paint' ? new Uint8Array(plan(S.map).n) : null; for (const c of S.carts) { c.pts = 0; c.sickAt = -1; }
    if (S.mode === 'crown') home(S);
    if (S.mode === 'bomb') S.game.at = BOMB.first;
    if (S.mode === 'race') grid(S);
    if (S.mode === 'ball') kickoff(S);
    if (S.mode === 'gold') { for (const c of S.carts) c.pts = GOLD.start; for (let i = 0; i < GOLD.floor; i++) mint(S); S.game.at = GOLD.every; }
    if (S.mode === 'paint') Object.assign(S.game, {x: 0, z: 0});
    if (S.mode === 'infect') { const i = S.game.first = Math.min(S.carts.length - 1, root.CartSim.rand(S) * S.carts.length | 0); S.carts.forEach(c => c.team = c.id === i ? 1 : 0); S.carts[i].sickAt = 0; } // 0 is clean, 1 hunts. Two of the same kind only push each other
  }
  // the crown starts on the gold spot: near the middle, and every cart can get there
  function home(S) { const it = root.CartMaps.MAPS[S.map].items.find(i => i[0] === 'big'); Object.assign(S.game, {own: -1, x: it[1], z: it[2]}); }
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

  /* ---------- the flags ---------- */
  // S.flags: the flag of team 0 and of team 1. own: the cart that has it, or -1. out: it is not at its base. x, z: where it is when nobody has it. at: when it can be taken, home: when it goes home by itself
  // Never changed inside, only replaced, so a copy keeps its own
  const base = (S, team) => root.CartMaps.MAPS[S.map].bases[team], other = c => 1 - c.team, loot = (S, c) => S.flags[other(c)];
  function atBase(S, k) { const [x, z] = base(S, k); return {own: -1, out: false, x, z, at: 0, home: 0}; }
  function setFlag(S, k, f) { S.flags = S.flags.map((o, i) => i === k ? f : o); rethink(S); }
  const holds = (S, c) => S.mode === 'ball' || S.mode === 'paint' ? false : S.mode === 'flag' ? loot(S, c).own === c.id : S.game.own === c.id; // does this cart have what the match is about?
  const nearFlag = (S, c, f) => c.alive && c.spinT <= 0 && far(c, f) < FLAG.reach && Math.abs(c.y - root.CartHeight.rest(S.map, f.x, f.z)) < root.CartHeight.TALL;
  const sided = S => !!MODES[S.mode].teams && !!MODES[S.mode].open; // each team has its own side of the map
  // where the carts of a team start and come back: the half of the places nearest to their base, the nearest first
  function spawns(S, team) {
    const all = root.CartMaps.MAPS[S.map].spawns; if (!sided(S)) return all;
    const d = (p, k) => Math.hypot(p[0] - base(S, k)[0], p[1] - base(S, k)[1]), l = [...all].sort((a, b) => d(a, 0) - d(a, 1) - d(b, 0) + d(b, 1)).slice(0, all.length / 2);
    return team ? l.map(([x, z]) => [-x, -z]) : l; // every map is the same when you turn it around, so this is fair
  }
  const start = (S, c) => sided(S) ? spawns(S, c.team)[S.carts.filter(o => o !== c && o.team === c.team).length] : spawns(S)[c.id]; // called while the carts are made, one by one
  // v loses the flag it has. Where nobody can get it, it goes home
  function fumble(S, v) {
    if (!holds(S, v)) return; const k = other(v), lost = inWall(S, v.x, v.z);
    setFlag(S, k, lost ? atBase(S, k) : {own: -1, out: true, x: v.x, z: v.z, at: S.t + FLAG.wait, home: S.t + FLAG.home}); S.ev.push(lost ? {k: 'flagHome', flag: k, by: -1} : {k: 'flagDrop', flag: k, id: v.id});
  }
  function fly(S) {
    for (const k of [0, 1]) {
      const f = S.flags[k]; if (f.own >= 0) {
        const c = S.carts[f.own], [x, z] = base(S, c.team); if (far(c, {x, z}) > FLAG.base) continue;
        c.pts++; c.style += FLAG.pay; setFlag(S, k, atBase(S, k)); S.ev.push({k: 'flagIn', flag: k, id: c.id}); if (score(S, c.team) >= FLAG.win) { root.CartSim.timeUp(S); return; } continue;
      }
      if (f.out && (S.t >= f.home || inWall(S, f.x, f.z))) { setFlag(S, k, atBase(S, k)); S.ev.push({k: 'flagHome', flag: k, by: -1}); continue; }
      if (S.t < f.at) continue;
      const c = S.carts.filter(c => nearFlag(S, c, f) && (f.out || c.team !== k)).sort((a, b) => far(a, f) - far(b, f))[0]; if (!c) continue;
      if (c.team === k) { c.style += FLAG.save; setFlag(S, k, atBase(S, k)); S.ev.push({k: 'flagHome', flag: k, by: c.id}); }
      else { c.prot = 0; setFlag(S, k, {...f, own: c.id, out: true}); S.ev.push({k: 'flagUp', flag: k, id: c.id}); } // nobody carries a flag while it can not be rammed
    }
  }
  const score = (S, team) => S.mode === 'paint' ? team ? S.game.z : S.game.x : S.carts.reduce((n, c) => n + (c.team === team ? c.pts : 0), 0);
  // Each bot of a team has a job: the last one stays home, the others go for the flag. When the own flag is gone, only the first of them still goes
  function errand(S, c) {
    const mine = S.flags[c.team], theirs = loot(S, c), side = S.carts.filter(o => o.team === c.team), n = side.indexOf(c), spot = k => { const [x, z] = base(S, k); return {x, z}; };
    if (theirs.own === c.id) return spot(c.team);
    if (mine.out && mine.own < 0 && !side.some(o => o !== c && o.alive && far(o, mine) < far(c, mine) - 1)) return mine; // the nearest one brings it back
    const T = S.carts[c.ai.tgt]; if (T && T.alive && T.prot <= 0 && c.ramCd <= .3 && far(T, c) < (holds(S, T) ? 14 : 6)) return null; // somebody to ram first
    if (n === side.length - 1) return far(c, spot(c.team)) > 13 && mine.own < 0 ? spot(c.team) : null;
    if (theirs.own >= 0 || mine.own >= 0 && n !== (side[0].id === S.human ? 1 : 0)) return null; // go with the one who has it, or hunt
    return theirs;
  }

  /* ---------- the ball ---------- */
  // S.ball: {x, z, vx, vz}. Never changed inside, only replaced, so a copy keeps its own
  // S.game here: own: who touched the ball last. from, first: who of team 0 and of team 1 did, and x, z: when. at: when the next kick-off is, or 0 while the ball is in play. n: goals so far
  const keeper = (S, team) => S.carts.filter(c => c.team === team).pop(); // the last cart of a team stays near its goal, when a bot drives it
  // everybody to their own half, the ball in the middle
  function kickoff(S) {
    S.ball = {x: 0, z: 0, vx: 0, vz: 0}; Object.assign(S.game, {own: -1, from: -1, first: -1, x: -9, z: -9, at: 0});
    for (const team of [0, 1]) {
      const l = [...spawns(S, team)], side = S.carts.filter(c => c.team === team); // the nearest to the goal is first in the list
      for (const c of side) { const [x, z] = c === keeper(S, team) ? l.shift() : l.pop(); if (!c.alive) { c.respT = 0; continue; } Object.assign(c, {x, z, vx: 0, vz: 0, head: Math.atan2(-x, -z), spinT: 0, ramT: 0, ramQ: false, turn: 0, byT: 0, by: -1, slide: false, hold: S.t ? GOAL.hold : 0}); }
    }
    root.CartPower.fresh(S); rethink(S);
  }
  // does the ball fly into the goal of this team, if nobody touches it?
  function inbound(S, team) {
    const b = S.ball, [gx] = base(S, team), {half} = root.CartMaps.MAPS[S.map].goal, t = (gx - b.x) / (b.vx || 1e-9); return b.vx * Math.sign(gx) > 6 && t > 0 && t < 1.6 && Math.abs(b.z + b.vz * t) < half;
  }
  // the ball rolls, and carts and walls push it. A guest plays this too, because it is only movement
  function roll(S, dt) {
    if (S.mode === 'paint') { for (const c of S.carts) if (c.alive && !c.air) dab(S, c.x, c.z, PAINT.trail * (c.rollT > 0 ? root.CartPower.KINDS.roller.wide : 1), c.team, c, root.CartHeight.leafAt(S.map, c.x, c.z, S.t) ? 0 : c.y); return; }
    if (S.mode !== 'ball') return; const f = Math.exp(-GOAL.drag * dt), b = {...S.ball}, G = S.game; b.vx *= f; b.vz *= f; b.x += b.vx * dt; b.z += b.vz * dt; S.ball = b;
    for (const c of S.carts) {
      if (!c.alive) continue; let nx = b.x - c.x, nz = b.z - c.z; const d = Math.hypot(nx, nz) || .01, o = GOAL.r + S.rad - d; if (o <= 0) continue;
      nx /= d; nz /= d; b.x += nx * o * .6; b.z += nz * o * .6; c.x -= nx * o * .4; c.z -= nz * o * .4;
      const hit = (c.vx - b.vx) * nx + (c.vz - b.vz) * nz; if (hit <= 0) continue;
      const stop = !S.guess && !G.at && G.own >= 0 && S.carts[G.own].team !== c.team && inbound(S, c.team), m = c.heavyT > 0 ? 3 : 1, j = hit * (1 + GOAL.e) / (1 / m + 1 / GOAL.mass), k = c.ramT > 0 ? GOAL.ram * (c.ramUp || 1) : 0;
      b.vx += nx * (j / GOAL.mass + k); b.vz += nz * (j / GOAL.mass + k); c.vx -= nx * j / m; c.vz -= nz * j / m;
      if (hit > 4) S.ev.push({k: 'kick', id: c.id, x: b.x - nx * GOAL.r, z: b.z - nz * GOAL.r, v: hit});
      if (S.guess) continue; G.own = c.id; G[c.team ? 'first' : 'from'] = c.id; G[c.team ? 'z' : 'x'] = S.t;
      if (stop && !inbound(S, c.team)) { c.style += GOAL.save; S.ev.push({k: 'save', id: c.id}); }
    }
    const v = Math.hypot(b.vx, b.vz); if (v > GOAL.most) { b.vx *= GOAL.most / v; b.vz *= GOAL.most / v; }
    for (let i = 0; i < 3; i++) { // in a corner it touches more than one wall
      const w = root.CartMaps.near(S.map, b.x, b.z), o = GOAL.r - w.d; if (o <= 1e-6) break; b.x += w.nx * o; b.z += w.nz * o;
      const u = b.vx * w.nx + b.vz * w.nz; if (u >= 0) continue; b.vx -= w.nx * u * (1 + GOAL.wall); b.vz -= w.nz * u * (1 + GOAL.wall); if (u < -4) S.ev.push({k: 'thud', x: b.x - w.nx * GOAL.r, z: b.z - w.nz * GOAL.r, v: -u});
    }
  }
  const tied = S => score(S, 0) === score(S, 1);
  // extra time: the clock is at zero, but the score is the same
  const extra = S => S.mode === 'ball' && S.t < S.end + GOAL.extra && tied(S);
  function referee(S, dt) {
    const G = S.game, b = S.ball; if (S.t >= S.end && S.t - dt < S.end) S.ev.push({k: 'extra'});
    if (G.at) { if (S.t >= G.at) { kickoff(S); S.ev.push({k: 'kickoff'}); } return; }
    if (Math.abs(b.x) < root.CartMaps.MAPS[S.map].goal.line + GOAL.r * .5) return;
    const team = b.x * base(S, 0)[0] > 0 ? 1 : 0, last = S.carts[G.own], by = S.carts[G[team ? 'first' : 'from']], c = by && by.team === team ? by : S.carts.find(c => c.team === team), own = !!last && last.team !== team && S.t - G[team ? 'z' : 'x'] > GOAL.shot; // nobody of them touched it: their first cart gets it
    c.pts++; G.n++; if (!own) c.style += GOAL.pay; S.ev.push({k: 'goal', id: c.id, by: own ? last.id : -1, team, x: b.x, z: b.z});
    if (score(S, team) >= GOAL.win || S.t >= S.end) root.CartSim.timeUp(S); else G.at = S.t + GOAL.wait;
  }
  // where a bot drives to hit the ball towards the other goal, or just away from its own when it is near: first get behind it, then through it
  function strike(S, c) {
    const b = S.ball, t = Math.min(.5, far(c, b) / 30), x = b.x + b.vx * t, z = b.z + b.vz * t, own = base(S, c.team), home = Math.hypot(x - own[0], z - own[1]), clear = home < 15, [gx, gz] = clear ? [2 * x - own[0], 2 * z - own[1]] : base(S, 1 - c.team), g = Math.hypot(gx - x, gz - z) || 1, ux = (gx - x) / g, uz = (gz - z) / g, R = GOAL.r + S.rad;
    const along = (c.x - x) * ux + (c.z - z) * uz, side = (c.x - x) * -uz + (c.z - z) * ux; // along: below 0 it is behind the ball
    if (along < -R * .3 && Math.abs(side) < R * .5 - along * .3) return {x: x - ux * GOAL.r * .5, z: z - uz * GOAL.r * .5};
    const s = along > -R * .8 ? (Math.sign(side) || c.ai.side) * (R + 1.2) : 0, p = {x: x - ux * (R + 2) - uz * s, z: z - uz * (R + 2) + ux * s};
    if (root.CartMaps.near(S.map, p.x, p.z).d >= S.rad + .2) return p;
    return along < 0 ? {x, z} : {x: own[0] * .8, z: own[1]}; // no room behind it: push, but never towards the own goal
  }
  // The keeper waits between the ball and its goal. Of the others the nearest goes for the ball, unless a teammate already does; the rest clears the way
  function chase(S, c) {
    if (S.game.at) return null; const b = S.ball, [x, z] = base(S, c.team), d = Math.hypot(b.x - x, b.z - z) || 1, k = keeper(S, c.team);
    if (c === k && d > 17) { const q = Math.min(7, d * .3) / d; return {x: x + (b.x - x) * q, z: z + (b.z - z) * q}; }
    if (c !== k && S.carts.some(o => o !== c && o !== k && o.team === c.team && o.alive && o.spinT <= 0 && Math.hypot(o.vx, o.vz) > 3 && far(o, b) < far(c, b) - 1)) return null;
    return strike(S, c);
  }
  // is this the moment to ram the ball? Close, straight ahead, and not towards the own goal
  function shoots(S, c) {
    if (S.mode !== 'ball' || S.game.at) return false; const b = S.ball, d = far(c, b), hx = Math.sin(c.head), hz = Math.cos(c.head), [gx, gz] = base(S, 1 - c.team), g = Math.hypot(gx - b.x, gz - b.z) || 1;
    return d < GOAL.r + S.rad + 5 && ((b.x - c.x) * hx + (b.z - c.z) * hz) / (d || 1) > .92 && ((gx - b.x) * hx + (gz - b.z) * hz) / g > .55;
  }

  /* ---------- the paint ---------- */
  // The floor is cut in squares of 1 by 1. S.paint has one number for each square that you can paint: 0 is clean, 1 is blue, 2 is pink. It is changed inside, so only C.copy makes a real copy
  // S.game here: x and z are how many squares blue and pink have now. c.pts: how many squares this cart painted that were not of its team
  const plans = new Map();
  // the squares of a map: x0, z0 the corner, w, h how many, at: the number of each square or -1, n how many you can paint, x, z: their middles, y: how high they are
  // at has two floors after each other: first the ground, also under a bridge, then the ramps and the decks
  function plan(map) {
    if (plans.has(map)) return plans.get(map); const M = root.CartMaps.MAPS[map], X = Math.ceil(Math.max(...M.edge.map(q => Math.abs(q[0])))), Z = Math.ceil(Math.max(...M.edge.map(q => Math.abs(q[1])))), w = X * 2, h = Z * 2, at = new Int16Array(w * h * 2).fill(-1), x = [], z = [], y = [], H = root.CartHeight;
    for (let top = 0; top < 2; top++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const a = i - X + .5, b = j - Z + .5, r = H.rampAt(map, a, b), up = r ? H.rise(r, a, b) : H.deckAt(map, a, b); if (top ? !r && !up : r || (M.decks || []).some(d => !d[5] && H.inside(d, a, b))) continue;
      if (root.CartMaps.near(map, a, b).d <= 0 || !up && (M.boxes.some(q => Math.abs(a - q[0]) < q[2] / 2 && Math.abs(b - q[1]) < q[3] / 2) || M.posts.some(p => Math.hypot(a - p[0], b - p[1]) < p[2])) || !r && (M.pits || []).some(q => H.inside(q, a, b))) continue;
      at[(top * h + j) * w + i] = x.length; x.push(a); z.push(b); y.push(top ? up : 0);
    }
    const P = {x0: -X, z0: -Z, w, h, at, n: x.length, x, y, z}; plans.set(map, P); return P;
  }
  // f gets the number of every square that is nearer to x, z than r, and about as high as y
  function squares(P, x, z, y, r, f) {
    for (let top = 0; top < 2; top++) for (let j = Math.max(0, Math.floor(z - r - P.z0)), J = Math.min(P.h - 1, Math.floor(z + r - P.z0)); j <= J; j++) for (let i = Math.max(0, Math.floor(x - r - P.x0)), I = Math.min(P.w - 1, Math.floor(x + r - P.x0)); i <= I; i++) { const k = P.at[(top * P.h + j) * P.w + i]; if (k >= 0 && Math.abs(P.y[k] - y) < 1.2 && Math.hypot(P.x[k] - x, P.z[k] - z) < r) f(k); }
  }
  // paints a round spot for a team. c: who gets the squares, or null when they are already counted. t: when this happened
  // S.dry, only on the screen of a guest: until when the truth of the host is older than what this guest painted itself
  function dab(S, x, z, r, team, c, y = 0, t = S.t) {
    const P = plan(S.map), G = S.game; if (S.guess && !S.dry) S.dry = new Float32Array(P.n); let n = 0;
    squares(P, x, z, y, r, k => { if (S.guess) { if (S.dry[k] > t) return; S.dry[k] = t; } const was = S.paint[k]; if (was === team + 1) return; S.paint[k] = team + 1; if (!c) return; if (was) G[team ? 'x' : 'z']--; G[team ? 'z' : 'x']++; n++; });
    if (!n) return; const pay = p => Math.min(PAINT.most, Math.floor(p / PAINT.every) * PAINT.pay), was = pay(c.pts); c.pts += n; if (!S.guess) c.style += pay(c.pts) - was;
  }
  // paint flies around v, in the color of w
  function splat(S, w, v, r) { const y = Math.max(0, root.CartHeight.ground(S.map, v.x, v.z, v.y, [], 0)); dab(S, v.x, v.z, r, w.team, w, y); S.ev.push({k: 'splat', id: w.id, team: w.team, x: v.x, z: v.z, y, r}); }
  // which part of the floor within r of a power-up is not of the team of c yet, from 0 to 1
  function fresh(S, c, it, r) { let n = 0, all = 0; squares(plan(S.map), it.x, it.z, root.CartHeight.rest(S.map, it.x, it.z), r, k => { all++; if (S.paint[k] !== c.team + 1) n++; }); return all ? n / all : 0; }
  // which part of the floor a team has, from 0 to 1
  const share = (S, team) => score(S, team) / plan(S.map).n;
  // Where a bot drives to paint: of a few random spots the one with the most to paint for the way there, and rather a high one, else nobody goes up. Half of each team only hunts when somebody is near, and paints the rest of the time
  function brush(S, c) {
    const a = c.ai, it = S.items[a.item], T = S.carts[a.tgt]; if (it && root.CartPower.up(S, it)) return it;
    if (S.carts.filter(o => o.team === c.team).indexOf(c) % 2 && T && T.alive && T.prot <= 0 && far(T, c) < 18 && far(T, c) > S.rad * 2.2) return null; // nose to nose there is no room to ram: paint on
    if (a.spot && S.t < a.spot.end && far(a.spot, c) > 2) return a.spot;
    const P = plan(S.map), side = S.carts.filter(o => o !== c && o.team === c.team && o.ai.spot); let best = null, bs = -1;
    for (let i = 0; i < 12; i++) {
      const k = root.CartSim.rand(S) * P.n | 0, p = {x: P.x[k], y: P.y[k], z: P.z[k]}, d = far(p, c) + Math.max(0, p.y - c.y); if (d < 5 || root.CartMaps.red(S.map, p.x, p.z).d < 3 || !root.CartSim.free(S, p.x, p.z)) continue;
      let n = 0; squares(P, p.x, p.z, p.y, PAINT.look, q => { n += S.paint[q] === c.team + 1 ? 0 : S.paint[q] ? 1.3 : 1; }); const s = n / (d + 8) * (p.y > 1 ? 1.7 : 1) * (side.some(o => far(o.ai.spot, p) < 9) ? .4 : 1) * (sees(S, c, p) ? 1 : .6) * (root.CartHeight.over(S, c.x, p.x) ? .7 : 1); if (s > bs) { bs = s; best = {...p, end: S.t + 1 + d / 7}; }
    }
    return a.spot = best;
  }

  /* ---------- the race ---------- */
  // c.pts: how many gates a cart went through, the start line too. So the next one is number pts, round and round
  const LAPS = [1, 2, 3, 5], LAPS0 = 3; // how many laps a race can be, and the default
  const laps = n => LAPS.includes(+n) ? +n : LAPS0;
  const nLaps = S => laps(S && S.laps);
  const track = S => root.CartMaps.MAPS[S.map].track, gate = (S, n) => { const l = track(S).gates; return l[(n % l.length + l.length) % l.length]; };
  const goalPts = S => nLaps(S) * track(S).gates.length + 1; // so many gates and you are there
  const lap = (S, c) => Math.min(nLaps(S), Math.max(1, Math.ceil(c.pts / track(S).gates.length)));
  const lineDist = (g, c) => { const ux = (g.bx - g.ax) / g.len, uz = (g.bz - g.az) / g.len, a = Math.max(0, Math.min(g.len, (c.x - g.ax) * ux + (c.z - g.az) * uz)); return Math.hypot(c.x - g.ax - ux * a, c.z - g.az - uz * a); };
  // c.sickAt: when it finished, or -1. A cart that is done drives on by itself, and nobody can touch it
  const done = (S, c) => S.mode === 'race' && c.sickAt >= 0;
  const ahead = (S, a, b) => done(S, a) && done(S, b) ? a.sickAt - b.sickAt || a.place - b.place : b.pts - a.pts || lineDist(gate(S, a.pts), a) - lineDist(gate(S, b.pts), b); // below 0: a is in front
  // the start: rows behind the line, and the dice say who stands where
  function grid(S) {
    const g = gate(S, 0), n = S.carts.length, wide = Math.min(4, n, Math.floor((g.len - 3) / RACE.lane) + 1), at = S.carts.map((_, i) => i); for (let i = n - 1; i > 0; i--) { const k = root.CartSim.rand(S) * (i + 1) | 0; [at[i], at[k]] = [at[k], at[i]]; }
    S.carts.forEach((c, i) => { const row = at[i] / wide | 0, side = (at[i] % wide - (wide - 1) / 2) * RACE.lane / g.len, back = 2.6 + row * RACE.row; c.x = g.x + (g.bx - g.ax) * side - g.dx * back; c.z = g.z + (g.bz - g.az) * side - g.dz * back; c.head = Math.atan2(g.dx, g.dz); });
  }
  function drive(S) {
    for (const c of S.carts) {
      if (done(S, c)) c.prot = 1; if (!c.alive || lineDist(gate(S, c.pts), c) > RACE.reach) continue;
      c.pts++; if (done(S, c)) continue; const n = track(S).gates.length;
      if (c.pts >= goalPts(S)) { // over the line. The first one starts the clock for the others
        c.place = S.carts.filter(o => done(S, o)).length + 1; c.sickAt = S.t; c.prot = 1; c.ramT = 0; root.CartPower.life(c); if (c.place === 1) S.game.at = S.t + MODES.race.late; S.ev.push({k: 'finish', id: c.id, place: c.place}); continue;
      }
      S.ev.push({k: 'gate', id: c.id, lap: c.pts % n === 1 ? lap(S, c) : 0}); // lap: the one that starts here, or 0
    }
    S.game.own = S.carts.reduce((a, b) => ahead(S, a, b) <= 0 ? a : b).id; const late = S.carts.filter(c => !done(S, c));
    if (!late.length || S.game.at && S.t >= S.game.at) { for (const c of late) root.CartSim.kill(S, c, -1, 'late'); root.CartSim.timeUp(S); } // too late is wrecked, and not finished
  }
  // the cart whose slipstream c is in, or null: near, straight ahead, going the same way, with no wall in between
  function lead(S, c) {
    const D = RACE.draft, fx = Math.sin(c.head), fz = Math.cos(c.head); let best = null, bd = D.far;
    if (!c.alive || c.spinT > 0 || done(S, c) || c.vx * fx + c.vz * fz < D.fast) return null;
    for (const o of S.carts) {
      if (o === c || !o.alive || o.spinT > 0 || done(S, o)) continue;
      const x = o.x - c.x, z = o.z - c.z, f = x * fx + z * fz; if (f < S.rad || f >= bd || Math.abs(x * fz - z * fx) > D.side || o.vx * fx + o.vz * fz < D.fast || Math.abs(o.y - c.y) >= root.CartHeight.TALL || !sees(S, c, o)) continue;
      bd = f; best = o;
    }
    return best;
  }
  // c.draftT: how long it has been in a slipstream, c.slingT: how long it still shoots forward. A guest plays this too, because it is about movement
  function draft(S, dt) {
    const D = RACE.draft;
    for (const c of S.carts) {
      if (!c.alive || c.spinT > 0 || done(S, c)) { c.draftT = c.slingT = 0; continue; }
      if (c.turboT > 0) { c.draftT = c.slingT = 0; continue; } // fast enough
      if (c.slingT > 0) { c.slingT = Math.max(0, c.slingT - dt); continue; }
      if (c.air) continue; // a jump does not break it
      c.draftT = lead(S, c) ? c.draftT + dt : Math.max(0, c.draftT - dt * 2);
      if (c.draftT >= D.time) { c.draftT = 0; c.slingT = D.last; S.ev.push({k: 'sling', id: c.id}); }
    }
  }
  // how far back a cart is: 0 for the first, 1 for the last
  const behind = (S, c) => S.carts.filter(o => o !== c && ahead(S, o, c) < 0).length / Math.max(1, S.carts.length - 1);
  // how far the nearest cart in front is; 99 when nobody is in front, or only carts more than a gate away
  const gap = (S, c) => Math.min(99, ...S.carts.filter(o => o !== c && o.alive && !done(S, o) && o.pts - c.pts < 2 && ahead(S, o, c) < 0).map(o => far(o, c)));
  // where a wrecked cart comes back: {x, z, head} on the last gate it had, as far from the others as it can. null: the mode has no place of its own for that
  function back(S, c) {
    if (S.mode !== 'race') return null; const g = gate(S, c.pts - 1); let best = null, bd = -1;
    for (let i = 1; i < 10; i++) { const x = g.ax + (g.bx - g.ax) * i / 10, z = g.az + (g.bz - g.az) * i / 10; if (!root.CartSim.free(S, x, z)) continue; let d = 8; for (const o of S.carts) if (o.alive) d = Math.min(d, far(o, {x, z})); d -= Math.abs(i - 5) * .1; if (d > bd) { bd = d; best = {x, z, head: Math.atan2(g.dx, g.dz)}; } }
    return best;
  }
  // the shortest way to a spot, around boxes, ramps and pits, from corner to corner. Gives where to drive now
  // up: the ramp it wants to drive onto, that one is not in the way
  function around(S, c, to, up) {
    const M = root.CartMaps.MAPS[S.map], pad = S.rad * .9, off = S.rad + .4, on = q => Math.abs(c.x - q[0]) < q[2] / 2 + .1 && Math.abs(c.z - q[1]) < q[3] / 2 + .1, H = root.CartHeight, solid = [...c.y < H.BOX ? S.walls : [], ...(M.ramps || []).filter(r => r !== up && (!M.decks || r[7] > c.y + H.STEP)), ...H.gaps(S, c), ...(M.decks || []).filter(d => d[4] > c.y + H.STEP && !H.under(d, c.y))].filter(q => !on(q)); // what it stands on now does not count
    const hits = (a, b) => solid.some(q => {
      let s = 0, e = 1; for (const [p, d, m, h] of [[a.x, b.x - a.x, q[0], q[2] / 2 + pad], [a.z, b.z - a.z, q[1], q[3] / 2 + pad]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p - m) >= h) return false; continue; } const u = (m - h - p) / d, v = (m + h - p) / d; s = Math.max(s, Math.min(u, v)); e = Math.min(e, Math.max(u, v)); }
      return s < e;
    });
    if (!hits(c, to)) return to;
    // a cart that touches a box is a bit too close to it; it may always leave
    const near = (a, q) => { const d = far(a, q) || 1, k = Math.min(1, .8 / d); return {x: a.x + (q.x - a.x) * k, z: a.z + (q.z - a.z) * k}; };
    const open = solid.flatMap(q => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => ({x: q[0] + u * (q[2] / 2 + off), z: q[1] + v * (q[3] / 2 + off), d: 1e9, via: null}))).filter(p => root.CartMaps.near(S.map, p.x, p.z).d > S.rad && !hits(p, p));
    for (const p of open) if (far(p, c) > .8 && !hits(near(c, p), p)) { p.d = far(p, c); p.via = p; }
    while (open.length) {
      const i = open.reduce((b, p, k) => p.d < open[b].d ? k : b, 0), p = open[i]; if (p.d > 1e8) break; if (!hits(p, to)) return p.via; open.splice(i, 1);
      for (const q of open) { const d = p.d + far(p, q); if (d < q.d && !hits(p, q)) { q.d = d; q.via = p.via; } }
    }
    return to;
  }
  const sees = (S, c, p) => { const d = far(c, p) || 1; return root.CartMaps.ray(S.map, c.x, c.z, (p.x - c.x) / d, (p.z - c.z) / d) > d; };
  // where a bot drives: through the next gate on the way to the one after it, each a bit beside the other; or first to a power-up that is on its way
  function line(S, c) {
    let no = c.pts; if (root.CartMaps.MAPS[S.map].road) while (no > c.pts - 4 && !sees(S, c, gate(S, no))) no--; if (no === c.pts - 4) no = c.pts; // pushed back around a bend: first to a gate that it can see
    const g = gate(S, no), n = gate(S, no + 1), ux = (g.bx - g.ax) / g.len, uz = (g.bz - g.az) / g.len, h = p => (p.x - g.ax) * uz - (p.z - g.az) * ux, l = p => (p.x - g.ax) * ux + (p.z - g.az) * uz, a = Math.abs(h(c)), b = Math.abs(h(n)) || 1;
    const t = Math.max(2.4, Math.min(g.len - 2.6, l(c) + (l(n) - l(c)) * a / (a + b) + (c.id % 3 - 1) * 1.2)), to = {x: g.ax + ux * t, z: g.az + uz * t}, d = far(to, c);
    for (const it of S.items) { const e = far(it, c); if (e < d && e > .5 && root.CartPower.up(S, it) && ((it.x - c.x) * (to.x - c.x) + (it.z - c.z) * (to.z - c.z)) / e / d > .85) return it; }
    const o = no === c.pts && !c.air && lead(S, c); // somebody just ahead: stay behind it until the slipstream is full, then go past on the side with the most room
    if (o && d > 4) { const at = l(o), side = c.slingT > 0 || c.turboT > 0 ? at > g.len / 2 ? -3.4 : 3.4 : 0, q = Math.max(2, Math.min(g.len - 2, at + side)) - at; return {x: o.x + ux * q, z: o.z + uz * q}; }
    return root.CartMaps.MAPS[S.map].road ? to : around(S, c, to);
  }

  // once per step, after the carts moved
  function step(S, dt) {
    if (S.mode === 'race' && !S.over) draft(S, dt);
    const G = S.game, C = root.CartSim; if (S.guess || S.over) return;
    if (S.mode === 'crown') {
      if (G.own >= 0) { const c = S.carts[G.own]; c.pts += dt; if (c.pts >= CROWN.win) C.timeUp(S); return; }
      if (far(G, {x: S.mid[0], z: S.mid[1]}) > S.zone - 2 || inWall(S, G.x, G.z)) home(S); // never where nobody can get it
      if (S.t < G.at) return;
      const c = S.carts.filter(c => c.alive && c.spinT <= 0 && far(c, G) < CROWN.reach && Math.abs(c.y - root.CartHeight.rest(S.map, G.x, G.z)) < root.CartHeight.TALL).sort((a, b) => far(a, G) - far(b, G))[0]; if (!c) return;
      G.own = c.id; c.prot = CROWN.safe; rethink(S); S.ev.push({k: 'crown', id: c.id});
    }
    if (S.mode === 'gold') dig(S);
    if (S.mode === 'flag') fly(S);
    if (S.mode === 'ball') return referee(S, dt);
    if (S.mode === 'race') return drive(S);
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
    if (S.mode === 'paint') splat(S, w, v, PAINT.ram);
    if (S.mode === 'flag') fumble(S, v);
    if (S.mode === 'crown' && G.own === v.id) drop(S, v);
    if (S.mode === 'bomb' && G.own === w.id) { Object.assign(G, {own: v.id, from: w.id, t: Math.max(G.t, BOMB.pass)}); v.ramCd = Math.min(0, v.ramCd); rethink(S); S.ev.push({k: 'pass', id: v.id, by: w.id}); } // the new one can hit back as soon as it stops spinning
  }
  function drop(S, v) { Object.assign(S.game, {own: -1, x: v.x, z: v.z, at: S.t + CROWN.wait}); rethink(S); S.ev.push({k: 'drop', id: v.id}); }
  // does this wreck take a life? With the bomb around, only the cart that has it can lose one
  const costs = (S, v) => !S.end && (S.mode !== 'bomb' || S.game.own === v.id);
  // v was wrecked, by w if that was somebody
  function lost(S, v, w) {
    const G = S.game;
    if (S.mode === 'paint') { v.respT = PAINT.back; if (w) splat(S, w, v, PAINT.wreck); }
    if (S.mode === 'gold') spill(S, v, GOLD.wreck);
    if (S.mode === 'flag') fumble(S, v);
    if (S.mode === 'crown' && G.own === v.id) drop(S, v);
    if (S.mode === 'bomb' && G.own === v.id) { // however it was wrecked, the bomb goes off and throws the others back
      Object.assign(G, {own: -1, from: -1, t: 0, at: S.t + BOMB.next}); S.ev.push({k: 'boom', id: v.id, x: v.x, z: v.z});
      for (const o of S.carts) { const d = far(o, v) || .01; if (!o.alive || d > BOMB.blast) continue; const p = BOMB.push * (1 - d / BOMB.blast) / d; o.vx += (o.x - v.x) * p; o.vz += (o.z - v.z) * p; }
    }
    if (S.mode === 'infect' && v.team === 0) { v.team = 1; v.sickAt = S.t; rethink(S); S.ev.push({k: 'sick', id: v.id}); if (clean(S).length <= 1) root.CartSim.timeUp(S); }
  }
  const speed = (S, c) => {
    if (S.mode === 'race') return (1 + Math.min(RACE.slow[1], RACE.slow[0] * (Math.max(...S.carts.map(o => o.pts)) - c.pts))) * (c.slingT > 0 ? RACE.draft.speed : c.draftT > 0 ? RACE.draft.tow : 1);
    if (S.mode === 'bomb') return S.game.own === c.id ? BOMB.fast : 1;
    if (S.mode === 'flag') return holds(S, c) ? FLAG.slow : 1;
    if (S.mode !== 'infect') return 1;
    const alone = clean(S).length === S.carts.length - 1; return c.team === 0 ? alone ? 1 : HUNT.clean : alone ? HUNT.fast : 1;
  };

  // who is better, a or b? 0 when this mode has nothing to say about it
  function better(S, a, b) {
    if (S.mode === 'crown' || S.mode === 'gold') return b.pts - a.pts;
    if (S.mode === 'race') return ahead(S, a, b);
    if (S.mode !== 'infect') return 0;
    const n = c => c.team === 0 ? 2 : huntWon(S, c) ? 1 : 0; return n(b) - n(a) || (n(a) ? 0 : b.kills - a.kills || b.sickAt - a.sickAt);
  }
  const huntWon = (S, c) => c.id === S.game.first && clean(S).length <= 1; // the first hunter also wins, if it leaves only one clean cart
  const won = (S, c) => S.mode === 'infect' && (c.team === 0 || huntWon(S, c));

  /* ---------- what the bots need to know ---------- */
  const prey = (S, o) => S.mode === 'crown' && o.id === S.game.own; // who wears the crown
  // less is a better target
  function like(S, c, o) {
    if (S.mode === 'crown') return prey(S, o) ? -31 - (o.prot > 0 ? 10 : 0) : 0; // about 80% of the bots go for the crown; a cart right next to them is still fair game
    if (S.mode === 'gold') return -Math.min(16, o.pts * .5);
    if (S.mode === 'flag') return holds(S, o) ? -30 : 0;
    if (S.mode === 'paint') return -8 * o.pts / Math.max(1, ...S.carts.map(q => q.pts)); // who paints a lot
    if (S.mode === 'ball') return -Math.max(0, 14 - far(o, S.ball)); // who is near the ball
    if (S.mode === 'bomb') return S.game.own === c.id ? 0 : o.id === S.game.own ? 8 : 0;
    return 0;
  }
  // where to drive first, or null
  const goal = (S, c) => S.mode === 'race' ? line(S, c) : S.mode === 'ball' ? chase(S, c) : S.mode === 'paint' ? brush(S, c) : S.mode === 'flag' ? errand(S, c) : S.mode === 'gold' ? pick(S, c) : S.mode === 'crown' && S.game.own < 0 ? S.game : null;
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
  const rush = (S, c) => S.mode === 'race' || S.mode === 'bomb' && S.game.own === c.id; // any ram will do, it does not have to end in a red wall
  root.CartModes = {TEAMS, MODES, MOST, seats, CROWN, BOMB, HUNT, GOLD, FLAG, GOAL, PAINT, RACE, LAPS, LAPS0, laps, nLaps, gate, lap, done, ahead, goalPts, lead, behind, gap, back, match, step, rammed, costs, lost, speed, better, won, clean, prey, like, goal, flee, rush, holds, fumble, rethink, spawns, start, score, roll, extra, shoots, keeper, kickoff, around, plan, dab, splat, fresh, share};
})(typeof window !== 'undefined' ? window : globalThis);
