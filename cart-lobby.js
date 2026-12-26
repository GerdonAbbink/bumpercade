// Public rooms: which ones to show, and the record of your online matches. No page in here, so the tests can use it.
(function (root) {
  'use strict';
  const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OPEN = 3; // no signs that look alike; rows that are always there to play
  const code = (rnd = Math.random) => Array.from({length: 4}, () => SIGNS[rnd() * SIGNS.length | 0]).join('');
  function dice(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Always-open rooms: rows that become a real room when someone presses one. Everybody gets the same codes, so people meet.
  // The codes are new every day (UTC), the maps every 10 minutes.
  function openRooms(maps, now = Date.now()) {
    const id = dice(Math.floor(now / 86400000)), m = dice(Math.floor(now / 600000)); let left = [];
    return Array.from({length: OPEN}, () => { if (!left.length) left = [...maps]; return {code: code(id), map: left.splice(m() * left.length | 0, 1)[0]}; });
  }
  const seat = r => r.players < r.max;
  // the open rows that fill the list up to three
  const fill = (rooms, open) => open.filter(o => !rooms.some(r => r.code === o.code)).slice(0, Math.max(0, OPEN - rooms.filter(seat).length));
  // quick play: the room with the most people that has a seat
  const best = rooms => rooms.filter(seat).sort((a, b) => b.players - a.players)[0] || null;

  // record = {wins, kills, deaths, streak}, run = wrecks in this life
  function count(rec, run, e) {
    if (e.k === 'kill' && e.by === 0) { rec.kills++; rec.streak = Math.max(rec.streak, ++run); }
    if (e.k === 'kill' && e.id === 0) { rec.deaths++; run = 0; }
    if (e.k === 'over' && e.id === 0) rec.wins++;
    return run;
  }
  const record = r => { const o = {}; for (const k of ['wins', 'kills', 'deaths', 'streak']) o[k] = Math.max(0, (r && r[k]) | 0); return o; };
  const kd = r => (r.kills / Math.max(1, r.deaths)).toFixed(2);
  root.CartLobby = {code, openRooms, fill, best, seat, count, record, kd};
})(typeof window !== 'undefined' ? window : globalThis);
