// BumperCade: cart rules only, no drawing. Fixed 60 Hz steps, same input gives the same result.
// step(S, inputs, dt): inputs[i] = {mx, mz, ram}; things that happened land in S.ev.
// Needs cart-maps.js, cart-style.js, cart-power.js, cart-modes.js, cart-rules.js, cart-height.js and cart-fun.js, loaded first.
(function (root) {
  'use strict';
  const {fit, MAPS, FLOOR, near, red, ray, circleDist, machine, walls, floorAt} = root.CartMaps, STYLE = root.CartStyle, POWER = root.CartPower, RULES = root.CartRules, GAME = root.CartModes, {MODES} = GAME, HIGH = root.CartHeight, {boost: BOOST, charge: CHARGE, heavy: HEAVY} = POWER.KINDS;
  const under = c => c.slide ? c.on === 'oil' ? 'skid' : 'slide' : c.on || 'dry'; // the line of FLOOR that counts for a cart
  const RAD = 1.25, OUT = 3, HOLD = .5, LIVES = 3, DT = 1 / 60, TURN = 6;
  const TUNE = {ram: 14, knock: 13, spin: .9, grip: 4, ramCd: 2, speed: 11, ramTurn: 3, ramGrip: 12};
  const RAMS = 3; // ram charges of every cart. ramCd is the wait for the next ram: above 0 you have none, 0 is one charge, and each tune.ramCd below it one more
  const rams = (S, c) => clamp(1 - c.ramCd / S.tune.ramCd, 0, RAMS); // how many charges, with the part of the one that is filling
  const BEAT = .14, PERFECT = 1.2, RING = 6.5, RINGK = 7, HUB = 20, HUBGAP = .35; // perfect ram window; clash ring reach and knock; hub bumps to pop, and seconds before the same cart counts again
  const CRASH = 8; // how fast a rammed cart has to go into a red wall to be wrecked. A softer touch, or sliding along it, only bounces
  const BREAK = 5; // how fast a rammed cart has to go to break a block
  // HOLD: seconds in which a cart that comes back can not drive yet, the same for every spawn animation. The animations last exactly this long (LIFE in cart-fx.js)
  const EDGE = .05; // seconds in which a cart gets used to a new floor; about 95% after three times this
  const SKILL = [{ram: 1.2, care: .5, line: .9, arc: .22, greed: 12, pace: .86}, {ram: 3, care: 1, line: .6, arc: .3, greed: 17, pace: .94}, {ram: 8, care: 1.6, line: .4, arc: .4, greed: 21, pace: 1}]; // eagerness, fear of red, how straight a shot must be, how far off the nose a target may be, how far it drives for a power-up, how much gas it gives in a race
  const STILL = {mx: 0, mz: 0, ram: false};
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // the dice live in S as one number, so a copy of S plays on in the same way
  function rand(S) { const s = S.dice = S.dice + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }

  // side: the team of cart 0. The others take turns, so each team has half of the carts
  function create({n = 5, seed = 1, skill = 1, tune = {}, human = 0, map = 'fair', mode = 'last', rules = [], side = 0, laps, golds} = {}) {
    if (!Object.keys(MODES).includes(mode)) mode = 'last';
    const S = {t: 0, over: false, winner: -1, zone: 40, mid: [0, 0], ev: [], dice: seed, map: fit(map, mode), mode, ring: MODES[mode].open ? 999 : MODES[mode].ring, end: MODES[mode].end || 0, tune: {...TUNE, ...tune}, skill: SKILL[skill], human, rules: RULES.on(rules), bounty: -1, laps: GAME.laps(laps), carts: []};
    S.rad = RAD * (S.rules.tiny ? RULES.TINY : 1); if (S.rules.knock) S.tune.knock *= RULES.KNOCK; // rad: how big the carts are
    S.lives = S.rules.one && !S.end ? 1 : n > 6 && MODES[mode].few || LIVES; // how many everybody starts with
    const M = MAPS[S.map]; if (M.mids && !MODES[mode].open) S.mid = M.mids[rand(S) * M.mids.length | 0]; S.wide = S.zone = MODES[mode].open && 99 || M.wide || 40; // where the ring closes, and how wide it starts
    POWER.match(S, MODES[mode].gold, golds); setBlocks(S, (MAPS[S.map].blocks || []).map(() => 0)); S.hub = MAPS[S.map].hub ? {n: 0} : null;
    for (let i = 0; i < n; i++) {
      const c = {id: i, lives: S.lives, kills: 0, deaths: 0, bumps: 0, crashes: 0, place: 0, ai: {tgt: -1, item: -1, leap: null, think: 0, side: i % 2 ? 1 : -1}};
      if (MODES[mode].teams) c.team = (i + (side === 1 ? 1 : 0)) % 2;
      STYLE.match(c); S.carts.push(c); put(S, c, GAME.start(S, c)); c.prot = 4;
    }
    GAME.match(S); if (root.CartFun) root.CartFun.match(S); return S;
  }
  // S.blocks: 0 for a whole block, else the time at which it may come back. Never changed inside, only replaced, so a copy keeps its own
  function setBlocks(S, l) { S.blocks = l; S.walls = walls(S.map, l); }
  function smash(S, i, x, z, c) { setBlocks(S, S.blocks.map((b, k) => k === i ? (Math.floor(S.t / MAPS[S.map].back) + 1) * MAPS[S.map].back : b)); S.ev.push({k: 'break', i, x, z}); if (root.CartFun) root.CartFun.broke(S, c); }
  // blocks come back, but never on top of a cart
  function rebuild(S) {
    const M = MAPS[S.map], due = S.blocks.map((b, i) => b && S.t >= b && S.carts.every(c => !c.alive || Math.abs(c.x - M.blocks[i][0]) > M.block / 2 + S.rad + .2 || Math.abs(c.z - M.blocks[i][1]) > M.block / 2 + S.rad + .2));
    if (due.includes(true)) setBlocks(S, S.blocks.map((b, i) => due[i] ? 0 : b));
  }
  // a copy that can play on by itself; the map is shared, nested match state is not
  const copy = S => { const T = structuredClone(S); T.ev = []; return T; };
  const mates = (a, b) => a.team !== undefined && a.team === b.team;
  // wrecks of a whole team
  const teamKills = (S, team) => S.carts.reduce((n, c) => n + (c.team === team ? c.kills : 0), 0);
  // the carts from best to worst. Same wrecks: who was wrecked less often is better, then who landed more rams
  function ranks(S) {
    const by = (a, b) => b.kills - a.kills || a.deaths - b.deaths || b.bumps - a.bumps, sum = t => S.carts.filter(c => c.team === t).reduce((o, c) => ({pts: o.pts + c.pts, kills: o.kills + c.kills, deaths: o.deaths + c.deaths, bumps: o.bumps + c.bumps}), {pts: 0, kills: 0, deaths: 0, bumps: 0});
    if (!S.end) return [...S.carts].sort((a, b) => (a.place || 0) - (b.place || 0) || b.lives - a.lives || by(a, b));
    if (!MODES[S.mode].teams) return [...S.carts].sort((a, b) => GAME.better(S, a, b) || by(a, b) || a.id - b.id);
    const best = (a, b) => b.pts - a.pts || by(a, b), first = (GAME.score(S, 1) - GAME.score(S, 0) || by(sum(0), sum(1))) > 0 ? 1 : 0; // the team that leads. Points are flags, goals or paint; plain Teams has none
    return [...S.carts].sort((a, b) => a.team !== b.team ? (a.team === first ? -1 : 1) : best(a, b) || a.id - b.id);
  }
  // the match is over, because time is up or somebody reached the goal. In Teams the whole team that won is first
  function timeUp(S) {
    const l = ranks(S); S.over = true; S.winner = l[0].id; l.forEach((c, i) => c.place = MODES[S.mode].teams ? c.team === l[0].team ? 1 : 2 : GAME.won(S, c) ? 1 : i + 1);
    S.ev.push({k: 'over', id: S.winner, pts: STYLE.win(S)});
  }
  function put(S, c, p) {
    Object.assign(c, {x: p[0], z: p[1], vx: 0, vz: 0, alive: true, respT: 0, spinT: 0, spinDir: 1, immT: 0, turn: 0, ramT: 0, ramCd: (1 - RAMS) * S.tune.ramCd, prot: 2, hold: 0, out: 0, by: -1, byT: 0, outBy: -1, on: '', oilAt: -9, slide: false, mx: 0, mz: 0, beatT: 0, ramUp: 1, hubT: 0, draftT: 0, slingT: 0});
    STYLE.life(c); POWER.life(c); HIGH.life(c); if (MAPS[S.map].decks) c.y = HIGH.ground(S.map, c.x, c.z); if (root.CartFun) root.CartFun.life(c); c.head = Math.atan2(-p[0], MAPS[S.map].spans ? 0 : -p[1]); // with a canal: straight at the water, not along it
  }
  function respawn(S, c) {
    const at = GAME.back(S, c); let best = at && [at.x, at.z], bd = -1;
    if (!at) for (const p of GAME.spawns(S, c.team)) {
      const [mx, mz] = S.mid, k = Math.min(1, Math.max(0, S.zone - 3) / (Math.hypot(p[0] - mx, p[1] - mz) || 1)), q = [mx + (p[0] - mx) * k, mz + (p[1] - mz) * k];
      if (!free(S, q[0], q[1])) continue;
      let d = 99; for (const o of S.carts) if (o.alive) d = Math.min(d, Math.hypot(o.x - q[0], o.z - q[1]));
      if (d > bd) { bd = d; best = q; }
    }
    put(S, c, best || [S.mid[0], S.mid[1] - 4]); if (at) c.head = at.head; c.hold = HOLD; c.prot += HOLD; S.ev.push({k: 'spawn', id: c.id});
  }
  // Pick a team before the start: you trade places with a cart of that team, so both teams stay the same size. Never in a running match.
  // taken: carts whose player already chose this team. people: carts with a player; one who did not choose yet goes first, so that the players stay spread over both teams
  function pick(S, id, team, taken = [], people = []) {
    const c = S.carts[id]; if (S.t > 0 || S.over || !MODES[S.mode].teams || team !== 0 && team !== 1) return false; if (c.team === team) return true;
    const b = S.carts.filter(o => o.team === team && !taken.includes(o.id)).sort((a, b) => people.includes(b.id) - people.includes(a.id) || a.id - b.id)[0]; if (!b) return false;
    for (const k of ['team', 'x', 'y', 'z', 'head']) [c[k], b[k]] = [b[k], c[k]]; if (S.mode === 'ball') GAME.kickoff(S); /* its keeper is always the last cart of a team */ return true;
  }
  // the floor at a spot, with the rules of the room
  const floor = (S, x, z) => { const f = floorAt(S.map, x, z, S.t); return S.rules.ice && f !== 'fresh' && f !== 'fast' ? 'ice' : f; };
  function free(S, x, z) {
    const M = MAPS[S.map], m = machine(S.map, S.t);
    return near(S.map, x, z).d > S.rad && S.walls.every(b => Math.abs(x - b[0]) > b[2] / 2 + S.rad || Math.abs(z - b[1]) > b[3] / 2 + S.rad) && M.posts.every(p => Math.hypot(x - p[0], z - p[1]) > p[2] + S.rad) && [...M.ramps || [], ...HIGH.gaps(S)].every(r => Math.abs(x - r[0]) > r[2] / 2 + S.rad || Math.abs(z - r[1]) > r[3] / 2 + S.rad) && (M.decks || []).every(d => d[5] || HIGH.inside(d, x, z) || Math.abs(x - d[0]) > d[2] / 2 + S.rad || Math.abs(z - d[1]) > d[3] / 2 + S.rad) && (!m || Math.hypot(x - m.x, z - m.z) > 6);
  }

  // distance along a ray to the first wall, box or pylon; pad grows them for a cart-wide check
  function solidDist(S, x, z, dx, dz, pad = 0, y = 0) { // y: how high it is
    let t = ray(S.map, x, z, dx, dz, pad);
    const block = b => {
      const hx = b[2] / 2 + pad, hz = b[3] / 2 + pad, ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
      const a = (b[0] - hx - x) * ix, c = (b[0] + hx - x) * ix, d = (b[1] - hz - z) * iz, e = (b[1] + hz - z) * iz;
      const n = Math.max(Math.min(a, c), Math.min(d, e)), f = Math.min(Math.max(a, c), Math.max(d, e));
      if (f > 0 && n < f) t = Math.min(t, Math.max(0, n));
    };
    if (y < HIGH.BOX) S.walls.forEach(block);
    // a ramp is only free on the way up, and a deep pit is no road at all; what is under the cart does not count
    if (HIGH.hilly(S.map)) { const M = MAPS[S.map]; for (const r of M.ramps || []) if (r[6] >= 0 && r[7] > y + HIGH.STEP && dx * r[4] + dz * r[5] < .8 && !HIGH.inside(r, x, z)) block(r); if (!M.road) for (const p of HIGH.gaps(S)) if (p[4] > HIGH.DROP && !HIGH.inside(p, x, z)) block(p); }
    for (const d of MAPS[S.map].decks || []) if (d[4] > y + HIGH.STEP && !HIGH.under(d, y) && !HIGH.inside(d, x, z)) block(d);
    if (y < HIGH.POST) for (const p of MAPS[S.map].posts) t = Math.min(t, circleDist(x, z, dx, dz, p[0], p[1], p[2] + pad));
    const m = machine(S.map, S.t); if (m) t = Math.min(t, circleDist(x, z, dx, dz, m.x, m.z, 2.2 + pad));
    return Math.max(0, t);
  }
  function kill(S, v, by, how) {
    if (!v.alive || S.over) return;
    v.alive = false; v.deaths++; const cost = GAME.costs(S, v); if (cost) v.lives--; v.respT = 1.6; v.spinT = 0;
    const k = by >= 0 && by !== v.id ? S.carts[by] : null;
    if (k) { k.kills++; if (how === 'crash' || how === 'fall' || how === 'stomp') k.crashes++; }
    const pay = k ? STYLE.wreck(S, k, v, how) : {pts: 0, mult: 1, tricks: []}; v.chain = 0; POWER.life(v);
    if (v.lives <= 0) v.place = S.carts.filter(c => c.lives > 0).length + 1;
    S.ev.push({k: 'kill', id: v.id, by: k ? by : -1, how, x: v.x, z: v.z, y: v.y, cost, ...pay}); GAME.lost(S, v, k); if (root.CartFun) root.CartFun.lost(S, v); if (S.over) return; RULES.bounty(S);
    const left = S.carts.filter(c => c.lives > 0);
    if (left.length <= 1) { S.over = true; const w = left[0] || v; w.place = 1; S.winner = w.id; S.ev.push({k: 'over', id: w.id, pts: STYLE.win(S)}); }
  }

  // way from a cart to the nearest thing that wrecks it: a red wall, a deep pit, or the edge of the ring
  function danger(S, c) {
    let {d, nx, nz} = red(S.map, c.x, c.z); const rx = c.x - S.mid[0], rz = c.z - S.mid[1], R = Math.hypot(rx, rz) || .01;
    if (!MAPS[S.map].road) for (const p of HIGH.gaps(S)) if (p[4] > HIGH.DROP) { // the way to its middle line is the way it is safest to push somebody
      const px = clamp(c.x, p[0] - p[2] / 2, p[0] + p[2] / 2) - c.x, pz = clamp(c.z, p[1] - p[3] / 2, p[1] + p[3] / 2) - c.z, q = Math.hypot(px, pz); if (q < d) { d = q; nx = q ? px / q : 0; nz = q ? pz / q : 0; }
    }
    if (S.zone - R < d) { d = S.zone - R; nx = rx / R; nz = rz / R; }
    return {d, nx, nz};
  }
  // the power-up a bot wants now: near, safe to reach, and not one it already has. Gives its number, or -1
  function wish(S, c, K) {
    let best = K.greed, at = -1;
    S.items.forEach((it, i) => {
      if (!POWER.up(S, it)) return;
      if (it.box) { if (Object.keys(POWER.KINDS).some(k => c[POWER.KINDS[k].key] > 0)) return; const d = Math.hypot(it.x - c.x, it.z - c.z); if (d < best) { best = d; at = i; } return; }
      const P = POWER.KINDS[it.k]; if (c[P.key] > 0 || it.k === 'splash' && GAME.fresh(S, c, it, P.r) < .4) return; // no paint bomb where nearly all is yours already
      const d = Math.hypot(it.x - c.x, it.z - c.z) * (POWER.rare(it) ? .5 : 1); if (d < best) { best = d; at = i; }
    });
    return at;
  }
  function bot(S, c, dt) {
    const a = c.ai, K = S.skill, r = () => rand(S), foes = S.carts.filter(o => o !== c && o.alive && !mates(o, c) && !GAME.done(S, o)), road = MAPS[S.map].road, I = {mx: 0, mz: 0, ram: false};
    if (!foes.length || GAME.done(S, c)) { if (S.mode !== 'race' && S.mode !== 'ball' && S.mode !== 'paint') return I; const g = GAME.goal(S, c); if (!g) return I; const n = Math.hypot(g.x - c.x, g.z - c.z) || 1; I.mx = (g.x - c.x) / n; I.mz = (g.z - c.z) / n; return I; } // alone on the road
    a.think -= dt;
    let T = S.carts[a.tgt];
    if (a.think <= 0 || !T || !T.alive) {
      let bs = 1e9;
      for (const o of foes) { const s = Math.hypot(o.x - c.x, o.z - c.z) + 9 * S.carts.filter(q => q !== c && q.alive && q.ai.tgt === o.id).length + danger(S, o).d * .5 + (o.prot > 0 ? 10 : 0) - (POWER.king(S, o) ? 5 : 0) - (S.bounty === o.id ? 6 : 0) + GAME.like(S, c, o) + r() * 6; if (s < bs) { bs = s; T = o; } }
      a.tgt = T.id; a.think = 1.2 + r(); if (r() < .3) a.side *= -1;
      a.item = wish(S, c, K);
    }
    const tx = T.x + T.vx * .25 - c.x, tz = T.z + T.vz * .25 - c.z, d = Math.hypot(tx, tz) || 1, to = Math.atan2(tx, tz), D = danger(S, T), own = danger(S, c);
    // on a slippery floor the cart keeps going, so look from where it will slide to, and steer against the slide
    const slip = FLOOR[under(c)].slip, px = c.x + c.vx * slip * .5, pz = c.z + c.vz * slip * .5;
    const off = Math.abs(wrap(Math.atan2(D.nx, D.nz) - to)), ready = c.ramCd <= .3 && T.prot <= 0;
    // get to the inside of the target first, so that a hit sends it to the wall
    let want = to;
    if (c.ramT > 0) want = to; // mid-ram: curve onto the target
    else if (!ready) want = to + a.side * (d < 8 ? 2 : .9);
    else if (off > K.line + .3 && D.d < 16) want = Math.atan2(tx - D.nx * 7, tz - D.nz * 7);
    // drive to a power-up while the ram is not ready or nobody is near; a gold one is always worth it
    const it = S.items[a.item], chase = it && c.ramT <= 0 && POWER.up(S, it) && (it.box || POWER.rare(it) || c.ramCd > .3 || d > (GAME.prey(S, T) ? 15 : 9)); // no detour when the crown is close
    if (chase) want = Math.atan2(it.x - c.x, it.z - c.z);
    else if (c.gloveT > 0 && S.mode !== 'race' && d < 9) want = to; // the glove punches who is straight ahead
    // what this mode is about goes first: get the crown, or run from who is after you
    const go = GAME.goal(S, c) || (root.CartFun && root.CartFun.goal(S, c)), run = GAME.flee(S, c), rush = GAME.rush(S, c);
    const free = c.ramT <= 0 || S.mode === 'ball' && go && Math.abs(wrap(Math.atan2(go.x - c.x, go.z - c.z) - c.head)) < Math.abs(wrap(to - c.head)) || S.mode === 'race' && (d > 9 || Math.abs(wrap(to - Math.atan2(go.x - c.x, go.z - c.z))) > .6);
    if (free && go) want = Math.atan2(go.x - c.x, go.z - c.z); else if (c.ramT <= 0 && run) want = Math.atan2(run.x, run.z); else if (rush && ready) want = to;
    if (c.air) { const a = road ? want : to; I.mx = Math.sin(a); I.mz = Math.cos(a); return I; } // only the nose turns now
    if (HIGH.hilly(S.map) && !road) { // over a gap, out of a pit, or up a ramp to land on somebody
      const late = S.zone - Math.hypot(c.x - S.mid[0], c.z - S.mid[1]) < 5, aim = c.ramT > 0 && a.leap || (late ? {x: S.mid[0], z: S.mid[1]} : go || (chase ? it : T)), W = !late && run && !a.leap ? HIGH.way(S, c, c.x, c.z) : HIGH.way(S, c, aim.x, aim.z), up = !W && !go && !run && HIGH.leap(S, c, T);
      if (!(W && W.jump) && HIGH.slips(S, c)) { const v = Math.hypot(c.vx, c.vz); I.mx = -c.vx / v; I.mz = -c.vz / v; return I; }
      if (W) want = Math.atan2(W.x - c.x, W.z - c.z);
      if (W && (W.jump || W.out) || up) { const o = up || W; I.mx = o.x - c.x; I.mz = o.z - c.z; const n = Math.hypot(I.mx, I.mz) || 1; I.mx /= n; I.mz /= n; I.ram = !!o.ram && c.ramT <= 0; if (o.ram) a.leap = W ? {x: aim.x, z: aim.z} : null; return I; } // once it goes for the jump it does not change its mind
      if (c.ramT <= 0) a.leap = null;
    }
    if (MAPS[S.map].decks && c.ramT <= 0) { // up a ramp, or around what is in the way. It looks again a few times a second
      let aim = go || (chase ? it : T); const wet = HIGH.cross(S, c, aim.x); if (wet && wet.now) { const n = Math.hypot(wet.x - c.x, wet.z - c.z) || 1; I.mx = (wet.x - c.x) / n; I.mz = (wet.z - c.z) / n; I.ram = !!wet.ram && c.ramCd <= 0; return I; } if (wet) aim = wet;
      const Y = aim.y ?? HIGH.rest(S.map, aim.x, aim.z); if (!a.via || S.t >= a.via.end) { const W = HIGH.climb(S, c, aim.x, aim.z, Y); const q = W ? W.up ? GAME.around(S, c, W, W.up) : W : GAME.around(S, c, aim); a.via = {x: q.x, z: q.z, up: !!W && !!W.on, end: S.t + .2, go: !!W || !!go || !!wet || chase || q !== aim}; }
      if (a.via.go) want = Math.atan2(a.via.x - c.x, a.via.z - c.z); if (a.via.up) { I.mx = Math.sin(want); I.mz = Math.cos(want); I.ram = c.ramCd <= 0 && c.spinT <= 0 && foes.some(o => o.prot <= 0 && Math.hypot(o.x - c.x, o.z - c.z) < 4 && Math.abs(wrap(Math.atan2(o.x - c.x, o.z - c.z) - c.head)) < .4) && r() < K.ram * dt * 3; return I; } // never off the side of a ramp on the way up, and ram who stands in the way
    }
    if (slip && c.ramT <= 0) want = Math.atan2(Math.sin(want) * S.tune.speed - c.vx * slip * .6, Math.cos(want) * S.tune.speed - c.vz * slip * .6);
    let best = -1e9, bw = want;
    for (let i = -7; i <= 7; i++) {
      const w = want + i * .44, dx = Math.sin(w), dz = Math.cos(w), room = solidDist(S, px, pz, dx, dz, S.rad * .9, MAPS[S.map].decks ? c.y : 0), q = danger(S, {x: px + dx * 5, z: pz + dz * 5});
      let s = Math.cos(i * .44) * 2 - Math.max(0, 7 - room) * .55 - Math.max(0, 6 - q.d) * .3 * K.care;
      if (q.d < 1 && q.d < own.d) s -= 3;
      if (s > best) { best = s; bw = w; }
    }
    I.mx = Math.sin(bw); I.mz = Math.cos(bw);
    const good = rush || off < K.line + .5 || D.d > 14 || c.ai.think < .3;
    const sx = Math.sin(c.head) * S.tune.ram + (c.vx - T.vx) * slip, sz = Math.cos(c.head) * S.tune.ram + (c.vz - T.vz) * slip; // the way a ram would really go
    if ((!MAPS[S.map].decks || Math.abs(T.y - c.y) < HIGH.TALL) && c.ramCd <= 0 && c.ramT <= 0 && T.prot <= 0 && T.immT <= 0 && good && d < 9 && d > S.rad * 2.08 && Math.abs(wrap(to - (slip ? Math.atan2(sx, sz) : c.head))) < K.arc && (!slip || Math.cos(to - c.head) > .75) && solidDist(S, c.x, c.z, Math.sin(c.head), Math.cos(c.head), 1) > d - 1 && r() < K.ram * dt * 3) I.ram = true;
    if (c.ramCd <= 0 && c.ramT <= 0 && c.spinT <= 0 && GAME.shoots(S, c) && r() < K.ram * dt * 3) I.ram = true;
    if (c.shockT > 0 && c.ramCd <= 0 && c.ramT <= 0 && c.spinT <= 0 && foes.some(o => waved(S, c, o) && o.prot <= 0 && o.immT <= 0 && Math.hypot(o.x - c.x, o.z - c.z) < 8) && danger(S, {x: c.x + Math.sin(c.head) * 6, z: c.z + Math.cos(c.head) * 6}).d > 2 && r() < K.ram * dt * 3) I.ram = true; // the ring hits all around, so it need not aim
    if (S.mode === 'race') { I.mx *= K.pace; I.mz *= K.pace; }
    // in a race a ram is also a jump forward, when the road ahead is free
    if (S.mode === 'race' && c.ramCd <= 0 && c.ramT <= 0 && c.spinT <= 0 && Math.abs(wrap(bw - c.head)) < .2 && solidDist(S, c.x, c.z, Math.sin(c.head), Math.cos(c.head), 1) > 14 && danger(S, {x: c.x + Math.sin(c.head) * 9, z: c.z + Math.cos(c.head) * 9}).d > 3 && r() < K.ram * dt) I.ram = true;
    return I;
  }

  // the turbo drives by itself: full gas along the track, whatever the player does. No dice and no memory, so that a guest gets the same as the host
  function pilot(S, c, ram) {
    const g = GAME.goal(S, c), I = {mx: 0, mz: 0, ram: !!ram}; let want = g ? Math.atan2(g.x - c.x, g.z - c.z) : c.head;
    if (!c.air) { // steer against the slide, and look for room from where it slides to
      const v = Math.hypot(c.vx, c.vz), slip = .35, px = c.x + c.vx * .12, pz = c.z + c.vz * .12; if (v > 3) want = Math.atan2(Math.sin(want) * v - c.vx * slip, Math.cos(want) * v - c.vz * slip);
      let best = -1e9, bw = want; for (let i = -5; i <= 5; i++) { const w = want + i * .3, s = Math.cos(i * .3) * 2 - Math.max(0, 8 - solidDist(S, px, pz, Math.sin(w), Math.cos(w), S.rad * .9)) * .4; if (s > best) { best = s; bw = w; } }
      want = bw;
    }
    I.mx = Math.sin(want); I.mz = Math.cos(want); return I;
  }

  function step(S, inputs = {}, dt = DT) {
    if (S.over) return;
    const U = S.tune; S.t += dt;
    if (S.end && S.t >= S.end && !S.guess && !(S.mode === 'race' && S.game.at) && !GAME.extra(S)) return timeUp(S); // a guest waits until the host says so
    const q = S.t - S.ring, shut = MODES[S.mode].shut || S.end, W = S.wide; S.zone = q < 0 ? W : shut ? Math.max(14, W - q / (shut - S.ring) * (W - 14)) : q < 50 ? W - q / 50 * (W - 9) : q < 70 ? 9 : Math.max(0, 9 - (q - 70) * .5);
    POWER.step(S, dt); if (S.blocks.length && !S.guess) rebuild(S);
    const rain = !S.rules.ice && MAPS[S.map].rain, now = rain && S.t % rain.every;
    if (rain) { if (now >= rain.every - rain.bell && now - dt < rain.every - rain.bell) S.ev.push({k: 'bell'}); if (S.t >= rain.every && now < dt) S.ev.push({k: 'rain'}); }
    const span = MAPS[S.map].spans, turn = span && S.t % span.every, now2 = s => turn >= s && turn - dt < s; if (span) { if (now2(HIGH.OPEN1 - span.bell) || now2(HIGH.TURN - span.bell)) S.ev.push({k: 'bell'}); if (now2(HIGH.OPEN1) || now2(HIGH.TURN) || now2(HIGH.SHUT2)) S.ev.push({k: 'swing'}); }
    for (const c of S.carts) {
      if (!c.alive) { if (c.lives > 0 && (c.respT -= dt) <= 0) respawn(S, c); continue; }
      const own = c.hold > 0 ? STILL : !GAME.done(S, c) && inputs[c.id] || bot(S, c, dt), I = c.turboT > 0 && c.hold <= 0 ? pilot(S, c, own.ram) : own; c.hold = Math.max(0, c.hold - dt); c.mx = I.mx; c.mz = I.mz;
      c.prot = Math.max(0, c.prot - dt); c.immT = Math.max(0, c.immT - dt); if (!c.air || c.y > -HIGH.STEP) c.byT = Math.max(0, c.byT - dt); // whoever pushed you into a pit still gets the wreck when you are down
      c.ramT = Math.max(0, c.ramT - dt); c.hubT = Math.max(0, (c.hubT || 0) - dt); c.beatT = Math.max(0, (c.beatT || 0) - dt);
      const wasCd = c.ramCd; c.ramCd = Math.max((1 - RAMS) * U.ramCd, c.ramCd - dt * (c.chargeT > 0 ? CHARGE.ram : 1)); POWER.tick(c, dt);
      if ([0, -U.ramCd, -2 * U.ramCd].some(m => wasCd > m && c.ramCd <= m)) { c.beatT = BEAT; S.ev.push({k: 'beat', id: c.id}); } // a charge just filled: short window for a perfect ram
      let fx = Math.sin(c.head), fz = Math.cos(c.head), first = !c.on; c.turn = 0;
      // the floor under the cart; a ram over the wet or over oil slides on until dry floor, or until it is slow
      if (!c.air || first) c.on = floor(S, c.x, c.z); if (S.oil.length && c.y === 0 && POWER.oily(S, c.x, c.z)) { c.oilAt = S.t; c.on = c.on === 'ice' || c.on === 'fresh' ? 'fresh' : 'oil'; }
      c.slide = (c.on === 'wet' || c.on === 'oil') && Math.hypot(c.vx, c.vz) > 5 && (c.slide || c.ramT > 0);
      // off the oil the tires lose it bit by bit. A moment in the match and not a clock, so that a guest who plays the same steps again gets the same
      const F = FLOOR[under(c)], k = first ? 1 : 1 - Math.exp(-dt / EDGE), O = FLOOR.oil, old = (S.t - c.oilAt) / POWER.OIL.tires, sticky = !c.air && old > 0 && old < 1 && (c.on === 'dry' || c.on === 'wet');
      for (const [n, v, oil] of [['fDrag', F.drag, O.drag], ['fGrip', F.grip || U.grip, O.grip], ['fRam', F.ram || U.ramGrip, O.ram], ['fPush', F.push, O.push], ['fSpin', F.spin, O.spin]]) { const to = sticky ? oil + (v - oil) * old : v; c[n] = first ? to : c[n] + (to - c[n]) * k; }
      let drag = c.fDrag, grip = c.ramT > 0 ? c.fRam : c.fGrip; if ((c.air || c.ramT > 0) && I.ram) c.ramQ = true; // a ram in the air waits until you are down, and one during a ram until that ram is done
      if (c.spinT > 0) {
        c.spinT -= dt; c.head += c.spinDir * (4 + 9 * Math.max(0, c.spinT) / U.spin) * dt; drag = grip = c.fSpin;
        if (c.spinT <= 0) { c.spinT = 0; c.immT = 1; c.head = wrap(c.head); }
      } else {
        const m = Math.min(1, Math.hypot(I.mx, I.mz));
        if (m > .08) {
          const df = wrap(Math.atan2(I.mx, I.mz) - c.head), tr = (c.ramT > 0 && !c.slide ? U.ramTurn : TURN) * (c.heavyT > 0 ? HEAVY.turn : 1), by = clamp(df, -tr * dt, tr * dt); c.turn = by / dt; if (c.ramT > 0) c.arc += by; c.head = wrap(c.head + by);
          fx = Math.sin(c.head); fz = Math.cos(c.head);
          const a = U.speed * GAME.speed(S, c) * (c.turboT > 0 ? POWER.KINDS.turbo.speed : c.boostT > 0 ? BOOST.speed : 1) * 1.8 * c.fPush * m * Math.max(.25, Math.cos(df)); if (!c.air) { c.vx += fx * a * dt; c.vz += fz * a * dt; }
        }
        if ((I.ram || c.ramQ) && c.ramCd <= 0 && c.ramT <= 0 && !c.air) { const up = c.beatT > 0 ? PERFECT : 1; c.vx += fx * U.ram * up; c.vz += fz * U.ram * up; c.ramT = .45; c.ramCd += U.ramCd; c.ramQ = false; c.prot = 0; c.ramNo++; c.arc = 0; c.ramDrift = c.drift; c.ramUp = up; c.beatT = 0; S.ev.push({k: 'ram', id: c.id, perfect: up > 1}); if (c.shockT > 0 && !S.guess) wave(S, c); }
      }
      if (c.air) drag = grip = 0; else if (c.ramT <= 0) c.ramQ = false;
      let f = c.vx * fx + c.vz * fz, l = c.vx * fz - c.vz * fx; f *= Math.exp(-drag * dt); l *= Math.exp(-grip * dt);
      c.drift = (c.on === 'ice' || c.on === 'fresh') && c.spinT <= 0 && Math.abs(l) > STYLE.SIDE ? Math.min(2, c.drift + dt) : Math.max(0, c.drift - dt * 4);
      c.vx = f * fx + l * fz; c.vz = f * fz - l * fx; c.x += c.vx * dt; c.z += c.vz * dt;
      if (HIGH.move(S, c, dt) && !S.guess) { kill(S, c, c.byT > 0 ? c.by : -1, 'fall'); if (S.over) return; }
    }
    const L = S.carts.filter(c => c.alive);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (L[i].alive && L[j].alive) { hitCarts(S, L[i], L[j]); if (S.over) return; } // a cart that somebody landed on is gone
    if (!S.guess) for (const c of L) if (c.alive && c.gloveT > 0) punch(S, c);
    for (const c of L) {
      if (!c.alive) continue;
      solids(S, c); if (S.over) return;
      if (!c.alive) continue;
      const outside = Math.hypot(c.x - S.mid[0], c.z - S.mid[1]) > S.zone;
      if (outside && c.byT > 0) c.outBy = c.by; else if (!outside && c.out <= 0) c.outBy = -1;
      c.out = outside ? c.out + dt : Math.max(0, c.out - dt * 2);
      if (c.out > OUT) { kill(S, c, c.outBy, 'zone'); if (S.over) return; }
    }
    GAME.roll(S, dt); GAME.step(S, dt); if (root.CartFun) root.CartFun.step(S, dt);
  }

  function hitCarts(S, a, b) {
    let nx = b.x - a.x, nz = b.z - a.z; const d = Math.hypot(nx, nz) || .01;
    if (d >= S.rad * 2) return;
    const over = HIGH.touch(a, b); if (over !== 1) { if (over) stomp(S, over > 0 ? a : b, over > 0 ? b : a); return; }
    nx /= d; nz /= d; const o = (S.rad * 2 - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
    const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), cl = va + vb;
    if (cl <= 0) return;
    const hits = (c, v, s) => c.spinT <= 0 && v > 5 && (c.ramT > 0 || c.slide || c.jumpT > 0 || cl > 14) && Math.cos(c.head - Math.atan2(nx * s, nz * s)) > .6;
    const A = hits(a, va, 1), B = hits(b, vb, -1), ka = a.heavyT > 0 ? HEAVY.still : 1, kb = b.heavyT > 0 ? HEAVY.still : 1, ja = cl * 1.9 * ka / (ka + kb), jb = cl * 1.9 * kb / (ka + kb); // a heavy cart hardly moves
    a.vx -= nx * ja; a.vz -= nz * ja; b.vx += nx * jb; b.vz += nz * jb;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    if (mates(a, b)) { // a teammate is pushed, but never spins
      if (A !== B) { const w = A ? a : b, v = A ? b : a, s = A ? 1 : -1; v.vx += nx * s * S.tune.knock * .4; v.vz += nz * s * S.tune.knock * .4; w.ramT = 0; }
      if (cl > 4) S.ev.push({k: 'bump', x: mx, z: mz, v: cl, a: a.id, b: b.id});
      return;
    }
    if (cl > 4 && A === B) for (const [w, v] of [[a, b], [b, a]]) { const pts = STYLE.bump(S, w, v); if (pts) S.ev.push({k: 'airbump', id: v.id, by: w.id, pts}); } // nobody spins, but a bump in the air still pays
    if (A && B) { S.ev.push({k: 'clash', x: mx, z: mz, a: a.id, b: b.id}); shock(S, a, b, mx, mz); }
    else if (A || B) {
      const s = A ? 1 : -1; land(S, A ? a : b, A ? b : a, nx * s, nz * s, cl, mx, mz);
    } else if ((a.spinT > 0) !== (b.spinT > 0) && cl > 5) { // a spinning cart passes the spin on
      const w = a.spinT > 0 ? a : b, v = w === a ? b : a, s = w === a ? 1 : -1;
      if (w.by >= 0 && w.by !== v.id && !mates(w, v) && !mates(S.carts[w.by], v)) chain(S, w, v, nx * s, nz * s, cl, mx, mz);
      else if (cl > 4) S.ev.push({k: 'bump', x: mx, z: mz, v: cl});
    } else if (cl > 4) S.ev.push({k: 'bump', x: mx, z: mz, v: cl, a: a.id, b: b.id});
  }
  // clash shockwave: nearby carts fly out from the middle of the clash
  function shock(S, a, b, mx, mz) {
    for (const o of S.carts) {
      if (!o.alive || o === a || o === b) continue;
      if (HIGH.touch(a, o) !== 1 && HIGH.touch(b, o) !== 1) continue;
      const dx = o.x - mx, dz = o.z - mz, d = Math.hypot(dx, dz) || .01; if (d > RING) continue;
      const f = (1 - d / RING) * RINGK * (o.heavyT > 0 ? HEAVY.still : 1); o.vx += dx / d * f; o.vz += dz / d * f;
      S.ev.push({k: 'bump', x: o.x, z: o.z, v: f});
    }
  }
  // spinner was rammed by spinner.by; that cart gets the style and the wreck credit
  function chain(S, spinner, v, nx, nz, hard, x, z) {
    const w = S.carts[spinner.by]; if (!w) { S.ev.push({k: 'bump', x, z, v: hard}); return; }
    if (v.immT > 0 || v.prot > 0) { S.ev.push({k: 'bump', x, z, v: hard}); return; }
    if (v.shield > 0) { v.shield = 0; v.immT = .6; S.ev.push({k: 'block', id: v.id, by: w.id, x, z}); return; }
    const k = S.tune.knock * (v.heavyT > 0 ? HEAVY.still : 1);
    v.vx += nx * k; v.vz += nz * k; spinner.vx *= .5; spinner.vz *= .5;
    v.spinT = S.tune.spin; v.spinDir = v.vx * spinner.vz - v.vz * spinner.vx > 0 ? 1 : -1; v.by = w.id; v.byT = 2; w.bumps++;
    S.ev.push({k: 'spin', id: v.id, by: w.id, x, z, y: v.y, chain: 1, pts: STYLE.ram(S, w, v, false, true)}); GAME.rammed(S, w, v);
  }

  // a comes down on b: b is wrecked at once, and a bounces on over it. A shield, or a cart that just came back, holds. A guest only sees the spin until the host says so
  function stomp(S, a, b) {
    const v = Math.hypot(a.vx, a.vz) || 1, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, hard = Math.hypot(v, a.vy); a.vy = HIGH.HOP;
    if (!HIGH.stomps(a) || mates(a, b)) { S.ev.push({k: 'bump', x, z, y: b.y + 1, v: hard}); return; }
    const {vx, vz} = a; if (!land(S, a, b, vx / v, vz / v, hard, x, z)) return;
    a.vx = vx * .75; a.vz = vz * .75; if (!S.guess) kill(S, b, a.id, 'stomp');
  }
  // can the ring of c reach o
  const waved = (S, c, o) => o !== c && o.alive && o.spinT <= 0 && !mates(o, c) && Math.abs(o.y - c.y) < HIGH.TALL && Math.hypot(o.x - c.x, o.z - c.z) < POWER.KINDS.shock.r;
  // the Shockwave power-up: this ram sends out a ring, and every enemy near flies away from c. It counts as one ram, so two wrecks are a Two for one
  function wave(S, c) {
    const n = c.ramNo; c.shockT = 0; S.ev.push({k: 'wave', id: c.id, x: c.x, z: c.z, y: c.y});
    for (const o of S.carts) if (waved(S, c, o)) { const x = o.x - c.x, z = o.z - c.z, d = Math.hypot(x, z) || 1; c.ramNo = n; land(S, c, o, x / d, z / d, S.tune.knock, o.x - x / d * S.rad, o.z - z / d * S.rad, true); }
  }
  // in an arena: the nearest enemy straight ahead, with nothing in between
  function ahead(S, c, K) {
    if (c.spinT > 0) return null; const fx = Math.sin(c.head), fz = Math.cos(c.head); let best = null, bd = K.far;
    for (const o of S.carts) {
      if (o === c || !o.alive || o.spinT > 0 || o.prot > 0 || o.immT > 0 || mates(o, c) || Math.abs(o.y - c.y) >= HIGH.TALL) continue;
      const x = o.x - c.x, z = o.z - c.z, f = x * fx + z * fz, d = Math.hypot(x, z) || 1; if (f <= 0 || d >= bd || Math.abs(x * fz - z * fx) > K.wide || solidDist(S, c.x, c.z, x / d, z / d) < d) continue;
      best = o; bd = d;
    }
    return best;
  }
  // the boxing glove jumps out at the cart straight ahead. In a race that is the one whose slipstream c could use; it spins almost on the spot, so that c gets past. In an arena it flies away
  function punch(S, c) {
    const K = POWER.KINDS.glove, race = S.mode === 'race'; if (c.fistT > 0) return; const v = race ? GAME.lead(S, c) : ahead(S, c, K); if (!v || v.prot > 0 || v.immT > 0) return;
    const x = v.x - c.x, z = v.z - c.z, d = Math.hypot(x, z) || 1; if (race) c.gloveT = 0; else c.fistT = K.rest; S.ev.push({k: 'glove', a: c.id, b: v.id});
    land(S, c, v, x / d, z / d, S.tune.knock, v.x - x / d * S.rad, v.z - z / d * S.rad, true); if (v.spinT <= 0) return;
    if (race) { const s = K.side * (x * Math.cos(c.head) - z * Math.sin(c.head) < 0 ? -1 : 1); v.vx = v.vx * K.slow + z / d * s; v.vz = v.vz * K.slow - x / d * s; } else { const k = S.tune.knock * (K.hard - 1) * (v.heavyT > 0 ? HEAVY.still : 1); v.vx += x / d * k; v.vz += z / d * k; }
  }
  // w hits v, which flies off along n. True when v really got it. ball: it was the glove or the shockwave of w, not its bumper
  function land(S, w, v, nx, nz, hard, x, z, ball = false) {
    if (v.immT > 0 || v.prot > 0) { S.ev.push({k: 'bump', x, z, v: hard}); return; }
    if (v.shield > 0) { // the shield breaks, and the one who rammed bounces off
      v.shield = 0; v.immT = .6; if (!ball) { w.vx -= nx * S.tune.knock * .8; w.vz -= nz * S.tune.knock * .8; w.ramT = 0; }
      S.ev.push({k: 'block', id: v.id, by: w.id, x, z}); return;
    }
    const k = S.tune.knock * (w.ramUp || 1) * (w.heavyT > 0 && !ball ? HEAVY.push : 1) * (v.heavyT > 0 ? HEAVY.still : 1);
    v.vx += nx * k; v.vz += nz * k; if (ball) w.ramNo++; else { w.vx *= .5; w.vz *= .5; w.ramT = 0; }
    v.spinT = S.tune.spin; v.spinDir = v.vx * w.vz - v.vz * w.vx > 0 ? 1 : -1; v.by = w.id; v.byT = 2; w.bumps++;
    const ram = STYLE.ram(S, w, v, ball), hit = !ball && w.paid[v.id] === S.t ? STYLE.flank(S, w, v) : {pts: 0, kind: ''}; S.ev.push({k: 'spin', id: v.id, by: w.id, x, z, y: v.y, air: !ball && w.jumpT > 0, pts: ram + hit.pts, flank: hit.kind}); GAME.rammed(S, w, v);
    return true;
  }

  function bounce(S, c, nx, nz, e, kick = 0) {
    const v = c.vx * nx + c.vz * nz; if (v >= 0) return;
    const j = -v * (1 + e) + kick; c.vx += nx * j; c.vz += nz * j;
    if (v < -4 || kick) S.ev.push({k: kick ? 'pylon' : 'wall', x: c.x - nx * S.rad, z: c.z - nz * S.rad, v: -v});
  }
  function solids(S, c) {
    const M = MAPS[S.map];
    for (let i = 0; i < 3; i++) { // in a corner a cart touches more than one wall
      const w = near(S.map, c.x, c.z), o = S.rad - w.d; if (o <= 1e-6) break;
      c.x += w.nx * o; c.z += w.nz * o;
      if (w.kind === 1 && c.vx * w.nx + c.vz * w.nz < -1) { // the red shock walls: only a cart that was just rammed and comes in hard is lost here
        if (c.byT > 0 && -(c.vx * w.nx + c.vz * w.nz) >= CRASH) { kill(S, c, c.by, 'crash'); return; }
        S.ev.push({k: 'zap', id: c.id, x: c.x, z: c.z});
      }
      bounce(S, c, w.nx, w.nz, .6);
    }
    for (const b of S.walls) {
      if (c.y > HIGH.BOX - HIGH.STEP) break; // high enough to go over them
      const px = clamp(c.x, b[0] - b[2] / 2, b[0] + b[2] / 2), pz = clamp(c.z, b[1] - b[3] / 2, b[1] + b[3] / 2);
      let nx = c.x - px, nz = c.z - pz; const d = Math.hypot(nx, nz);
      if (d >= S.rad) continue;
      // a cart that was rammed goes through a block and loses speed. A guest does not know who rammed, but sees the spin
      if (b[5] !== undefined && (c.byT > 0 || S.guess && c.spinT > 0) && Math.hypot(c.vx, c.vz) > BREAK && c.vx * (b[0] - c.x) + c.vz * (b[1] - c.z) > 0) { smash(S, b[5], px, pz, c); c.vx *= .7; c.vz *= .7; continue; }
      if (d < 1e-4) { nx = c.x - b[0] || 1; nz = 0; c.x = b[0] + Math.sign(nx) * (b[2] / 2 + S.rad); nx = Math.sign(nx); }
      else { nx /= d; nz /= d; const o = c.jumpT > 0 ? Math.min(S.rad, d + .2) : S.rad; c.x = px + nx * o; c.z = pz + nz * o; }
      if (b[4] && c.byT > 0 && c.vx * nx + c.vz * nz < 0) c.pin = true; const inn = c.vx * nx + c.vz * nz; bounce(S, c, nx, nz, .6, b[4]);
      if (M.hub && M.hub.box !== undefined && b[0] === M.boxes[M.hub.box][0] && b[1] === M.boxes[M.hub.box][1] && inn < -3) hubHit(S, c, b[0], b[1]);
    }
    for (let i = 0; i < M.posts.length; i++) {
      const p = M.posts[i];
      if (c.y >= HIGH.POST && p[2] < 2) continue; // over it, but not over the merry-go-round
      let nx = c.x - p[0], nz = c.z - p[1]; const d = Math.hypot(nx, nz) || .01, r = p[2] + S.rad;
      if (d >= r) continue;
      nx /= d; nz /= d; c.x = p[0] + nx * r; c.z = p[1] + nz * r;
      const v = c.vx * nx + c.vz * nz; if (v < 0 && c.byT > 0) c.pin = true; bounce(S, c, nx, nz, .6, 5);
      if (p[3] && v < 0) { c.vx += nz * p[3] * 6; c.vz -= nx * p[3] * 6; } // a brush also throws you the way it turns
      if (M.hub && M.hub.posts && M.hub.posts.includes(i) && v < -3) hubHit(S, c, p[0], p[1]);
    }
    const m = machine(S.map, S.t);
    if (m) { // nobody stops the ice machine; it shoves you out of the way
      const u = MAPS[S.map].machine, rx = c.x - m.x, rz = c.z - m.z, f = rx * m.dx + rz * m.dz, l = rx * m.dz - rz * m.dx;
      const pf = clamp(f, -u.long / 2, u.long / 2), pl = clamp(l, -u.wide / 2, u.wide / 2); let nf = f - pf, nl = l - pl, d = Math.hypot(nf, nl);
      if (d < S.rad) {
        if (d < 1e-4) { nf = 0; nl = l < 0 ? -1 : 1; d = -(u.wide / 2 - Math.abs(l)); } else { nf /= d; nl /= d; }
        const nx = nf * m.dx + nl * m.dz, nz = nf * m.dz - nl * m.dx, o = S.rad - d; c.x += nx * o; c.z += nz * o;
        c.vx -= m.dx * u.speed; c.vz -= m.dz * u.speed; bounce(S, c, nx, nz, .6); c.vx += m.dx * u.speed; c.vz += m.dz * u.speed;
      }
    }
  }
  function hubHit(S, c, x, z) {
    if (S.guess || !S.hub || c.hubT > 0) return;
    c.hubT = HUBGAP; S.hub.n++; S.ev.push({k: 'hub', n: S.hub.n, x, z, id: c.id});
    if (S.hub.n >= HUB) { const kinds = Object.keys(POWER.KINDS).filter(k => !POWER.KINDS[k].big && !POWER.KINDS[k].race && !POWER.KINDS[k].paint); POWER.pop(S, kinds[rand(S) * kinds.length | 0]); }
  }
  root.CartSim = {MODES, room: solidDist, rand, kill, timeUp, danger, free, ranks, pick, teamKills, mates, RAD, OUT, HOLD, LIVES, DT, TURN, TUNE, RAMS, BEAT, PERFECT, RING, HUB, rams, create, copy, setBlocks, step, bot, wrap, clamp};
})(typeof window !== 'undefined' ? window : globalThis);
