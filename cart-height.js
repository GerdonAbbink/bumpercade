// Height: ramps you jump from, pits you fall into, and landing. Only rules, no drawing. Needs cart-maps.js, cart-style.js and cart-power.js. Loaded before cart-sim.js.
// A map can have ramps: x, z, width, depth, the way up (x, z), and how high the low and the high end are;
// and pits: x, z, width, depth, how deep, and the way out (x, z) if a ramp leads out of it;
// and spans: two bridges over the canal (a long pit along z) that open for a ship, see tilt;
// and decks: x, z, width, depth, how high, and 1 if it is a bridge that you can drive under. A ramp leads up to the edge of a deck, straight on.
(function (root) {
  'use strict';
  const {MAPS} = root.CartMaps, STYLE = root.CartStyle;
  const FALL = 30, DROP = 6; // how hard carts fall; a pit deeper than DROP is a wreck, any other pit is only a landing
  const SOAR = 15.5, LIFT = 7, LIGHT = 22; // leave a ramp in a ram, or still faster than SOAR after it, and you fly: at least LIFT up, and you fall only this hard until you land
  const STEP = .3, SLIDE = .2; // a cart still gets over an edge this high; how far an edge can push a cart in one step
  const TALL = 1.7, OVER = .6, BOX = 1.6, POST = 2.2; // carts touch until one is TALL higher; from OVER it is on top; how high low walls and bumper posts are
  const JUMP = .35, HOP = 6, FAST = 5; // seconds after landing in which a hit still counts as a jump; how hard you bounce off a cart you land on; how fast you have to go for that
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), inside = (q, x, z) => Math.abs(x - q[0]) <= q[2] / 2 && Math.abs(z - q[1]) <= q[3] / 2;
  const long = r => r[4] ? r[2] : r[3], slope = r => (r[7] - r[6]) / long(r);
  // how high a ramp is at a spot on it
  const rise = (r, x, z) => r[6] + (r[7] - r[6]) * clamp(((x - r[0]) * r[4] + (z - r[1]) * r[5]) / long(r) + .5, 0, 1);
  const hilly = map => !!(MAPS[map].ramps || MAPS[map].pits), CLEAR = 2; // CLEAR: how much room a cart needs to drive under a bridge
  const under = (d, y) => !!d[5] && y < d[4] - CLEAR; // low enough to go under this deck
  // how high the deck is on which something at height y stands, or 0
  const deckAt = (map, x, z, y = 99) => { let h = 0; for (const d of MAPS[map].decks || []) if (d[4] > h && d[4] <= y + STEP + .05 && inside(d, x, z)) h = d[4]; return h; };

  /* ---------- the bridges over the canal, and the ship ---------- */
  // Each bridge is two leaves that turn up at the banks. Only the clock decides, so online everybody has the same. Twice a round of `every` seconds a bridge opens: the ship comes in through the first, waits in the middle,
  // and goes out through the second, which opens while the first one comes down. So you can always cross one of them, and in between the leaves are ramps. The next ship comes from the other side
  const UP = 1.25, SWING = 5, OPEN1 = 5, TURN = 16, SHUT2 = 27, STEEP = .95, PULL = 15, TIP = .7, CATCH = 1.2; // UP: how far a leaf turns, in radians, in SWING seconds. OPEN1, TURN, SHUT2: when in a round. STEEP: from here nobody can drive up. PULL: how hard a leaf pulls you back down. TIP: so far past the end of a leaf your wheels still hold; CATCH: a leaf this much higher still picks you up
  const SHIP = {long: 15, wide: 5.2, high: 1, cabin: 3.8, roof: 3.1, sea: -1.3}, WAY = [[0, -88, 6], [9, -35, 6], [15, 0, 0], [20.4, 0, 0], [27, 34, 7], [38, 88, 5]]; // cabin: how much of the ship it takes, at the back. WAY: at which second of a round the ship is where, and how fast
  const smooth = k => (k = clamp(k, 0, 1), k * k * (3 - 2 * k)), turnOf = (M, t) => Math.floor(t / M.spans.every) % 2 ? -1 : 1; // turnOf: which way the ship sails along z
  // how far bridge i is open at time t, in radians. 0 is flat
  function tilt(map, i, t) { const M = MAPS[map], u = t % M.spans.every, first = M.spans.at[i] * turnOf(M, t) < 0; return UP * (first ? smooth((u - OPEN1) / SWING) - smooth((u - TURN) / SWING) : smooth((u - TURN) / SWING) - smooth((u - SHUT2) / SWING)); }
  // the ship: where its middle is along z, which way it sails, and how fast
  function ship(map, t) {
    const M = MAPS[map]; if (!M.spans) return null; const way = turnOf(M, t), u = t % M.spans.every, i = Math.max(0, WAY.findIndex(w => w[0] > u) - 1), [a, p, v] = WAY[i], [b, q, w] = WAY[i + 1], d = b - a, k = (u - a) / d, K = 1 - k;
    return {way, z: way * (p * K * K * (1 + 2 * k) + q * k * k * (3 - 2 * k) + d * (v * k * K * K - w * k * k * K)), v: way * ((q - p) * 6 * k * K / d + v * K * (1 - 3 * k) + w * k * (3 * k - 2))};
  }
  const onShip = (map, x, z, t) => { const s = ship(map, t); return s && Math.abs(x) < SHIP.wide / 2 && Math.abs(z - s.z) < SHIP.long / 2 ? s : null; };
  const aft = (s, z) => SHIP.cabin - SHIP.long / 2 - (z - s.z) * s.way; // how far inside the cabin, or below 0
  // the leaf at a spot, as a ramp that goes up to the middle of the canal; its last value is the number of the bridge
  function leafAt(map, x, z, t) {
    const M = MAPS[map]; if (!M.spans) return undefined; const i = M.spans.at.findIndex(b => Math.abs(z - b) <= M.spans.wide / 2), half = M.pits[0][2] / 2; if (i < 0 || Math.abs(x) >= half) return undefined;
    const a = tilt(map, i, t), l = half * Math.cos(a), s = x < 0 ? -1 : 1; if (half - Math.abs(x) > l + TIP) return undefined;
    return [s * (half - l / 2), M.spans.at[i], l, M.spans.wide, -s, 0, 0, half * Math.sin(a), i];
  }
  // can something that is s seconds away from bridge i still drive over it?
  const flat = (S, i, s = 0) => tilt(S.map, i, S.t + s) < .2 && tilt(S.map, i, S.t + s + 1.3) < .35;
  // the deep water of a map as boxes, for the bots: the canal without the bridges that are down. c: who asks, a bridge far away must still be down by then
  function gaps(S, c) {
    const M = MAPS[S.map]; if (!M.spans) return M.pits || []; const [x, z, w, d, ...r] = M.pits[0], cut = M.spans.at.filter((b, i) => c ? flat(S, i, Math.hypot(Math.max(0, Math.abs(c.x) - w / 2), c.z - b) / 9) : tilt(S.map, i, S.t) < .4).sort((a, b) => a - b), out = []; let from = z - d / 2;
    for (const b of cut) { out.push([x, (from + b - M.spans.wide / 2) / 2, w, b - M.spans.wide / 2 - from, ...r]); from = b + M.spans.wide / 2; } out.push([x, (from + z + d / 2) / 2, w, z + d / 2 - from, ...r]); return out;
  }
  const over = (S, x, X) => !!MAPS[S.map].spans && x * X < 0; // is the canal between them
  // what a bot does about the canal: get off a leaf or the ship, or wait for a bridge. {x, z, ram} where to drive now, or null
  function cross(S, c, X) {
    const M = MAPS[S.map]; if (!M.spans) return null; const half = M.pits[0][2] / 2, r = leafAt(S.map, c.x, c.z, S.t), side = Math.sign(c.x) || 1;
    if (r && !c.air) { const a = tilt(S.map, r[8], S.t), go = a < .7 && Math.abs(c.vx) > 5 ? Math.sign(c.vx) : a > .1 ? side : 0; return go ? {x: go * (half + 5), z: r[1], now: true, ram: a > .25 && go !== side && Math.abs(c.x) < half - 1.5} : null; } // fast enough: on and over, else back down
    if (!c.air && c.y > .5 && onShip(S.map, c.x, c.z, S.t)) return {x: side * (half + 4), z: c.z, now: true, ram: true};
    if (!over(S, c.x, X) || M.spans.at.some((b, i) => flat(S, i, Math.hypot(Math.abs(c.x) - half, c.z - b) / 9))) return null;
    const next = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(s => M.spans.at.findIndex((_, i) => flat(S, i, s))).find(i => i >= 0) ?? 0; return {x: side * (half + 5), z: M.spans.at[next]};
  }

  const rampAt = (map, x, z, t = 0) => (MAPS[map].ramps || []).find(r => inside(r, x, z)) || leafAt(map, x, z, t), pitAt = (map, x, z) => (MAPS[map].pits || []).find(p => inside(p, x, z));
  // how high the floor is under something that is at height y. What is too high above y does not count, that is a wall
  // t: the time, for the bridges and the ship
  function ground(map, x, z, y = 99, boxes = [], t = 0) {
    if (!hilly(map)) return 0;
    const r = rampAt(map, x, z, t); if (r) { const h = rise(r, x, z); if (h <= y + (r.length > 8 ? CATCH : STEP + .05)) return h; }
    const s = MAPS[map].spans && y > SHIP.high - STEP - .05 && onShip(map, x, z, t); if (s) return aft(s, z) > 0 && y > SHIP.roof - STEP ? SHIP.roof : SHIP.high;
    const p = pitAt(map, x, z); if (p) return -p[4]; const up = deckAt(map, x, z, y); if (up) return up;
    return y > BOX - STEP && boxes.some(b => inside(b, x, z)) ? BOX : 0;
  }
  // where something lies that you can pick up: on the floor, or floating over a deep pit so that you have to jump for it
  const rest = (map, x, z) => deep(map, x, z) ? 1.2 : ground(map, x, z);
  const deep = (map, x, z) => { const p = pitAt(map, x, z); return !!p && p[4] > DROP && !rampAt(map, x, z); };

  // is there a bridge over this spot, or so close that it hides who drives here?
  const roofed = (map, x, y, z, more = 4.5) => (MAPS[map].decks || []).some(d => under(d, y) && Math.abs(x - d[0]) < d[2] / 2 + more && Math.abs(z - d[1]) < d[3] / 2 + more);

  function life(c) { Object.assign(c, {y: 0, vy: 0, air: false, airT: 0, jumpT: 0, ramQ: false, fly: false}); }

  // After a cart moved: up a ramp, off an edge, through the air, or down on the floor. Gives true when it fell too deep
  function move(S, c, dt) {
    if (!hilly(S.map)) return false;
    edges(S, c);
    const g = ground(S.map, c.x, c.z, c.y, S.walls, S.t);
    if (!c.air) {
      c.jumpT = Math.max(0, c.jumpT - dt);
      if (g >= c.y - STEP) { const r = rampAt(S.map, c.x, c.z, S.t); if (MAPS[S.map].spans) ride(S, c, r, dt); c.y = g; c.vy = r ? (c.vx * r[4] + c.vz * r[5]) * slope(r) : 0; c.tan = r ? slope(r) : 0; return false; }
      // no floor any more: the speed up the ramp becomes the jump
      const k = 1 / Math.hypot(1, c.vy > 0 ? c.tan : 0); c.vx *= k; c.vz *= k; c.fly = c.vy > 0 && (c.ramT > 0 || c.vy > c.tan * SOAR || !!MAPS[S.map].spans && Math.abs(c.x) < MAPS[S.map].pits[0][2] / 2 && c.vy > 3); // off a bridge that opens everybody flies
       c.vy = c.fly ? Math.max(LIFT, c.vy * k) : Math.max(0, c.vy) * k; c.air = true; c.airT = 0; c.jumpT = JUMP;
      S.ev.push({k: 'jump', id: c.id, v: c.vy});
    }
    c.airT += dt; c.vy -= (c.fly ? LIGHT : FALL) * dt; c.y += c.vy * dt; if (c.y > g) return false;
    const p = g < 0 && pitAt(S.map, c.x, c.z);
    if (p && p[4] > DROP && g === -p[4]) { c.y = g; c.vy = 0; return true; }
    S.ev.push({k: 'land', id: c.id, v: -c.vy, y: g}); c.y = g; c.vy = 0; c.air = c.fly = false;
    const pts = STYLE.fly(S, c, c.airT); if (pts) S.ev.push({k: 'float', id: c.id, pts});
    return false;
  }
  // on a leaf you slide down to the bank, and when it is too steep you have no choice. The ship takes you along
  function ride(S, c, r, dt) {
    if (r && r.length > 8) { const a = tilt(S.map, r[8], S.t); c.vx -= r[4] * PULL * Math.sin(a) * Math.cos(a) * dt; if (a > STEEP && c.vx * r[4] > -10) c.vx = -r[4] * 10; return; }
    const s = !r && c.y >= SHIP.high && onShip(S.map, c.x, c.z, S.t); if (!s) return; c.z += s.v * dt;
    const o = aft(s, c.z) + S.rad; if (o > 0 && c.y < SHIP.roof - STEP) push(S, c, 0, s.way, o); // out of the cabin
  }
  // the side of a ramp and the wall of a pit stop a cart that is too low to get over it
  function edges(S, c) {
    const M = MAPS[S.map];
    for (const r of M.ramps || []) {
      const px = clamp(c.x, r[0] - r[2] / 2, r[0] + r[2] / 2), pz = clamp(c.z, r[1] - r[3] / 2, r[1] + r[3] / 2); let nx = c.x - px, nz = c.z - pz; const d = Math.hypot(nx, nz);
      if (d >= S.rad || rise(r, px, pz) <= c.y + STEP) continue;
      if (d < 1e-4) { nx = r[4]; nz = r[5]; } else { nx /= d; nz /= d; } // somehow under it: out at the back
      push(S, c, nx, nz, S.rad - d);
    }
    const on = M.decks && rampAt(S.map, c.x, c.z), up = on && rise(on, c.x, c.z) <= c.y + STEP; // on a ramp the deck at its end is no wall
    for (const k of up ? [] : M.decks || []) {
      if (k[4] <= c.y + STEP || under(k, c.y)) continue; const px = clamp(c.x, k[0] - k[2] / 2, k[0] + k[2] / 2), pz = clamp(c.z, k[1] - k[3] / 2, k[1] + k[3] / 2); let nx = c.x - px, nz = c.z - pz; const d = Math.hypot(nx, nz); if (d >= S.rad) continue;
      if (d < 1e-4) { c.y = k[4]; c.vy = 0; c.air = c.fly = false; continue; } // somehow squeezed into it: put it on top
      push(S, c, nx / d, nz / d, S.rad - d);
    }
    if (M.spans && c.y < 2) for (const [i, b] of M.spans.at.entries()) { // a bridge that stands open is a wall on the bank
      const half = M.pits[0][2] / 2, s = Math.sign(c.x), d = Math.abs(c.x) - half; if (d < 0 || d >= S.rad || Math.abs(c.z - b) > M.spans.wide / 2 + .5 || tilt(S.map, i, S.t) < STEEP) continue; push(S, c, s, 0, S.rad - d);
    }
    if (c.y > -STEP) return;
    for (const p of M.pits || []) if (Math.abs(c.x - p[0]) < p[2] / 2 + S.rad && Math.abs(c.z - p[1]) < p[3] / 2 + S.rad) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (p[5] === -nx && p[6] === -nz && (nx ? p[5] : p[6])) continue; // here a ramp leads out
      const o = S.rad - ((c.x - p[0]) * nx + (c.z - p[1]) * nz + (nx ? p[2] : p[3]) / 2); if (o > 0) push(S, c, nx, nz, o);
    }
  }
  function push(S, c, nx, nz, o) {
    o = Math.min(o, SLIDE); c.x += nx * o; c.z += nz * o; const v = c.vx * nx + c.vz * nz; if (v >= 0) return;
    c.vx -= nx * v * 1.4; c.vz -= nz * v * 1.4; if (v < -4) S.ev.push({k: 'wall', x: c.x - nx * S.rad, z: c.z - nz * S.rad, y: c.y, v: -v});
  }

  // how two carts that are over each other touch: 0 not at all, 1 side by side, 2 when a comes down on b, -2 when b comes down on a
  function touch(a, b) {
    const d = a.y - b.y; if (Math.abs(d) < OVER) return 1;
    if (Math.abs(d) >= TALL) return 0; const [up, k] = d > 0 ? [a, 2] : [b, -2]; return up.air && up.vy <= 0 ? k : 0;
  }
  // can this cart hit by landing? A cart that spins, or only drops off an edge, can not
  const stomps = c => c.spinT <= 0 && Math.hypot(c.vx, c.vz) > FAST;

  /* ---------- for the bots ---------- */
  const gap = (map, x, z, X, Z, list = MAPS[map].pits || []) => list.find(p => { // the deep pit between two spots
    if (p[4] <= DROP) return false; let a = 0, b = 1;
    for (const [s, e, m, h] of [[x, X, p[0], p[2] / 2], [z, Z, p[1], p[3] / 2]]) { const d = e - s; if (Math.abs(d) < 1e-6) { if (Math.abs(s - m) > h) return false; continue; } const u = (m - h - s) / d, v = (m + h - s) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
    return a < b;
  });
  const RUN = 6.5, FLOW = 7.5; // how far before the edge of a gap a bot starts its ram, and how fast it has to go by then
  // The way over a gap to X, Z: {x, z} where to drive now, jump: it is on its way up the ramp, ram: ram now. null: there is nothing in between
  // On a map with decks: the way to X, Z at height Y. {x, z} where to drive now, or null when you can go straight, also down over an edge
  const LEAD = 2.5; // how far before a ramp a bot turns onto it
  function climb(S, c, X, Z, Y) {
    const on = (MAPS[S.map].ramps || []).find(r => inside(r, c.x, c.z)), end = (r, s, more) => [r[0] + r[4] * s * (r[2] / 2 + more), r[1] + r[5] * s * (r[3] / 2 + more)], side = r => r[4] ? c.z - r[1] : c.x - r[0];
    if (on && on[7] > c.y + .05 && Y > on[7] - 1) { const [x, z] = end(on, 1, 3); return {x, z, on: true}; } if (Y - c.y < TALL - .5) return null; // on: on its way up
    let best = null, bd = 1e9; for (const r of MAPS[S.map].ramps || []) {
      if (Math.abs(r[7] - Y) > 1 && !rampAt(S.map, X, Z)) continue; const [bx, bz] = end(r, -1, LEAD), [tx, tz] = end(r, 1, 1), d = Math.hypot(bx - c.x, bz - c.z) + long(r) + Math.hypot(X - tx, Z - tz) + (over(S, r[0], X) ? 99 : 0); if (d < bd) { bd = d; best = r; }
    }
    if (!best) return null; const wide = best[4] ? best[3] : best[2], low = (c.x - best[0]) * best[4] + (c.z - best[1]) * best[5] < -long(best) / 2;
    const [x, z] = low && Math.abs(side(best)) < wide / 2 - S.rad ? end(best, 1, 3) : end(best, -1, LEAD); return {x, z, up: best};
  }
  function way(S, c, X, Z) {
    if (!MAPS[S.map].pits || MAPS[S.map].spans) return null;
    const own = pitAt(S.map, c.x, c.z); if (own && own[4] <= DROP && c.y < -STEP) return {x: own[0] + own[5] * (own[2] / 2 + 3), z: own[1] + own[6] * (own[3] / 2 + 3), out: true}; // out of the low part first
    const p = gap(S.map, c.x, c.z, X, Z); if (!p) return null;
    const ax = p[2] < p[3], side = Math.sign(ax ? c.x - p[0] : c.z - p[1]) || 1; let best = null, bd = 1e9; // the gap is narrow along x, or along z
    for (const r of MAPS[S.map].ramps || []) {
      if ((ax ? r[4] : r[5]) !== -side || Math.sign(ax ? r[0] - p[0] : r[1] - p[1]) !== side || r[7] <= 0) continue;
      const tx = r[0] + r[4] * r[2] / 2, tz = r[1] + r[5] * r[3] / 2, f = (tx - c.x) * r[4] + (tz - c.z) * r[5], l = ax ? c.z - r[1] : c.x - r[0]; // how far it still is, and how far beside the middle
      const lined = Math.abs(l) < 1.3 && Math.cos(c.head - Math.atan2(r[4], r[5])) > .9, v = c.vx * r[4] + c.vz * r[5];
      if (f > 0 && f < 5 && Math.abs(l) < 2.4 && v > 14 || lined && f > 0 && f < RUN + 3 && (c.ramCd <= 0 || c.ramT > 0 && v > 9)) return {x: tx + r[4] * 6, z: tz + r[5] * 6, jump: true, ram: f < RUN && f > 2.5 && c.ramCd <= 0 && v > FLOW};
      const sx = tx - r[4] * (RUN + 4), sz = tz - r[5] * (RUN + 4), on = f > RUN + 1 && Math.abs(l) < 1.3, d = Math.hypot(c.x - sx, c.z - sz) + Math.hypot(tx - X, tz - Z);
      if (c.ramCd < 1.2 && d < bd) { bd = d; best = on ? {x: tx, z: tz} : {x: sx, z: sz}; }
    }
    for (const s of [1, -1]) { // or around it, over a bridge
      const e = (ax ? p[3] : p[2]) / 2, over = s * (ax ? c.z - p[1] : c.x - p[0]) > e + 1, q = (over ? -side : side) * ((ax ? p[2] : p[3]) / 2 + 2), x = ax ? p[0] + q : p[0] + s * (e + 3.5), z = ax ? p[1] + s * (e + 3.5) : p[1] + q, d = Math.hypot(x - c.x, z - c.z) + Math.hypot(x - X, z - Z); if (d < bd) { bd = d; best = {x, z}; }
    }
    return best;
  }
  // it slides towards a gap: time to turn away
  const slips = (S, c) => !c.air && Math.hypot(c.vx, c.vz) > 4 && !!gap(S.map, c.x, c.z, c.x + c.vx * .45, c.z + c.vz * .45, gaps(S));
  // A loose ramp with a cart behind it: drive up, ram, and land on that cart. Gives {x, z, ram}, or null
  function leap(S, c, T) {
    if (MAPS[S.map].decks || c.ramCd > .4 && c.ramT <= 0 || T.air) return null;
    for (const r of MAPS[S.map].ramps || []) {
      const top = [r[0] + r[4] * r[2] / 2, r[1] + r[5] * r[3] / 2]; if (r[6] < 0 || deep(S.map, top[0] + r[4], top[1] + r[5])) continue;
      const at = o => [(top[0] - o.x) * r[4] + (top[1] - o.z) * r[5], r[4] ? o.z - r[1] : o.x - r[0]], [f, l] = at(c), [tf, tl] = at({x: T.x + T.vx * .5, z: T.z + T.vz * .5});
      if (f < 0 || f > 11 || Math.abs(l) > 1 + f * .3 || tf > -8 || tf < -20 || Math.abs(tl) > 3) continue;
      const ok = Math.abs(l) < 1.6 && Math.cos(c.head - Math.atan2(r[4], r[5])) > .92; return f < 5 && !ok ? null : {x: top[0] + r[4] * (ok ? 4 : -2), z: top[1] + r[5] * (ok ? 4 : -2), ram: ok && f < 4 + (tf + 20) * -.1};
    }
    return null;
  }
  root.CartHeight = {UP, SWING, OPEN1, TURN, SHUT2, STEEP, SHIP, tilt, ship, onShip, leafAt, flat, gaps, over, cross, rest, leap, slips, DROP, STEP, under, roofed, deckAt, climb, TALL, BOX, POST, JUMP, HOP, FALL, RUN, hilly, inside, long, slope, rise, rampAt, pitAt, ground, deep, life, move, touch, stomps, gap, way};
})(typeof window !== 'undefined' ? window : globalThis);
