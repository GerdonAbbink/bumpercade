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
  // The best angle for each map, measured with rays from the camera to the floor: the lowest one from which nearly the whole floor is free of roofs, walls and tents.
  // tip: degrees down from level. from: the side it looks from, in degrees, 0 is +z and 90 is +x. sway: how far it swings to both sides of that; no sway: it goes all the way around
  const ANGLE = {
    fair: {tip: 54}, // over the edge of the tent: anything lower looks at the canvas
    ice: {tip: 37, from: 90, sway: 24}, // from behind a goal, under the roof and past the cube
    wash: {tip: 54, from: 218, sway: 10}, // from a corner, into the tunnels
    arcade: {tip: 42},
    pier: {tip: 39, from: 80, sway: 24}, // over the end of a half, across the gap
    sky: {tip: 54, from: 0, sway: 14}, canal: {tip: 56, from: 0, sway: 10},
    yard: {tip: 54, from: 0, sway: 12}, // steep, so that you see who has which floor
    stadium: {tip: 42, from: 0, sway: 14}, // from a long side, over the stand, with a goal on both ends
    toys: {tip: 43, from: 10, sway: 16},
    canyon: {tip: 52, from: 190, sway: 14}, // steep, the rocks are high
    frost: {tip: 46, from: 350, sway: 16}
  }, PLAIN = {tip: 50}, FOV = 62, RAD = Math.PI / 180, FILL = .94, HIGH = 2.2; // FILL: how much of the screen the map may take. HIGH: of the walls
  const angle = (map, now, speed = .07) => { const a = ANGLE[map] || PLAIN; return {tip: a.tip * RAD, turn: a.sway ? (a.from + Math.sin(now * speed) * a.sway) * RAD : now * speed}; };
  // the nearest spot from which all points [x, y, z] are on the screen, when you look from that side. fill: the part of the width and of the height to use, and if it is not the same, the part left of the middle
  function fit(points, {tip, turn}, aspect = 16 / 9, fill = [FILL, FILL]) {
    const s = Math.sin(turn), c = Math.cos(turn), q = Math.sin(tip), k = Math.cos(tip), ty = Math.tan(FOV / 2 * RAD), kx = ty * aspect * fill[0], kl = ty * aspect * (fill[2] === undefined ? fill[0] : fill[2]), ky = ty * fill[1];
    let r = -1e9, l = -1e9, u = -1e9, d = -1e9;
    for (const [x, y, z] of points) { const f = -s * k * x - q * y - c * k * z, a = c * x - s * z, b = -s * q * x + k * y - c * q * z; r = Math.max(r, a - kx * f); l = Math.max(l, -a - kl * f); u = Math.max(u, b - ky * f); d = Math.max(d, -b - ky * f); }
    const f = Math.min(-(r + l) / (kx + kl), -(u + d) / 2 / ky), a = (r - l + (kx - kl) * f) / 2, b = (u - d) / 2, x = c * a - s * q * b - s * k * f, y = k * b - q * f, z = -s * a - c * q * b - c * k * f, m = y / q; // m: from the camera to the floor
    return {x, y, z, lx: x - s * k * m, ly: 0, lz: z - c * k * m};
  }
  // the outline of a map, on the floor and along the top of the walls. zone: how wide the ring is, so that it comes closer when the ring closes
  function outline(M, zone = 99, mid = [0, 0]) {
    const w = Math.max(18, zone + 5);
    return M.edge.flatMap(([x, z]) => { const dx = x - mid[0], dz = z - mid[1], k = Math.min(1, w / (Math.hypot(dx, dz) || 1)); return [0, HIGH].map(y => [mid[0] + dx * k, y, mid[1] + dz * k]); });
  }
  // taken: the part of the width on the left that the minimap covers, the match stays right of it
  const beside = taken => [FILL, FILL, Math.min(FILL, 1 - 2 * taken)];
  // TV match: the whole arena, or what the ring leaves of it
  const arenaEye = (now, map, M, {zone, mid, aspect, taken = 0} = {}) => fit(outline(M, zone, mid), angle(map, now), aspect, beside(taken));
  // TV lobby: the whole arena in the free part of the screen, left of the list. free: how much of the width that is
  const lobbyEye = (now, map, M, {free = 1, aspect} = {}) => fit(outline(M), angle(map, now, .055), aspect, [FILL * free, FILL]);
  // race: all carts on the screen, from the best side of the track. peek: cart id for a short chase cam, or -1
  function packEye(carts, now, peek, map, M, aspect, taken = 0) {
    const live = (carts || []).filter(c => c && c.alive);
    if (peek >= 0) {
      const c = live.find(x => x.id === peek) || live[0];
      if (c) {
        const s = Math.sin(c.head), q = Math.cos(c.head);
        return {x: c.x - s * 9, y: 7.2, z: c.z - q * 9, lx: c.x + s * 8, ly: .8, lz: c.z + q * 8};
      }
    }
    if (!live.length) return arenaEye(now, map, M, {aspect});
    const xs = live.map(c => c.x), zs = live.map(c => c.z), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, box = (x, z, r) => [[x - r, 0, z - r], [x + r, 0, z - r], [x - r, 0, z + r], [x + r, 0, z + r]];
    return fit([...live.flatMap(c => box(c.x, c.z, 6)), ...box(x, z, 17)], angle(map, now, .05), aspect, beside(taken)); // 17: never nearer than this, so you see where they go
  }
  // moves softly to the new spot, so that a wreck or a cart that comes back gives no jerk. cut: jump there now
  function ease(at, to, dt, cut) {
    if (!at || cut) return {...to};
    const k = 1 - Math.exp(-dt * 1.8), o = {}; for (const n of ['x', 'y', 'z', 'lx', 'ly', 'lz']) o[n] = at[n] + (to[n] - at[n]) * k; return o;
  }
  // which cart the race cam peeks at, or -1
  function peek(now, ids) {
    const list = (ids || []).filter(i => i >= 0); if (!list.length) return -1;
    const slot = Math.floor(now / PEEK), into = now - slot * PEEK;
    if (into > PEEK_FOR) return -1;
    return list[slot % list.length];
  }
  const api = {DESK, GAP, PEEK, PEEK_FOR, uaTv, desk, rush, ANGLE, fit, outline, arenaEye, lobbyEye, packEye, ease, peek};
  if (typeof module !== 'undefined') module.exports = api; else root.CartTv = api;
})(typeof window !== 'undefined' ? window : globalThis);
