// The maps: what is solid, what is red, and what the floor is like. No drawing in here. Load it before cart-sim.js.
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // Each map is only data. items: power-up, x, z; see cart-power.js. 0, 0 is the middle, and nothing is further than 38 away from it, because the ring starts at 40 (a race track may reach 60, there is no ring in a race).
  // edge: the wall around the map, as corners in order: x, z, and what the wall from here to the next corner is: 0 a normal wall, 1 a red one. Inner corners are fine too.
  // boxes: x, z, width, depth, and how hard it kicks. blocks: middles of the blocks that break. posts: x, z, radius, and which way it turns if it is a brush.
  // ramps and pits: see cart-height.js. bases: x, z of the flag of each team. mids: where the ring can close, if that is not the middle. wide: how wide the ring starts, if that is not 40.
  // track: the race, only on a race track. gates: lines across the road from the inside to the outside, in the order you drive them; the first is start and finish. Keep them so wide that nobody can cut past one. laps: how many make about a minute.
  // A race track (road: true) is made by road(). It has islands: walls around what the road goes around. way: which way the arrows on a fast strip point.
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
  // a road around: corners with how round each is, and 1 when the wall on the outside of the bend is red. w: how wide the road is. The road runs through the corners in this order.
  // gates: a number is the middle of that bend, [n, part] is on the straight after bend n. The first is start and finish. Gives edge, islands (the walls on the inside), the track, and 8 spots behind the start
  function road(w, laps, points, gates) {
    const n = points.length, area = Math.sign(points.reduce((s, [x, z], i) => { const q = points[(i + 1) % n]; return s + x * q[1] - z * q[0]; }, 0)), way = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
    const bends = points.map((p, i) => {
      const a = way(points[(i + n - 1) % n], p), b = way(p, points[(i + 1) % n]), cross = a[0] * b[1] - a[1] * b[0], turn = Math.atan2(cross, a[0] * b[0] + a[1] * b[1]), s = Math.sign(turn), t = p[2] * Math.tan(Math.abs(turn) / 2), cx = p[0] - a[0] * t - a[1] * s * p[2], cz = p[1] - a[1] * t + a[0] * s * p[2];
      return {s, red: p[3] || 0, k: Math.max(2, Math.ceil(Math.abs(turn) / (Math.PI / 8))), at(f) { const c = Math.cos(turn * f), q = Math.sin(turn * f), ux = a[0] * c - a[1] * q, uz = a[0] * q + a[1] * c; return {x: cx + uz * s * p[2], z: cz - ux * s * p[2], ux, uz}; }};
    });
    const side = (q, o) => [q.x - q.uz * o, q.z + q.ux * o], line = o => bends.flatMap(b => Array.from({length: b.k + 1}, (_, i) => [...side(b.at(i / b.k), o), i < b.k && b.red && b.s === -Math.sign(o) ? 1 : 0]));
    const spot = g => { if (!Array.isArray(g)) return bends[g].at(.5); const a = bends[g[0]].at(1), b = bends[(g[0] + 1) % n].at(0); return {x: a.x + (b.x - a.x) * g[1], z: a.z + (b.z - a.z) * g[1], ux: a.ux, uz: a.uz}; }, o = area * w / 2, first = spot(gates[0]);
    return {road: true, edge: line(-o), islands: [line(o)], track: {laps, gates: gates.map(g => [...side(spot(g), o), ...side(spot(g), -o)])}, spawns: Array.from({length: 8}, (_, i) => { const b = 3 + (i / 3 | 0) * 3.4, l = (i % 3 - 1) * 3.4; return [first.x - first.ux * b - first.uz * l, first.z - first.uz * b + first.ux * l]; })};
  }
  // the tracks are only for the race: see ids()
  const TRACKS = {
    toys: {
      name: 'Toy Town', raceOnly: true, ...road(15.5, 3, [[-45, 34, 11], [45, 34, 11, 1], [45, -34, 11, 1], [18, -34, 10], [12, 2, 10, 1], [-15, 2, 10, 1], [-19, -34, 10], [-45, -34, 11, 1]], [[0, .4], 1, [1, .5], 2, 3, 4, 5, 6, 7, [7, .6], 0]), floor: 'dry',
      boxes: [], posts: [[41.8, 0, 1.3], [-1, 30.5, 1.1], [15, -16, 1.1]], ramps: [[-45, -12, 5, 5, 0, 1, 0, 1]], // a hop, just for fun
      zones: [{on: 'fast', rect: [18, 36.5, 9, 4.5, .4], way: [1, 0]}, {on: 'fast', rect: [-41.5, 12, 4.5, 9, .4], way: [0, 1]}, {on: 'wet', disc: [-2, 1, 4.2]}],
      items: [['boost', 45, 15], ['shield', 41, 13], ['oil', 49, 13], ['heavy', 31.5, -31], ['charge', 31.5, -37], ['oil', -14, -14], ['boost', -20, -14], ['shield', -45, 8], ['heavy', -32, -35], ['big', 0, 34]]
    },
    canyon: {
      name: 'Canyon Jump', raceOnly: true, ...road(15.5, 3, [[-50, 36, 10], [50, 36, 10, 1], [50, 10, 9], [12, 10, 9], [12, -12, 9], [50, -12, 9], [50, -38, 10, 1], [-18, -38, 10, 1], [-18, 9, 9], [-50, 9, 9]], [[0, .25], [0, .85], 1, 2, 3, 4, 5, 6, [6, .75], 7, [7, .95], 8, 9, 0]), floor: 'dry', boxes: [], posts: [[33, 9, 1.2], [30, -13, 1.2]],
      // three times: a strip that speeds you up, a ramp, and a gap as wide as the road
      ramps: [[12, 36, 4, 15.3, 1, 0, 0, 1], [18, -38, 4, 15.3, -1, 0, 0, 1], [-18, -18, 15.3, 4, 0, 1, 0, 1]], pits: [[17, 36, 6, 15.3, 10, 0, 0], [13, -38, 6, 15.3, 10, 0, 0], [-18, -13, 15.3, 6, 10, 0, 0]],
      zones: [{on: 'fast', rect: [5, 36, 10, 15.3, .2], way: [1, 0]}, {on: 'fast', rect: [25, -38, 10, 15.3, .2], way: [-1, 0]}, {on: 'fast', rect: [-18, -24, 15.3, 8, .2], way: [0, 1]}],
      items: [['boost', -36, 36], ['shield', 34, 33], ['oil', 34, 39], ['charge', 22, 7], ['heavy', 22, 13], ['boost', 40, -15], ['shield', 40, -9], ['oil', -4, -35], ['charge', -4, -41], ['heavy', -34, 9], ['big', 17, 36]]
    },
    frost: {
      name: 'Frost Pass', raceOnly: true, ...road(16.5, 3, [[-46, 37, 11, 1], [8, 37, 12], [26, 15, 12], [49, 15, 11, 1], [49, -36, 11, 1], [22, -36, 11], [6, -10, 11], [-20, -10, 11, 1], [-20, -36, 10], [-46, -36, 11, 1]], [[0, .55], 1, 2, 3, [3, .5], 4, 5, 6, 7, 8, 9, [9, .5], 0]), floor: 'dry', boxes: [], posts: [[-8, -10, 1.3], [49, -10, 1.3]],
      zones: [{on: 'snow', disc: [38, 9, 2.2]}, {on: 'snow', disc: [-39, 30, 2.6]}, {on: 'snow', disc: [40, -29, 2.4]}, {on: 'ice', rect: [47, 13, 21.5, 27.5, 4]}, {on: 'ice', rect: [-12, -10, 26, 17.5, 4]}, {on: 'ice', rect: [-45, -34, 19.5, 20.5, 4]}, {on: 'fast', rect: [-46, 8, 5, 10, .4], way: [0, 1]}],
      items: [['boost', 14, 27], ['shield', 52, -22], ['charge', 46, -22], ['oil', 35, -36], ['heavy', 14, -24], ['boost', 2, -13], ['shield', -20, -23], ['oil', -33, -36], ['charge', -43, 22], ['heavy', -49, 22], ['big', -20, 37]]
    }
  };
  // half a football field: half its length and width, corner radius, n pieces per corner, half the width of a goal and how deep it is. Red: the back of each goal, and `red` to both sides of the middle of the long walls
  const field = (l, w, r, n, g, deep, red) => [1, -1].flatMap(s => {
    const arc = (cx, a0) => Array.from({length: n}, (_, i) => { const a = (a0 + i / n) * ROUND / 4; return [cx + r * Math.cos(a), w - r + r * Math.sin(a), 0]; });
    return [[l, -g, 0], [l + deep, -g, 1], [l + deep, g, 0], [l, g, 0], ...arc(l - r, 0), [l - r, w, 0], [red, w, 1], [-red, w, 0], ...arc(r - l, 1), [-l, w - r, 0]].map(([x, z, k]) => [s * x, s * z, k]);
  });
  // only for Bumper Ball. goal: where the goal line is, half the width of a goal, how deep it is. bases: the middle of the goal that each team defends
  const FIELDS = {
    stadium: {
      name: 'Stadium', edge: field(34, 21, 9, 5, 10, 6, 8), floor: 'dry', zones: [], boxes: [], posts: [], goal: {line: 34, half: 10, deep: 6}, bases: [[34, 0], [-34, 0]],
      spawns: [[29, 0], [-29, 0], [20, -11], [-20, 11], [10, 7], [-10, -7], [10, -7], [-10, 7]],
      items: [['boost', 0, 15], ['boost', 0, -15], ['heavy', 20, 14], ['heavy', -20, -14], ['charge', 20, -14], ['charge', -20, 14]]
    }
  };
  // only for Paint, with 10 places to start: big maps with a low and a high floor. Every drop is a landing. See cart-height.js for the decks
  const YARDS = {
    yard: { // two long lanes, 3 high, along the long walls
      name: 'Paint Yard', edge: [1, -1].flatMap(s => [[38, -24, 0], [38, 24, 1], [29, 33, 0], [25, 33, 0], [8, 33, 1], [-8, 33, 0], [-25, 33, 0], [-29, 33, 1]].map(([x, z, k]) => [s * x, s * z, k])), floor: 'dry', zones: [],
      boxes: [[15, 11, 9, 2], [-15, -11, 9, 2], [15, -11, 9, 2], [-15, 11, 9, 2]], posts: [[0, 12, 1.4], [0, -12, 1.4], [22, 0, 1.4], [-22, 0, 1.4]],
      decks: [[0, 29.5, 26, 7, 3], [0, -29.5, 26, 7, 3]], ramps: [1, -1].flatMap(s => [[s * 19, 29.5, 12, 7, -s, 0, 0, 3], [s * 19, -29.5, 12, 7, -s, 0, 0, 3]]), bases: [[32, 0], [-32, 0]],
      spawns: [[31, -5], [-31, 5], [31, 5], [-31, -5], [29, 14], [-29, -14], [29, -14], [-29, 14], [33, 0], [-33, 0]],
      items: [['boost', 20, 20], ['boost', -20, -20], ['charge', 20, -20], ['charge', -20, 20], ['heavy', 0, 28.5], ['shield', 0, -28.5], ['roller', 11, 0], ['roller', -11, 0], ['splash', 8, 17], ['splash', -8, -17], ['big', 0, 5]]
    },
    sky: { // round, with a big deck in the middle, 4 high
      name: 'Sky Fair', edge: Array.from({length: 24}, (_, i) => { const a = (i - .5) / 24 * ROUND; return [Math.cos(a) * 36, Math.sin(a) * 36, i % 6 === 2 || i % 6 === 4 ? 1 : 0]; }), floor: 'dry', zones: [],
      boxes: [], posts: [[18, 18, 1.5], [-18, -18, 1.5], [18, -18, 1.5], [-18, 18, 1.5]], decks: [[0, 0, 22, 14, 4], [0, 9, 14, 4, 4], [0, -9, 14, 4, 4]], ramps: [[18.5, 0, 15, 7, -1, 0, 0, 4], [-18.5, 0, 15, 7, 1, 0, 0, 4], [0, 18.5, 7, 15, 0, -1, 0, 4], [0, -18.5, 7, 15, 0, 1, 0, 4]], bases: [[32, 0], [-32, 0]],
      spawns: [[32, 3], [-32, -3], [31, -7], [-31, 7], [28, 12], [-28, -12], [27, -14], [-27, 14], [23, 19.5], [-23, -19.5]],
      items: [['boost', 12, 26], ['boost', -12, -26], ['charge', 12, -26], ['charge', -12, 26], ['heavy', 24, 9], ['heavy', -24, -9], ['shield', 9, 24], ['roller', 24, -9], ['roller', -24, 9], ['splash', 14, -14], ['splash', -14, 14], ['big', 0, 0]]
    },
    canal: { // a high bank for each team, and a dry canal between them with two bridges
      name: 'Canal Works', edge: [1, -1].flatMap(s => [[38, -30, 0], [38, -6, 0], [32, -6, 1], [32, 6, 0], [38, 6, 0], [38, 30, 0], [30, 30, 1], [20, 30, 0], [16, 30, 0], [6, 30, 1], [-6, 30, 0], [-16, 30, 0], [-20, 30, 1], [-30, 30, 0]].map(([x, z, k]) => [s * x, s * z, k])), floor: 'dry', zones: [],
      boxes: [], posts: [[-8, 22, 1.4], [8, -22, 1.4]], bases: [[29, 0], [-29, 0]],
      decks: [[27, 0, 22, 60, 3], [-27, 0, 22, 60, 3], [0, 12, 32, 7, 3, 1], [0, -12, 32, 7, 3, 1]], ramps: [[10, 0, 12, 7, 1, 0, 0, 3], [-10, 0, 12, 7, -1, 0, 0, 3], [10, 26.5, 12, 7, 1, 0, 0, 3], [-10, -26.5, 12, 7, -1, 0, 0, 3]], locks: {every: 30, bell: 3, sets: [[2, 3], [0, 1]]}, // gates at the foot of these ramps are shut in turn, so each bank always has one ramp open. The bridges are never shut
      spawns: [[34, 15], [-34, -15], [34, -15], [-34, 15], [28, 8], [-28, -8], [28, -8], [-28, 8], [28.5, 0], [-28.5, 0]],
      items: [['boost', 22, 22], ['boost', -22, -22], ['charge', 22, -22], ['charge', -22, 22], ['heavy', 0, 19], ['heavy', 0, -19], ['shield', 0, -5], ['roller', 20, -5], ['roller', -20, 5], ['splash', 11, -20], ['splash', -11, 20], ['big', 0, 12]]
    }
  };
  const MAPS = {
    fair: {
      name: 'Fairground', edge: tent(31.5), floor: 'dry', zones: [],
      boxes: [[0, 13.5, 8, 1.8], [0, -13.5, 8, 1.8], [13.5, 0, 1.8, 8], [-13.5, 0, 1.8, 8]],
      posts: [[0, 0, 2.6], [15.7, 15.7, 1.3], [-15.7, 15.7, 1.3], [15.7, -15.7, 1.3], [-15.7, -15.7, 1.3]],
      ramps: [[7.4, -8.3, 4.6, 1.8, 0, 1, 0, 1], [-7.4, 8.3, 4.6, 1.8, 0, -1, 0, 1]], // steep and loose: fly over the carts behind it
      spawns: [0, 3, 6, 1, 4, 7, 2, 5].map(i => [Math.sin((i + .5) / 8 * ROUND) * 24.7, Math.cos((i + .5) / 8 * ROUND) * 24.7]),
      bases: [[19.7, 19.7], [-19.7, -19.7]],
      items: [['boost', 19.9, -19.9], ['charge', -19.9, 19.9], ['shield', 0, 21.4], ['heavy', -9, -18], ['oil', 22.5, 0], ['oil', -22.5, -3.4], ['big', 0, 7.6]],
      hub: {posts: [0], x: 0, z: 0, drop: [0, -6.2]} // merry-go-round: 20 bumps pop a power-up
    },
    ice: {
      name: 'Ice Rink', edge: rink(36.5, 22.5, 16, 6, 10), floor: 'ice', boxes: [[30.5, 0, 2, 6], [-30.5, 0, 2, 6]], posts: [[0, 0, 1.6]], // the boxes are the goals
      zones: [...[[0, 9], [0, -9], [13.5, 0], [-13.5, 0]].map(([x, z]) => ({on: 'dry', rect: [x, z, 5, 5, .4]})), ...[[29, 14.8], [-29, 14.8], [29, -14.8], [-29, -14.8]].map(([x, z]) => ({on: 'snow', disc: [x, z, 4.2]}))],
      spawns: [[6.7, -10], [19, 6.7], [-6.7, 10], [-19, -6.7], [19, -6.7], [6.7, 10], [-19, 6.7], [-6.7, -10]],
      bases: [[19, 0], [-19, 0]],
      items: [['boost', 25, 17.8], ['charge', -25, -17.8], ['shield', 25, -17.8], ['heavy', -25, 17.8], ['oil', 13.5, 0], ['oil', -13.5, 0], ['big', 0, 7.3]],
      hub: {posts: [0], x: 0, z: 0, drop: [0, -5.2]},
      machine: {loop: [24.5, 15], bend: 7, speed: 3, long: 5, wide: 3, fresh: 5} // fresh: seconds that the ice behind it stays extra slippery
    },
    wash: {
      name: 'Car Wash', edge: spin4([[34, -13, 1], [34, 13, 0], [17, 13, 0], [13, 17, 0]]), floor: 'dry', boxes: [], // four bays, with the red wall at the end
      posts: [[5.6, 5.6, 1.7, 1], [-5.6, 5.6, 1.7, -1], [5.6, -5.6, 1.7, -1], [-5.6, -5.6, 1.7, 1]],
      zones: [[0, 24, 17, 10], [0, -24, 17, 10], [24, 0, 10, 17], [-24, 0, 10, 17]].map(q => ({on: 'wet', rect: [...q, 1.6]})),
      spawns: [[-11, -24], [24, -11], [11, 24], [-24, 11], [-24, -11], [11, -24], [24, 11], [-11, 24]],
      bases: [[24, 10.7], [-24, -10.7]],
      items: [['boost', 0, 26], ['charge', 0, -26], ['shield', 26, 0], ['heavy', -26, 0], ['oil', 12.5, 12.5], ['oil', -12.5, -12.5], ['big', 0, 0]],
      hub: {posts: [0, 1, 2, 3], x: 0, z: 0, drop: [8.8, 0]}, // the four brushes around the middle
      rain: {every: 40, last: 5, grow: 1.2, bell: 2} // the sprinklers: wet patches grow for a while, a bell rings first
    },
    arcade: {
      name: 'Pixel Arcade', edge: spin4([[34, -10, 1], [34, 10, 0], [28, 10, 1], [28, 16, 0], [22, 16, 0], [22, 22, 0], [16, 22, 0], [16, 28, 1], [10, 28, 0]]), floor: 'dry', zones: [], posts: [], boxes: [[0, 0, 4, 4, 5]], // a circle, drawn in big pixels
      blocks: [[1, 1], [-1, -1], [1, -1], [-1, 1]].flatMap(([x, z]) => [[x * 11, z * 11], [x * 7, z * 11], [x * 11, z * 7]]), block: 4, back: 45, // all blocks are 4 wide and come back together, every 45 seconds
      spawns: [[-20, -9], [20, 9], [20, -9], [-20, 9], [0, -9], [0, 9], [8, 22.5], [-8, -22.5]],
      bases: [[27, 0], [-27, 0]],
      items: [['boost', 19, 19], ['charge', -19, -19], ['shield', 19, -19], ['heavy', -19, 19], ['oil', 0, 16], ['oil', 0, -16], ['big', 7.5, 0]],
      hub: {box: 0, x: 0, z: 0, drop: [0, 6.2]} // the block in the middle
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
      items: [['boost', 25, -15], ['charge', -25, 15], ['shield', 0, 18.2], ['heavy', 0, -18.2], ['oil', 18, 4], ['oil', -18, -4], ['big', 0, 7]] // you have to jump for the ball
    }
  };

  const ARENAS = Object.keys(MAPS), OWN = {race: Object.keys(TRACKS), ball: Object.keys(FIELDS), paint: Object.keys(YARDS)}; Object.assign(MAPS, TRACKS, FIELDS, YARDS); // OWN: the modes that have maps of their own
  // the maps that a mode can use. Race: only tracks. Bumper Ball: only fields. Paint: only yards. Other modes: only arenas
  const ids = mode => [...(Object.hasOwn(OWN, mode) ? OWN[mode] : ARENAS)];
  // the mode that a map is made for, when it is not an arena
  const modeOf = map => Object.keys(OWN).find(k => OWN[k].includes(map)) || 'last';
  const fit = (map, mode) => ids(mode).includes(map) ? map : ids(mode)[0] || 'fair';

  /* ---------- the wall around a map ---------- */
  // the pieces of wall: where it starts, which way it runs (ux, uz), how long, the way inward (nx, nz), and its kind. inner: the corner where it starts sticks into the map. span: how far the map reaches
  for (const M of Object.values(MAPS)) {
    // the edge, and the walls around the islands, where the map is on the other side. at: the number of each side in the list, prev and next: its neighbours
    M.sides = [M.edge, ...M.islands || []].reduce((all, E, k) => { const n = E.length, from = all.length, turn = (k ? -1 : 1) * Math.sign(E.reduce((s, [x, z], i) => { const q = E[(i + 1) % n]; return s + x * q[1] - z * q[0]; }, 0)); return [...all, ...E.map(([x, z, kind], i) => { const q = E[(i + 1) % n], len = Math.hypot(q[0] - x, q[1] - z), ux = (q[0] - x) / len, uz = (q[1] - z) / len; return {x, z, ux, uz, len, nx: -uz * turn, nz: ux * turn, kind: kind || 0, prev: from + (i + n - 1) % n, next: from + (i + 1) % n}; })]; }, []);
    M.sides.forEach(s => { const p = M.sides[s.prev]; s.inner = p.ux * s.nx + p.uz * s.nz > 1e-6; });
    M.reds = M.sides.filter(s => s.kind === 1); M.inner = M.sides.filter(s => s.inner);
    M.span = Math.max(...M.edge.map(q => Math.max(Math.abs(q[0]), Math.abs(q[1]))));
  }
  // the gates get names for what the race needs: a the inner end, b the outer one, len, the middle, and dx, dz the way you drive through
  for (const {track: T} of Object.values(MAPS)) {
    if (!T) continue;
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
    wet: {drag: 1.3, grip: 1.9, ram: 1.9, push: .75, spin: .5, slip: .5},
    oil: {drag: .6, grip: .5, ram: .8, push: .33, spin: .4, slip: .9}, // from an oil drop, as slippery as fresh ice
    fast: {drag: 1.8, push: 2.6, spin: .9, slip: 0}, // a strip that speeds you up
    slide: {drag: .5, grip: .5, ram: .5, push: 0, spin: .5, slip: .8}, // rammed over the wet: turning only turns the cart, until dry floor
    skid: {drag: .35, grip: .35, ram: .35, push: 0, spin: .4, slip: 1}, // the same over oil, and further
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
  root.CartMaps = {ids, fit, modeOf, TRACKS: OWN.race, FIELDS: OWN.ball, YARDS: OWN.paint, MAPS, FLOOR, near, red, ray, circleDist, machine, walls, wetGrow, floorAt};
})(typeof window !== 'undefined' ? window : globalThis);
