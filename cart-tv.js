// TV mode: a desktop or smart TV hosts a room and only shows the match. No drawing of the page in here.
(function (root) {
  'use strict';
  const DESK = 1024, GAP = 3, PEEK = 14, PEEK_FOR = 2.4; // desktop width; seconds for a double wreck; race peek every so often
  const uaTv = ua => /SMART-TV|SmartTV|Tizen|Web0S|WebOS|BRAVIA|Viera|AFT[A-Z]|TV Safari/i.test(String(ua || ''));
  // TV mode button: desktop landscape, not a phone. A smart TV browser always counts
  function desk({w = 0, h = 0, coarse = false, ua = '', touch = 0} = {}) {
    if (uaTv(ua)) return w >= 800 && w >= h;
    return w >= DESK && w >= h && !coarse;
  }
  // 2 or more wrecks in GAP seconds
  function rush(times, now, gap = GAP) {
    const t = (times || []).filter(x => now - x <= gap && now - x >= 0);
    return t.length >= 2;
  }
  // TV match: same side angle as the lobby, whole arena in view
  function arenaEye(now, wide = 40) {
    const a = now * .07, r = Math.max(36, wide * 1.15);
    return {x: Math.sin(a) * r * .92, y: r * .40, z: Math.cos(a) * r * .92, lx: 0, ly: 5.5, lz: 0};
  }
  // TV lobby: lower, more to the side, still the whole arena. ly 5.5 tilts up a bit from 1.4
  function lobbyEye(now, wide = 40) {
    const a = now * .055, r = Math.max(30, wide * .95);
    return {x: Math.sin(a) * r * .92, y: r * .40, z: Math.cos(a) * r * .92, lx: 0, ly: 5.5, lz: 0};
  }
  // race: keep the pack in view, lean toward the leader. peek: cart id for a short chase cam, or -1
  function packEye(carts, now, peek = -1) {
    const live = (carts || []).filter(c => c && c.alive);
    if (peek >= 0) {
      const c = live.find(x => x.id === peek) || live[0];
      if (c) {
        const s = Math.sin(c.head), q = Math.cos(c.head);
        return {x: c.x - s * 9, y: 7.2, z: c.z - q * 9, lx: c.x + s * 8, ly: .8, lz: c.z + q * 8};
      }
    }
    if (!live.length) return arenaEye(now, 50);
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (const c of live) { minx = Math.min(minx, c.x); maxx = Math.max(maxx, c.x); minz = Math.min(minz, c.z); maxz = Math.max(maxz, c.z); }
    const cx = (minx + maxx) / 2, cz = (minz + maxz) / 2;
    const lead = [...live].sort((a, b) => (a.place || 99) - (b.place || 99) || (b.pts || 0) - (a.pts || 0) || a.id - b.id)[0];
    const lx = cx + (lead.x - cx) * .38, lz = cz + (lead.z - cz) * .38;
    const span = Math.max(22, maxx - minx, maxz - minz) + 18, a = now * .05, dist = span * 1.15;
    return {x: lx + Math.sin(a) * dist * .92, y: dist * .40, z: lz + Math.cos(a) * dist * .92, lx, ly: 5.5, lz};
  }
  // which cart the race cam peeks at, or -1
  function peek(now, ids) {
    const list = (ids || []).filter(i => i >= 0); if (!list.length) return -1;
    const slot = Math.floor(now / PEEK), into = now - slot * PEEK;
    if (into > PEEK_FOR) return -1;
    return list[slot % list.length];
  }
  const api = {DESK, GAP, PEEK, PEEK_FOR, uaTv, desk, rush, arenaEye, lobbyEye, packEye, peek};
  if (typeof module !== 'undefined') module.exports = api; else root.CartTv = api;
})(typeof window !== 'undefined' ? window : globalThis);
