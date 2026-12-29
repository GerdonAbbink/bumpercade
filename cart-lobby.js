// Public rooms: which ones to show, and the record of your online matches. No page in here, so the tests can use it.
(function (root) {
  'use strict';
  const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', OPEN = 3; // no signs that look alike; rows that are always there to play
  const CODE = 6, code = (rnd = Math.random) => Array.from({length: CODE}, () => SIGNS[rnd() * SIGNS.length | 0]).join('');
  function dice(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // Always-open rooms: rows that become a real room when someone presses one. Everybody gets the same codes, so people meet.
  // The codes are new every day (UTC), the maps and modes every 10 minutes.
  // tracks: the maps that are only for the race; a race is always on one of them
  function hashDay(day) { let h = 2166136261; for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619); return h >>> 0; }
  function openRooms(maps, modes, now = Date.now(), tracks = []) {
    const id = dice(Math.floor(now / 86400000)), m = dice(Math.floor(now / 600000)), arenas = maps.filter(x => !tracks.includes(x)); let left = [], kinds = [];
    const day = new Date(now).toISOString().slice(0, 10), today = modes.length ? modes[hashDay(day) % modes.length] : '';
    return Array.from({length: OPEN}, (_, i) => {
      if (!left.length) left = [...(arenas.length ? arenas : maps)]; if (!kinds.length) kinds = [...modes];
      let mode;
      if (i === 0 && today) { mode = today; kinds = kinds.filter(k => k !== today); if (!kinds.length) kinds = [...modes]; }
      else mode = kinds.splice(m() * kinds.length | 0, 1)[0];
      const r = {code: code(id), map: left.splice(m() * left.length | 0, 1)[0], mode}; if (r.mode === 'race' && tracks.length) r.map = tracks[m() * tracks.length | 0]; else if (tracks.includes(r.map)) r.map = (arenas[0] || maps[0] || 'fair'); return r;
    });
  }
  const seat = r => r.players < r.max;
  // the open rows that fill the list up to three
  const fill = (rooms, open) => open.filter(o => !rooms.some(r => r.code === o.code)).slice(0, Math.max(0, OPEN - rooms.filter(seat).length));
  // quick play: the room with the most people that has a seat
  const best = rooms => rooms.filter(seat).sort((a, b) => b.players - a.players)[0] || null;

  // makes up a number for this device, so that a room knows you again
  const device = (rnd = Math.random) => Array.from({length: 12}, () => (rnd() * 36 | 0).toString(36)).join('');

  // record = {wins, kills, deaths, streak}, run = wrecks in this life. won: a whole team can win
  function count(rec, run, e, won = e.id === 0) {
    if (e.k === 'kill' && e.by === 0) { rec.kills++; rec.streak = Math.max(rec.streak, ++run); }
    if (e.k === 'kill' && e.id === 0) { rec.deaths++; run = 0; }
    if (e.k === 'over' && won) rec.wins++;
    return run;
  }
  const record = r => { const o = {}; for (const k of ['wins', 'kills', 'deaths', 'streak']) o[k] = Math.max(0, (r && r[k]) | 0); return o; };
  const kd = r => (r.kills / Math.max(1, r.deaths)).toFixed(2);
  // the room server. On the Worker itself and on your own computer that is this address; on GitHub Pages and any other static host it is the live Worker
  const WORKER = 'https://bumpercade.gerdon262.workers.dev';
  function workerBase(loc = typeof location !== 'undefined' ? location : {}) {
    const h = String(loc.hostname || '');
    if (h === 'localhost' || h === '127.0.0.1' || h === 'workers.dev' || h.endsWith('.workers.dev')) return String(loc.origin || '').replace(/\/$/, '');
    return WORKER;
  }
  // the page you are on, with a trailing slash, so /bumpercade stays in the link
  function pageUrl(loc = typeof location !== 'undefined' ? location : {}) {
    const u = new URL(loc.href || 'https://gerdonabbink.github.io/bumpercade/');
    u.hash = ''; u.search = '';
    if (/\/index\.html$/i.test(u.pathname)) u.pathname = u.pathname.replace(/index\.html$/i, '');
    if (!u.pathname.endsWith('/')) u.pathname += '/';
    return u.href;
  }
  const shareUrl = (code, loc) => { const u = new URL(pageUrl(loc)); u.searchParams.set('room', code); return u.href; };
  // ?room=CODE from a share link: 6 letters or digits, else nothing. Old 4-character links are ignored
  const roomQuery = search => { const v = String(new URLSearchParams(String(search || '').replace(/^\?/, '')).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return v.length === CODE ? v : ''; };
  // the field keeps what you typed. The query only fills it the first time, and never after you edit, join or leave
  const roomField = ({typed, held, query, used}) => typed != null ? typed : held != null && held !== '' ? held : used ? '' : roomQuery(query);
  root.CartLobby = {CODE, code, device, openRooms, fill, best, seat, count, record, kd, roomQuery, roomField, workerBase, pageUrl, shareUrl, WORKER};
})(typeof window !== 'undefined' ? window : globalThis);
