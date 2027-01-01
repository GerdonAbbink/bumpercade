// Mode of the day: one mode per UTC day, the same for everybody. +25% style in that mode. No drawing.
// Needs nothing. The Worker uses the same pick in server/daily.js.
(function (root) {
  'use strict';
  const MODES = ['last', 'ffa', 'team', 'crown', 'bomb', 'infect', 'gold', 'flag', 'ball', 'paint', 'race'];
  const utc = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
  function hash(day) { let h = 2166136261; for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619); return h >>> 0; }
  const mode = (now = Date.now()) => MODES[hash(utc(now)) % MODES.length];
  const on = (m, now = Date.now()) => m === mode(now);
  // whole match style, before the cap. n is the unboosted amount
  const boost = (n, m, now = Date.now()) => { n = Math.floor(+n) || 0; return n > 0 && on(m, now) ? Math.floor(n * 1.25) : n; };
  const name = now => { const k = mode(now), names = root.CartSim && root.CartSim.MODES; return names && names[k] ? names[k].name : k; };
  const line = (now = Date.now()) => `Mode of the day: ${name(now)}, +25% style`;
  const short = (now = Date.now()) => `${name(now)} +25%`; // for the thin line on home
  const tag = (m, now = Date.now()) => on(m, now) ? '+25%' : ''; // the badge on a mode button
  root.CartDay = {MODES, utc, hash, mode, on, boost, line, short, tag};
})(typeof window !== 'undefined' ? window : globalThis);
