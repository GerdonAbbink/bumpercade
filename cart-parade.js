// The carts behind the menu: they drive from side to side, ram and wreck each other, and now and then one comes to bump your cart.
// On a race track a pack flies by in the direction of the race, as if you stand still beside it.
// Only for the eye: no rules, no score. It says where the carts are and what happened, index.html draws them.
// Places are seen from the camera: l = how far to the right of the lens, d = how far behind your cart (see SPOT in index.html).
(function (root) {
  'use strict';
  const EYE = 5.6, L0 = -16, L1 = 36, D0 = -2, D1 = 22, W = L1 - L0 + 1, H = D1 - D0 + 1; // how far the camera is from your cart; the piece of floor that is looked at, in steps of 1
  const TOUCH = 2.5, ROOM = 3.2, PACE = 9, RAM = 17, RACE = 25, SPIN = .9, GONE = 1.3; // carts touch; room that the traffic leaves around your cart; speeds; seconds of spinning, and until a wreck is cleared
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // free(x, z): may a cart stand there. spot: [x, z, the way the camera looks]. way: [x, z], the direction of the race, only on a track. rand: the dice
  function make({free, spot: [X, Z, A], way = null, rand = Math.random}) {
    const s = Math.sin(A), c = Math.cos(A), at = (l, d) => [X + s * d - c * l, Z + c * d + s * l], from = (x, z) => ({l: (z - Z) * s - (x - X) * c, d: (x - X) * s + (z - Z) * c});
    const floor = new Uint8Array(W * H).map((_, i) => +[[0, 0], [.8, 0], [-.8, 0], [0, .8], [0, -.8]].every(([x, y]) => free(...at(i % W + L0 + x, (i / W | 0) + D0 + y)))) /* with a bit of room to spare */, some = l => l[rand() * l.length | 0];
    let cars = [], ev = [], wait = .4, visit = 5, rest = 1, pack = 3, view = null, side = rand() < .5 ? -1 : 1;
    const me = () => { const [x, z] = at(view.you, 0); return {x, z}; };
    // -1 and 1: out of sight on the left or the right, 0: you can see it
    const out = (l, d) => { const q = d + EYE; return l < view.left * q - 2 ? -1 : l > view.right * q + 1.5 ? 1 : 0; };
    const seen = (l, d) => { const q = d + EYE; return d > 1 && d < 17 && l > view.left * q + 1 && l < view.stage * q; };
    // never between the camera and your cart, and not through your cart
    const open = (l, d) => { if (l < L0 || l > L1 || d < D0 || d > D1 || !floor[(d - D0) * W + l - L0]) return false; return Math.hypot(l - view.you, d) > ROOM && (d >= 2 || l > view.you + ROOM || out(l, d) !== 0); };
    const clear = (a, b) => { const n = Math.ceil(Math.hypot(b.l - a.l, b.d - a.d) * 2); for (let i = 1; i < n; i++) if (!open(Math.round(a.l + (b.l - a.l) * i / n), Math.round(a.d + (b.d - a.d) * i / n))) return false; return true; };
    // all spots that can be reached from here, each with the spot before it
    function flood(a) {
      const back = new Map(), q = [[a.l, a.d]], key = (l, d) => (d - D0) * W + l - L0; back.set(key(a.l, a.d), null);
      for (let i = 0; i < q.length; i++) { const [l, d] = q[i]; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!back.has(key(l + x, d + y)) && open(l + x, d + y) && (!x || !y || open(l + x, d) && open(l, d + y))) { back.set(key(l + x, d + y), q[i]); q.push([l + x, d + y]); } }
      return {spots: q.map(([l, d]) => ({l, d})), way(b) { const p = []; for (let n = [b.l, b.d]; n; n = back.get(key(...n))) p.push({l: n[0], d: n[1]}); p.reverse(); const o = []; for (let i = 0; i < p.length - 1;) { let j = p.length - 1; while (j > i + 1 && !clear(p[i], p[j])) j--; o.push(p[i = j]); } return o; }};
    }
    const along = p => { const [x, z] = at(p.l, p.d); return (x - X) * way[0] + (z - Z) * way[1]; }, past = (l, n) => l.filter(p => along(p) * n > 4); // past: behind (-1) or ahead (1) of your cart on the road
    const near = o => { const p = from(o.x, o.z), l = Math.round(p.l), d = Math.round(p.d); for (let r = 0; r < 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (open(l + i, d + j)) return {l: l + i, d: d + j}; return null; };
    // where a cart can leave the picture, on that side if there is one
    const exits = (spots, to) => { const off = spots.filter(p => out(p.l, p.d)), on = way ? past(off, 1) : [], all = on.length ? on : off; if (way) return all; const l = all.filter(p => out(p.l, p.d) === to); return l.length ? l : all; };
    function leave(o, to = o.to) { o.job = 'go'; o.prey = null; const a = near(o), F = a && flood(a), l = F ? exits(F.spots, to) : []; o.path = l.length ? F.way(some(l)) : []; if (!l.length) o.stuck = 99; }
    function enter(call) {
      const used = cars.map(o => o.i), i = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(n => !used.includes(n)); side = -side;
      const begin = []; for (let d = D0; d <= D1; d++) for (let l = L0; l <= L1; l++) { const q = d + EYE; if (d < 16 && open(l, d) && (out(l, d) === -1 && l > view.left * q - 8 || out(l, d) === 1 && l < view.right * q + 8)) begin.push({l, d}); }
      const mine = way ? past(begin, -1) : begin.filter(p => out(p.l, p.d) === side), a = some(mine.length ? mine : begin); if (!a) return;
      const F = flood(a), from0 = out(a.l, a.d), [x, z] = at(a.l, a.d); let path, job = 'go';
      if (call) { // to a spot beside your cart with nothing in between, and from there straight at it
        const l = F.spots.filter(p => { const r = Math.hypot(p.l - view.you, p.d); return r > 4.2 && r < 9 && p.d > 0 && !out(p.l, p.d) && clear({l: view.you + (p.l - view.you) / r * (ROOM + 1), d: p.d / r * (ROOM + 1)}, p); });
        if (!l.length) return; path = F.way(some(l)); job = 'call';
      } else if (way) path = F.way(some(exits(F.spots, 1)));
      else {
        const l = F.spots.filter(p => seen(p.l, p.d)); if (!l.length) return; const via = some(l), E = flood(via);
        path = [...F.way(via), ...E.way(some(exits(E.spots, -from0)))];
      }
      if (!path.length) return; const [tx, tz] = at(path[0].l, path[0].d), h = Math.atan2(tx - x, tz - z), pace = (way ? RACE * (view.calm ? .7 : 1) : PACE) * (.85 + rand() * .35);
      if (cars.some(o => Math.hypot(o.x - x, o.z - z) < TOUCH * 1.5)) return;
      const o = {i: some(i), x, z, h, turn: 0, vx: Math.sin(h) * pace, vz: Math.cos(h) * pace, pace, path, job, to: -from0, ram: 0, spin: 0, dir: 1, doom: 0, dead: 0, stuck: 0, prey: null, age: 0, calmAt: 0}; cars.push(o); ev.push({k: 'in', i: o.i});
    }
    const aim = (o, x, z) => wrap(Math.atan2(x - o.x, z - o.z) - o.h);
    function drive(o, dt) {
      o.age += dt; o.ram = Math.max(0, o.ram - dt); o.turn = 0;
      if (o.doom > 0 && (o.doom -= dt) <= 0) { o.dead = 1e-9; o.spin = 0; ev.push({k: 'wreck', i: o.i, x: o.x, z: o.z}); return; }
      if (o.spin > 0) { o.spin = Math.max(0, o.spin - dt); o.h = wrap(o.h + o.dir * (4 + 9 * o.spin / SPIN) * dt); const k = Math.exp(-dt * 1.6); o.vx *= k; o.vz *= k; if (!o.spin && !o.doom) leave(o); }
      else {
        let tx, tz;
        if (o.job === 'hunt' && (o.prey.dead || (o.hunt -= dt) < 0)) leave(o);
        if (o.job === 'hunt') { const t = Math.hypot(o.prey.x - o.x, o.prey.z - o.z) / RAM; tx = o.prey.x + o.prey.vx * t; tz = o.prey.z + o.prey.vz * t; if (!o.ram && t < .5 && Math.abs(aim(o, tx, tz)) < .3) { o.ram = .5; ev.push({k: 'ram', i: o.i}); } }
        else {
          while (o.path.length) { [tx, tz] = at(o.path[0].l, o.path[0].d); if (Math.hypot(tx - o.x, tz - o.z) > 1.6) break; o.path.shift(); }
          if (!o.path.length) {
            if (o.job === 'call') { ({x: tx, z: tz} = me()); if (!o.ram && Math.abs(aim(o, tx, tz)) < .25) { o.ram = .6; ev.push({k: 'ram', i: o.i}); } }
            else { const p = from(o.x, o.z); if (out(p.l, p.d) || o.stuck > 60) { o.gone = true; return; } leave(o); tx = o.x + Math.sin(o.h); tz = o.z + Math.cos(o.h); }
          }
        }
        const a = aim(o, tx, tz), by = clamp(a, -5 * dt, 5 * dt), v = (o.ram ? Math.max(RAM, o.pace * 1.2) : o.pace) * Math.max(.3, Math.cos(a)), k = 1 - Math.exp(-dt * (o.ram ? 9 : 5)); o.h = wrap(o.h + by); o.turn = by / dt;
        o.vx += (Math.sin(o.h) * v - o.vx) * k; o.vz += (Math.cos(o.h) * v - o.vz) * k;
      }
      const x = o.x + o.vx * dt, z = o.z + o.vz * dt;
      if (free(x, z)) { o.x = x; o.z = z; o.stuck = Math.max(0, o.stuck - dt * 30); return; }
      if (Math.hypot(o.vx, o.vz) > 6) ev.push({k: 'bump', x: o.x, z: o.z}); o.vx *= -.4; o.vz *= -.4; // against a wall
      if (!o.spin && o.job !== 'call') leave(o); if ((o.stuck += 2) > 60 && !o.doom) o.doom = .01; // it can not get out any more
    }
    function meet(a, b) {
      let x = b.x - a.x, z = b.z - a.z; const d = Math.hypot(x, z) || .01; if (d >= TOUCH) return; x /= d; z /= d;
      const o = (TOUCH - d) / 2, cl = (a.vx - b.vx) * x + (a.vz - b.vz) * z; for (const [p, q] of [[a, -o], [b, o]]) if (free(p.x + x * q, p.z + z * q)) { p.x += x * q; p.z += z * q; }
      if (cl <= 0) return; const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, hits = (p, q) => p.ram > 0 && !p.spin && p.prey === q, w = hits(a, b) ? a : hits(b, a) ? b : null;
      a.vx -= x * cl * .8; a.vz -= z * cl * .8; b.vx += x * cl * .8; b.vz += z * cl * .8;
      if (!w) { if (cl > 3) ev.push({k: 'bump', x: mx, z: mz, a: a.i, b: b.i}); return; }
      const v = w === a ? b : a, n = w === a ? 1 : -1; v.vx += x * n * 8; v.vz += z * n * 8; v.spin = SPIN; v.dir = rand() < .5 ? -1 : 1; v.prey = null; if (v.job === 'hunt') v.job = 'go'; if (!v.doom && rand() < .55) v.doom = .45;
      w.ram = 0; leave(w); ev.push({k: 'hit', x: mx, z: mz, i: v.i});
    }
    function step(dt, v) { // v: {left, right: the edges of the picture, stage: where the menu begins, all per unit of distance; you: where your cart stands, most: how many carts, call: may they bump you now, calm: slower}
      view = v; ev = [];
      if ((wait -= dt) < 0 && cars.length < v.most) { const call = visit < 0 && v.call; wait = !way ? .7 + rand() * 1.3 : --pack > 0 ? .15 + rand() * .35 : .8 + rand() * 1.4; if (way && pack <= 0) pack = 2 + (rand() * 3 | 0); if (call) visit = (way ? 18 : 10) + rand() * 7; enter(call); }
      visit -= dt; rest -= dt;
      for (const o of cars) if (o.dead) o.dead += dt; else drive(o, dt);
      const L = cars.filter(o => !o.dead && !o.gone);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (!L[i].dead && !L[j].dead) meet(L[i], L[j]);
      const m = me(); for (const o of L) { // against your cart: it gives way a bit, the other bounces off
        const x = m.x - o.x, z = m.z - o.z, d = Math.hypot(x, z) || .01, n = (o.vx * x + o.vz * z) / d; if (d >= TOUCH) continue; const px = m.x - x / d * TOUCH, pz = m.z - z / d * TOUCH; if (free(px, pz)) { o.x = px; o.z = pz; } if (n <= 1 || o.age < o.calmAt) continue; o.calmAt = o.age + .8; ev.push({k: 'you', x: o.x + x / 2, z: o.z + z / 2, nx: x / d, nz: z / d, v: Math.min(1, n / RAM), side: o.dir = (from(o.x, o.z).l < v.you ? 1 : -1)});
        o.vx -= x / d * n * 1.6; o.vz -= z / d * n * 1.6; o.ram = 0; if (rand() < .4) o.spin = SPIN * .7; leave(o);
      }
      if (way) { if (rest < 0) { const o = L.find(o => { const p = from(o.x, o.z); return o.job === 'go' && !o.spin && !o.ram && seen(p.l, p.d); }); if (o) { o.ram = .5; rest = 1 + rand() * 2; ev.push({k: 'ram', i: o.i}); } } } // one of them rams its way ahead
      else if (rest < 0) for (const a of L) { // who is close enough to ram?
        if (a.job !== 'go' || a.spin || a.doom) continue; const p = from(a.x, a.z); if (!seen(p.l, p.d)) continue;
        const b = L.find(b => { if (b === a || b.spin || b.doom || b.job === 'call') return false; const q = from(b.x, b.z), r = Math.hypot(b.x - a.x, b.z - a.z); return seen(q.l, q.d) && r > 3.5 && r < 13 && Math.abs(aim(a, b.x, b.z)) < 1.3 && clear(p, q); });
        if (b) { a.job = 'hunt'; a.prey = b; a.hunt = 2; rest = 1 + rand() * 1.5; break; }
      }
      cars = cars.filter(o => !o.gone && o.dead < GONE); return ev;
    }
    return {step, from, get cars() { return cars; }};
  }
  // your cart gets a push and swings back to its place
  const push = () => ({x: 0, z: 0, vx: 0, vz: 0, hit(e) { this.vx += e.nx * 9 * e.v; this.vz += e.nz * 9 * e.v; }, step(dt) { for (let n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; n--;) { this.vx -= (this.x * 45 + this.vx * 7) * h; this.vz -= (this.z * 45 + this.vz * 7) * h; this.x += this.vx * h; this.z += this.vz * h; } }});
  root.CartParade = {make, push, EYE};
})(typeof window !== 'undefined' ? window : globalThis);
