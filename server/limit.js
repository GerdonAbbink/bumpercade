// Token buckets, no Cloudflare in here, so the tests can use them.
export const LIMITS = {
  room: {cap: 8, refill: 8000},
  join: {cap: 16, refill: 3000},
  lobby: {cap: 24, refill: 2000},
  nick: {cap: 12, refill: 4000},
  pay: {cap: 10, refill: 5000},
  daily: {cap: 8, refill: 5000},
  badges: {cap: 8, refill: 5000},
  hit: {cap: 40, refill: 3000},
  activity: {cap: 20, refill: 2000}
};

export function take(map, key, kind, now = Date.now()) {
  const L = LIMITS[kind]; if (!L) return false;
  const id = kind + ':' + key; let b = map.get(id) || {n: L.cap, t: now};
  const add = Math.floor((now - b.t) / L.refill);
  if (add > 0) { b = {n: Math.min(L.cap, b.n + add), t: b.t + add * L.refill}; }
  if (b.n < 1) { map.set(id, b); return false; }
  b.n--; map.set(id, b); return true;
}

export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'unknown';
}
