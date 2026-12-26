// The bounty on the leader, and the extra rules a host can pick for a room. Only rules, no drawing. Loaded before cart-sim.js.
(function (root) {
  'use strict';
  // rules of a room. A room sends a list of these names, S.rules has them as {name: true}
  const RULES = {knock: 'Double knockback', tiny: 'Tiny carts', ice: 'All ice', one: 'One life'};
  const TINY = .6, KNOCK = 2; // how big a tiny cart is, and how much harder a hit pushes
  const LEAST = 2; // wrecks in one life before there is a bounty on you
  const clean = l => Array.isArray(l) ? Object.keys(RULES).filter(k => l.includes(k)) : []; // the list can come from another player
  const fits = (l, mode) => clean(l).filter(k => k !== 'one' || !root.CartModes.MODES[mode].end); // one life means nothing when lives are endless
  const on = l => Object.fromEntries(clean(l).map(k => [k, true]));
  const names = l => clean(l).map(k => RULES[k]);

  // S.bounty: the living cart with the longest chain, or -1. With the same chain the first one keeps it.
  // Called when a chain changes. Modes with rules of their own have no bounty, and a guest hears from the host who has it
  function bounty(S) {
    if (S.guess || root.CartModes.MODES[S.mode].game) return;
    const l = S.carts.filter(c => c.alive && c.chain >= LEAST), top = Math.max(0, ...l.map(c => c.chain)), was = S.carts[S.bounty];
    if (was && l.includes(was) && was.chain === top) return;
    const c = l.filter(c => c.chain === top).sort((a, b) => b.style - a.style || a.id - b.id)[0];
    S.bounty = c ? c.id : -1; if (c) S.ev.push({k: 'bounty', id: c.id});
  }
  root.CartRules = {RULES, TINY, KNOCK, LEAST, clean, fits, on, names, bounty};
})(typeof window !== 'undefined' ? window : globalThis);
