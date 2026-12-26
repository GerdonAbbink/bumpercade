// The arenas: what is solid, what is red, and what the floor is like. No drawing in here.
// All sizes in cart-sim units, the arena is 52 x 52 with 0,0 in the middle.
(function (root) {
  'use strict';
  const HALF = 26;
  // drag slows a cart along its nose, grip stops it sliding sideways, push is how much the motor helps
  const FLOOR = {
    dry: {drag: 1.8, grip: 4, push: 1},
    wet: {drag: 1.2, grip: 1.5, push: .67},
    slide: {drag: .4, grip: .4, push: 0}, // ramming over wet floor: you keep going, whatever way you turn
    ice: {drag: .9, grip: 1, push: .5},
    fresh: {drag: .6, grip: .5, push: .35}, // just polished by the ice machine
    snow: {drag: 5, grip: 5, push: 1.6},
  };
  const inBox = (x, z, b, grow = 0) => Math.abs(x - b[0]) < b[2] / 2 + grow && Math.abs(z - b[1]) < b[3] / 2 + grow;

  const fairground = {
    name: 'Fairground', haz: 14,
    boxes: [[0, 12, 8, 1.8], [0, -12, 8, 1.8], [12, 0, 1.8, 8], [-12, 0, 1.8, 8]], // x, z, width, depth
    pylons: [[0, 0, 2], [14, 14, 1.3], [-14, 14, 1.3], [14, -14, 1.3], [-14, -14, 1.3]], // x, z, radius
    spawns: [[0, -20], [20, -9], [9, 20], [-20, 9], [-20, -20], [20, 20], [-9, 20], [20, 9]],
    floor: () => 'dry',
  };

  // Ice everywhere, except four dry mats. An ice machine drives a slow loop and leaves the ice behind it extra slippery.
  const LOOP = 18, BEND = 7, SIDE = 2 * (LOOP - BEND), TRACK = 4 * SIDE + 2 * Math.PI * BEND, PACE = 3.6;
  function machineAt(t) { // place and direction on a square loop with round corners
    let d = ((t * PACE) % TRACK + TRACK) % TRACK;
    const leg = SIDE + BEND * Math.PI / 2, k = Math.floor(d / leg); d -= k * leg;
    let x, z, a;
    if (d < SIDE) { x = -SIDE / 2 + d; z = -LOOP; a = Math.PI / 2; }
    else { const q = (d - SIDE) / BEND; x = SIDE / 2 + Math.sin(q) * BEND; z = -LOOP + BEND - Math.cos(q) * BEND; a = Math.PI / 2 - q; }
    const s = [0, 1, 0, -1][k], c = [1, 0, -1, 0][k];
    return {x: x * c - z * s, z: x * s + z * c, a: a - k * Math.PI / 2, r: 2};
  }
  const mats = [[13, 0, 5, 5], [-13, 0, 5, 5], [0, 13, 5, 5], [0, -13, 5, 5]], snow = [[23, 23, 4.2], [-23, 23, 4.2], [23, -23, 4.2], [-23, -23, 4.2]], FRESH = 5;
  const ice = {
    name: 'Ice Rink', haz: 9, boxes: [], pylons: [[0, 0, 1.6]], mats, snow, machineAt, FRESH,
    spawns: [[0, -21.5], [21.5, -9], [9, 21.5], [-21.5, 9], [-9, -21.5], [21.5, 9], [-9, 21.5], [-21.5, -9]],
    floor(x, z, t) {
      if (mats.some(m => inBox(x, z, m))) return 'dry';
      if (snow.some(s => Math.hypot(x - s[0], z - s[1]) < s[2])) return 'snow';
      for (let b = .4; b < FRESH; b += .5) { const p = machineAt(t - b); if (Math.hypot(x - p.x, z - p.z) < 1.8) return 'fresh'; }
      return 'ice';
    },
  };

  // Wet patches in front of the red walls. Every 40 seconds the sprinklers make them bigger for a while.
  const pools = [[0, -17, 16, 8], [0, 17, 16, 8], [-17, 0, 8, 16], [17, 0, 8, 16]], EVERY = 40, RAIN = 5, GROW = 2;
  const sprinkler = t => { const q = t % EVERY; return t < EVERY ? 0 : q < 1 ? q : q < RAIN ? 1 : q < RAIN + 3 ? 1 - (q - RAIN) / 3 : 0; };
  const wash = {
    name: 'Car Wash', haz: 14, pools, sprinkler, EVERY, RAIN, GROW,
    boxes: [[18, 14.5, 6, 1.8], [-18, -14.5, 6, 1.8], [18, -14.5, 6, 1.8], [-18, 14.5, 6, 1.8]],
    pylons: [[5, 5, 1.7, 1], [-5, -5, 1.7, 1], [5, -5, 1.7, -1], [-5, 5, 1.7, -1]], // 4th number: which way the brush turns
    spawns: [[-11, -11], [11, 11], [11, -11], [-11, 11], [-22, -21], [22, 21], [22, -21], [-22, 21]],
    floor: (x, z, t) => { const g = sprinkler(t) * GROW; return pools.some(p => inBox(x, z, p, g)) ? 'wet' : 'dry'; },
  };

  root.CartMaps = {HALF, FLOOR, LIST: [fairground, ice, wash]};
})(typeof window !== 'undefined' ? window : globalThis);
