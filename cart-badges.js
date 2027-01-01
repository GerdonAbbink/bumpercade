// Badges: what you did in the game, for the Profile page and the end of a match. Only looks: no style, never a stronger cart.
// Counted where your style is paid, so practice with fake lag never counts. Loaded after cart-modes.js. The Worker knows the same ids in server/badges.js.
(function (root) {
  'use strict';
  const LIFE = 5; // from this wreck on in one life, each one pays x3
  const modes = () => Object.keys(root.CartModes.MODES);
  // id, name, what to do, how often. of: what it counts. svg: the picture, 24 x 24
  const LIST = [
    {id: 'wreck', name: 'First wreck', say: 'Wreck a cart', need: 1, of: 'wreck', svg: '<path d="M12 2.5l2.3 5.6 5.7-2-2.5 5.5 4 3.9-6 .4-.5 5.6-4-4.2-4.8 3 .9-5.8L2 12l5.4-1.8L6.6 4.5l4 3z"/>'},
    {id: 'win', name: 'First win', say: 'Win a match', need: 1, of: 'win', svg: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.5H3.5c0 3.5 1.5 5 4 5M17 5.5h3.5c0 3.5-1.5 5-4 5M12 14v4M8 20.5h8M9.5 18h5"/>'},
    {id: 'fire', name: 'On fire', say: `Wreck ${LIFE} carts in one life`, need: LIFE, of: 'life', svg: '<path d="M12 2.5c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.5-4 2.5-5.5.5 1.5 1 2 2 2.5C10.5 8 10.5 5 12 2.5zM12 20c-1.7 0-2.5-1.2-2.5-2.5S11 15 12 13.5c1 1.5 2.5 2.5 2.5 4S13.7 20 12 20z"/>'},
    {id: 'air', name: 'Air mail', say: 'Jump and land on a cart', need: 1, of: 'air', svg: '<path d="M2.5 11.5L21.5 3l-5 17.5-5-6.5zM21.5 3l-10 11v6l2.6-3.2"/>'},
    {id: 'goal', name: 'Top scorer', say: 'Score 5 goals in Bumper Ball', need: 5, of: 'goal', svg: '<path d="M2.5 19.5V4.5h19v15M2.5 9h19M7.5 4.5V12M12 4.5V12M16.5 4.5V12"/><circle cx="12" cy="17.5" r="3.5"/>'},
    {id: 'all', name: 'All-rounder', say: 'Win in every mode', get need() { return modes().length; }, of: 'modes', svg: '<path d="M12 2.5v19M2.5 12h19M5.3 5.3l13.4 13.4M18.7 5.3L5.3 18.7"/><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="3"/>'},
    {id: 'team', name: 'Team player', say: 'Win 10 online matches', need: 10, of: 'online', svg: '<circle cx="8.5" cy="8" r="3.5"/><path d="M2 20c0-4.5 2.5-6.5 6.5-6.5S15 15.5 15 20M15 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14c3 .7 4.5 2.7 4.5 6"/>'},
    {id: 'daily', name: 'Daily regular', say: 'Finish the daily mission on 7 days', need: 7, of: 'days', svg: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.5V7M16 2.5V7M8.5 15l2.5 2.5 4.5-4.5"/>'},
    {id: 'side', name: 'Side swipe', say: 'Hit 10 carts in the side', need: 10, of: 'side', svg: '<rect x="13.5" y="3" width="7" height="18" rx="2.5"/><path d="M2.5 12h8M7 8l4 4-4 4M17 7v.1M17 17v.1"/>'},
    {id: 'paint', name: 'Painter', say: 'Win a Paint match', need: 1, of: 'paint', svg: '<rect x="3" y="3" width="15" height="6" rx="1.5"/><path d="M18 6h3v6h-9v3M10.5 15h3v6.5h-3z"/>'}
  ];
  const IDS = LIST.map(b => b.id), ADD = ['wreck', 'win', 'air', 'goal', 'online', 'days', 'side', 'paint'], num = v => Math.max(0, Math.floor(+v) || 0), known = l => IDS.filter(id => Array.isArray(l) && l.includes(id));

  /* store.badges = {got, n, modes, life, day, news, uid, up, park}
     got: what you earned. n: how far you are. news: earned, and not shown to you yet.
     uid: whose badges these are, or nothing when you never signed in. up: what the account has already. park: badges of other accounts on this device */
  function state(store) {
    const b = store.badges = store.badges && typeof store.badges === 'object' && !Array.isArray(store.badges) ? store.badges : {};
    b.got = known(b.got); b.news = known(b.news); const n = b.n && typeof b.n === 'object' ? b.n : {}; b.n = Object.fromEntries(ADD.map(k => [k, num(n[k])])); b.life = num(b.life);
    b.modes = Array.isArray(b.modes) ? [...new Set(b.modes)].filter(m => modes().includes(m)) : []; return b;
  }
  const has = (store, id) => state(store).got.includes(id);
  function at(store, id) { // how far you are, never more than it needs. A badge you have is always full
    const b = state(store), l = LIST.find(i => i.id === id); if (b.got.includes(id)) return l.need;
    return Math.min(l.need, l.of === 'modes' ? b.modes.length : l.of === 'life' ? b.life : b.n[l.of]);
  }
  function check(store) { // gives the ones that are new
    const b = state(store), l = LIST.filter(i => !b.got.includes(i.id) && at(store, i.id) >= i.need).map(i => i.id); if (l.length) { b.got = known([...b.got, ...l]); b.news = known([...b.news, ...l]); } return l;
  }

  // what happens in one match is kept apart, until your style is paid
  const tally = () => ({wreck: 0, air: 0, goal: 0, side: 0});
  function saw(t, e) { // you are cart 0
    if (e.k === 'goal' && e.id === 0) t.goal++; // id is the cart that gets the goal, by is who shot it in their own
    if (e.by !== 0 || e.id === 0) return; const tricks = Array.isArray(e.tricks) ? e.tricks : [];
    if (e.k === 'kill') { t.wreck++; if (tricks.includes('air')) t.air++; }
    if (e.k === 'spin' && e.flank === 'side') t.side++;
  }
  // best: your most wrecks in one life. won: the mode you won, or nothing. Empties the tally, so it can be called twice in a match
  function commit(store, t, {best, won, online} = {}) {
    const b = state(store); for (const k of Object.keys(t)) { b.n[k] += t[k]; t[k] = 0; } b.life = Math.max(b.life, num(best));
    if (won) { b.n.win++; if (online) b.n.online++; if (won === 'paint') b.n.paint++; if (!b.modes.includes(won)) b.modes.push(won); }
    return check(store);
  }
  function day(store, d) { const b = state(store); if (b.day === d) return []; b.day = d; b.n.days++; return check(store); } // the daily mission is done on this day
  function news(store) { const b = state(store), l = b.news; b.news = []; return l; } // shown once

  /* the account. Only what you earned goes there, how far you are stays on the device */
  // Badges from before you signed in go to the first account. Those of another account wait until it is back
  function enter(store, uid) {
    let b = state(store); if (b.uid === uid) return; if (!b.uid) { b.uid = uid; return; }
    const park = {...b.park}, back = park[uid]; delete park[uid]; delete b.park; park[b.uid] = b; store.badges = back || {}; b = state(store); b.uid = uid; b.park = park;
  }
  const unsent = store => { const b = state(store), up = known(b.up); return b.got.filter(id => !up.includes(id)); };
  function join(store, list) { const b = state(store); b.up = known(list); b.got = known([...b.got, ...b.up]); } // what the account has now
  root.CartBadges = {LIST, IDS, LIFE, state, has, at, tally, saw, commit, day, news, enter, unsent, join, find: id => LIST.find(b => b.id === id)};
})(typeof window !== 'undefined' ? window : globalThis);
