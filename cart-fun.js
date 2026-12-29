// Prize tickets on Fairground, and one fun idea on each other existing map. Only rules, no drawing.
// On by default. Race is not Fairground, so tickets never run there. Carts stay equal: style and looks only.
// Loaded before cart-sim.js. The host decides; guests read S.fun from the snapshot.
(function (root) {
  'use strict';
  const MAPS = root.CartMaps.MAPS, HIGH = root.CartHeight, C = () => root.CartSim;
  const TIX = {drop: 3, trick: 5, lie: 12, carry: 10, most: 20, wait: .5, reach: 2, ram: [1 / 3, 1, 3], wreck: .5, booth: 2.6, stay: 1, need: 5, pay: 300, step: .02};
  const WASH = 200, COMBO = 4, FISH = 100, FISHWAIT = 14, FISHLIE = 8, JUMP = 50, LAP = 150, BALLPAY = 100;
  const TRAIN = {n: 3, ride: 4, reach: 2.4, speed: .045}; // loops the road; hop off with Ram, or after 4 s
  const PUCK = {r: .85, reach: 2.1, hit: 6, drag: .55};
  const BALL = {r0: 1.15, grow: .12, most: 3.1, wait: 11, speed: 9};
  const KIND = {fair: 'tickets', ice: 'puck', wash: 'wash', arcade: 'combo', pier: 'gull', toys: 'train', canyon: 'jump', frost: 'ball'};
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const g = v => Math.round(v / TIX.step) * TIX.step;
  const on = S => S.fun && S.fun.kind;
  const idea = S => KIND[S.map] || null;

  function boothOf() {
    const s = MAPS.fair.reds[2] || MAPS.fair.reds[0], mx = s.x + s.ux * s.len / 2, mz = s.z + s.uz * s.len / 2;
    return {x: mx + s.nx * 4.4, z: mz + s.nz * 4.4};
  }
  function pathOf(map) { const T = MAPS[map].track; return T ? T.gates.map(g => [g.x, g.z]) : []; }
  function along(path, u) {
    if (!path.length) return {x: 0, z: 0, dx: 0, dz: 1};
    const n = path.length, t = ((u % 1) + 1) % 1 * n, i = t | 0, f = t - i, a = path[i], b = path[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    return {x: a[0] + dx * f, z: a[1] + dz * f, dx: dx / L, dz: dz / L};
  }
  const bays = () => (MAPS.wash.zones || []).map(z => z.rect);
  const inBay = (q, x, z) => q && Math.abs(x - q[0]) < q[2] / 2 && Math.abs(z - q[1]) < q[3] / 2;
  const docks = () => [[28.5, 1.2], [-28.5, -1.2]];

  function life(c) { if (c.tix === undefined) Object.assign(c, {tix: 0, boothT: 0, bays: 0, washed: 0, combo: 0, comboT: -99, gaps: 0, gapAir: -1, funLap: 1, ride: -1, rideT: 0, hopT: 0}); }
  function match(S) {
    const kind = idea(S); S.fun = kind ? {kind} : null; if (!kind) return;
    for (const c of S.carts) { c.tix = undefined; life(c); }
    if (kind === 'tickets') { S.fun.tickets = []; S.fun.booth = boothOf(); }
    if (kind === 'puck') S.fun.puck = {x: 0, z: 5.2, vx: 0, vz: 0, by: -1};
    if (kind === 'gull') S.fun.fish = {x: 0, z: 0, on: 0, next: 6, side: 0};
    if (kind === 'train') { S.fun.path = pathOf('toys'); S.fun.train = {u: 0}; }
    if (kind === 'ball') { S.fun.path = pathOf('frost'); S.fun.ball = {on: 0, u: 0, r: BALL.r0, by: -1, wait: 7, x: 0, z: 0, vx: 0, vz: 0}; }
    if (kind === 'jump') for (const c of S.carts) c.funLap = 1;
  }

  const lies = (S, x, z) => Math.hypot(x - S.mid[0], z - S.mid[1]) < S.zone - 1.5 && C().free(S, x, z);
  function toss(S, x, z) {
    if (!S.fun || S.fun.tickets.length >= TIX.most) return false;
    for (let i = 0; i < 24; i++) {
      const a = C().rand(S) * Math.PI * 2, d = i ? 1.2 + C().rand(S) * 3 : 0, px = g(x + Math.sin(a) * d), pz = g(z + Math.cos(a) * d);
      if (!lies(S, px, pz)) continue;
      S.fun.tickets = [...S.fun.tickets, {x: px, z: pz, at: S.t + TIX.wait, end: S.t + TIX.lie}]; return true;
    }
    return false;
  }
  function dropN(S, v, n) {
    n = Math.min(n, v.tix | 0, TIX.most - S.fun.tickets.length); let out = 0;
    for (let k = 0; k < n; k++) if (toss(S, v.x, v.z)) out++;
    v.tix -= out; if (out) S.ev.push({k: 'tixDrop', id: v.id, n: out, x: v.x, z: v.z});
  }
  function ramDrop(n) { return n <= 0 ? 0 : clamp(Math.ceil(n * TIX.ram[0]), TIX.ram[1], TIX.ram[2]); }

  function tickets(S, dt) {
    const F = S.fun, B = F.booth;
    F.tickets = F.tickets.filter(q => S.t < q.end && Math.hypot(q.x - S.mid[0], q.z - S.mid[1]) < S.zone + 1);
    const got = new Map();
    for (const q of F.tickets) {
      if (S.t < q.at) continue; let c = null, d = TIX.reach;
      for (const o of S.carts) { if (!o.alive || o.spinT > 0 || (o.tix | 0) >= TIX.carry) continue; const e = far(o, q); if (e < d && Math.abs((o.y || 0) - HIGH.rest(S.map, q.x, q.z)) < HIGH.TALL) { d = e; c = o; } }
      if (c) got.set(q, c);
    }
    if (got.size) {
      F.tickets = F.tickets.filter(q => !got.has(q));
      for (const c of new Set(got.values())) {
        let n = [...got.values()].filter(o => o === c).length; n = Math.min(n, TIX.carry - (c.tix | 0)); if (n <= 0) continue;
        c.tix = (c.tix | 0) + n; S.ev.push({k: 'tix', id: c.id, n});
      }
    }
    for (const c of S.carts) {
      if (!c.alive || c.spinT > 0) { c.boothT = 0; continue; }
      if (far(c, B) < TIX.booth && (c.tix | 0) >= TIX.need) {
        c.boothT = (c.boothT || 0) + dt;
        if (c.boothT >= TIX.stay) { c.tix -= TIX.need; c.style += TIX.pay; c.boothT = 0; S.ev.push({k: 'trade', id: c.id, pts: TIX.pay, n: c.tix}); }
      } else c.boothT = 0;
    }
  }

  function puckStep(S, dt) {
    const p = S.fun.puck, F = FLOOR();
    p.vx *= Math.exp(-F * dt); p.vz *= Math.exp(-F * dt); p.x += p.vx * dt; p.z += p.vz * dt;
    const w = root.CartMaps.near(S.map, p.x, p.z); if (w.d < PUCK.r) { p.x += w.nx * (PUCK.r - w.d); p.z += w.nz * (PUCK.r - w.d); const v = p.vx * w.nx + p.vz * w.nz; if (v < 0) { p.vx -= 1.7 * v * w.nx; p.vz -= 1.7 * v * w.nz; } }
    const post = MAPS.ice.posts[0], dx = p.x - post[0], dz = p.z - post[1], d = Math.hypot(dx, dz) || .01, r = post[2] + PUCK.r;
    if (d < r) { p.x = post[0] + dx / d * r; p.z = post[1] + dz / d * r; const v = p.vx * dx / d + p.vz * dz / d; if (v < 0) { p.vx -= 1.6 * v * dx / d; p.vz -= 1.6 * v * dz / d; } }
    for (const c of S.carts) {
      if (!c.alive) continue; const e = far(c, p); if (e >= C().RAD + PUCK.r) continue;
      const nx = (p.x - c.x) / (e || .01), nz = (p.z - c.z) / (e || .01), cv = c.vx * nx + c.vz * nz, pv = p.vx * nx + p.vz * nz, rel = cv - pv;
      const o = C().RAD + PUCK.r - e; c.x -= nx * o * .35; c.z -= nz * o * .35; p.x += nx * o * .65; p.z += nz * o * .65;
      if (rel > 1.2) { p.vx += nx * rel * 1.15; p.vz += nz * rel * 1.15; c.vx -= nx * rel * .25; c.vz -= nz * rel * .25; p.by = c.id; S.ev.push({k: 'puck', id: c.id, x: p.x, z: p.z}); }
      const spd = Math.hypot(p.vx, p.vz);
      if (spd > PUCK.hit && c.spinT <= 0 && c.prot <= 0 && c.immT <= 0 && p.by >= 0 && p.by !== c.id) {
        if (c.shield > 0) { c.shield = 0; c.immT = .6; S.ev.push({k: 'block', id: c.id, by: p.by, x: c.x, z: c.z}); continue; }
        const k = S.tune.knock * .85; c.vx += nx * k; c.vz += nz * k; c.spinT = S.tune.spin; c.spinDir = 1; c.by = p.by; c.byT = 2;
        const w = S.carts[p.by]; if (w) { w.bumps++; S.ev.push({k: 'spin', id: c.id, by: p.by, x: c.x, z: c.z, y: c.y, pts: root.CartStyle.ram(S, w, c)}); }
        p.vx *= .45; p.vz *= .45;
      }
    }
  }
  const FLOOR = () => PUCK.drag;

  function washStep(S) {
    const Z = bays();
    for (const c of S.carts) {
      if (!c.alive) continue; let m = c.bays | 0;
      Z.forEach((q, i) => { if (inBay(q, c.x, c.z)) m |= 1 << i; });
      c.bays = m;
      if (!c.washed && m === 15) { c.washed = 1; if (!S.guess) c.style += WASH; S.ev.push({k: 'wash', id: c.id, pts: WASH, x: c.x, z: c.z}); }
    }
  }

  function gullStep(S) {
    const f = S.fun.fish;
    if (f.on && S.t >= f.on) { f.on = 0; f.next = S.t + FISHWAIT; }
    if (!f.on && S.t >= f.next) { const d = docks()[f.side ^= 1]; f.x = d[0]; f.z = d[1]; f.on = S.t + FISHLIE; S.ev.push({k: 'gull', x: f.x, z: f.z}); }
    if (!f.on) return;
    for (const c of S.carts) {
      if (!c.alive || c.spinT > 0 || far(c, f) > 2.2) continue;
      f.on = 0; f.next = S.t + FISHWAIT; if (!S.guess) c.style += FISH; S.ev.push({k: 'fish', id: c.id, pts: FISH, x: c.x, z: c.z}); break;
    }
  }

  function trainStep(S, dt) {
    const F = S.fun, path = F.path, T = F.train; T.u = (T.u + TRAIN.speed * dt) % 1;
    const wagons = [0, 1, 2].map(i => along(path, T.u - i * .028));
    for (const c of S.carts) {
      if (!c.alive) { c.ride = -1; continue; }
      if (c.ride >= 0) {
        c.rideT += dt; c.prot = Math.max(c.prot, .25);
        const w = wagons[c.ride] || wagons[0]; c.x = w.x; c.z = w.z; c.vx = w.dx * 8; c.vz = w.dz * 8; c.head = Math.atan2(w.dx, w.dz);
        if (c.rideT >= TRAIN.ride || c.hopT > 0) { c.ride = -1; c.rideT = 0; c.prot = Math.max(c.prot, .4); S.ev.push({k: 'hop', id: c.id}); }
        continue;
      }
      if (c.spinT > 0 || c.hold > 0) continue;
      const i = wagons.findIndex(w => far(c, w) < TRAIN.reach); if (i < 0) continue;
      c.ride = i; c.rideT = 0; S.ev.push({k: 'ride', id: c.id});
    }
  }

  function jumpStep(S) {
    const pits = MAPS.canyon.pits || [], nL = root.CartModes.lap;
    for (const c of S.carts) {
      if (!c.alive) { c.gapAir = -1; continue; }
      let over = -1; if (c.air) pits.forEach((p, i) => { if (HIGH.pitAt && Math.abs(c.x - p[0]) < p[2] / 2 && Math.abs(c.z - p[1]) < p[3] / 2) over = i; else if (Math.abs(c.x - p[0]) <= p[2] / 2 && Math.abs(c.z - p[1]) <= p[3] / 2) over = i; });
      if (c.air && over >= 0) c.gapAir = over;
      else if (!c.air && c.gapAir >= 0) {
        const i = c.gapAir; c.gapAir = -1;
        if (!(c.gaps & 1 << i)) { c.gaps |= 1 << i; if (!S.guess) c.style += JUMP; S.ev.push({k: 'clean', id: c.id, pts: JUMP, n: i}); }
      }
      if (S.mode === 'race') {
        const lap = nL(S, c); if (lap > (c.funLap || 1)) {
          if (c.gaps === 7) { if (!S.guess) c.style += LAP; S.ev.push({k: 'lapclean', id: c.id, pts: LAP}); }
          c.gaps = 0; c.funLap = lap;
        }
      }
    }
  }

  function ballStep(S, dt) {
    const F = S.fun, b = F.ball, path = F.path;
    if (!b.on) { if (S.t >= b.wait) { b.on = 1; b.u = 0; b.r = BALL.r0; b.by = -1; const p = along(path, 0); b.x = p.x; b.z = p.z; S.ev.push({k: 'snow', x: b.x, z: b.z}); } return; }
    b.u += BALL.speed * dt / 180; b.r = Math.min(BALL.most, BALL.r0 + b.u * 18 * BALL.grow);
    const p = along(path, Math.min(.999, b.u)); b.vx = p.dx * BALL.speed; b.vz = p.dz * BALL.speed; b.x = p.x; b.z = p.z;
    if (b.u >= 1) { b.on = 0; b.wait = S.t + BALL.wait; return; }
    for (const c of S.carts) {
      if (!c.alive) continue; const e = far(c, b); if (e >= C().RAD + b.r) continue;
      const nx = (c.x - b.x) / (e || .01), nz = (c.z - b.z) / (e || .01);
      c.x = b.x + nx * (C().RAD + b.r); c.z = b.z + nz * (C().RAD + b.r);
      c.vx += nx * 10; c.vz += nz * 10;
      if (c.ramT > 0) { b.by = c.id; S.ev.push({k: 'ballram', id: c.id, x: b.x, z: b.z}); }
      else if (b.by >= 0 && b.by !== c.id && c.spinT <= 0) {
        const w = S.carts[b.by]; if (w && !S.guess) { w.style += BALLPAY; S.ev.push({k: 'ballhit', id: w.id, by: c.id, pts: BALLPAY, x: c.x, z: c.z}); }
        b.by = -1; c.spinT = Math.max(c.spinT, .45); c.by = w ? w.id : c.by; c.byT = 2;
      }
    }
  }

  function step(S, dt) {
    if (!on(S) || S.over) return;
    if (S.guess && S.fun.kind !== 'puck' && S.fun.kind !== 'train' && S.fun.kind !== 'ball') return; // guests still see moving things play forward a bit
    const k = S.fun.kind;
    if (k === 'tickets' && !S.guess) tickets(S, dt);
    if (k === 'puck') puckStep(S, dt);
    if (k === 'wash' && !S.guess) washStep(S);
    if (k === 'gull' && !S.guess) gullStep(S);
    if (k === 'train') trainStep(S, dt);
    if (k === 'jump' && !S.guess) jumpStep(S);
    if (k === 'ball') ballStep(S, dt);
    for (const c of S.carts) c.hopT = Math.max(0, (c.hopT || 0) - dt);
  }

  function rammed(S, w, v) {
    if (!on(S) || S.guess || S.fun.kind !== 'tickets') return;
    dropN(S, v, ramDrop(v.tix | 0));
  }
  function lost(S, v, tricks) {
    if (!on(S) || S.guess) return;
    if (S.fun.kind === 'tickets') {
      dropN(S, v, Math.ceil((v.tix | 0) * TIX.wreck));
      const n = tricks && tricks.length ? TIX.trick : TIX.drop; for (let i = 0; i < n; i++) toss(S, v.x, v.z);
      S.ev.push({k: 'tixDrop', id: v.id, n, x: v.x, z: v.z, wreck: 1});
    }
    if (S.fun.kind === 'wash') { v.bays = 0; v.washed = 0; }
    if (S.fun.kind === 'combo') { v.combo = 0; v.comboT = -99; }
    if (S.fun.kind === 'jump') { v.gaps = 0; v.gapAir = -1; }
    if (S.fun.kind === 'train') v.ride = -1;
    v.tix = S.fun.kind === 'tickets' ? v.tix : 0;
  }
  function broke(S, c) {
    if (!on(S) || S.guess || S.fun.kind !== 'combo' || !c) return;
    c.combo = S.t - (c.comboT ?? -99) <= COMBO ? (c.combo | 0) + 1 : 1; c.comboT = S.t;
    const pts = Math.min(150, 25 * c.combo); c.style += pts; S.ev.push({k: 'combo', id: c.id, n: c.combo, pts});
  }
  function hop(S, c) { if (c && c.ride >= 0) c.hopT = 1; }

  function goal(S, c) {
    if (!on(S) || !c.alive) return null;
    const k = S.fun.kind, T = S.carts[c.ai.tgt];
    if (k === 'tickets') {
      if ((c.tix | 0) >= TIX.need) return S.fun.booth;
      if (T && T.alive && T.prot <= 0 && c.ramCd <= .3 && far(T, c) < 9) return null;
      let best = null, bd = 16; for (const q of S.fun.tickets) { if (S.t < q.at) continue; const d = far(q, c); if (d < bd) { bd = d; best = q; } } return best;
    }
    if (k === 'gull' && S.fun.fish.on) { if (T && T.alive && far(T, c) < 8) return null; return far(c, S.fun.fish) < 22 ? S.fun.fish : null; }
    if (k === 'wash' && !c.washed) {
      const Z = bays(); for (let i = 0; i < 4; i++) if (!(c.bays & 1 << i)) return {x: Z[i][0], z: Z[i][1]};
    }
    if (k === 'ball' && S.fun.ball.on && far(c, S.fun.ball) < 10) return {x: c.x + (c.x - S.fun.ball.x), z: c.z + (c.z - S.fun.ball.z)};
    return null;
  }
  function bot(S, c) {
    if (!on(S) || S.fun.kind !== 'train' || c.ride < 0) return null;
    if (c.rideT > 2.2) c.hopT = 1;
    const w = along(S.fun.path, S.fun.train.u); return {mx: w.dx, mz: w.dz, ram: c.rideT > 2.2};
  }

  // snapshot: kind byte, then the idea. tickets also send carry of each cart
  const GRID = TIX.step;
  function bytes(S) {
    if (!on(S)) return 1;
    const k = S.fun.kind; let n = 1;
    if (k === 'tickets') n += 1 + S.fun.tickets.length * 3 + S.carts.length + 4;
    else if (k === 'puck') n += 10;
    else if (k === 'gull') n += 6;
    else if (k === 'train') n += 2 + S.carts.length;
    else if (k === 'ball') n += 8;
    else if (k === 'wash' || k === 'combo' || k === 'jump') n += S.carts.length;
    return n;
  }
  function pack(v, o, S) {
    if (!on(S)) { v.setUint8(o, 0); return o + 1; }
    const k = S.fun.kind, id = {tickets: 1, puck: 2, wash: 3, combo: 4, gull: 5, train: 6, jump: 7, ball: 8}[k]; v.setUint8(o++, id);
    if (k === 'tickets') {
      v.setUint8(o++, S.fun.tickets.length);
      for (const q of S.fun.tickets) { const a = Math.round(q.x / GRID) + 2048, b = Math.round(q.z / GRID) + 2048; v.setUint8(o, a >> 4); v.setUint8(o + 1, (a & 15) << 4 | b >> 8); v.setUint8(o + 2, b & 255); o += 3; }
      for (const c of S.carts) v.setUint8(o++, c.tix | 0);
      v.setInt16(o, S.fun.booth.x * 50); v.setInt16(o + 2, S.fun.booth.z * 50); o += 4;
    } else if (k === 'puck') { const p = S.fun.puck; v.setInt16(o, p.x * 50); v.setInt16(o + 2, p.z * 50); v.setInt16(o + 4, p.vx * 20); v.setInt16(o + 6, p.vz * 20); v.setInt8(o + 8, p.by); v.setUint8(o + 9, 0); o += 10; }
    else if (k === 'gull') { const f = S.fun.fish; v.setInt16(o, f.x * 50); v.setInt16(o + 2, f.z * 50); v.setUint8(o + 4, f.on ? 1 : 0); v.setUint8(o + 5, 0); o += 6; }
    else if (k === 'train') { v.setUint16(o, Math.round(S.fun.train.u * 65535)); o += 2; for (const c of S.carts) v.setInt8(o++, c.ride ?? -1); }
    else if (k === 'ball') { const b = S.fun.ball; v.setUint8(o++, b.on ? 1 : 0); v.setInt16(o, b.x * 50); v.setInt16(o + 2, b.z * 50); v.setUint8(o + 4, Math.round(b.r * 20)); v.setInt8(o + 5, b.by); o += 6; }
    else if (k === 'wash') for (const c of S.carts) v.setUint8(o++, (c.bays | 0) | (c.washed ? 16 : 0));
    else if (k === 'combo') for (const c of S.carts) v.setUint8(o++, c.combo | 0);
    else if (k === 'jump') for (const c of S.carts) v.setUint8(o++, c.gaps | 0);
    return o;
  }
  function read(v, o, S, swap) {
    const id = v.getUint8(o++); if (!id) { S.fun = null; return o; }
    const kind = [null, 'tickets', 'puck', 'wash', 'combo', 'gull', 'train', 'jump', 'ball'][id];
    if (!S.fun || S.fun.kind !== kind) match(S);
    const sid = i => i < 0 ? i : swap(i);
    if (kind === 'tickets') {
      const n = v.getUint8(o++); S.fun.tickets = [];
      for (let i = 0; i < n; i++, o += 3) { const m = v.getUint8(o + 1); S.fun.tickets.push({x: ((v.getUint8(o) << 4 | m >> 4) - 2048) * GRID, z: (((m & 15) << 8 | v.getUint8(o + 2)) - 2048) * GRID, at: 0, end: 1e9}); }
      for (let i = 0; i < S.carts.length; i++) S.carts[swap(i)].tix = v.getUint8(o++);
      S.fun.booth = {x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50}; o += 4;
    } else if (kind === 'puck') { S.fun.puck = {x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50, vx: v.getInt16(o + 4) / 20, vz: v.getInt16(o + 6) / 20, by: sid(v.getInt8(o + 8))}; o += 10; }
    else if (kind === 'gull') { S.fun.fish = {x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50, on: v.getUint8(o + 4) ? 1 : 0, next: 0, side: 0}; o += 6; }
    else if (kind === 'train') { S.fun.path = pathOf('toys'); S.fun.train = {u: v.getUint16(o) / 65535}; o += 2; for (let i = 0; i < S.carts.length; i++) S.carts[swap(i)].ride = v.getInt8(o++); }
    else if (kind === 'ball') { S.fun.path = pathOf('frost'); S.fun.ball = {on: v.getUint8(o++), x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50, r: v.getUint8(o + 4) / 20, by: sid(v.getInt8(o + 5)), u: 0, wait: 0, vx: 0, vz: 0}; o += 6; }
    else if (kind === 'wash') for (let i = 0; i < S.carts.length; i++) { const b = v.getUint8(o++), c = S.carts[swap(i)]; c.bays = b & 15; c.washed = b & 16 ? 1 : 0; }
    else if (kind === 'combo') for (let i = 0; i < S.carts.length; i++) S.carts[swap(i)].combo = v.getUint8(o++);
    else if (kind === 'jump') for (let i = 0; i < S.carts.length; i++) S.carts[swap(i)].gaps = v.getUint8(o++);
    return o;
  }

  root.CartFun = {TIX, WASH, FISH, JUMP, LAP, TRAIN, KIND, boothOf, match, life, step, rammed, lost, broke, hop, goal, bot, bytes, pack, read, along, pathOf};
})(typeof window !== 'undefined' ? window : globalThis);
