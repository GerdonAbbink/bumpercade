// One fun idea on each arena except Fairground. Only rules, no drawing.
// On by default. A race has none of this: the tracks have no idea in KIND. Carts stay equal: style and looks only.
// Loaded before cart-sim.js. The host decides; guests read S.fun from the snapshot.
(function (root) {
  'use strict';
  const MAPS = root.CartMaps.MAPS, C = () => root.CartSim;
  const WASH = 200, COMBO = 4, FISH = 100, FISHWAIT = 14, FISHLIE = 8;
  const PUCK = {r: .85, reach: 2.1, hit: 6, drag: .55};
  const KIND = {ice: 'puck', wash: 'wash', arcade: 'combo', pier: 'gull'};
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const on = S => S.fun && S.fun.kind;
  const idea = S => KIND[S.map] || null;

  const bays = () => (MAPS.wash.zones || []).map(z => z.rect);
  const inBay = (q, x, z) => q && Math.abs(x - q[0]) < q[2] / 2 && Math.abs(z - q[1]) < q[3] / 2;
  const docks = () => [[28.5, 1.2], [-28.5, -1.2]];

  function life(c) { if (c.bays === undefined) Object.assign(c, {bays: 0, washed: 0, combo: 0, comboT: -99}); }
  function match(S) {
    const kind = idea(S); S.fun = kind ? {kind} : null; if (!kind) return;
    for (const c of S.carts) { c.bays = undefined; life(c); }
    if (kind === 'puck') S.fun.puck = {x: 0, z: 5.2, vx: 0, vz: 0, by: -1};
    if (kind === 'gull') S.fun.fish = {x: 0, z: 0, on: 0, next: 6, side: 0};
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

  function step(S, dt) {
    if (!on(S) || S.over) return;
    if (S.guess && S.fun.kind !== 'puck') return; // guests still see the puck play forward a bit
    const k = S.fun.kind;
    if (k === 'puck') puckStep(S, dt);
    if (k === 'wash' && !S.guess) washStep(S);
    if (k === 'gull' && !S.guess) gullStep(S);
  }

  function lost(S, v) {
    if (!on(S) || S.guess) return;
    if (S.fun.kind === 'wash') { v.bays = 0; v.washed = 0; }
    if (S.fun.kind === 'combo') { v.combo = 0; v.comboT = -99; }
  }
  function broke(S, c) {
    if (!on(S) || S.guess || S.fun.kind !== 'combo' || !c) return;
    c.combo = S.t - (c.comboT ?? -99) <= COMBO ? (c.combo | 0) + 1 : 1; c.comboT = S.t;
    const pts = Math.min(150, 25 * c.combo); c.style += pts; S.ev.push({k: 'combo', id: c.id, n: c.combo, pts});
  }

  function goal(S, c) {
    if (!on(S) || !c.alive) return null;
    const k = S.fun.kind, T = S.carts[c.ai.tgt];
    if (k === 'gull' && S.fun.fish.on) { if (T && T.alive && far(T, c) < 8) return null; return far(c, S.fun.fish) < 22 ? S.fun.fish : null; }
    if (k === 'wash' && !c.washed) {
      const Z = bays(); for (let i = 0; i < 4; i++) if (!(c.bays & 1 << i)) return {x: Z[i][0], z: Z[i][1]};
    }
    return null;
  }

  // snapshot: kind byte, then the idea. 1 was the tickets on Fairground, now gone
  function bytes(S) {
    if (!on(S)) return 1;
    const k = S.fun.kind; let n = 1;
    if (k === 'puck') n += 10;
    else if (k === 'gull') n += 6;
    else if (k === 'wash' || k === 'combo') n += S.carts.length;
    return n;
  }
  function pack(v, o, S) {
    if (!on(S)) { v.setUint8(o, 0); return o + 1; }
    const k = S.fun.kind, id = {puck: 2, wash: 3, combo: 4, gull: 5}[k]; v.setUint8(o++, id);
    if (k === 'puck') { const p = S.fun.puck; v.setInt16(o, p.x * 50); v.setInt16(o + 2, p.z * 50); v.setInt16(o + 4, p.vx * 20); v.setInt16(o + 6, p.vz * 20); v.setInt8(o + 8, p.by); v.setUint8(o + 9, 0); o += 10; }
    else if (k === 'gull') { const f = S.fun.fish; v.setInt16(o, f.x * 50); v.setInt16(o + 2, f.z * 50); v.setUint8(o + 4, f.on ? 1 : 0); v.setUint8(o + 5, 0); o += 6; }
    else if (k === 'wash') for (const c of S.carts) v.setUint8(o++, (c.bays | 0) | (c.washed ? 16 : 0));
    else if (k === 'combo') for (const c of S.carts) v.setUint8(o++, c.combo | 0);
    return o;
  }
  function read(v, o, S, swap) {
    const id = v.getUint8(o++); if (!id) { S.fun = null; return o; }
    const kind = [null, null, 'puck', 'wash', 'combo', 'gull'][id];
    if (!S.fun || S.fun.kind !== kind) match(S);
    const sid = i => i < 0 ? i : swap(i);
    if (kind === 'puck') { S.fun.puck = {x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50, vx: v.getInt16(o + 4) / 20, vz: v.getInt16(o + 6) / 20, by: sid(v.getInt8(o + 8))}; o += 10; }
    else if (kind === 'gull') { S.fun.fish = {x: v.getInt16(o) / 50, z: v.getInt16(o + 2) / 50, on: v.getUint8(o + 4) ? 1 : 0, next: 0, side: 0}; o += 6; }
    else if (kind === 'wash') for (let i = 0; i < S.carts.length; i++) { const b = v.getUint8(o++), c = S.carts[swap(i)]; c.bays = b & 15; c.washed = b & 16 ? 1 : 0; }
    else if (kind === 'combo') for (let i = 0; i < S.carts.length; i++) S.carts[swap(i)].combo = v.getUint8(o++);
    return o;
  }

  root.CartFun = {WASH, FISH, KIND, match, life, step, lost, broke, goal, bytes, pack, read};
})(typeof window !== 'undefined' ? window : globalThis);
