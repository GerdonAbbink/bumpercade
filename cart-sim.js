// BumperCade: cart rules only, no drawing. Fixed 60 Hz steps, same input gives the same result.
// step(S, inputs, dt): inputs[i] = {mx, mz, ram}; things that happened land in S.ev.
// Needs cart-maps.js, which must be loaded first.
(function (root) {
  'use strict';
  const {FLOOR, LIST} = root.CartMaps, HALF = root.CartMaps.HALF;
  const RAD = 1.25, RING = 30, OUT = 1.5, LIVES = 3, DT = 1 / 60, TURN = 6, BITE = .15;
  const TUNE = {ram: 14, knock: 13, spin: .9, grip: 4, ramCd: 2, speed: 11, ramTurn: 3, ramGrip: 12};
  const SKILL = [{ram: 1.2, care: .5, line: .9, arc: .22}, {ram: 3, care: 1, line: .6, arc: .3}, {ram: 8, care: 1.6, line: .4, arc: .4}]; // eagerness, fear of red, how straight a shot must be, how far off the nose a target may be
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function create({n = 5, seed = 1, skill = 1, tune = {}, human = 0, map = 0} = {}) {
    const S = {map: LIST[map], t: 0, over: false, winner: -1, zone: 40, ev: [], rnd: rng(seed), tune: {...TUNE, ...tune}, skill: SKILL[skill], human, carts: []};
    for (let i = 0; i < n; i++) {
      const c = {id: i, lives: LIVES, kills: 0, bumps: 0, crashes: 0, score: 0, place: 0, ai: {tgt: -1, think: 0, side: i % 2 ? 1 : -1}};
      S.carts.push(c); put(S, c, S.map.spawns[i]); c.prot = 4;
    }
    return S;
  }
  function put(S, c, p) {
    Object.assign(c, {x: p[0], z: p[1], vx: 0, vz: 0, alive: true, respT: 0, spinT: 0, spinDir: 1, immT: 0, turn: 0, floor: 'dry', slip: 0, ramT: 0, ramCd: 0, prot: 2, out: 0, by: -1, byT: 0, outBy: -1});
    c.head = Math.atan2(-p[0], -p[1]);
  }
  function respawn(S, c) {
    let best = null, bd = -1;
    for (const p of S.map.spawns) {
      const k = Math.min(1, Math.max(0, S.zone - 3) / Math.hypot(p[0], p[1])), q = [p[0] * k, p[1] * k];
      if (!free(S, q[0], q[1])) continue;
      let d = 99; for (const o of S.carts) if (o.alive) d = Math.min(d, Math.hypot(o.x - q[0], o.z - q[1]));
      if (d > bd) { bd = d; best = q; }
    }
    put(S, c, best || [0, -4]); S.ev.push({k: 'spawn', id: c.id});
  }
  const round = S => S.map.machineAt ? S.map.pylons.concat([machine(S)]) : S.map.pylons;
  const machine = S => { const m = S.map.machineAt(S.t); return [m.x, m.z, m.r]; };
  const free = (S, x, z) => S.map.boxes.every(b => Math.abs(x - b[0]) > b[2] / 2 + RAD || Math.abs(z - b[1]) > b[3] / 2 + RAD) && round(S).every(p => Math.hypot(x - p[0], z - p[1]) > p[2] + RAD);

  // distance along a ray to the first wall, box or pylon; pad grows them for a cart-wide check
  function solidDist(S, x, z, dx, dz, pad = 0) {
    const H = HALF - pad; let t = 99;
    if (dx) t = Math.min(t, ((dx > 0 ? H : -H) - x) / dx);
    if (dz) t = Math.min(t, ((dz > 0 ? H : -H) - z) / dz);
    for (const b of S.map.boxes) {
      const hx = b[2] / 2 + pad, hz = b[3] / 2 + pad, ix = 1 / (dx || 1e-9), iz = 1 / (dz || 1e-9);
      const a = (b[0] - hx - x) * ix, c = (b[0] + hx - x) * ix, d = (b[1] - hz - z) * iz, e = (b[1] + hz - z) * iz;
      const n = Math.max(Math.min(a, c), Math.min(d, e)), f = Math.min(Math.max(a, c), Math.max(d, e));
      if (f > 0 && n < f) t = Math.min(t, Math.max(0, n));
    }
    for (const p of round(S)) t = Math.min(t, circleDist(x, z, dx, dz, p[0], p[1], p[2] + pad));
    return Math.max(0, t);
  }
  function circleDist(x, z, dx, dz, cx, cz, r) {
    const ox = cx - x, oz = cz - z, m = ox * dx + oz * dz, h = ox * ox + oz * oz - m * m;
    if (m < 0 || h > r * r) return 99;
    return Math.max(0, m - Math.sqrt(r * r - h));
  }
  function kill(S, v, by, how) {
    if (!v.alive || S.over) return;
    v.alive = false; v.lives--; v.respT = 1.6; v.spinT = 0;
    const k = by >= 0 && by !== v.id ? S.carts[by] : null;
    if (k) { k.kills++; k.score += how === 'crash' ? 200 : 150; if (how === 'crash') k.crashes++; }
    if (v.lives <= 0) v.place = S.carts.filter(c => c.lives > 0).length + 1;
    S.ev.push({k: 'kill', id: v.id, by: k ? by : -1, how, x: v.x, z: v.z});
    const left = S.carts.filter(c => c.lives > 0);
    if (left.length <= 1) { S.over = true; const w = left[0] || v; w.place = 1; S.winner = w.id; S.ev.push({k: 'over', id: w.id}); }
  }

  // way from a cart to the nearest thing that wrecks it: a red wall, or the edge of the ring
  function danger(S, c) {
    let d = 99, nx = 0, nz = 1; const R = Math.hypot(c.x, c.z) || .01;
    for (const [dx, dz, along, gap] of [[1, 0, c.z, HALF - c.x], [-1, 0, c.z, HALF + c.x], [0, 1, c.x, HALF - c.z], [0, -1, c.x, HALF + c.z]]) if (Math.abs(along) < S.map.haz && gap < d) { d = gap; nx = dx; nz = dz; }
    if (S.zone - R < d) { d = S.zone - R; nx = c.x / R; nz = c.z / R; }
    return {d, nx, nz};
  }
  function think(S, c, dt) {
    const a = c.ai, K = S.skill, r = S.rnd, foes = S.carts.filter(o => o !== c && o.alive), I = {mx: 0, mz: 0, ram: false};
    if (!foes.length) return I;
    a.think -= dt;
    let T = S.carts[a.tgt];
    if (a.think <= 0 || !T || !T.alive) {
      let bs = 1e9;
      for (const o of foes) { const s = Math.hypot(o.x - c.x, o.z - c.z) + 9 * S.carts.filter(q => q !== c && q.alive && q.ai.tgt === o.id).length + danger(S, o).d * .5 + (o.prot > 0 ? 10 : 0) + r() * 6; if (s < bs) { bs = s; T = o; } }
      a.tgt = T.id; a.think = 1.2 + r(); if (r() < .3) a.side *= -1;
    }
    const tx = T.x + T.vx * .25 - c.x, tz = T.z + T.vz * .25 - c.z, d = Math.hypot(tx, tz) || 1, to = Math.atan2(tx, tz), D = danger(S, T), own = danger(S, c);
    const off = Math.abs(wrap(Math.atan2(D.nx, D.nz) - to)), ready = c.ramCd <= .3 && T.prot <= 0;
    // get to the inside of the target first, so that a hit sends it to the wall
    let want = to;
    if (c.ramT > 0) want = to; // mid-ram: curve onto the target
    else if (!ready) want = to + a.side * (d < 8 ? 2 : .9);
    else if (off > K.line + .3 && D.d < 16) want = Math.atan2(tx - D.nx * 7, tz - D.nz * 7);
    let best = -1e9, bw = want;
    for (let i = -7; i <= 7; i++) {
      const w = want + i * .44, dx = Math.sin(w), dz = Math.cos(w), room = solidDist(S, c.x, c.z, dx, dz, RAD * .9), q = danger(S, {x: c.x + dx * 5, z: c.z + dz * 5});
      let s = Math.cos(i * .44) * 2 - Math.max(0, 7 - room) * .55 - Math.max(0, 6 - q.d) * .3 * K.care;
      if (q.d < 1 && q.d < own.d) s -= 3;
      if (s > best) { best = s; bw = w; }
    }
    I.mx = Math.sin(bw); I.mz = Math.cos(bw);
    const good = off < K.line + .5 || D.d > 14 || c.ai.think < .3;
    if (c.ramCd <= 0 && T.prot <= 0 && T.immT <= 0 && good && d < 9 && d > 2.6 && Math.abs(wrap(to - c.head)) < K.arc && solidDist(S, c.x, c.z, Math.sin(c.head), Math.cos(c.head), 1) > d - 1 && r() < K.ram * dt * 3) I.ram = true;
    return I;
  }

  function step(S, inputs = {}, dt = DT) {
    if (S.over) return;
    const U = S.tune; S.t += dt;
    const q = S.t - RING; S.zone = q < 0 ? 40 : q < 50 ? 40 - q / 50 * 31 : q < 70 ? 9 : Math.max(0, 9 - (q - 70) * .5);
    for (const c of S.carts) {
      if (!c.alive) { if (c.lives > 0 && (c.respT -= dt) <= 0) respawn(S, c); continue; }
      const I = inputs[c.id] || think(S, c, dt); c.in = I;
      c.prot = Math.max(0, c.prot - dt); c.immT = Math.max(0, c.immT - dt); c.byT = Math.max(0, c.byT - dt);
      c.ramT = Math.max(0, c.ramT - dt); c.ramCd = Math.max(0, c.ramCd - dt);
      let fx = Math.sin(c.head), fz = Math.cos(c.head), drag, grip, push; c.turn = 0;
      // the floor decides; a ram over wet floor turns into a slide that only ends on dry floor
      const on = S.map.floor(c.x, c.z, S.t); c.floor = on === 'wet' && (c.floor === 'slide' || c.ramT > 0 || c.spinT > 0) ? 'slide' : on;
      const F = FLOOR[c.floor], gone = F.grip < FLOOR.dry.grip; ({drag, push} = F); grip = F.grip / FLOOR.dry.grip * (c.ramT > 0 ? U.ramGrip : U.grip);
      if (gone) c.slip = BITE; else if (c.slip > 0) { grip *= 1 - c.slip / BITE; c.slip = Math.max(0, c.slip - dt); } // grip comes back over a moment
      const sliding = c.floor === 'slide'; if (sliding) grip = F.grip;
      if (c.spinT > 0) {
        c.spinT -= dt; c.head += c.spinDir * (4 + 9 * Math.max(0, c.spinT) / U.spin) * dt; drag = grip = Math.min(.9, F.drag);
        if (c.spinT <= 0) { c.spinT = 0; c.immT = 1; c.head = wrap(c.head); }
      } else {
        const m = Math.min(1, Math.hypot(I.mx, I.mz));
        if (m > .08) {
          const df = wrap(Math.atan2(I.mx, I.mz) - c.head), tr = c.ramT > 0 && !sliding ? U.ramTurn : TURN, by = clamp(df, -tr * dt, tr * dt); c.turn = by / dt; c.head = wrap(c.head + by);
          fx = Math.sin(c.head); fz = Math.cos(c.head);
          const a = U.speed * FLOOR.dry.drag * push * m * Math.max(.25, Math.cos(df)); c.vx += fx * a * dt; c.vz += fz * a * dt;
        }
        if (I.ram && c.ramCd <= 0) { c.vx += fx * U.ram; c.vz += fz * U.ram; c.ramT = .45; c.ramCd = U.ramCd; c.prot = 0; S.ev.push({k: 'ram', id: c.id}); }
      }
      let f = c.vx * fx + c.vz * fz, l = c.vx * fz - c.vz * fx; f *= Math.exp(-drag * dt); l *= Math.exp(-grip * dt);
      c.vx = f * fx + l * fz; c.vz = f * fz - l * fx; c.x += c.vx * dt; c.z += c.vz * dt;
    }
    const L = S.carts.filter(c => c.alive);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) hitCarts(S, L[i], L[j]);
    for (const c of L) {
      solids(S, c); if (S.over) return;
      if (!c.alive) continue;
      const outside = Math.hypot(c.x, c.z) > S.zone;
      if (outside && c.byT > 0) c.outBy = c.by; else if (!outside && c.out <= 0) c.outBy = -1;
      c.out = outside ? c.out + dt : Math.max(0, c.out - dt * 2);
      if (c.out > OUT) { kill(S, c, c.outBy, 'zone'); if (S.over) return; }
    }
  }

  function hitCarts(S, a, b) {
    let nx = b.x - a.x, nz = b.z - a.z; const d = Math.hypot(nx, nz) || .01;
    if (d >= RAD * 2) return;
    nx /= d; nz /= d; const o = (RAD * 2 - d) / 2; a.x -= nx * o; a.z -= nz * o; b.x += nx * o; b.z += nz * o;
    const va = a.vx * nx + a.vz * nz, vb = -(b.vx * nx + b.vz * nz), cl = va + vb;
    if (cl <= 0) return;
    const hits = (c, v, s) => c.spinT <= 0 && v > 5 && (c.ramT > 0 || cl > 14) && Math.cos(c.head - Math.atan2(nx * s, nz * s)) > .6;
    const A = hits(a, va, 1), B = hits(b, vb, -1), j = cl * .95;
    a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    if (A && B) S.ev.push({k: 'clash', x: mx, z: mz, a: a.id, b: b.id});
    else if (A || B) {
      const w = A ? a : b, v = A ? b : a, s = A ? 1 : -1;
      if (v.immT > 0 || v.prot > 0) S.ev.push({k: 'bump', x: mx, z: mz, v: cl});
      else {
        v.vx += nx * s * S.tune.knock; v.vz += nz * s * S.tune.knock; w.vx *= .5; w.vz *= .5; w.ramT = 0;
        v.spinT = S.tune.spin; v.spinDir = v.vx * w.vz - v.vz * w.vx > 0 ? 1 : -1; v.by = w.id; v.byT = 2; w.bumps++;
        S.ev.push({k: 'spin', id: v.id, by: w.id, x: mx, z: mz});
      }
    } else if (cl > 4) S.ev.push({k: 'bump', x: mx, z: mz, v: cl});
  }

  function bounce(S, c, nx, nz, e, kick = 0) {
    const v = c.vx * nx + c.vz * nz; if (v >= 0) return;
    const j = -v * (1 + e) + kick; c.vx += nx * j; c.vz += nz * j;
    if (v < -4 || kick) S.ev.push({k: kick ? 'pylon' : 'wall', x: c.x - nx * RAD, z: c.z - nz * RAD, v: -v});
  }
  function solids(S, c) {
    const H = HALF - RAD;
    for (const ax of ['x', 'z']) for (const s of [1, -1]) if (c[ax] * s > H) {
      const o = c[ax === 'x' ? 'z' : 'x'], vin = c['v' + ax] * s; c[ax] = H * s;
      if (Math.abs(o) < S.map.haz && vin > 1) { // the red shock walls: only a cart that was just rammed is lost here
        if (c.byT > 0) { kill(S, c, c.by, 'crash'); return; }
        S.ev.push({k: 'zap', id: c.id, x: c.x, z: c.z});
      }
      bounce(S, c, ax === 'x' ? -s : 0, ax === 'z' ? -s : 0, .6);
    }
    for (const b of S.map.boxes) {
      const px = clamp(c.x, b[0] - b[2] / 2, b[0] + b[2] / 2), pz = clamp(c.z, b[1] - b[3] / 2, b[1] + b[3] / 2);
      let nx = c.x - px, nz = c.z - pz; const d = Math.hypot(nx, nz);
      if (d >= RAD) continue;
      if (d < 1e-4) { nx = c.x - b[0] || 1; nz = 0; c.x = b[0] + Math.sign(nx) * (b[2] / 2 + RAD); nx = Math.sign(nx); }
      else { nx /= d; nz /= d; c.x = px + nx * RAD; c.z = pz + nz * RAD; }
      bounce(S, c, nx, nz, .6);
    }
    for (const p of S.map.pylons) {
      const nx = c.x - p[0], nz = c.z - p[1], d = Math.hypot(nx, nz) || .01, r = p[2] + RAD;
      if (d < r) { c.x = p[0] + nx / d * r; c.z = p[1] + nz / d * r; bounce(S, c, nx / d, nz / d, .6, 5); if (p[3]) { c.vx += nz / d * 5 * p[3]; c.vz -= nx / d * 5 * p[3]; } } // a brush also throws you the way it turns
    }
    if (S.map.machineAt) { // heavy: it does not move for anyone
      const m = S.map.machineAt(S.t), nx = c.x - m.x, nz = c.z - m.z, d = Math.hypot(nx, nz) || .01, r = m.r + RAD;
      if (d < r) { c.x = m.x + nx / d * r; c.z = m.z + nz / d * r; bounce(S, c, nx / d, nz / d, .4); }
    }
  }
  root.CartSim = {HALF, RAD, RING, OUT, LIVES, DT, TURN, TUNE, create, step, think, wrap, clamp};
})(typeof window !== 'undefined' ? window : globalThis);
