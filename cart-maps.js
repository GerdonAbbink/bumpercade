// The maps: what is solid, what is red, and what the floor is like. No drawing in here. Load it before cart-sim.js.
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Each map is only data. items: power-up, x, z; see cart-power.js. 0, 0 is the middle, and nothing is further than 38 away from it, because the ring starts at 40.
  // edge: the wall around the map, as corners in order: x, z, and what the wall from here to the next corner is: 0 a normal wall, 1 a red one. Inner corners are fine too.
  // boxes: x, z, width, depth, and how hard it kicks. blocks: middles of the blocks that break. posts: x, z, radius, and which way it turns if it is a brush.
  // ramps and pits: see cart-height.js. bases: x, z of the flag of each team. mids: where the ring can close, if that is not the middle. wide: how wide the ring starts, if that is not 40.
  // track: the race. gates: lines across the road from the inside to the outside, in the order you drive them; the first is start and finish. Keep them so wide that nobody can cut past one. laps: how many make about a minute.
  // zones: floor that differs from the rest of the map. A rect is x, z, width, depth, corner radius; a disc is x, z, radius.
  const ROUND = Math.PI * 2, spin4 = l => [0, 1, 2, 3].flatMap(k => l.map(([x, z, ...r]) => { for (let i = 0; i < k; i++) [x, z] = [-z, x]; return [x, z, ...r]; })); // the same thing on all four sides
  // the big top: 24 flat sides, four of every six are red
  const tent = r => Array.from({length: 24}, (_, i) => { const a = (i - 2) / 24 * ROUND; return [Math.cos(a) * r, Math.sin(a) * r, i % 6 < 4 ? 1 : 0]; });
  // a hockey rink: half its length, half its width, corner radius, n pieces per corner. Red: both ends with the first piece of the bend, and `red` to both sides of the middle of the long walls
  const rink = (l, w, r, n, red) => [1, -1].flatMap(s => [
    ...Array.from({length: n}, (_, i) => { const a = i / n * ROUND / 4; return [s * (l - r + r * Math.cos(a)), s * (w - r + r * Math.sin(a)), i ? 0 : 1]; }), [s * (l - r), s * w, 0], [s * red, s * w, 1], [s * -red, s * w, 0],
    ...Array.from({length: n}, (_, i) => { const a = (1 + i / n) * ROUND / 4; return [s * (r - l + r * Math.cos(a)), s * (w - r + r * Math.sin(a)), i === n - 1 ? 1 : 0]; }), [s * -l, s * (w - r), 1]
  ]);
  // two halves of a pier that slid apart: you give the right one, the left one is the same, turned around. A dock with a red end sticks out of each
  const broken = l => [...l, ...l.map(([x, z, k]) => [-x, -z, k])];
  const fan = (n, a, b) => Array.from({length: n}, (_, i) => { const w = i / n * ROUND, s = Math.sin(w), c = Math.cos(w); return [c * a, s * a, c * b, s * b]; }); // n gates like the hours on a clock, from a to b away from the middle
  const both = l => [...l, ...l.map(g => g.map(v => -v))]; // the second half of a lap is the first one, turned around
  const MAPS = {
    fair: {
      name: 'Fairground', edge: tent(28), floor: 'dry', zones: [],
      boxes: [[0, 12, 8, 1.8], [0, -12, 8, 1.8], [12, 0, 1.8, 8], [-12, 0, 1.8, 8]],
      posts: [[0, 0, 2.6], [14, 14, 1.3], [-14, 14, 1.3], [14, -14, 1.3], [-14, -14, 1.3]],
      ramps: [[6.6, -7.4, 4.6, 1.8, 0, 1, 0, 1], [-6.6, 7.4, 4.6, 1.8, 0, -1, 0, 1]], // steep and loose: fly over the carts behind it
      spawns: [0, 3, 6, 1, 4, 7, 2, 5].map(i => [Math.sin((i + .5) / 8 * ROUND) * 22, Math.cos((i + .5) / 8 * ROUND) * 22]),
      bases: [[17.5, 17.5], [-17.5, -17.5]],
      track: {laps: 5, gates: fan(8, 13, 27.8)},
      items: [['boost', 17.7, -17.7], ['charge', -17.7, 17.7], ['shield', 0, 19], ['heavy', -8, -16], ['oil', 20, 0], ['oil', -20, -3], ['ball', 0, 6.8]]
    },
    ice: {
      name: 'Ice Rink', edge: rink(33, 20, 14, 6, 9), floor: 'ice', boxes: [[27.5, 0, 2, 6], [-27.5, 0, 2, 6]], posts: [[0, 0, 1.6]], // the boxes are the goals
      zones: [...[[0, 8], [0, -8], [12, 0], [-12, 0]].map(([x, z]) => ({on: 'dry', rect: [x, z, 5, 5, .4]})), ...[[26.2, 13.2], [-26.2, 13.2], [26.2, -13.2], [-26.2, -13.2]].map(([x, z]) => ({on: 'snow', disc: [x, z, 4.2]}))],
      spawns: [[6, -9], [17, 6], [-6, 9], [-17, -6], [17, -6], [6, 9], [-17, 6], [-6, -9]],
      bases: [[17, 0], [-17, 0]],
      track: {laps: 5, gates: both([[0, 5, 0, 20], [-16, 5, -16, 20], [-17, 0, -33, 0], [-16, -5, -16, -20]])},
      items: [['boost', 22.5, 16], ['charge', -22.5, -16], ['shield', 22.5, -16], ['heavy', -22.5, 16], ['oil', 12, 0], ['oil', -12, 0], ['ball', 0, 6.5]],
      machine: {loop: [22, 13.5], bend: 7, speed: 3, long: 5, wide: 3, fresh: 5} // fresh: seconds that the ice behind it stays extra slippery
    },
    wash: {
      name: 'Car Wash', edge: spin4([[30, -12, 1], [30, 12, 0], [16, 12, 0], [12, 16, 0]]), floor: 'dry', boxes: [], // four bays, with the red wall at the end
      posts: [[5, 5, 1.7, 1], [-5, 5, 1.7, -1], [5, -5, 1.7, -1], [-5, -5, 1.7, 1]],
      zones: [[0, 21, 15, 9], [0, -21, 15, 9], [21, 0, 9, 15], [-21, 0, 9, 15]].map(q => ({on: 'wet', rect: [...q, 1.6]})),
      spawns: [[-10, -21], [21, -10], [10, 21], [-21, 10], [-21, -10], [10, -21], [21, 10], [-10, 21]],
      bases: [[21, 9.7], [-21, -9.7]],
      track: {laps: 5, gates: spin4([[14, 0], [7, 7]]).map(([x, z]) => x && z ? [x, z, x * 2, z * 2] : [x, z, x * 30 / 14, z * 30 / 14])},
      items: [['boost', 0, 23], ['charge', 0, -23], ['shield', 23, 0], ['heavy', -23, 0], ['oil', 11.5, 11.5], ['oil', -11.5, -11.5], ['ball', 0, 0]],
      rain: {every: 40, last: 5, grow: 1.2, bell: 2} // the sprinklers: wet patches grow for a while, a bell rings first
    },
    arcade: {
      name: 'Pixel Arcade', edge: spin4([[30, -8, 1], [30, 8, 0], [26, 8, 1], [26, 14, 0], [20, 14, 0], [20, 20, 0], [14, 20, 0], [14, 26, 1], [8, 26, 0]]), floor: 'dry', zones: [], posts: [], boxes: [[0, 0, 4, 4, 5]], // a circle, drawn in big pixels
      blocks: [[1, 1], [-1, -1], [1, -1], [-1, 1]].flatMap(([x, z]) => [[x * 10, z * 10], [x * 6, z * 10], [x * 10, z * 6]]), block: 4, back: 45, // all blocks are 4 wide and come back together, every 45 seconds
      spawns: [[-18, -8], [18, 8], [18, -8], [-18, 8], [0, -8], [0, 8], [7, 20], [-7, -20]],
      bases: [[24, 0], [-24, 0]],
      track: {laps: 5, gates: [[12.5, 0, 30, 0], [12.5, 12.5, 20, 20], [0, 12.5, 0, 26], [-12.5, 12.5, -20, 20], [-12.5, 0, -30, 0], [-12.5, -12.5, -20, -20], [0, -12.5, 0, -26], [12.5, -12.5, 20, -20]]},
      items: [['boost', 17, 17], ['charge', -17, -17], ['shield', 17, -17], ['heavy', -17, 17], ['oil', 0, 14], ['oil', 0, -14], ['ball', 7, 0]]
    },
    pier: {
      name: 'Broken Pier', edge: broken([[-4, 21, 0], [3, 26, 0], [24, 26, 0], [32, 18, 0], [32, 10, 0], [36, 10, 1], [36, -6, 0], [32, -6, 0], [32, -13, 0], [24, -21, 0], [22, -21, 1], [8, -21, 0]]), floor: 'dry', zones: [],
      boxes: [[12, 0, 1.8, 7], [-12, 0, 1.8, 7]], posts: [[14, 14.5, 1.3], [-14, 14.5, 1.3], [14, -14.5, 1.3], [-14, -14.5, 1.3]],
      // the gap in the middle with a ramp on both sides, twice; and two low decks that you drive out of
      pits: [[0, 0, 4.5, 30, 10, 0, 0], [14, 23, 12, 6, 2.4, -1, 0], [-14, -23, 12, 6, 2.4, 1, 0]],
      ramps: [...[7, -7].flatMap(z => [[-3.75, z, 3, 5, 1, 0, 0, .8], [3.75, z, 3, 5, -1, 0, 0, .8]]), [10.5, 23, 5, 6, -1, 0, -2.4, 0], [-10.5, -23, 5, 6, 1, 0, -2.4, 0]],
      mids: [[13, 0], [-13, 0]], wide: 52, // the ring closes on one half, never on the gap
      spawns: [[-20, -12], [20, 12], [20, -12], [-20, 12], [8, 16], [-8, -16], [8, -16], [-8, 16]],
      bases: [[27, 2], [-27, -2]],
      track: {laps: 4, gates: both([[14, 0, 36, 0], [15, 11, 28, 22], [0, 15.5, 0, 23.5], [-15, 11, -26, 20]])},
      items: [['boost', 25, -15], ['charge', -25, 15], ['shield', 0, 18.2], ['heavy', 0, -18.2], ['oil', 18, 4], ['oil', -18, -4], ['ball', 0, 7]] // you have to jump for the ball
    }
  };

  /* ---------- the wall around a map ---------- */
  // the pieces of wall: where it starts, which way it runs (ux, uz), how long, the way inward (nx, nz), and its kind. inner: the corner where it starts sticks into the map. span: how far the map reaches
  for (const M of Object.values(MAPS)) {
    const E = M.edge, n = E.length, turn = Math.sign(E.reduce((s, [x, z], i) => { const q = E[(i + 1) % n]; return s + x * q[1] - z * q[0]; }, 0));
    M.sides = E.map(([x, z, kind], i) => { const q = E[(i + 1) % n], len = Math.hypot(q[0] - x, q[1] - z), ux = (q[0] - x) / len, uz = (q[1] - z) / len; return {x, z, ux, uz, len, nx: -uz * turn, nz: ux * turn, kind: kind || 0}; });
    M.sides.forEach((s, i) => { const p = M.sides[(i + n - 1) % n]; s.inner = p.ux * s.nx + p.uz * s.nz > 1e-6; });
    M.reds = M.sides.filter(s => s.kind === 1); M.inner = M.sides.filter(s => s.inner);
    M.span = Math.max(...E.map(q => Math.max(Math.abs(q[0]), Math.abs(q[1]))));
  }
  // the gates get names for what the race needs: a the inner end, b the outer one, len, the middle, and dx, dz the way you drive through
  for (const {track: T} of Object.values(MAPS)) {
    T.gates = T.gates.map(([ax, az, bx, bz]) => ({ax, az, bx, bz, len: Math.hypot(bx - ax, bz - az), x: (ax + bx) / 2, z: (az + bz) / 2}));
    T.gates.forEach((g, i) => { const n = T.gates[(i + 1) % T.gates.length], dx = (g.bz - g.az) / g.len, dz = (g.ax - g.bx) / g.len, s = Math.sign(dx * (n.x - g.x) + dz * (n.z - g.z)) || 1; g.dx = dx * s; g.dz = dz * s; });
  }
  // the wall nearest to a spot: d is how far, below 0 outside the map; nx, nz points away from the wall, inward
  function near(map, x, z) {
    let best = null, bd = 1e9, bx = 0, bz = 0, bs = 0;
    for (const s of MAPS[map].sides) {
      const px = x - s.x, pz = z - s.z, a = clamp(px * s.ux + pz * s.uz, 0, s.len), qx = px - s.ux * a, qz = pz - s.uz * a, d = qx * qx + qz * qz;
      if (d < bd - 1e-9) { bd = d; best = s; bx = qx; bz = qz; bs = px * s.nx + pz * s.nz; }
    }
    const d = Math.sqrt(bd); return bs < 0 || d < 1e-6 ? {d: -d, nx: best.nx, nz: best.nz, kind: best.kind} : {d, nx: bx / d, nz: bz / d, kind: best.kind};
  }
  // how far a spot is from the nearest red wall, and the way to it
  function red(map, x, z) {
    let d = 99, nx = 0, nz = 1;
    for (const s of MAPS[map].reds) {
      const px = x - s.x, pz = z - s.z, a = px * s.ux + pz * s.uz, h = px * s.nx + pz * s.nz;
      if (a >= 0 && a <= s.len) { if (h > -6 && h < d) { d = h; nx = -s.nx; nz = -s.nz; } continue; }
      const e = clamp(a, 0, s.len), qx = s.ux * e - px, qz = s.uz * e - pz, q = Math.hypot(qx, qz); if (q < d) { d = q; nx = qx / (q || 1); nz = qz / (q || 1); }
    }
    return {d, nx, nz};
  }
  // distance along a ray to the wall around the map, for something as wide as pad to each side
  function ray(map, x, z, dx, dz, pad = 0) {
    let t = 99;
    for (const s of MAPS[map].sides) {
      const v = dx * s.nx + dz * s.nz, px = x - s.x, pz = z - s.z, h = v < 0 ? px * s.nx + pz * s.nz : -1;
      if (h > -1) { const q = Math.max(0, (pad - h) / v), a = (px + dx * q) * s.ux + (pz + dz * q) * s.uz; if (q < t && a >= 0 && a <= s.len) t = q; }
    }
    if (pad) for (const s of MAPS[map].inner) t = Math.min(t, circleDist(x, z, dx, dz, s.x, s.z, pad));
    return t;
  }
  function circleDist(x, z, dx, dz, cx, cz, r) {
    const ox = cx - x, oz = cz - z, m = ox * dx + oz * dz, h = ox * ox + oz * oz - m * m;
    if (m < 0 || h > r * r) return 99;
    return Math.max(0, m - Math.sqrt(r * r - h));
  }

  // drag slows a cart along its nose, grip stops the sideways slide, ram is the grip during a ram, push is the motor, spin is both drag and grip while spinning.
  // slip: how far a bot has to think ahead. Dry takes its grip from the tuning.
  const FLOOR = {
    dry: {drag: 1.8, push: 1, spin: .9, slip: 0},
    wet: {drag: 1.2, grip: 1.5, ram: 1.5, push: .67, spin: .5, slip: .5},
    oil: {drag: 1.2, grip: 1.5, ram: 1.5, push: .67, spin: .5, slip: .5}, // from an oil drop, the same as wet
    slide: {drag: .4, grip: .4, ram: .4, push: 0, spin: .5, slip: 1}, // rammed over the wet: turning only turns the cart, until dry floor
    ice: {drag: .9, grip: 1, ram: 1.6, push: .5, spin: .6, slip: .75},
    fresh: {drag: .6, grip: .5, ram: .8, push: .33, spin: .4, slip: .9},
    snow: {drag: 5, grip: 5, ram: 5, push: 1, spin: 4, slip: 0}
  };

  // where the ice machine is at time t: a long loop with round corners. dx, dz is the way it drives.
  function machine(map, t) {
    const m = MAPS[map].machine; if (!m) return null;
    const r = m.bend, a = m.loop[0] - r, b = m.loop[1] - r, q = r * ROUND / 4, half = 2 * (a + b + q), at = Math.max(0, t) * m.speed % (half * 2), s = at < half ? 1 : -1; // the second half is the first one, seen from the other side
    let u = at < half ? at : at - half, p;
    if (u < a * 2) p = [u - a, -b - r, 1, 0];
    else if ((u -= a * 2) < q) p = [a + r * Math.sin(u / r), -b - r * Math.cos(u / r), Math.cos(u / r), Math.sin(u / r)];
    else if ((u -= q) < b * 2) p = [a + r, u - b, 0, 1];
    else { u -= b * 2; p = [a + r * Math.cos(u / r), b + r * Math.sin(u / r), -Math.sin(u / r), Math.cos(u / r)]; }
    return {x: s * p[0], z: s * p[1], dx: s * p[2], dz: s * p[3]};
  }
  // all that is square and solid now: x, z, width, depth, kick, number of the block. broken: one value for each block, 0 means whole
  const walls = (map, broken) => { const M = MAPS[map]; return !M.blocks ? M.boxes : [...M.boxes, ...M.blocks.map(([x, z], i) => [x, z, M.block, M.block, 0, i]).filter((_, i) => !broken[i])]; };
  // how much wider the wet patches are now, on every side
  function wetGrow(map, t) {
    const r = MAPS[map].rain; if (!r || t < r.every) return 0;
    const p = t % r.every; return r.grow * clamp(Math.min(p, r.last + 1 - p), 0, 1);
  }
  const inRect = (q, x, z, g) => { const hx = q[2] / 2 + g, hz = q[3] / 2 + g, r = q[4], ax = Math.abs(x - q[0]), az = Math.abs(z - q[1]); return ax <= hx && az <= hz && Math.hypot(Math.max(0, ax - hx + r), Math.max(0, az - hz + r)) <= r; };
  // the kind of floor at a spot, at time t
  function floorAt(map, x, z, t) {
    const M = MAPS[map], g = wetGrow(map, t);
    for (const q of M.zones) if (q.rect ? inRect(q.rect, x, z, q.on === 'wet' ? g : 0) : Math.hypot(x - q.disc[0], z - q.disc[1]) < q.disc[2]) return q.on;
    const L = M.machine && M.machine.loop, ax = Math.abs(x), az = Math.abs(z); // the machine never comes near the middle, so most spots skip this
    if (L && (ax > L[0] - 5 || az > L[1] - 5) && ax < L[0] + 2 && az < L[1] + 2) for (let k = 0; k <= M.machine.fresh; k += .5) { if (k > t) break; const p = machine(map, t - k); if (Math.hypot(x - p.x, z - p.z) < M.machine.wide / 2) return 'fresh'; }
    return M.floor;
  }
  root.CartMaps = {MAPS, FLOOR, near, red, ray, circleDist, machine, walls, wetGrow, floorAt};
})(typeof window !== 'undefined' ? window : globalThis);
