// Style: what you earn by ramming. Only numbers, no drawing. The rules in cart-sim.js call this when a ram lands or a cart is wrecked.
// Needs nothing, but asks cart-power.js who holds a gold power-up and S.bounty from cart-rules.js. Loaded before cart-sim.js.
(function (root) {
  'use strict';
  const RAM = 25, WRECK = 100, HOW = {crash: 100, fall: 100, zone: 50, bomb: 100, stomp: 100}, WIN = 1000, MOST = 50000; // MOST: one match never pays more than this
  const AGAIN = 3, RUSH = 3; // seconds before the same victim pays ram points again; seconds between two wrecks of a double
  const FLANK = 50, BACK = 30, SIDE0 = 50, SIDE1 = 130; // style for a side hit and a back hit; degrees from the victim nose
  const AIR = 25, FLOAT = .5; // what bumping somebody out of a jump pays, on top of a ram; seconds in the air before air time pays
  const TIGHT = .6, DRIFT = 1, SIDE = 3; // how far a ram has to turn (radians) for a sidewinder; seconds of drifting for a slide on ice; how fast it has to go sideways for that
  // tricks, biggest first; the first one is the name you see
  const TRICKS = {bounty: ['Bounty', 300], king: ['Kingslayer', 300], two: ['Two for one', 300], air: ['Air mail', 250], photo: ['Photo finish', 200], pin: ['Pinball', 150], slip: ['Slip and slide', 150], rush: ['Double wreck', 100], side: ['Sidewinder', 100], chain: ['Chain bump', 50], back: ['Revenge', 50]};
  // the n-th wreck in one life pays x1, x1.5, x2, x2.5, and x3 from the fifth on
  const mult = n => Math.min(3, 1 + Math.max(0, n - 1) * .5);
  // what the next wreck of this cart pays; this is what the screen shows
  const next = c => mult(c.chain + 1);

  // c.paid, c.aired and c.hit are never changed inside, only replaced, so a copied match keeps its own
  function match(c) { Object.assign(c, {style: 0, chain: 0, best: 0, paid: {}, aired: {}, flanked: {}, foe: -1, rush: 0, rushT: -99, wreckRam: -1, ramNo: 0}); }
  function life(c) { Object.assign(c, {chain: 0, hit: null, pin: false, arc: 0, drift: 0, ramDrift: 0}); }

  // w rammed v into a spin, or hit it with the boxing glove or the shockwave. Gives the points
  function ram(S, w, v, ball = false, chain = false) {
    if (S.guess) return 0; // a guest plays ahead of the host; only the host counts
    const up = ball || chain ? 0 : bump(S, w, v);
    v.hit = {by: w.id, ram: w.ramNo, king: root.CartPower.king(S, v), air: !ball && !chain && w.jumpT > 0, slip: !ball && !chain && (w.slide || w.ramDrift >= DRIFT), side: !ball && !chain && Math.abs(w.arc) >= TIGHT, chain: !!chain}; v.pin = false;
    if (S.t - (w.paid[v.id] ?? -99) < AGAIN) return up;
    w.paid = {...w.paid, [v.id]: S.t}; w.style += RAM; return RAM + up;
  }
  // degrees from the victim nose to the hitter: under 50 head-on, 50 to 130 side, over 130 back
  function angle(v, w) {
    const dx = w.x - v.x, dz = w.z - v.z; if (!(dx || dz)) return 0;
    let a = Math.atan2(dx, dz) - v.head; a = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.abs(a) * 180 / Math.PI;
  }
  function kind(v, w) { const d = angle(v, w); return d >= SIDE0 && d <= SIDE1 ? 'side' : d > SIDE1 ? 'back' : ''; }
  // style only, after a ram that landed. Same victim pays again after 3 seconds. No extra knock, no wreck trick
  function flank(S, w, v, ball = false, chain = false) {
    if (S.guess || ball || chain) return {pts: 0, kind: ''};
    const k = kind(v, w); if (!k) return {pts: 0, kind: ''};
    if (S.t - (w.flanked[v.id] ?? -99) < AGAIN) return {pts: 0, kind: ''};
    w.flanked = {...w.flanked, [v.id]: S.t}; const pts = k === 'side' ? FLANK : BACK; w.style += pts; return {pts, kind: k};
  }
  // w touches v in a jump or right after landing, also when nobody spins. Gives the points; like a ram, the same victim pays again after a while
  function bump(S, w, v) {
    if (S.guess || w.jumpT <= 0 || w.spinT > 0 || v.prot > 0 || v.immT > 0 || S.t - (w.aired[v.id] ?? -99) < AGAIN) return 0;
    w.aired = {...w.aired, [v.id]: S.t}; w.style += AIR; return AIR;
  }
  // c landed after t seconds in the air: 30 a second, in steps of 5. A cart that lands spinning did not jump well
  function fly(S, c, t) {
    if (S.guess || c.spinT > 0 || t < FLOAT) return 0;
    const pts = Math.round(t * 6) * 5; c.style += pts; return pts;
  }
  // k wrecked v; how is crash, fall, zone, bomb or stomp (landed on). Gives {pts, mult, tricks}, and gold when it paid three times
  function wreck(S, k, v, how) {
    const h = v.hit && v.hit.by === k.id ? v.hit : null, got = {};
    if (root.CartPower.king(S, v) || h && h.king) got.king = 1; // it held a gold power-up when it was hit, or still does
    if (S.bounty === v.id) got.bounty = 1; // it was the leader, see cart-rules.js
    if (h && h.ram === k.wreckRam) got.two = 1;
    if (k.alive && Math.hypot(k.x - S.mid[0], k.z - S.mid[1]) > S.zone) got.photo = 1;
    if (h && v.pin && how === 'crash') got.pin = 1;
    if (h && h.air) got.air = 1;
    if (h && h.slip) got.slip = 1;
    if (h && h.side) got.side = 1;
    if (h && h.chain) got.chain = 1;
    if (k.foe === v.id) { got.back = 1; k.foe = -1; }
    k.rush = S.t - k.rushT <= RUSH ? k.rush + 1 : 0; k.rushT = S.t; if (k.rush) got.rush = k.rush;
    k.wreckRam = h ? h.ram : -1; v.foe = k.id;
    if (k.alive) { k.chain++; k.best = Math.max(k.best, k.chain); } // a cart that is wrecked itself has no life to chain in
    const x = mult(k.chain), tricks = Object.keys(TRICKS).filter(t => got[t]);
    const gold = k.alive && k.goldN > 0 ? 1 : 0; if (gold) k.goldN--; // the Golden ram power-up
    const pts = (WRECK + (HOW[how] || 0) + tricks.reduce((s, t) => s + TRICKS[t][1] * got[t], 0)) * x * (gold ? root.CartPower.KINDS.golden.pay : 1);
    k.style += pts; return {pts, mult: x, tricks, ...gold && {gold}};
  }
  // at the end of a match, when the places are known: every cart in first place gets the win bonus
  function win(S) { for (const c of S.carts) if (c.place === 1) c.style += WIN; return WIN; }

  // How much of c.style still has to go to the bank, when `paid` of it is there already
  const due = (c, paid) => Math.max(0, Math.min(MOST, Math.floor(c.style) || 0) - paid);
  const bank = v => Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  const names = l => Array.isArray(l) ? l.filter(t => Object.hasOwn(TRICKS, t)).map(t => TRICKS[t][0]) : []; // l can come from another player
  const show = n => Math.floor(n).toLocaleString('en-US');
  root.CartStyle = {SIDE, TRICKS, RAM, AIR, WIN, MOST, FLANK, BACK, SIDE0, SIDE1, mult, next, match, life, ram, bump, fly, wreck, win, due, bank, names, show, angle, kind, flank};
})(typeof window !== 'undefined' ? window : globalThis);
