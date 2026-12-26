// The maps: what is solid, what is red, and what the floor is like. No drawing in here. Load it before cart-sim.js.
(function (root) {
  'use strict';
  const HALF = 26, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Each map is only data. items: power-up, x, z; see cart-power.js. x and z run from -HALF to HALF.
  // haz: half the length of each red wall. boxes: x, z, width, depth, and how hard it kicks. blocks: middles of the blocks that break. posts: x, z, radius, and which way it turns if it is a brush.
  // zones: floor that differs from the rest of the map. A rect is x, z, width, depth, corner radius; a disc is x, z, radius.
  const MAPS = {
    fair: {
      name: 'Fairground', haz: 14, floor: 'dry', zones: [],
      boxes: [[0, 12, 8, 1.8], [0, -12, 8, 1.8], [12, 0, 1.8, 8], [-12, 0, 1.8, 8]],
      posts: [[0, 0, 2], [14, 14, 1.3], [-14, 14, 1.3], [14, -14, 1.3], [-14, -14, 1.3]],
      spawns: [[0, -20], [20, -9], [9, 20], [-20, 9], [-20, -20], [20, 20], [-9, 20], [20, 9]],
      items: [['boost', 20, -20], ['charge', -20, 20], ['shield', 0, 19], ['heavy', -8, -16], ['oil', 20, 0], ['oil', -20, -5], ['ball', 0, 6.5]]
    },
    ice: {
      name: 'Ice Rink', haz: 9, floor: 'ice', boxes: [], posts: [[0, 0, 1.6]],
      zones: [...[[0, 13], [0, -13], [13, 0], [-13, 0]].map(([x, z]) => ({on: 'dry', rect: [x, z, 5, 5, .4]})), ...[[23, 23], [-23, 23], [23, -23], [-23, -23]].map(([x, z]) => ({on: 'snow', disc: [x, z, 4.2]}))],
      spawns: [[5, -12], [12, 5], [-5, 12], [-12, -5], [12, -5], [5, 12], [-12, 5], [-5, -12]],
      items: [['boost', 20, 20], ['charge', -20, -20], ['shield', 20, -20], ['heavy', -20, 20], ['oil', 13, 0], ['oil', -13, 0], ['ball', 0, 6]],
      machine: {loop: 18, bend: 7, speed: 3, long: 5, wide: 3, fresh: 5} // fresh: seconds that the ice behind it stays extra slippery
    },
    wash: {
      name: 'Car Wash', haz: 11, floor: 'dry', boxes: [[17, 14, 6, 1.8], [-17, 14, 6, 1.8], [17, -14, 6, 1.8], [-17, -14, 6, 1.8]],
      posts: [[5, 5, 1.7, 1], [-5, 5, 1.7, -1], [5, -5, 1.7, -1], [-5, -5, 1.7, 1]],
      zones: [[0, 17, 16, 8], [0, -17, 16, 8], [17, 0, 8, 16], [-17, 0, 8, 16]].map(q => ({on: 'wet', rect: [...q, 1.6]})),
      spawns: [[-11, -20], [20, -11], [11, 20], [-20, 11], [-20, -11], [11, -20], [20, 11], [-11, 20]],
      items: [['boost', 21, 21], ['charge', -21, -21], ['shield', 21, -21], ['heavy', -21, 21], ['oil', 11, 0], ['oil', -11, 0], ['ball', 0, 0]],
      rain: {every: 40, last: 5, grow: 1.2, bell: 2} // the sprinklers: wet patches grow for a while, a bell rings first
    },
    arcade: {
      name: 'Pixel Arcade', haz: 12, floor: 'dry', zones: [], posts: [], boxes: [[0, 0, 4, 4, 5]],
      blocks: [[1, 1], [-1, -1], [1, -1], [-1, 1]].flatMap(([x, z]) => [[x * 10, z * 10], [x * 6, z * 10], [x * 10, z * 6]]), block: 4, back: 45, // all blocks are 4 wide and come back together, every 45 seconds
      spawns: [[-18, -8], [18, 8], [18, -8], [-18, 8], [0, -8], [0, 8], [7, 20], [-7, -20]],
      items: [['boost', 22.5, 22.5], ['charge', -22.5, -22.5], ['shield', 22.5, -22.5], ['heavy', -22.5, 22.5], ['oil', 0, 14], ['oil', 0, -14], ['ball', 7, 0]],
      aliens: {n: 4, gap: 6, w: 2.6, d: 2, speed: 3, side: 10.5, rows: [21, 19.5, 18], drop: .5, away: 2.5} // side: how far the row slides; away: seconds before it is back on the other side
    }
  };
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

  // where the ice machine is at time t: a square loop with round corners. dx, dz is the way it drives.
  function machine(map, t) {
    const m = MAPS[map].machine; if (!m) return null;
    const r = m.bend, a = m.loop - r, side = a * 2 + r * Math.PI / 2, at = Math.max(0, t) * m.speed % (side * 4), k = Math.floor(at / side), u = at - k * side;
    let x = u - a, z = -m.loop, dx = 1, dz = 0;
    if (u > a * 2) { const f = (u - a * 2) / r; x = a + r * Math.sin(f); z = -a - r * Math.cos(f); dx = Math.cos(f); dz = Math.sin(f); }
    for (let i = 0; i < k; i++) { [x, z] = [-z, x]; [dx, dz] = [-dz, dx]; }
    return {x, z, dx, dz};
  }
  // Where the row of aliens is at time t. It slides from side to side, one row closer each time, and then starts again across the map.
  // x: the x of each one. vx, vz: how it moves. solid: false while it is being built up, and grow goes from 0 to 1
  function aliens(map, t) {
    const a = MAPS[map].aliens; if (!a) return null;
    const slide = a.side * 2 / a.speed, leg = slide + a.drop, on = leg * a.rows.length - a.drop, all = on + a.away; let n = Math.floor(Math.max(0, t) / all), u = Math.max(0, t) - n * all, grow = 1;
    if (u >= on) { grow = (u - on) / a.away; n++; u = 0; }
    const i = Math.min(a.rows.length - 1, Math.floor(u / leg)), w = u - i * leg, s = n % 2 ? 1 : -1, way = (i + n) % 2 ? -1 : 1, down = w > slide ? (w - slide) / a.drop : 0, next = a.rows[i + 1] ?? a.rows[i];
    const mid = way * Math.min(a.side, w * a.speed - a.side), row = a.rows[i] + (next - a.rows[i]) * down;
    return {x: Array.from({length: a.n}, (_, k) => mid + (k - (a.n - 1) / 2) * a.gap), z: s * row, vx: grow < 1 || down ? 0 : way * a.speed, vz: down ? s * (next - a.rows[i]) / a.drop : 0, w: a.w, d: a.d, solid: grow === 1, grow};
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
    const far = Math.max(Math.abs(x), Math.abs(z)); // the machine never comes near the middle, so most spots skip this
    if (M.machine && far > M.machine.loop - 5 && far < M.machine.loop + 2) for (let k = 0; k <= M.machine.fresh; k += .5) { if (k > t) break; const p = machine(map, t - k); if (Math.hypot(x - p.x, z - p.z) < M.machine.wide / 2) return 'fresh'; }
    return M.floor;
  }
  root.CartMaps = {HALF, MAPS, FLOOR, machine, aliens, walls, wetGrow, floorAt};
})(typeof window !== 'undefined' ? window : globalThis);
