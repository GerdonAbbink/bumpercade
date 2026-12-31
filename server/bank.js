// What the server gives one player, and no more. A match runs on the player's own device, so nobody can prove it was real:
// that is why there is a limit. No Cloudflare in here, so the tests can use it.
export const DAY_MOST = 300000; // match style for one account in one UTC day. What is over it waits on the device for the next day
export const GUEST_MOST = 250000; // style from before you signed in, for one account, ever
const KEEP = 60; // how many of the last pays are remembered, so one that is sent again never counts twice

// row: what is stored for this player, or nothing yet. Gives {row, give}, {again, give} for one that came before, or {why}
export function claim(row, {id, n, guest, once}, day) {
  const r = {day, n: 0, guest: 0, ids: [], ...row}; if (r.day !== day) { r.day = day; r.n = 0; }
  const was = once && r.ids.find(i => i[0] === id); if (was) return {again: true, give: was[1]};
  const left = guest ? GUEST_MOST - r.guest : DAY_MOST - r.n, give = guest ? Math.max(0, Math.min(n, left)) : n;
  if (!guest && n > left) return {why: 'day limit'};
  if (guest) r.guest += give; else r.n += give;
  if (once) r.ids = [...r.ids, [id, give]].slice(-KEEP);
  return {row: r, give};
}

// the save did not work: take the claim back, so it can be sent again
export function undo(row, {id, guest}, give, day) {
  const r = {day, n: 0, guest: 0, ids: [], ...row};
  if (guest) r.guest = Math.max(0, r.guest - give); else if (r.day === day) r.n = Math.max(0, r.n - give);
  r.ids = r.ids.filter(i => i[0] !== id); return r;
}
