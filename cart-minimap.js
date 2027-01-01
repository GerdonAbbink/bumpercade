// The minimap in TV mode, bottom left. Paint: the floor with its paint and a dot for each cart. Race: the track, and a dot with a name for each cart. Only a look, the rules never read it.
(function (root) {
  'use strict';
  const PAD = 2.5, STEP = 1 / 30, NEW = .2, DIRT = [0x3a, 0x40, 0x66], ROAD = '#343a66'; // PAD: meters free around the map. STEP: seconds between two drawings, NEW: between two looks at the paint
  const shows = mode => mode === 'race' || mode === 'paint';
  // how the map lies: the same way up as the TV camera sees it, so it is turned around when that looks from the back
  function view(map, M, w, h) {
    const from = (root.CartTv.ANGLE[map] || {}).from || 0, s = Math.cos(from * Math.PI / 180) < -.1 ? -1 : 1, {X, Z} = half(M), k = Math.min(w / X, h / Z) / 2;
    return {s, k, at: (x, z) => [w / 2 + s * x * k, h / 2 + s * z * k]};
  }
  const half = M => ({X: Math.max(...M.edge.map(q => Math.abs(q[0]))) + PAD, Z: Math.max(...M.edge.map(q => Math.abs(q[1]))) + PAD});
  // Where the names go, so that you can read them when the carts are close together. dots: {id, x, y, w: how wide the name is}. tall: how high a name is. old: what came out the last time, a name stays there as long as it fits.
  // Gives by id {x, y: the left top of the name, n: which place around the dot, far: it needs a line to its dot}
  const AROUND = [0, 4, 2, 6, 1, 3, 5, 7].map(i => [Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]), RINGS = [0, 1.1, 2.2, 3.3, 4.6];
  const over = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  function labels(dots, w, h, tall, old = {}) {
    const done = [], out = {}, r = tall * .45;
    for (const d of dots) {
      let best = null;
      RINGS.forEach((ring, i) => AROUND.forEach(([c, s], j) => {
        const n = i * 8 + j, far = r * 1.3 + ring * tall, x = Math.max(0, Math.min(w - d.w, d.x + c * (far + d.w / 2) - d.w / 2)), y = Math.max(0, Math.min(h - tall, d.y + s * (far + tall / 2) - tall / 2)), b = {x, y, w: d.w, h: tall};
        let cost = i * 60 + j * 3 - (old[d.id] && old[d.id].n === n ? 45 : 0);
        for (const o of done) cost += over(b, o) * 20;
        for (const o of dots) cost += over(b, {x: o.x - r, y: o.y - r, w: r * 2, h: r * 2}) * 2;
        if (!best || cost < best.cost) best = {...b, n, far: i > 0, cost};
      }));
      done.push(best); out[d.id] = best;
    }
    return out;
  }

  // el: the canvas. Call tick for every frame on a TV, and hide when there is nothing to show
  function make(el) {
    const g = el.getContext('2d'), tin = document.createElement('canvas'), ground = document.createElement('canvas'); let was = -9, wet = -9, key = '', old = {}, v = null, px = 1, wide = 0;
    const line = (c, l) => { c.beginPath(); l.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](...v.at(x, z))); };
    const rect = (c, [x, z, w, d], col) => { const [a, b] = v.at(x, z); c.fillStyle = col; c.fillRect(a - w * v.k / 2, b - d * v.k / 2, w * v.k, d * v.k); };
    function fit(S, M) {
      const {X, Z} = half(M), high = Math.min(innerHeight * (S.mode === 'race' ? .38 : .34), innerWidth * .28 * Z / X), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(high * X / Z * dpr), h = Math.round(high * dpr), k = [S.map, w, h, innerWidth].join();
      if (k === key) return; key = k; old = {}; wet = -9; px = h / 400; el.width = ground.width = w; el.height = ground.height = h; el.style.width = w / dpr + 'px'; el.style.height = h / dpr + 'px'; v = view(S.map, M, w, h); wide = el.getBoundingClientRect().right / innerWidth;
      const c = ground.getContext('2d'), walls = [M.edge, ...M.islands || []]; c.lineJoin = 'round';
      if (M.track) { // the road is what is between the two walls
        c.beginPath(); for (const l of walls) { l.forEach(([x, z], i) => c[i ? 'lineTo' : 'moveTo'](...v.at(x, z))); c.closePath(); } c.fillStyle = ROAD; c.fill('evenodd');
        for (const p of M.pits || []) rect(c, p, '#070712'); for (const r of M.ramps || []) rect(c, r, '#6a73b0');
        const s = M.track.gates[0]; line(c, [[s.ax, s.az], [s.bx, s.bz]]); c.lineWidth = 7 * px; c.strokeStyle = '#f4f7ff'; c.stroke();
      }
      c.lineWidth = 2.5 * px; c.strokeStyle = M.track ? '#22f0ff' : '#f4f7ff'; for (const l of walls) { line(c, l); c.closePath(); c.stroke(); }
    }
    function paint(S) { // one dot for each square; a bridge lies over the floor below it
      const P = root.CartModes.plan(S.map), c = tin.getContext('2d'), tint = [DIRT, ...[0x12b4ff, root.CartModeLook.COL.pink].map(n => [n >> 16, n >> 8 & 255, n & 255])]; if (tin.width !== P.w || tin.height !== P.h) { tin.width = P.w; tin.height = P.h; }
      const pic = c.createImageData(P.w, P.h), half = P.w * P.h; for (let i = 0; i < half; i++) { const k = P.at[half + i] >= 0 ? P.at[half + i] : P.at[i]; if (k < 0) continue; const q = tint[S.paint[k]]; pic.data.set([q[0], q[1], q[2], 255], i * 4); } c.putImageData(pic, 0, 0);
    }
    return {
      // V: the drawn carts. names and css(i): by cart
      tick(S, V, now, names, css) {
        el.hidden = false; if (Math.abs(now - was) < STEP * .9) return; was = now; const M = root.CartMaps.MAPS[S.map]; fit(S, M); const w = el.width, h = el.height; g.clearRect(0, 0, w, h);
        if (S.paint) {
          if (Math.abs(now - wet) > NEW) { wet = now; paint(S); } const W = tin.width * v.k, H = tin.height * v.k;
          g.save(); g.translate(w / 2, h / 2); g.scale(v.s, v.s); g.imageSmoothingEnabled = false; g.drawImage(tin, -W / 2, -H / 2, W, H); g.restore();
        }
        g.drawImage(ground, 0, 0);
        const race = S.mode === 'race', tall = 24 * px, r = (race ? 8 : 7) * px; g.font = `700 ${21 * px}px "Chakra Petch",sans-serif`; g.textBaseline = 'middle'; g.lineJoin = 'round';
        const dots = S.carts.filter(c => c.alive).map(({id}) => { const p = V[id].g.position, [x, y] = v.at(p.x, p.z); return {id, x, y, w: race ? Math.min(150 * px, g.measureText(names[id] || '').width) + 6 * px : 0}; });
        const put = race ? old = labels(dots, w, h, tall, old) : {};
        for (const d of dots) { const l = put[d.id]; if (!l || !l.far) continue; g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(Math.max(l.x, Math.min(l.x + l.w, d.x)), Math.max(l.y, Math.min(l.y + l.h, d.y))); g.lineWidth = 2 * px; g.strokeStyle = css(d.id); g.stroke(); }
        for (const d of dots) { g.beginPath(); g.arc(d.x, d.y, r, 0, 7); g.lineWidth = 7 * px; g.strokeStyle = '#070712'; g.stroke(); g.fillStyle = css(d.id); g.fill(); g.lineWidth = 3 * px; g.strokeStyle = '#fff'; g.stroke(); }
        for (const d of dots) { const l = put[d.id]; if (!l || !names[d.id]) continue; const a = [names[d.id], l.x + 3 * px, l.y + tall / 2, l.w - 6 * px]; g.lineWidth = 5 * px; g.strokeStyle = '#070712'; g.strokeText(...a); g.fillStyle = '#fff'; g.fillText(...a); }
      },
      get taken() { return el.hidden ? 0 : wide; }, // how much of the screen it covers, from the left
      hide() { el.hidden = true; was = -9; }
    };
  }
  root.CartMinimap = {shows, view, labels, over, make};
})(typeof window !== 'undefined' ? window : globalThis);
