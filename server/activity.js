// How much the game is played. Only sums per day: no name, account, device number or IP is ever kept. Nothing from Cloudflare in here, so the tests can use it.
// A row is one day in the Netherlands: {open, players, fresh, start, end, min, hours[24], modes, maps, how}
import {DAY_MODES} from './daily.js';
export const STALE = 150000; // the page calls every minute, so after this long it is gone
export const DAYS = 30, MOST_MAPS = 40, MOST_NOW = 2000;
const HOW = ['bots', 'online', 'tv'], KINDS = ['open', 'beat', 'start', 'end', 'back', 'bye']; // back: the page is on screen again, or a match was left. bye: it is closed or out of sight

const CLOCK = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'});
export function when(now = Date.now()) { const p = Object.fromEntries(CLOCK.formatToParts(now).map(x => [x.type, x.value])); return {day: `${p.year}-${p.month}-${p.day}`, hour: +p.hour % 24}; }
export const lastDays = (now = Date.now(), n = DAYS) => { const t = Date.parse(when(now).day + 'T12:00:00Z'); return Array.from({length: n}, (_, i) => new Date(t - (n - 1 - i) * 864e5).toISOString().slice(0, 10)); };

// Anybody can send anything, so only what we know comes through
export function cleanHit(b) {
  if (!b || typeof b !== 'object' || !KINDS.includes(b.k) || !/^[a-z0-9]{8,16}$/.test(b.id)) return null;
  const hit = {k: b.k, id: b.id, play: b.play === true, day: b.day === true, fresh: b.day === true && b.fresh === true};
  if (b.k !== 'start' && b.k !== 'end') return hit;
  if (!DAY_MODES.includes(b.mode) || !HOW.includes(b.how) || !/^[a-z]{2,12}$/.test(b.map)) return null;
  return {...hit, play: b.k === 'start', mode: b.mode, map: b.map, how: b.how};
}

export const empty = () => ({open: 0, players: 0, fresh: 0, start: 0, end: 0, min: 0, hours: Array(24).fill(0), modes: {}, maps: {}, how: {}});
export function add(row, hit, hour) {
  const r = {...empty(), ...row}, up = (o, k) => ({...o, [k]: (Object.hasOwn(o, k) ? o[k] : 0) + 1});
  if (hit.day) r.players++; if (hit.fresh) r.fresh++;
  if (hit.k === 'open') r.open++; if (hit.k === 'end') r.end++; if (hit.k === 'beat' && hit.play) r.min++;
  if (hit.k === 'start') {
    r.start++; r.hours = r.hours.map((n, i) => n + (i === hour)); r.modes = up(r.modes, hit.mode); r.how = up(r.how, hit.how);
    if (Object.hasOwn(r.maps, hit.map) || Object.keys(r.maps).length < MOST_MAPS) r.maps = up(r.maps, hit.map);
  }
  return r;
}

// Who is here now: {id: [last call, what you play, since when]}. What: 'mode map how', or nothing in the menu. The id is new on every page load and goes away again
export const here = (now, t = Date.now()) => Object.fromEntries(Object.entries(now || {}).filter(([, [at]]) => t - at < STALE));
export function seen(now, hit, t = Date.now()) { const l = here(now, t); if (Object.hasOwn(l, hit.id) || Object.keys(l).length < MOST_NOW) {
  const old = l[hit.id], what = hit.k === 'start' ? `${hit.mode} ${hit.map} ${hit.how}` : hit.play && old ? old[1] : ''; l[hit.id] = [t, what, old && old[1] === what && hit.k !== 'start' ? old[2] : t];
} if (hit.k === 'bye') delete l[hit.id]; return l; }
export const count = (now, t = Date.now()) => { const l = Object.values(here(now, t)); return {here: l.length, play: l.filter(([, p]) => p).length, list: l.sort((a, b) => b[2] - a[2]).slice(0, 50).map(([, p, since]) => { const [mode, map, how] = p.split(' '); return {sec: Math.round((t - since) / 1000), ...p && {mode, map, how}}; })}; };
