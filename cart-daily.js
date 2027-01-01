// Daily challenge: one task a day, the same for everybody. Progress stays on this device, but that you finished it is known by your account. Only numbers, no drawing.
// Needs nothing. Loaded after cart-style.js. The Worker uses the same pool in server/daily.js.
(function (root) {
  'use strict';
  const MOST = 2000;
  // kind ev: an event from the match, where who is the field that has to be you. flank: only from that side. sum: counts the n of the event
  const POOL = [
    {id: 'even', say: 'Revenge wrecks', need: 1, pay: 600, kind: 'trick', trick: 'back'},
    {id: 'king', say: 'Get 2 Kingslayer wrecks', need: 2, pay: 1000, kind: 'trick', trick: 'king'},
    {id: 'air', say: 'Get 3 Air mail wrecks', need: 3, pay: 800, kind: 'trick', trick: 'air'},
    {id: 'play', say: 'Finish 2 matches', need: 2, pay: 600, kind: 'play'},
    {id: 'win', say: 'Win a match', need: 1, pay: 800, kind: 'win'},
    {id: 'flank', say: 'Hit 5 carts from the side', need: 5, pay: 600, kind: 'ev', ev: 'spin', who: 'by', flank: 'side'},
    {id: 'rush', say: 'Get 2 Double wrecks', need: 2, pay: 800, kind: 'trick', trick: 'rush'},
    {id: 'wreck', say: 'Wreck 8 carts', need: 8, pay: 800, kind: 'wreck'},
    {id: 'race', say: 'Win a Race', need: 1, pay: 1000, kind: 'win', mode: 'race'},
    {id: 'crown', say: 'Hold the crown 20 s', need: 20, pay: 1000, kind: 'crown'},
    {id: 'last', say: 'Win Last standing', need: 1, pay: 1000, kind: 'win', mode: 'last'},
    {id: 'gold', say: 'Win Gold Rush', need: 1, pay: 1000, kind: 'win', mode: 'gold'},
    {id: 'infect', say: 'Win Infected', need: 1, pay: 1000, kind: 'win', mode: 'infect'},
    {id: 'flag', say: 'Score 2 flags', need: 2, pay: 1000, kind: 'flag'},
    {id: 'power', say: 'Take 4 power-ups', need: 4, pay: 600, kind: 'take'},
    {id: 'ball', say: 'Take a gold power-up', need: 1, pay: 800, kind: 'take', big: true},
    {id: 'ice', say: 'Win on Ice Rink', need: 1, pay: 1000, kind: 'win', map: 'ice'},
    {id: 'few', say: 'Wreck 3 carts', need: 3, pay: 500, kind: 'wreck'},
    {id: 'spin', say: 'Make 10 carts spin', need: 10, pay: 600, kind: 'ev', ev: 'spin', who: 'by'},
    {id: 'behind', say: 'Hit 3 carts from behind', need: 3, pay: 600, kind: 'ev', ev: 'spin', who: 'by', flank: 'back'},
    {id: 'fly', say: 'Get air time 3 times', need: 3, pay: 600, kind: 'ev', ev: 'float', who: 'id'},
    {id: 'coins', say: 'Grab 20 coins in Gold Rush', need: 20, pay: 600, kind: 'ev', ev: 'coin', who: 'id', sum: true},
    {id: 'grab', say: 'Take the crown 3 times', need: 3, pay: 600, kind: 'ev', ev: 'crown', who: 'id'},
    {id: 'pass', say: 'Pass the bomb 3 times', need: 3, pay: 600, kind: 'ev', ev: 'pass', who: 'by'},
    {id: 'steal', say: 'Pick up 3 flags in CTF', need: 3, pay: 600, kind: 'ev', ev: 'flagUp', who: 'id'},
    {id: 'goal', say: 'Score a goal in Bumper Ball', need: 1, pay: 800, kind: 'ev', ev: 'goal', who: 'id'},
    {id: 'line', say: 'Finish a Race', need: 1, pay: 600, kind: 'ev', ev: 'finish', who: 'id'},
    {id: 'paint', say: 'Finish a Paint match', need: 1, pay: 600, kind: 'play', mode: 'paint'},
    {id: 'team', say: 'Win Teams', need: 1, pay: 800, kind: 'win', mode: 'team'},
    {id: 'match', say: 'Win Bumper Ball', need: 1, pay: 1000, kind: 'win', mode: 'ball'}
  ];
  const utc = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
  function hash(day) { let h = 2166136261; for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619); return h >>> 0; }
  const today = (now = Date.now()) => POOL[hash(utc(now)) % POOL.length];
  const payOf = t => { const n = Math.floor(+t.pay) || 0; return n > 0 && n <= MOST ? n : 0; };

  // store.daily = {d, id, n, paid, hold}. A new UTC day starts at zero. So does another task on the same day (after an update), but what is paid stays paid
  function state(store, now = Date.now()) {
    const d = utc(now), t = today(now); store = store || {};
    if (!store.daily || store.daily.d !== d) store.daily = {d, id: t.id, n: 0, paid: false, hold: 0};
    const s = store.daily; if (s.id !== t.id) { s.id = t.id; s.n = s.hold = 0; } s.n = Math.max(0, Math.min(t.need, Math.floor(+s.n) || 0)); s.paid = !!s.paid; s.hold = Math.max(0, +s.hold || 0); return s;
  }
  const done = (store, now) => { const t = today(now), s = state(store, now); return s.n >= t.need; };
  function bump(store, n, now = Date.now()) {
    const t = today(now), s = state(store, now); if (s.paid || s.n >= t.need || !(n > 0)) return s;
    s.n = Math.min(t.need, s.n + n); return s;
  }
  // Fake lag is only a test, same as style pay: it does not count. Bot matches and online matches do
  function counts(net, lag) {
    if (lag) return false;
    const P = root.CartNet && root.CartNet.Practice; return !(P && net instanceof P);
  }
  function saw(store, S, e, now = Date.now()) {
    if (!S || !e) return state(store, now); const t = today(now);
    if (t.kind === 'trick' && e.k === 'kill' && e.by === 0 && Array.isArray(e.tricks) && e.tricks.includes(t.trick)) bump(store, 1, now);
    if (t.kind === 'wreck' && e.k === 'kill' && e.by === 0) bump(store, 1, now);
    if (t.kind === 'ev' && e.k === t.ev && e[t.who] === 0 && (!t.flank || e.flank === t.flank)) bump(store, t.sum ? Math.floor(+e.n) || 0 : 1, now);
    if (t.kind === 'play' && e.k === 'over' && (!t.mode || S.mode === t.mode)) bump(store, 1, now);
    if (t.kind === 'flag' && e.k === 'flagIn' && e.id === 0) bump(store, 1, now);
    if (t.kind === 'take' && e.k === 'take' && e.id === 0 && (!t.big || e.big)) bump(store, 1, now);
    if (t.kind === 'win' && e.k === 'over' && S.carts[0] && S.carts[0].place === 1 && (!t.mode || S.mode === t.mode) && (!t.map || S.map === t.map)) bump(store, 1, now);
    return state(store, now);
  }
  // crown hold is seconds, not an event. Count whole seconds so the home line can show 7/20
  function hold(store, S, dt, now = Date.now()) {
    const t = today(now); if (t.kind !== 'crown' || !S || S.mode !== 'crown' || !S.game || S.game.own !== 0 || !(dt > 0)) return state(store, now);
    const s = state(store, now); if (s.paid || s.n >= t.need) return s;
    s.hold += dt; const n = Math.min(t.need, Math.floor(s.hold)); if (n > s.n) s.n = n; return s;
  }
  function parts(store, now = Date.now()) {
    const t = today(now), s = state(store, now);
    return {say: t.say, n: `${Math.min(s.n, t.need)}/${t.need}`, pay: s.paid ? '' : '+' + payOf(t)};
  }
  function line(store, now = Date.now()) { const p = parts(store, now); return `${p.say}  ${p.n}  ${p.pay || 'done'}`; } // for screen readers: they can't see the strike through
  // guest: pay local style once. Signed-in players never use this: the Worker writes the bank
  function guestPay(store, now = Date.now()) {
    const t = today(now), s = state(store, now); if (s.paid || s.n < t.need) return 0;
    s.paid = true; return payOf(t);
  }
  function mark(store, now = Date.now()) { state(store, now).paid = true; }
  // your account says it is finished already, on another device or address: then it is finished here too. day: the day the Worker meant. True when that is new here
  function finish(store, day, now = Date.now()) {
    if (day !== utc(now) || done(store, now)) return false;
    const s = state(store, now); s.n = today(now).need; s.paid = true; return true;
  }
  root.CartDaily = {MOST, POOL, utc, today, state, done, bump, counts, saw, hold, parts, line, guestPay, mark, finish, payOf};
})(typeof window !== 'undefined' ? window : globalThis);
