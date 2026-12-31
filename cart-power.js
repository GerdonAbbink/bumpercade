// Power-ups: what lies where, what each one does, and the wrecking ball. Only rules, no drawing.
// There is no extra button: touch one and it starts. You lose it all when you get wrecked. Loaded before cart-sim.js.
(function (root) {
  'use strict';
  const BACK = 20, REACH = 2.1, OIL = {r: 1.5, stay: 10, gap: 1.3, most: 48}, BALL = {chain: 3.8, r: .85, drag: .5, hit: 6}, HALFWAY = 20; // HALFWAY: no rare power-ups in a ring smaller than this
  // key: the clock on the cart. A shield has no clock, it lasts until it blocks a ram
  const KINDS = {
    boost: {name: 'Speed boost', key: 'boostT', time: 8, speed: 1.3},
    charge: {name: 'Overcharge', key: 'chargeT', time: 10, ram: 2},
    shield: {name: 'Shield', key: 'shield', time: 1},
    heavy: {name: 'Heavy bumper', key: 'heavyT', time: 8, push: 2, still: .25, turn: .6},
    oil: {name: 'Oil drop', key: 'oilT', time: 3},
    ball: {name: 'Wrecking ball', key: 'ballT', time: 12, rare: true},
    glove: {name: 'Boxing glove', key: 'gloveT', time: 10, wait: .4, slow: .35, side: 5, race: true}, // only in race boxes. Punches the first cart straight ahead by itself. wait: seconds before it can. slow: how much speed the victim keeps. side: how fast it goes out of your way
    turbo: {name: 'Turbo', key: 'turboT', time: 3.5, speed: 1.7, race: true} // only in race boxes, for who is far behind: two rockets on the cart
  };
  const CLOCKS = ['boostT', 'chargeT', 'heavyT', 'oilT', 'ballT', 'gloveT', 'turboT'];

  // S.items: what lies on the map. at: the time from which it is there. box: a race mystery pad, kind chosen at pickup
  function match(S, times) {
    const M = root.CartMaps.MAPS[S.map], box = S.mode === 'race' ? 1 : 0;
    S.items = M.items.map(([k, x, z]) => ({k, x, z, n: 0, at: !box && KINDS[k].rare ? times[0] : 0, box}));
    if (M.hub) S.items.push({k: 'boost', x: M.hub.drop[0], z: M.hub.drop[1], n: 0, at: 1e9, hub: 1}); // lies hidden until the hub pops
    S.rare = times; S.oil = [];
  }
  // hub reached 20 bumps: a random ordinary power-up for anyone, then the count starts again
  function pop(S, k) {
    const it = S.items.find(q => q.hub), H = root.CartMaps.MAPS[S.map].hub; if (!it || !H || !KINDS[k] || KINDS[k].rare) return;
    Object.assign(it, {k, x: H.drop[0], z: H.drop[1], at: S.t, n: 0}); if (S.hub) S.hub.n = 0;
    S.ev.push({k: 'pop', item: k, x: it.x, z: it.z});
  }
  function life(c) { for (const k of CLOCKS) c[k] = 0; Object.assign(c, {shield: 0, bx: 0, bz: 0, bvx: 0, bvz: 0}); }
  const rare = it => !it.box && KINDS[it.k] && KINDS[it.k].rare;
  const up = (S, it) => S.t >= it.at && Math.hypot(it.x - S.mid[0], it.z - S.mid[1]) < S.zone - 1.5 && (!rare(it) || S.zone >= HALFWAY);
  const king = c => c.ballT > 0; // holds the rare one: everybody sees it, and a wreck pays extra
  // what a race box gives the first and the last: how likely each kind is; in between it slides from one to the other. In front you get what guards you, at the back what gets you past
  const LUCK = {boost: [.4, 3], charge: [.6, 2], shield: [2, .5], heavy: [1, 1.5], oil: [2, .3], glove: [.4, 4], turbo: [0, 2]}, REACHED = 16, ROCKET = 3; // is the next cart further away than REACHED, then a glove is no use: no glove, and turbo is this many times as likely. The first never gets turbo
  // host/sim dice: same seed, same roll. Guest never takes, so it never rolls. c: who takes it
  function roll(S, c) {
    const kinds = Object.keys(KINDS).filter(k => !KINDS[k].rare); // race boxes never give the wrecking ball
    if (!c || S.mode !== 'race') return kinds[root.CartSim.rand(S) * kinds.length | 0];
    const b = root.CartModes.behind(S, c), gap = root.CartModes.gap(S, c), w = kinds.map(k => (k === 'glove' && gap > REACHED ? 0 : k === 'turbo' && gap > REACHED ? ROCKET : 1) * (LUCK[k][0] + (LUCK[k][1] - LUCK[k][0]) * b)); let r = root.CartSim.rand(S) * w.reduce((a, n) => a + n, 0);
    return kinds[w.findIndex(n => (r -= n) < 0)] || kinds[0];
  }

  function give(c, k) {
    const K = KINDS[k]; c[K.key] = K.time;
    if (k === 'ball') Object.assign(c, {bx: c.x - Math.sin(c.head) * BALL.chain, bz: c.z - Math.cos(c.head) * BALL.chain, bvx: c.vx, bvz: c.vz});
  }
  // once per step, before the carts move. A guest does not take or drop anything, the host says what happened
  function step(S, dt) {
    if (S.oil.length && S.t >= S.oil[0].end) S.oil = S.oil.filter(o => S.t < o.end);
    if (S.guess) return;
    for (const it of S.items) {
      if (!up(S, it)) continue;
      if (rare(it) && S.t - dt < it.at) S.ev.push({k: 'rare', item: it.k, x: it.x, z: it.z});
      const c = S.carts.filter(c => c.alive && c.spinT <= 0 && !root.CartModes.done(S, c) && Math.hypot(c.x - it.x, c.z - it.z) < REACH && Math.abs(c.y - root.CartHeight.rest(S.map, it.x, it.z)) < root.CartHeight.TALL).sort((a, b) => Math.hypot(a.x - it.x, a.z - it.z) - Math.hypot(b.x - it.x, b.z - it.z))[0];
      if (!c) continue;
      const k = it.box ? roll(S, c) : it.k;
      it.n++; it.at = it.hub ? 1e9 : !rare(it) ? S.t + BACK : it.n < S.rare.length ? Math.max(S.rare[it.n], S.t + BACK) : 1e9;
      give(c, k); S.ev.push({k: 'take', id: c.id, item: k});
    }
    for (const c of S.carts) if (c.alive && c.oilT > 0 && c.y === 0) {
      const x = c.x - Math.sin(c.head) * 2.6, z = c.z - Math.cos(c.head) * 2.6;
      if (root.CartMaps.near(S.map, x, z).d < .5 || S.oil.some(o => Math.hypot(o.x - x, o.z - z) < OIL.gap) || root.CartHeight.ground(S.map, x, z)) continue;
      S.oil = [...S.oil.slice(-(OIL.most - 1)), {x, z, end: S.t + OIL.stay}];
    }
  }
  const tick = (c, dt) => { for (const k of CLOCKS) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); };
  const oily = (S, x, z) => S.oil.some(o => Math.hypot(o.x - x, o.z - z) < OIL.r);

  // The ball hangs on a chain: it rolls by itself, and the chain only pulls when it is tight
  function swing(S, c, dt) {
    const f = Math.exp(-BALL.drag * dt); c.bvx *= f; c.bvz *= f; c.bx += c.bvx * dt; c.bz += c.bvz * dt;
    const w = root.CartMaps.near(S.map, c.bx, c.bz), o = BALL.r - w.d; if (o > 0) { c.bx += w.nx * o; c.bz += w.nz * o; const v = c.bvx * w.nx + c.bvz * w.nz; if (v < 0) { c.bvx -= w.nx * v * 1.5; c.bvz -= w.nz * v * 1.5; } }
    const x = c.bx - c.x, z = c.bz - c.z, d = Math.hypot(x, z) || .01; if (d <= BALL.chain) return;
    const nx = x / d, nz = z / d, out = (c.bvx - c.vx) * nx + (c.bvz - c.vz) * nz; c.bx = c.x + nx * BALL.chain; c.bz = c.z + nz * BALL.chain;
    if (out > 0) { c.bvx -= nx * out; c.bvz -= nz * out; }
  }
  // which cart the ball of c hits now: {nx, nz, v} is the way it is pushed and how hard
  function struck(c, o, rad = root.CartSim.RAD) { // rad: how big the cart is
    if (Math.abs(o.y - c.y) >= root.CartHeight.TALL) return null;
    const x = o.x - c.bx, z = o.z - c.bz, d = Math.hypot(x, z) || .01; if (d >= rad + BALL.r) return null;
    const nx = x / d, nz = z / d, v = (c.bvx - o.vx) * nx + (c.bvz - o.vz) * nz; return v > BALL.hit ? {nx, nz, v} : null;
  }
  root.CartPower = {KINDS, CLOCKS, OIL, BALL, BACK, match, life, up, rare, king, give, pop, roll, step, tick, oily, swing, struck};
})(typeof window !== 'undefined' ? window : globalThis);
