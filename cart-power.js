// Power-ups: what lies where, and what each one does. Only rules, no drawing.
// There is no extra button: touch one and it starts. You lose it all when you get wrecked. Loaded before cart-sim.js.
(function (root) {
  'use strict';
  const BACK = 20, REACH = 2.1, OIL = {r: 1.5, stay: 10, gap: 1.3, most: 48, tires: .35}, HALFWAY = 20; // tires: seconds in which the oil wears off the tires. HALFWAY: no gold power-ups in a ring smaller than this
  // key: the clock on the cart. A shield has no clock, it lasts until it blocks a ram; goldN counts wrecks. big: lies on the gold spot of an arena, one kind at a time
  const KINDS = {
    boost: {name: 'Speed boost', key: 'boostT', time: 8, speed: 1.3},
    charge: {name: 'Overcharge', key: 'chargeT', time: 10, ram: 2},
    shield: {name: 'Shield', key: 'shield', time: 1},
    heavy: {name: 'Heavy bumper', key: 'heavyT', time: 8, push: 2, still: .25, turn: .6},
    oil: {name: 'Oil drop', key: 'oilT', time: 3},
    glove: {name: 'Boxing glove', key: 'gloveT', time: 10, wait: .4, slow: .35, side: 5, rest: 1.5, far: 9, wide: 1.7, hard: 1.5, big: true}, // punches the first cart straight ahead by itself. wait: seconds before it can.
    // In a race once: slow is how much speed the victim keeps, side how fast it goes out of your way. In an arena until the clock is empty: rest is the seconds between two, far and wide where it reaches, hard how much further than a ram the victim flies
    shock: {name: 'Shockwave', key: 'shockT', time: 20, r: 10, big: true}, // your next ram sends out a ring that hits every enemy within r
    golden: {name: 'Golden ram', key: 'goldN', time: 3, pay: 3, big: true}, // your next 3 wrecks pay 3 times the style
    turbo: {name: 'Turbo', key: 'turboT', time: 3.5, speed: 1.9, race: true}, // only in race boxes, for who is far behind: two rockets on the cart, and it drives by itself (pilot in cart-sim.js)
    roller: {name: 'Roller', key: 'rollT', time: 8, wide: 2, paint: true}, // only on paint maps: the line you paint is so many times as wide
    splash: {name: 'Paint bomb', r: 6, back: 30, paint: true} // only on paint maps: it goes off at once and paints everything within r. So it has no clock. back: it takes longer to come back than the others
  };
  const CLOCKS = ['boostT', 'chargeT', 'heavyT', 'oilT', 'gloveT', 'turboT', 'shockT', 'fistT', 'rollT']; // fistT: until the glove can punch again;

  // how many gold ones a match can have at most, and the default. AGAIN: at least this many seconds between two
  const BIG = Object.keys(KINDS).filter(k => KINDS[k].big), GOLDS = [0, 2, 4, 6], GOLDS0 = 4, AGAIN = 8;
  const golds = n => GOLDS.includes(n) ? n : GOLDS0; // n can come from another player
  const hasGold = mode => !!root.CartModes.MODES[mode].gold; // Race and Bumper Ball have no gold spot

  // S.items: what lies on the map. at: the time from which it is there. box: a race mystery pad, kind chosen at pickup. big: the gold spot; what lies there comes from the seed, and each time it is another kind than the last. span: the seconds in which they come, n: how many
  function match(S, span, n) {
    const M = root.CartMaps.MAPS[S.map], box = S.mode === 'race' ? 1 : 0;
    const d = S.dice >>> 0, one = d % BIG.length, by = 1 + (d / BIG.length | 0) % (BIG.length - 1); // round and round the kinds, one way or the other
    S.golds = span ? Array.from({length: golds(n)}, (_, i) => span[0] + (span[1] - span[0]) * i / golds(n)) : [];
    S.items = M.items.map(([k, x, z]) => k !== 'big' ? {k, x, z, n: 0, at: 0, box} : box ? {k: BIG[0], x, z, n: 0, at: 0, box} : {k: BIG[one], one, by, x, z, n: 0, at: S.golds[0] ?? 1e9, box, big: 1});
    if (M.hub) S.items.push({k: 'boost', x: M.hub.drop[0], z: M.hub.drop[1], n: 0, at: 1e9, hub: 1}); // lies hidden until the hub pops
    S.oil = [];
  }
  // hub reached 20 bumps: a random ordinary power-up for anyone, then the count starts again
  function pop(S, k) {
    const it = S.items.find(q => q.hub), H = root.CartMaps.MAPS[S.map].hub; if (!it || !H || !KINDS[k] || KINDS[k].big || KINDS[k].paint) return;
    Object.assign(it, {k, x: H.drop[0], z: H.drop[1], at: S.t, n: 0}); if (S.hub) S.hub.n = 0;
    S.ev.push({k: 'pop', item: k, x: it.x, z: it.z});
  }
  function life(c) { for (const k of CLOCKS) c[k] = 0; c.shield = c.goldN = 0; }
  // a new round in the same match (Bumper Ball, after a goal): nobody has anything left, the oil is gone and every pad is full again
  function fresh(S) { for (const c of S.carts) life(c); S.items = S.items.map(it => it.hub || it.big ? {...it, at: 1e9} : {...it, n: 0, at: S.t}); S.oil = []; }
  const rare = it => !it.box && !!it.big;
  const up = (S, it) => S.t >= it.at && Math.hypot(it.x - S.mid[0], it.z - S.mid[1]) < S.zone - 1.5 && (!rare(it) || S.zone >= HALFWAY);
  const king = (S, c) => S.mode !== 'race' && (c.gloveT > 0 || c.shockT > 0 || c.goldN > 0); // holds a gold one: everybody sees it, and a wreck pays extra
  // what a race box gives the first and the last: how likely each kind is; in between it slides from one to the other. In front you get what guards you, at the back what gets you past
  const LUCK = {boost: [.4, 3], charge: [.6, 2], shield: [2, .5], heavy: [1, 1.5], oil: [2, .3], glove: [.4, 4], turbo: [0, 2]}, REACHED = 16, ROCKET = 3; // is the next cart further away than REACHED, then a glove is no use: no glove, and turbo is this many times as likely. The first never gets turbo
  // host/sim dice: same seed, same roll. Guest never takes, so it never rolls. c: who takes it
  function roll(S, c) {
    const kinds = Object.keys(LUCK); // race boxes give no shockwave or golden ram
    if (!c || S.mode !== 'race') return kinds[root.CartSim.rand(S) * kinds.length | 0];
    const b = root.CartModes.behind(S, c), gap = root.CartModes.gap(S, c), w = kinds.map(k => (k === 'glove' && gap > REACHED ? 0 : k === 'turbo' && gap > REACHED ? ROCKET : 1) * (LUCK[k][0] + (LUCK[k][1] - LUCK[k][0]) * b)); let r = root.CartSim.rand(S) * w.reduce((a, n) => a + n, 0);
    return kinds[w.findIndex(n => (r -= n) < 0)] || kinds[0];
  }

  function give(c, k) {
    const K = KINDS[k]; if (!K.key) return; c[K.key] = K.time; if (K.wait) c.fistT = K.wait;
  }
  // once per step, before the carts move. A guest does not take or drop anything, the host says what happened
  function step(S, dt) {
    if (S.oil.length && S.t >= S.oil[0].end) S.oil = S.oil.filter(o => S.t < o.end);
    if (S.guess) return;
    for (const it of S.items) {
      if (!up(S, it)) continue;
      if (rare(it) && S.t - dt < it.at) { it.k = BIG[(it.one + it.n * it.by) % BIG.length]; S.ev.push({k: 'rare', item: it.k, x: it.x, z: it.z}); }
      const c = S.carts.filter(c => c.alive && c.spinT <= 0 && !root.CartModes.done(S, c) && Math.hypot(c.x - it.x, c.z - it.z) < REACH && Math.abs(c.y - root.CartHeight.rest(S.map, it.x, it.z)) < root.CartHeight.TALL).sort((a, b) => Math.hypot(a.x - it.x, a.z - it.z) - Math.hypot(b.x - it.x, b.z - it.z))[0];
      if (!c) continue;
      const k = it.box ? roll(S, c) : it.k;
      it.n++; it.at = it.hub ? 1e9 : !rare(it) ? S.t + (KINDS[k].back || BACK) : it.n < S.golds.length ? Math.max(S.golds[it.n], S.t + AGAIN) : 1e9;
      give(c, k); S.ev.push({k: 'take', id: c.id, item: k, big: rare(it) ? 1 : 0}); if (k === 'splash') root.CartModes.splat(S, c, c, KINDS.splash.r);
    }
    for (const c of S.carts) if (c.alive && c.oilT > 0 && c.y === 0) {
      const x = c.x - Math.sin(c.head) * 2.6, z = c.z - Math.cos(c.head) * 2.6;
      if (root.CartMaps.near(S.map, x, z).d < .5 || S.oil.some(o => Math.hypot(o.x - x, o.z - z) < OIL.gap) || root.CartHeight.ground(S.map, x, z) || root.CartHeight.rampAt(S.map, x, z)) continue;
      S.oil = [...S.oil.slice(-(OIL.most - 1)), {x, z, end: S.t + OIL.stay}];
    }
  }
  const tick = (c, dt) => { for (const k of CLOCKS) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt); };
  const oily = (S, x, z) => S.oil.some(o => Math.hypot(o.x - x, o.z - z) < OIL.r);

  root.CartPower = {KINDS, CLOCKS, LUCK, GOLDS, GOLDS0, golds, hasGold, OIL, BACK, match, life, fresh, up, rare, king, give, pop, roll, step, tick, oily};
})(typeof window !== 'undefined' ? window : globalThis);
