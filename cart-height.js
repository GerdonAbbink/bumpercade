// Height: ramps you jump from, pits you fall into, and landing. Only rules, no drawing. Needs cart-maps.js, cart-style.js and cart-power.js. Loaded before cart-sim.js.
// A map can have ramps: x, z, width, depth, the way up (x, z), and how high the low and the high end are;
// and pits: x, z, width, depth, how deep, and the way out (x, z) if a ramp leads out of it;
// and locks: gates at the foot of some ramps, see shut;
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
  const rampAt = (map, x, z) => (MAPS[map].ramps || []).find(r => inside(r, x, z)), pitAt = (map, x, z) => (MAPS[map].pits || []).find(p => inside(p, x, z));
  // how high the floor is under something that is at height y. What is too high above y does not count, that is a wall
  function ground(map, x, z, y = 99, boxes = []) {
    if (!hilly(map)) return 0;
    const r = rampAt(map, x, z); if (r) { const h = rise(r, x, z); if (h <= y + STEP + .05) return h; }
    const p = pitAt(map, x, z); if (p) return -p[4]; const up = deckAt(map, x, z, y); if (up) return up;
    return y > BOX - STEP && boxes.some(b => inside(b, x, z)) ? BOX : 0;
  }
  // where something lies that you can pick up: on the floor, or floating over a deep pit so that you have to jump for it
  const rest = (map, x, z) => deep(map, x, z) ? 1.2 : ground(map, x, z);
  const deep = (map, x, z) => { const p = pitAt(map, x, z); return !!p && p[4] > DROP && !rampAt(map, x, z); };

  // the lock gates: which ramps are shut at time t, and the gate of a ramp as a box: x, z, width, depth. Only the clock decides, so online everybody has the same
  const GATE = 2.4, THICK = .8, shut = (map, t) => { const L = MAPS[map].locks; return L ? L.sets[Math.floor(t / L.every) % L.sets.length] : []; };
  const gateOf = r => { const l = long(r) / 2 + .1; return [r[0] - r[4] * l, r[1] - r[5] * l, r[4] ? THICK : r[2], r[4] ? r[3] : THICK]; };
  const gates = (S, y = 0) => y > GATE ? [] : shut(S.map, S.t).map(i => gateOf(MAPS[S.map].ramps[i]));

  // is there a bridge over this spot, or so close that it hides who drives here?
  const roofed = (map, x, y, z, more = 4.5) => (MAPS[map].decks || []).some(d => under(d, y) && Math.abs(x - d[0]) < d[2] / 2 + more && Math.abs(z - d[1]) < d[3] / 2 + more);

  function life(c) { Object.assign(c, {y: 0, vy: 0, air: false, airT: 0, jumpT: 0, ramQ: false, fly: false}); }

  // After a cart moved: up a ramp, off an edge, through the air, or down on the floor. Gives true when it fell too deep
  function move(S, c, dt) {
    if (!hilly(S.map)) return false;
    edges(S, c);
    const g = ground(S.map, c.x, c.z, c.y, S.walls);
    if (!c.air) {
      c.jumpT = Math.max(0, c.jumpT - dt);
      if (g >= c.y - STEP) { const r = rampAt(S.map, c.x, c.z); c.y = g; c.vy = r ? (c.vx * r[4] + c.vz * r[5]) * slope(r) : 0; c.tan = r ? slope(r) : 0; return false; }
      // no floor any more: the speed up the ramp becomes the jump
      const k = 1 / Math.hypot(1, c.vy > 0 ? c.tan : 0); c.vx *= k; c.vz *= k; c.fly = c.vy > 0 && (c.ramT > 0 || c.vy > c.tan * SOAR); c.vy = c.fly ? Math.max(LIFT, c.vy * k) : Math.max(0, c.vy) * k; c.air = true; c.airT = 0; c.jumpT = JUMP;
      S.ev.push({k: 'jump', id: c.id, v: c.vy});
    }
    c.airT += dt; c.vy -= (c.fly ? LIGHT : FALL) * dt; c.y += c.vy * dt; if (c.y > g) return false;
    const p = g < 0 && pitAt(S.map, c.x, c.z);
    if (p && p[4] > DROP && g === -p[4]) { c.y = g; c.vy = 0; return true; }
    S.ev.push({k: 'land', id: c.id, v: -c.vy, y: g}); c.y = g; c.vy = 0; c.air = c.fly = false;
    const pts = STYLE.fly(S, c, c.airT); if (pts) S.ev.push({k: 'float', id: c.id, pts});
    return false;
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
    for (const q of M.locks ? shut(S.map, S.t) : []) {
      const r = M.ramps[q], g = gateOf(r); if (c.y > GATE) continue; const px = clamp(c.x, g[0] - g[2] / 2, g[0] + g[2] / 2), pz = clamp(c.z, g[1] - g[3] / 2, g[1] + g[3] / 2), nx = c.x - px, nz = c.z - pz, d = Math.hypot(nx, nz); if (d >= S.rad) continue;
      if (d < 1e-4) push(S, c, -r[4], -r[5], S.rad); else push(S, c, nx / d, nz / d, S.rad - d); // it closed right on the cart: out on the side of the canal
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
  const gap = (map, x, z, X, Z) => (MAPS[map].pits || []).find(p => { // the deep pit between two spots
    if (p[4] <= DROP) return false; let a = 0, b = 1;
    for (const [s, e, m, h] of [[x, X, p[0], p[2] / 2], [z, Z, p[1], p[3] / 2]]) { const d = e - s; if (Math.abs(d) < 1e-6) { if (Math.abs(s - m) > h) return false; continue; } const u = (m - h - s) / d, v = (m + h - s) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
    return a < b;
  });
  const RUN = 6.5, FLOW = 7.5; // how far before the edge of a gap a bot starts its ram, and how fast it has to go by then
  // The way over a gap to X, Z: {x, z} where to drive now, jump: it is on its way up the ramp, ram: ram now. null: there is nothing in between
  // On a map with decks: the way to X, Z at height Y. {x, z} where to drive now, or null when you can go straight, also down over an edge
  const LEAD = 2.5; // how far before a ramp a bot turns onto it
  function climb(S, c, X, Z, Y) {
    const on = rampAt(S.map, c.x, c.z), end = (r, s, more) => [r[0] + r[4] * s * (r[2] / 2 + more), r[1] + r[5] * s * (r[3] / 2 + more)], side = r => r[4] ? c.z - r[1] : c.x - r[0];
    if (on && on[7] > c.y + .05 && Y > on[7] - 1) { const [x, z] = end(on, 1, 3); return {x, z, on: true}; } if (Y - c.y < TALL - .5) return null; // on: on its way up
    const no = shut(S.map, S.t); let best = null, bd = 1e9; for (const [i, r] of (MAPS[S.map].ramps || []).entries()) {
      if (no.includes(i) || Math.abs(r[7] - Y) > 1 && !rampAt(S.map, X, Z)) continue; const [bx, bz] = end(r, -1, LEAD), [tx, tz] = end(r, 1, 1), d = Math.hypot(bx - c.x, bz - c.z) + long(r) + Math.hypot(X - tx, Z - tz); if (d < bd) { bd = d; best = r; }
    }
    if (!best) return null; const wide = best[4] ? best[3] : best[2], low = (c.x - best[0]) * best[4] + (c.z - best[1]) * best[5] < -long(best) / 2;
    const [x, z] = low && Math.abs(side(best)) < wide / 2 - S.rad ? end(best, 1, 3) : end(best, -1, LEAD); return {x, z, up: best};
  }
  function way(S, c, X, Z) {
    if (!MAPS[S.map].pits) return null;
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
  const slips = (S, c) => !c.air && Math.hypot(c.vx, c.vz) > 4 && !!gap(S.map, c.x, c.z, c.x + c.vx * .45, c.z + c.vz * .45);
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
  root.CartHeight = {shut, gateOf, gates, rest, leap, slips, DROP, STEP, under, roofed, deckAt, climb, TALL, BOX, POST, JUMP, HOP, FALL, RUN, hilly, inside, long, slope, rise, rampAt, pitAt, ground, deep, life, move, touch, stomps, gap, way};
})(typeof window !== 'undefined' ? window : globalThis);
