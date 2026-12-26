// How the maps look: floor, walls, sky, and the things that move. Only drawing: where everything stands comes from cart-maps.js.
(function (root) {
  'use strict';
  root.MapLook = (THREE, scene) => {
    const BLOCK = [0x7d5cf0, 0x9b7bff, 0x4a35a8]; // colors of the cubes in a block that breaks
    const M = root.CartMaps, UP = -Math.PI / 2;
    let into = scene, W = 0; // into: the group that new things land in. W: how far the map that is being made reaches
    const flat = (c, o) => new THREE.MeshLambertMaterial({color: c, flatShading: true, ...o}), glow = (c, o) => new THREE.MeshBasicMaterial({color: c, fog: false, ...o}), add = {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false};
    const mesh = (g, m, x = 0, y = 0, z = 0, p = into) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 8) => new THREE.SphereGeometry(r, n, n - 2);
    function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
    const disc = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff88'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const group = (x = 0, y = 0, z = 0, p = into) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const points = (list, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({map: disc, ...add, ...o})); p.frustumCulled = false; into.add(p); return p; };
    const hazM = glow(0xff3355), hazF = glow(0xff3355, {...add, opacity: .3, side: THREE.DoubleSide});

    /* ---------- parts that every map has ---------- */
    const sky = stops => mesh(new THREE.SphereGeometry(190, 24, 12), new THREE.MeshBasicMaterial({side: THREE.BackSide, fog: false, map: paint(8, 256, g => { const l = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 8, 256); })}));
    // many things that never move, made into one thing per material: much less work for a phone
    function fuse(g) {
      const all = new Map(); g.updateMatrixWorld(true); // g itself stands on 0, 0
      g.traverse(o => { if (o.isMesh) { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); if (!all.has(o.material)) all.set(o.material, []); all.get(o.material).push(q); } });
      into.remove(g);
      for (const [m, l] of all) { const q = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const out = new Float32Array(l.reduce((s, x) => s + x.attributes[k].array.length, 0)); let i = 0; for (const x of l) { out.set(x.attributes[k].array, i); i += x.attributes[k].array.length; } q.setAttribute(k, new THREE.BufferAttribute(out, n)); } mesh(q, m); }
    }
    // the piece of wall i of a map. miter: how much further it runs on both ends for every unit that it moves outward, so that the pieces keep meeting
    const bend = (p, q) => { const c = p.ux * q.ux + p.uz * q.uz, k = Math.abs(p.ux * q.uz - p.uz * q.ux); return k < 1e-6 ? 0 : (1 - c) / k * (q.inner ? -1 : 1); };
    const miter = (map, i) => { const l = map.sides, n = l.length; return [bend(l[(i + n - 1) % n], l[i]), bend(l[i], l[(i + 1) % n])]; };
    // a group that stands `off` outside wall i: x runs along the wall from its middle, z away from the arena. long: how long the wall is out there
    function outside(map, i, off, p) { const s = map.sides[i], [a, b] = miter(map, i), m = (s.len + (b - a) * off) / 2, g = group(s.x + s.ux * m - s.nx * off, 0, s.z + s.uz * m - s.nz * off, p); g.rotation.y = Math.atan2(-s.nx, -s.nz); return {g, long: s.len + (a + b) * off}; }
    // a flat piece in the shape of the map, and a picture for it. f draws in arena units, 0,0 in the middle
    function slab(map, f) {
      const line = new THREE.Shape(map.edge.map(([x, z]) => new THREE.Vector2(x, -z))); for (const [x, z, w, d] of map.pits || []) line.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(x + a * w / 2, b * d / 2 - z)))); // the pits stay open
      const size = 1280, geo = new THREE.ShapeGeometry(line), P = geo.attributes.position; for (let i = 0; i < P.count; i++) geo.attributes.uv.setXY(i, (P.getX(i) + W) / W / 2, (P.getY(i) + W) / W / 2);
      return [geo.rotateX(UP), paint(size, size, g => { g.scale(size / W / 2, size / W / 2); g.translate(W, W); f(g); })];
    }
    // the danger zone in front of every red wall: f fills it, with x along the wall, y inward, and L how long the wall is
    const DEEP = 3.4, zones = (map, g, f) => map.sides.forEach((s, n) => {
      if (s.kind !== 1) return; const [a, b] = miter(map, n).map(v => Math.max(0, v) * DEEP), L = s.len; g.save(); g.transform(s.ux, s.uz, s.nx, s.nz, s.x, s.z);
      g.beginPath(); g.moveTo(-.1, -.1); g.lineTo(L + .1, -.1); g.lineTo(L - b, DEEP); g.lineTo(a, DEEP); g.clip(); f(L); g.restore();
    });
    // the painted floor, with stripes in the danger zones
    function floor(map, f) {
      const [geo, pic] = slab(map, g => { f(g); zones(map, g, L => {
        g.fillStyle = '#4a1030'; g.fillRect(-1, -1, L + 2, DEEP + 2); g.fillStyle = '#ff3355';
        const k = Math.max(1, Math.round(L / 1.6)), w = L / k; for (let i = -2; i <= k; i++) { const x = i * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * .44, 0); g.lineTo(x + w * .44 + 2, DEEP); g.lineTo(x + 2, DEEP); g.fill(); }
      }); }); return mesh(geo, new THREE.MeshBasicMaterial({map: pic}));
    }
    const tiles = (g, a, b) => { for (let i = 0; i < 18; i++) for (let j = 0; j < 18; j++) { const x = i * 4 - 36, y = j * 4 - 36; g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(x, y, 4.05, 4.05); g.fillStyle = '#ffffff09'; g.fillRect(x + .15, y + .15, 3.7, 3.7); } };
    const circle = (g, r, c, w = .3) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    // paints: one color, or more that take turns
    function walls(map, paints, trim, post) {
      const all = group(), side = paints.map(c => flat(c)), trimM = glow(trim), postM = flat(post), low = flat(0x4a1030), N = map.sides.length;
      map.sides.forEach((s, i) => {
        const {g, long} = outside(map, i, .5, all), outer = long + Math.max(0, ...miter(map, i)); // a bit longer, so that no corner has a hole
        if (s.kind !== 1) { mesh(box(outer, 1.9, 1), side[i % side.length], 0, .35, 0, g); mesh(box(outer, .16, 1.04), trimM, 0, 1.36, 0, g); }
        else { mesh(box(outer, 1.1, 1), low, 0, -.05, 0, g); for (const y of [.75, 1.4, 2.05]) mesh(box(s.len + .1, .12, .12), hazM, 0, y, -.2, g); mesh(new THREE.PlaneGeometry(s.len, 2), hazF, 0, 1.4, -.2, g); }
        const p = map.sides[(i + N - 1) % N]; if ((s.kind === 1) !== (p.kind === 1)) { const x = s.x - (s.nx + p.nx) * .45, z = s.z - (s.nz + p.nz) * .45; mesh(cyl(.55, .65, 3.6, 8), postM, x, 1.2, z, all); mesh(new THREE.SphereGeometry(.45, 8, 6), hazM, x, 3.3, z, all); }
      });
      fuse(all);
    }
    const lowWalls = (map, side, line, top) => { for (const [x, z, w, d] of map.boxes) { mesh(box(w, 1.5, d), flat(side), x, .75, z); mesh(box(w + .06, .18, d + .06), glow(line), x, 1.25, z); mesh(box(w - .5, .3, d - .5), flat(top), x, 1.62, z); } };
    // bumper post: kicks carts away, pops when hit
    const post = ([x, z, r], c, cap) => { const g = group(x, 0, z); mesh(cyl(r * .8, r * .9, 1.5, 16), flat(0xf4f0ff), 0, .75, 0, g); mesh(new THREE.TorusGeometry(r * .92, .24, 8, 24).rotateX(Math.PI / 2), glow(c), 0, .8, 0, g); mesh(cyl(r * .55, r * .95, .5, 16), flat(cap), 0, 1.75, 0, g); mesh(ball(r * .28, 10), glow(0xfff1b0), 0, 2.05, 0, g); return {g, x, z, t: 0, c}; };
    // ramps, see cart-height.js
    function ramps(map, side, top) {
      const rim = glow(0xffd166);
      for (const [x, z, w, d, ux, uz, low, high] of map.ramps || []) {
        const g = group(x, 0, z), a = (ux ? d : w) / 2, l = (ux ? w : d) / 2, b = low - .3; g.rotation.y = Math.atan2(ux, uz); // drawn as if it goes up along z
        const at = f => low + (high - low) * (f / l + 1) / 2, face = (m, p, uv) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(p.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); q.computeVertexNormals(); return mesh(q, m, 0, 0, 0, g); };
        const topM = flat(top, {side: THREE.DoubleSide}), sideM = flat(side, {side: THREE.DoubleSide}); face(topM, [[-a, low + .02, -l], [-a, high + .02, l], [a, high + .02, l], [a, low + .02, -l]]);
        for (const s of [1, -1]) face(sideM, [[s * a, b, -l], [s * a, low, -l], [s * a, high, l], [s * a, b, l]]); if (high > 0) face(sideM, [[-a, b, l], [a, b, l], [a, high, l], [-a, high, l]]);
        if (high > 0) mesh(box(a * 2, .14, .14), rim, 0, high, l - .05, g);
      }
    }
    // the wall of each pit, and a line around its edge: red when falling in costs you, blue when you just land
    function pits(map, wall, deck) {
      const wallM = flat(wall, {side: THREE.DoubleSide});
      for (const [x, z, w, d, deep, ox, oz] of map.pits || []) {
        const lost = deep > root.CartHeight.DROP, h = lost ? 1.4 : deep, line = glow(lost ? 0xff3355 : 0x22f0ff);
        for (const [nx, nz, len, at] of [[1, 0, d, w / 2], [-1, 0, d, w / 2], [0, 1, w, d / 2], [0, -1, w, d / 2]]) {
          const g = group(x + nx * at, 0, z + nz * at); g.rotation.y = Math.atan2(nx, nz); mesh(box(len, h, .1), wallM, 0, -h / 2, .05, g); if (!(nx && nx === ox || nz && nz === oz)) mesh(box(len + .2, .07, .22), line, 0, .02, .02, g);
        }
        if (!lost) mesh(new THREE.PlaneGeometry(w, d).rotateX(UP), deck, x, -deep, z);
      }
    }
    const pops = (posts, dt) => posts.forEach(p => { p.t = Math.max(0, p.t - dt * 4); p.g.scale.set(1 + p.t * .18, 1 - p.t * .1, 1 + p.t * .18); });

    /* ---------- the maps ---------- */
    const build = {
      fair(map) {
        sky([[0, '#0a0722'], [.36, '#2b1260'], [.47, '#a02c7c'], [.51, '#ff8a5c'], [.53, '#1a0b33']]);
        floor(map, g => { tiles(g, '#2a1d5c', '#221650'); g.fillStyle = '#ff2a8516'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 40, (i - .25) * Math.PI / 6, (i + .25) * Math.PI / 6); g.fill(); } circle(g, 5.4, '#22f0ffaa'); circle(g, 19.8, '#ff2a8599'); circle(g, 24, '#ffd16666'); });
        mesh(new THREE.PlaneGeometry(360, 360).rotateX(UP), flat(0x1d0f3d), 0, -.6, 0);
        walls(map, [0x2f62d0, 0xf0e2ff], 0x22f0ff, 0x54407f); lowWalls(map, 0x5a3fc0, 0xffd166, 0x7d62e8);
        const posts = map.posts.map((p, i) => i ? post(p, 0xff2a85, 0xff2a85) : merry(p));
        function merry([x, z, r]) { // the merry-go-round in the middle: kicks like a post
          const g = group(x, 0, z), turn = group(0, 0, 0, g), roof = new THREE.ConeGeometry(r * 1.08, 1.1, 12, 1, true).toNonIndexed(), cream = flat(0xf4e6ff), pink = flat(0xff2a85), gold = flat(0xffd166), skin = [flat(0xffffff), flat(0x7de0ff), flat(0xffb0d4)];
          const c = []; for (let i = 0; i < roof.attributes.position.count; i++) c.push(...new THREE.Color((i / 6 | 0) % 2 ? 0xfff4ff : 0xff2a85).toArray()); roof.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
          mesh(cyl(r, r, .5, 24), cream, 0, .25, 0, g); mesh(new THREE.TorusGeometry(r * .97, .16, 6, 28).rotateX(Math.PI / 2), glow(0x22f0ff), 0, .55, 0, g); mesh(cyl(.6, .75, 3, 10), pink, 0, 1.9, 0, turn);
          mesh(roof, new THREE.MeshLambertMaterial({vertexColors: true, flatShading: true, side: THREE.DoubleSide}), 0, 3.9, 0, turn); mesh(cyl(r * 1.08, r * 1.08, .22, 12), gold, 0, 3.3, 0, turn); mesh(ball(.3), glow(0xfff1b0), 0, 4.6, 0, turn);
          const horses = [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3, h = group(Math.sin(a) * r * .7, 1.5, Math.cos(a) * r * .7, turn), k = skin[i % 3]; h.rotation.y = a; mesh(cyl(.05, .05, 2.8, 5), gold, 0, .4, 0, h); mesh(box(1, .42, .36), k, 0, 0, 0, h); mesh(box(.24, .6, .28), k, .46, .36, 0, h); mesh(box(.42, .24, .26), k, .62, .6, 0, h); for (const [q, w] of [[.38, .4], [-.38, -.4]]) mesh(box(.14, .5, .3), k, q, -.38, 0, h).rotation.z = w; return h; });
          return {g, x, z, t: 0, c: 0x22f0ff, turn, horses};
        }
        // the fair behind the hall: big wheel, tents, bulbs on strings
        const wheel = group(30, 30, 95);
        mesh(new THREE.TorusGeometry(24, .5, 6, 40), glow(0xff5ea8), 0, 0, 0, wheel); mesh(new THREE.TorusGeometry(19, .25, 6, 40), glow(0x8b5cf6), 0, 0, 0, wheel);
        for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; const s = mesh(box(.3, 24, .3), flat(0xb8a0ff), Math.sin(a) * 12, Math.cos(a) * 12, 0, wheel); s.rotation.z = -a; mesh(ball(1.5), glow([0xffd166, 0x22f0ff, 0xc6ff3d][i % 3]), Math.sin(a) * 24, Math.cos(a) * 24, 0, wheel); }
        for (const s of [1, -1]) { const l = mesh(box(1.2, 36, 1.2), flat(0x54407f), 30 + s * 9, 14, 96); l.rotation.z = s * .5; }
        [[-52, 62, 0xff2a85], [-70, 20, 0x22a8d8], [66, 6, 0xffb03a], [58, -52, 0xff2a85], [-8, -74, 0x8b5cf6], [-58, -46, 0xffb03a], [-14, 78, 0x22a8d8]].forEach(([x, z, c]) => { mesh(cyl(8, 8, 6, 8), flat(0xf4e6ff), x, 2.6, z); mesh(cyl(.2, 10, 8, 8), flat(c), x, 9.6, z); mesh(new THREE.SphereGeometry(.7, 6, 5), glow(0xfff1b0), x, 14, z); });
        // poles with flags and bulbs around the ring, like the edge of a circus tent
        const p = [], ring = group(), poleM = flat(0x54407f), flag = [0xff2a85, 0xffd166, 0x22a8d8].map(c => flat(c, {side: THREE.DoubleSide})), at = i => { const a = i / 12 * Math.PI * 2; return [Math.cos(a) * (W + 3.5), Math.sin(a) * (W + 3.5)]; };
        for (let i = 0; i < 12; i++) { const [x, z] = at(i), [nx, nz] = at(i + 1); mesh(cyl(.18, .25, 13, 6), poleM, x, 6, z, ring); mesh(new THREE.ConeGeometry(.7, 2, 3), flag[i % 3], x, 13.3, z, ring); for (let k = 0; k < 9; k++) { const t = k / 9; p.push(x + (nx - x) * t, 12.2 - Math.sin(t * Math.PI) * 2.6, z + (nz - z) * t); } }
        fuse(ring); points(p, {color: 0xffd38a, size: 1.5}); ramps(map, 0x5a3fc0, 0x33246e);
        return {posts, fog: 0x1a0b33, tick(S, dt, now) { wheel.rotation.z = now * .06; const m = posts[0]; m.turn.rotation.y = now * .7; m.horses.forEach((h, i) => h.position.y = 1.5 + Math.sin(now * 2.2 + i * 2.1) * .22); }};
      },

      ice(map) {
        sky([[0, '#040a1c'], [.3, '#0a1c3c'], [.5, '#17456b'], [.53, '#07182c']]);
        floor(map, g => {
          g.fillStyle = '#5f9fcb'; g.fillRect(-W, -W, W * 2, W * 2);
          for (let i = 0; i < 260; i++) { const x = (Math.random() - .5) * 66, y = (Math.random() - .5) * 40, a = Math.random() * 6.3, l = 1 + Math.random() * 5; g.strokeStyle = i % 3 ? '#ffffff1c' : '#2f6f9f30'; g.lineWidth = .08 + Math.random() * .12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .5) * l * 2, y + Math.sin(a + .5) * l * 2); g.stroke(); }
          g.fillStyle = '#9fdcff'; for (const [x] of map.boxes) { g.beginPath(); g.arc(x, 0, 6, 0, 7); g.fill(); } g.fillStyle = '#d61f52'; g.fillRect(-.2, -W, .4, W * 2); for (const [x, , w] of map.boxes) g.fillRect(x - Math.sign(x) * w / 2 - .12, -W, .24, W * 2); g.fillStyle = '#1f55c8'; for (const s of [1, -1]) g.fillRect(s * 9 - .25, -W, .5, W * 2); circle(g, 6, '#d61f52', .4); for (const x of [1, -1]) for (const y of [1, -1]) { g.save(); g.translate(x * 18.5, y * 9); circle(g, 4, '#d61f5299', .25); g.fillStyle = '#d61f52'; g.beginPath(); g.arc(0, 0, .5, 0, 7); g.fill(); g.restore(); }
          for (const q of map.zones) if (q.on === 'dry') { const [x, y, w, d] = q.rect; g.fillStyle = '#ffd166'; g.fillRect(x - w / 2, y - d / 2, w, d); g.fillStyle = '#241c38'; g.fillRect(x - w / 2 + .25, y - d / 2 + .25, w - .5, d - .5); g.fillStyle = '#3a2f58'; for (let i = 0; i < 8; i++) g.fillRect(x - 2.1, y - 2.05 + i * .56, 4.2, .2); }
        });
        mesh(new THREE.PlaneGeometry(360, 360).rotateX(UP), flat(0x0b2038), 0, -.6, 0);
        walls(map, [0xdfeaf6], 0x22f0ff, 0x35557a); const posts = map.posts.map(p => post(p, 0x22f0ff, 0x1fb6d8));
        const soft = group(), snowM = flat(0xffffff, {emissive: 0x3a4a60});
        for (const q of map.zones) if (q.on === 'snow') { const [x, z, r] = q.disc; const s = mesh(new THREE.SphereGeometry(r, 14, 8, 0, 7, 0, Math.PI / 2), snowM, x, 0, z, soft); s.scale.y = .11; for (let i = 0; i < 5; i++) { const a = i * 1.3 + x, b = mesh(new THREE.DodecahedronGeometry(.45 + i * .1), snowM, x + Math.sin(a) * r * .72, .2, z + Math.cos(a) * r * .72, soft); b.scale.y = .7; } }
        // stands with people, and a scoreboard
        // the goals
        const net = new THREE.MeshBasicMaterial({map: paint(64, 64, g => { g.strokeStyle = '#ffffffcc'; g.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } }), transparent: true, side: THREE.DoubleSide, depthWrite: false}); net.map.wrapS = net.map.wrapT = THREE.RepeatWrapping;
        const sheet = (w, h) => { const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 1.2, u.getY(i) * h / 1.2); return q; }, goal = group(), pipeM = glow(0xff3b52);
        for (const [x, z, w, d] of map.boxes) { const g = group(x, 0, z, goal); if (x < 0) g.rotation.y = Math.PI; for (const s of [1, -1]) { mesh(cyl(.16, .16, 2.3, 8), pipeM, -w / 2, 1.15, s * d / 2, g); mesh(cyl(.12, .12, 1.5, 6), pipeM, w / 2, .75, s * d / 2, g); mesh(sheet(w, 1.8), net, 0, .9, s * d / 2, g); } mesh(cyl(.16, .16, d + .3, 8).rotateX(Math.PI / 2), pipeM, -w / 2, 2.3, 0, g); mesh(cyl(.12, .12, d, 6).rotateX(Math.PI / 2), pipeM, w / 2, 1.5, 0, g); mesh(sheet(d, 1.5).rotateY(Math.PI / 2), net, w / 2, .75, 0, g); const top = mesh(sheet(d, Math.hypot(w, .8)).rotateX(UP).rotateY(Math.PI / 2), net, 0, 1.9, 0, g); top.rotation.z = -Math.atan2(.8, w); mesh(box(w, .12, d), flat(0xcfe6ff), 0, .06, 0, g); }
        fuse(goal);
        // the stands follow the rink all the way around
        const seat = flat(0x173255), P = [], stand = group();
        map.sides.forEach((_, i) => { for (let r = 0; r < 4; r++) { const {g, long} = outside(map, i, 7 + r * 3, stand), a = g.rotation.y; mesh(box(long, 1.6 + r * 1.7, 3), seat, 0, (1.6 + r * 1.7) / 2, 0, g); const n = Math.floor(long / 1.85); for (let j = 0; j < n; j++) if (Math.random() < .72) { const x = (j + .5 - n / 2) * long / n; P.push([g.position.x + x * Math.cos(a), 2.2 + r * 1.7, g.position.z - x * Math.sin(a), j * .7 + r + i]); } } });
        fuse(stand);
        const crowd = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.62), flat(0xffffff), P.length), O = new THREE.Object3D(), K = new THREE.Color(); crowd.frustumCulled = false; into.add(crowd);
        P.forEach((p, i) => crowd.setColorAt(i, K.set([0xff2a85, 0x22a8d8, 0xffb03a, 0xf4f0ff, 0x8b5cf6, 0xc6ff3d][i * 7 % 6]).multiplyScalar(.8)));
        const cheer = now => { P.forEach((p, i) => { O.position.set(p[0], p[1] + Math.max(0, Math.sin(now * 2.2 + p[3])) * .3, p[2]); O.updateMatrix(); crowd.setMatrixAt(i, O.matrix); }); crowd.instanceMatrix.needsUpdate = true; }; cheer(0);
        const sign = paint(512, 192, g => { g.fillStyle = '#08101f'; g.fillRect(0, 0, 512, 192); g.strokeStyle = '#22f0ff'; g.lineWidth = 10; g.strokeRect(8, 8, 496, 176); g.fillStyle = '#ffd166'; g.font = '700 104px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillText('ICE RINK', 256, 132, 450); });
        for (const s of [1, -1]) { const b = mesh(new THREE.PlaneGeometry(22, 8.2), glow(0xffffff, {map: sign}), 0, 12, s * 41); b.rotation.y = s > 0 ? Math.PI : 0; mesh(box(23, 9, 1), flat(0x16263f), 0, 12, s * 41.7); for (const x of [8, -8]) mesh(cyl(.4, .4, 8, 6), flat(0x35557a), x, 4, s * 41.7); }
        const p = []; for (let i = 0; i < 9; i++) for (const z of [-20, 20]) p.push((i - 4) * 9, 22, z); points(p, {color: 0xcdeaff, size: 5});
        // the ice machine, and the fresh ice behind it
        const car = group(), amber = flat(0xffb52e, {emissive: 0x3a2200}), dark = flat(0x1a2236), m = map.machine;
        mesh(box(m.wide, 1.2, m.long), amber, 0, 1, 0, car); mesh(box(m.wide - .3, 1, 2.2), amber, 0, 2, .9, car); mesh(box(1.9, 1.1, 1.2), dark, 0, 2.1, -1.2, car); mesh(ball(.42), flat(0xf4f0ff), 0, 3, -1.2, car); mesh(box(m.wide + .2, .5, .7), dark, 0, .35, -m.long / 2, car); mesh(box(m.wide + .04, .2, m.long + .04), glow(0xffffff), 0, .75, 0, car);
        for (const x of [1, -1]) { for (const z of [1.5, -1.3]) mesh(cyl(.5, .5, .4, 12).rotateZ(Math.PI / 2), dark, x * (m.wide / 2), .5, z, car); mesh(ball(.2), glow(0xfff1b0), x * 1, 1.1, m.long / 2, car); } const lamp = mesh(ball(.3), glow(0xff8a1e), 0, 2.75, 1.4, car);
        const wetM = [], trail = []; for (let i = 0; i < 10; i++) { wetM.push(glow(0xbfeaff, {...add, opacity: .34 * (1 - i / 10)})); trail.push(mesh(new THREE.PlaneGeometry(m.wide, m.speed * m.fresh / 10 + .05).rotateX(UP), wetM[i], 0, .025, 0)); }
        return {posts, soft, fog: 0x0b2038, line: [0xffffff, .55], tick(S, dt, now) {
          const p = M.machine('ice', S.t); car.position.set(p.x, 0, p.z); car.rotation.y = Math.atan2(p.dx, p.dz); lamp.visible = now * 2 % 1 < .5;
          trail.forEach((q, i) => { const b = (i + .5) * m.fresh / 10, o = M.machine('ice', S.t - b); q.visible = S.t > b; q.position.x = o.x; q.position.z = o.z; q.rotation.y = Math.atan2(o.dx, o.dz); });
          cheer(now);
        }};
      },

      wash(map) {
        sky([[0, '#050a1e'], [.34, '#0b2350'], [.48, '#0f6f8f'], [.52, '#3ce0d0'], [.54, '#0a1530']]);
        // the floor of each bay: its lines, and arrows that point into it
        floor(map, g => { tiles(g, '#262a66', '#1f2258'); circle(g, 9.6, '#ff2a8588'); for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2); g.fillStyle = '#ffd166aa'; for (const s of [1, -1]) g.fillRect(s * 9.4 - .12, 15.5, .24, 11); for (let i = 0; i < 2; i++) { const y = 11.6 + i * 1.7; g.beginPath(); g.moveTo(-1.6, y); g.lineTo(0, y + 1.3); g.lineTo(1.6, y); g.lineTo(1.6, y + .7); g.lineTo(0, y + 2); g.lineTo(-1.6, y + .7); g.fill(); } g.restore(); } });
        mesh(new THREE.PlaneGeometry(360, 360).rotateX(UP), flat(0x101a40), 0, -.6, 0);
        walls(map, [0x1f6f9f], 0xff5ec4, 0x3b4a8f);
        // wet floor: darker and shiny, with a clear edge and fake reflections of the lights
        const soft = group(), wet = map.zones.map(({rect: [x, z, w, d, r]}, n) => {
          const k = 32, t = paint((w + .5) * k, (d + .5) * k, g => {
            g.scale(k, k); g.translate(.25, .25); const path = () => { g.beginPath(); g.moveTo(r, 0); g.arcTo(w, 0, w, d, r); g.arcTo(w, d, 0, d, r); g.arcTo(0, d, 0, 0, r); g.arcTo(0, 0, w, 0, r); g.closePath(); };
            path(); g.fillStyle = '#0a3f7cf2'; g.fill(); g.save(); g.clip();
            for (let i = 0; i < 9; i++) { const q = i / 8 * w, l = g.createLinearGradient(0, 0, 0, d), c = ['#ff5ec4', '#3ce0ff', '#ffd166'][i % 3]; l.addColorStop(0, c + '00'); l.addColorStop(.5, c + '66'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(q - .3, 0, .35 + i % 3 * .2, d); }
            g.strokeStyle = '#ffffff70'; g.lineWidth = .09; for (let i = 0; i < 16; i++) { g.beginPath(); g.ellipse((i * 5.3 + n) % w, (i * 3.7 + n) % d, .5 + i % 4 * .25, .2 + i % 3 * .1, 0, 0, 7); g.stroke(); }
            g.restore(); path(); g.strokeStyle = '#7fe9ff'; g.lineWidth = .22; g.stroke();
          });
          return {o: mesh(new THREE.PlaneGeometry(w + .5, d + .5).rotateX(UP), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false}), x, .02, z, soft), w, d};
        });
        // brushes: they throw you the way they turn
        const posts = map.posts.map(([x, z, r, way], i) => { const c = i % 3 ? 0xff4fb0 : 0x35b6ff, g = group(x, 0, z), s = group(0, 0, 0, g); mesh(cyl(r * .55, r * .55, 4.2, 10), flat(0xe8f4ff), 0, 2.1, 0, s); for (let k = 0; k < 9; k++) { const b = mesh(box(r * .62, 3.2, .34), flat(k % 3 ? c : 0xffffff), Math.sin(k * .698) * r * .66, 1.85, Math.cos(k * .698) * r * .66, s); b.rotation.y = k * .698 - Math.PI / 2 + way * .35; } mesh(cyl(r * .7, r * .9, .5, 12), flat(0x3b4a8f), 0, 4.3, 0, g); mesh(new THREE.TorusGeometry(r * .95, .1, 6, 24).rotateX(Math.PI / 2), glow(0xffd166), 0, .12, 0, g); return {g, s, x, z, t: 0, way, c}; });
        // pipes with nozzles above the red walls
        const pipe = flat(0x8fb4d8); for (let k = 0; k < 4; k++) { const g = group(); g.rotation.y = k * Math.PI / 2; for (const x of [9, -9]) mesh(cyl(.22, .28, 9, 8), pipe, x, 4.5, W + 1.8, g); mesh(cyl(.25, .25, 18, 8).rotateZ(Math.PI / 2), pipe, 0, 9, W + 1.8, g); for (let i = -3; i < 4; i++) { const n = mesh(cyl(.35, .15, .9, 8), flat(0xffd166), i * 2.6, 8.7, W + 1.3, g); n.rotation.x = .6; } }
        // an arch with a number behind every bay, and between the bays: soap, a sponge, and cars that wait for their turn
        const still = group(), archM = flat(0x3b4a8f), bulb = glow(0x3ce0ff);
        for (let k = 0; k < 4; k++) {
          const g = group(0, 0, 0, still); g.rotation.y = k * Math.PI / 2; for (const x of [12.8, -12.8]) mesh(box(.9, 11, .9), archM, x, 4.9, 33, g); mesh(box(26.5, 1.3, .9), archM, 0, 10.6, 33, g); for (const y of [9.85, 11.35]) mesh(box(26.5, .16, 1), bulb, 0, y, 33, g);
          const no = mesh(new THREE.PlaneGeometry(3.2, 3.2), glow(0xffffff, {map: paint(128, 128, g => { g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fillStyle = '#ff2a85'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '700 84px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillText(k + 1, 64, 94); }), transparent: true})); no.position.set(Math.sin(k * Math.PI / 2) * 32.4, 10.6, Math.cos(k * Math.PI / 2) * 32.4); no.rotation.y = k * Math.PI / 2 + Math.PI;
          const c = group(0, -.6, 0, still); c.rotation.y = k * Math.PI / 2 + Math.PI / 4; // the corner to the right of this bay
          if (k % 2) { mesh(cyl(2.2, 2.4, 6, 12), flat(0xff4fb0), 0, 3, 36, c); mesh(cyl(.8, 2.2, 1.4, 12), flat(0xff4fb0), 0, 6.7, 36, c); mesh(cyl(.8, .8, 1.5, 10), flat(0xf4f0ff), 0, 8.1, 36, c); mesh(cyl(2.42, 2.5, 2, 12), flat(0xf4f0ff), 0, 3, 36, c); mesh(box(5, 2.2, 3.4), flat(0xffd166), 6.5, 1.1, 38, c); mesh(box(5.05, .6, 3.45), flat(0x35b6ff), 6.5, 1.9, 38, c); }
          else for (const [x, z, p] of [[-3.4, 35, 0xffb03a], [3.4, 37, 0x25d0a0]]) { const q = group(x, 0, z, c), body = flat(p), dark = flat(0x141a3a); mesh(box(3, 1.2, 6), body, 0, 1.1, 0, q); mesh(box(2.6, 1, 3), dark, 0, 2.1, .4, q); mesh(box(2.65, .2, 2.4), body, 0, 2.7, .4, q); for (const s of [1, -1]) { for (const w of [1.9, -1.9]) mesh(cyl(.6, .6, .4, 10).rotateZ(Math.PI / 2), dark, s * 1.45, .6, w, q); mesh(box(.6, .3, .1), glow(0xfff1b0), s, 1.3, -3.02, q); } }
        }
        fuse(still);
        // the street behind it
        const lit = paint(64, 128, g => { g.fillStyle = '#131c4a'; g.fillRect(0, 0, 64, 128); for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) if ((i * 7 + j * 5) % 3) { g.fillStyle = ['#ffd166', '#3ce0ff', '#ff5ec4'][(i + j * 2) % 3] + 'cc'; g.fillRect(6 + i * 11, 6 + j * 12, 6, 7); } }), house = new THREE.MeshBasicMaterial({map: lit});
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, h = 14 + i * 7 % 17; mesh(box(13, h, 13), house, Math.sin(a) * 82, h / 2 - .6, Math.cos(a) * 82); }
        const sign = paint(512, 160, g => { g.font = '700 124px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.shadowColor = '#ff2a85'; g.shadowBlur = 28; g.fillStyle = '#ffd9ee'; for (let i = 0; i < 2; i++) g.fillText('CAR WASH', 256, 122, 470); });
        for (const s of [1, -1]) { const b = mesh(new THREE.PlaneGeometry(30, 9.4), glow(0xffffff, {map: sign, transparent: true, depthWrite: false}), 0, 12.5, s * (W + 34)); b.rotation.y = s > 0 ? Math.PI : 0; for (const x of [13, -13]) mesh(cyl(.35, .35, 11, 6), pipe, x, 4.8, s * (W + 34.4)); }
        // soap bubbles, foam near the wet edges, and the sprinkler rain
        const bub = Array.from({length: 26}, () => ({x: (Math.random() - .5) * 60, z: (Math.random() - .5) * 60, s: Math.random() * 12, v: .5 + Math.random()})), bubbles = points(bub.flatMap(b => [b.x, b.s, b.z]), {color: 0xbfefff, size: 1.1, opacity: .55});
        const foamM = new THREE.MeshBasicMaterial({map: disc, color: 0xffffff, transparent: true, opacity: .38, depthWrite: false}), foam = wet.flatMap((q, n) => [0, 1, 2].map(i => ({o: mesh(new THREE.PlaneGeometry(2.4 + i * .7, 1.8 + i * .5).rotateX(UP), foamM, 0, .04, 0, soft), q, a: n * 1.7 + i * 2.1})));
        const drops = [], RN = 220; for (let i = 0; i < RN; i++) { const [x, z, w, d] = map.zones[i % 4].rect, px = x + (Math.random() - .5) * (w + 2), pz = z + (Math.random() - .5) * (d + 2), y = Math.random() * 9; drops.push(px, y, pz, px, y + .9, pz); }
        const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.Float32BufferAttribute(drops, 3)); const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({color: 0xaeeaff, ...add, opacity: .7})); rain.frustumCulled = false; soft.add(rain);
        return {posts, soft, fog: 0x0c1c48, line: [0x4fb8ff, .5], tick(S, dt, now) {
          const g = M.wetGrow('wash', S.t); wet.forEach(q => q.o.scale.set(1 + 2 * g / q.w, 1, 1 + 2 * g / q.d));
          posts.forEach(p => { p.s.rotation.y += p.way * dt * 5; });
          foam.forEach(f => { const a = f.a + now * .05, e = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); f.o.position.x = f.q.o.position.x + Math.cos(a) * e * (f.q.w / 2 + g); f.o.position.z = f.q.o.position.z + Math.sin(a) * e * (f.q.d / 2 + g); });
          const b = bubbles.geometry.attributes.position; bub.forEach((q, i) => { b.setXYZ(i, q.x + Math.sin(now * q.v + i), (q.s + now * q.v) % 12, q.z); }); b.needsUpdate = true;
          const on = S.t > map.rain.every && S.t % map.rain.every < map.rain.last; rain.visible = on; if (on) { const r = rain.geometry.attributes.position; for (let i = 0; i < RN; i++) { const y = (r.getY(i * 2) - dt * 16 + 9) % 9; r.setY(i * 2, y); r.setY(i * 2 + 1, y + .9); } r.needsUpdate = true; }
        }};
      },

      // you drive inside an old arcade machine: everything is made of cubes
      arcade(map) {
        const cubes = (n, m, w, h, d) => { const o = new THREE.InstancedMesh(box(w, h, d), m, n); o.frustumCulled = false; into.add(o); return o; }, O = new THREE.Object3D(), K = new THREE.Color();
        const set = (o, i, x, y, z, s = 1) => { O.position.set(x, y, z); O.scale.setScalar(s); O.updateMatrix(); o.setMatrixAt(i, O.matrix); };
        sky([[0, '#03030c'], [.4, '#0b0a2a'], [.5, '#2a1470'], [.53, '#06060f']]);
        floor(map, g => {
          g.fillStyle = '#12122c'; g.fillRect(-W, -W, W * 2, W * 2); g.fillStyle = '#17173a'; for (let i = 0; i < 30; i++) for (let j = 0; j < 30; j++) if ((i + j) % 2) g.fillRect(i * 2 - W, j * 2 - W, 2, 2);
          g.fillStyle = '#4a46a0'; for (let i = -28; i <= 28; i += 4) { g.fillRect(i - .06, -W, .12, W * 2); g.fillRect(-W, i - .06, W * 2, .12); }
          g.fillStyle = '#22f0ff'; for (const s of [1, -1]) for (let i = -6; i <= 6; i++) { g.fillRect(i - .15, s * 4 - .15, .3, .3); if (i > -5 && i < 5) g.fillRect(s * 6 - .15, i * .8 - .15, .3, .3); } // dots around the middle
          g.fillStyle = '#ffffff30'; for (const [x, y] of map.blocks) g.fillRect(x - 1.9, y - 1.9, 3.8, 3.8);
          g.fillStyle = '#12122c'; for (const [x, y] of map.blocks) g.fillRect(x - 1.7, y - 1.7, 3.4, 3.4); // where a block comes back
        });
        mesh(new THREE.PlaneGeometry(360, 360).rotateX(UP), flat(0x07071a), 0, -.6, 0); walls(map, [0x2a2470, 0x37309a], 0x9b6bff, 0x3b3490);
        // hills of big pixels around it
        const hill = []; for (let x = -46; x <= 46; x += 4) for (let z = -38; z <= 38; z += 4) { const d = -M.near('arcade', x, z).d; if (d > 9 && d < 26) hill.push([x, z, Math.min(5, Math.floor((d - 5) / 4)) + (x * 7 + z * 3 & 1)]); }
        const hills = cubes(hill.length, flat(0xffffff), 3.9, 1, 3.9), HC = [0x1d1a55, 0x2a2470, 0x3b2f8c, 0x233a80]; hill.forEach(([x, z, h], i) => { O.position.set(x, h * .75 - .6, z); O.scale.set(1, h * 1.5, 1); O.updateMatrix(); hills.setMatrixAt(i, O.matrix); hills.setColorAt(i, K.set(HC[(x * 3 + z * 5 >> 2) & 3])); });

        // the blocks: each one is 4 x 2 x 4 cubes, that come back one by one
        const nB = map.blocks.length, block = cubes(nB * 32, flat(0xffffff, {emissive: 0x150b38}), .94, .94, .94), grow = map.blocks.map(() => 1), drawn = map.blocks.map(() => -1);
        const cell = i => [i % 4 - 1.5, i >> 4, (i >> 2) % 4 - 1.5];
        for (let i = 0; i < nB * 32; i++) { const [x, y, z] = cell(i % 32); block.setColorAt(i, K.set(y ? BLOCK[(x + z + 9) % 2 ? 0 : 1] : BLOCK[2])); }
        const lay = (b, up) => { const [bx, bz] = map.blocks[b]; for (let i = 0; i < 32; i++) { const [x, y, z] = cell(i), f = Math.max(0, Math.min(1, up * 34 - i)); set(block, b * 32 + i, bx + x, y + .5 + (1 - f) * 5, bz + z, f || .0001); } block.instanceMatrix.needsUpdate = true; };

        // the block in the middle kicks and never breaks
        const mid = group(), midM = glow(0x22f0ff); mesh(box(3.9, .7, 3.9), flat(0x1b8fb8), 0, .35, 0, mid); mesh(box(4.1, .5, 4.1), midM, 0, .95, 0, mid); mesh(box(3.9, .8, 3.9), flat(0x1fb6d8), 0, 1.6, 0, mid); for (const x of [1, -1]) for (const z of [1, -1]) mesh(box(.8, .3, .8), glow(0xffffff), x, 2.1, z, mid);
        const posts = [{g: mid, x: 0, z: 0, t: 0, c: 0x22f0ff}];

        // outside: the frame of the machine with its glass, stars of cubes, sign, stick and buttons
        const wood = flat(0x1a1650), edge = glow(0xff2a85); for (const s of [1, -1]) { mesh(box(4, 40, 70), wood, s * 58, 14, 0); mesh(box(.5, 40, .5), edge, s * 55.8, 14, 35); mesh(box(.5, 40, .5), edge, s * 55.8, 14, -35); }
        mesh(new THREE.PlaneGeometry(112, 70).rotateX(Math.PI / 2), glow(0x6f7bff, {...add, opacity: .06, side: THREE.DoubleSide}), 0, 33, 0); for (let i = 0; i < 3; i++) { const l = mesh(new THREE.PlaneGeometry(5 + i * 3, 74).rotateX(Math.PI / 2), glow(0xbfd0ff, {...add, opacity: .06, side: THREE.DoubleSide}), -24 + i * 20, 32.8, 0); l.rotation.y = .5; }
        const star = cubes(150, glow(0xffffff), .8, .8, .8), SC = [0xffffff, 0x22f0ff, 0xff2a85, 0xffd166]; for (let i = 0; i < 150; i++) { const a = i * 2.4, r = 75 + i * 37 % 60; set(star, i, Math.sin(a) * r, 4 + i * 53 % 70, Math.cos(a) * r, .5 + i % 3 * .4); star.setColorAt(i, K.set(SC[i % 4])); }
        const sign = paint(1024, 192, g => { g.fillStyle = '#0a0820'; g.fillRect(0, 0, 1024, 192); g.fillStyle = '#ff2a85'; for (let i = 0; i < 64; i++) for (const y of [0, 176]) if (i % 2) g.fillRect(i * 16, y, 16, 16); g.font = '700 118px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.fillStyle = '#9b6bff'; g.fillText('PIXEL ARCADE', 518, 140, 940); g.fillStyle = '#d9ff00'; g.fillText('PIXEL ARCADE', 512, 134, 940); });
        for (const s of [1, -1]) {
          const b = mesh(new THREE.PlaneGeometry(44, 8.25), glow(0xffffff, {map: sign}), 0, 15, s * 50); b.rotation.y = s > 0 ? Math.PI : 0; mesh(box(46, 9.6, 1), wood, 0, 15, s * 50.7); for (const x of [18, -18]) mesh(box(1.4, 12, 1.4), wood, x, 5, s * 50.7);
          mesh(cyl(1, 1, 12, 8), flat(0xc9cfe6), s * 47, 6, s * 18); mesh(ball(3.4, 12), flat(0xff2a4f), s * 47, 13.5, s * 18); [0xffd166, 0x22f0ff, 0x25ffa8].forEach((c, i) => { mesh(cyl(3, 3.4, 1.6, 16), wood, s * 49, 5.6, s * (-4 - i * 9)); mesh(cyl(2.5, 2.5, 1.6, 16), flat(c), s * 49, 6.9, s * (-4 - i * 9)); });
        }
        return {posts, fog: 0x0b0a2a, tick(S, dt, now) {
          for (let b = 0; b < nB; b++) { if (S.blocks[b]) grow[b] = 0; else grow[b] = S.t < 1 ? 1 : Math.min(1, grow[b] + dt * 1.4); if (drawn[b] !== grow[b]) lay(b, drawn[b] = grow[b]); }
          midM.color.set(S.t * 1.5 % 1 < .5 ? 0x22f0ff : 0x9ff8ff);
        }};
      },

      // an old wooden pier at sunset, broken in the middle, high above the sea
      pier(map) {
        sky([[0, '#1c1247'], [.3, '#6a2a7c'], [.44, '#e0567a'], [.5, '#ffb35c'], [.515, '#ffe0a0'], [.53, '#3a2a5c']]);
        const SEA = -map.pits[0][4], wood = flat(0x5b3a2c), old = flat(0x452a22);
        const boards = (g, x, y, w, h, tint) => { for (let i = 0; i < w / 1.3; i++) { const n = Math.abs(Math.sin((x + i) * 12.9898) * 43758.5) % 1, px = x + i * 1.3, r = tint[n * tint.length | 0]; g.fillStyle = r; g.fillRect(px, y, 1.24, h); g.strokeStyle = '#00000022'; g.lineWidth = .05; for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(px + .3 + k * .5, y); g.lineTo(px + .35 + k * .5 + n * .1, y + h); g.stroke(); } g.fillStyle = '#1d1016'; for (let q = (n * 9 | 0) + y; q < y + h; q += 7 + n * 3) g.fillRect(px, q, 1.24, .1); } };
        floor(map, g => { g.fillStyle = '#1d1016'; g.fillRect(-W, -W, W * 2, W * 2); boards(g, -W, -W, W * 2, W * 2, ['#6b4636', '#745040', '#613f33', '#7d5644']); });
        pits(map, 0x3a231d, new THREE.MeshBasicMaterial({map: paint(512, 256, g => { g.scale(512 / 12, 256 / 6); g.fillStyle = '#120a14'; g.fillRect(0, 0, 12, 6); boards(g, 0, 0, 12, 6, ['#4a3345', '#523a4c', '#432e40']); })}));
        ramps(map, 0x3f2620, 0x4d3228); const posts = map.posts.map(p => post(p, 0xffb35c, 0xff5e4a)); walls(map, [0x5b3a2c], 0xffb35c, 0x452a22); lowWalls(map, 0x5b3a2c, 0xffd166, 0x7d5644);
        // the legs under it, and the sea
        const under = group(), leg = (x, z) => mesh(cyl(.38, .45, -SEA + 1, 7), old, x, SEA / 2 - .6, z, under), gapZ = map.pits[0][3];
        map.sides.forEach((_, i) => { const {g, long} = outside(map, i, .4, under), n = Math.max(1, Math.round(long / 7)); for (let k = 0; k < n; k++) mesh(cyl(.38, .45, -SEA + 1, 7), old, (k / n - .5) * long, SEA / 2 - .6, 0, g); mesh(box(long, .5, .7), wood, 0, -.8, 0, g); });
        for (const s of [1, -1]) { for (let i = -2; i <= 2; i++) leg(s * 2.9, i * gapZ / 4); for (let i = -2; i < 2; i++) { const b = mesh(box(.3, .3, gapZ / 4 + 1.6), old, s * 2.9, SEA / 2 - 1, (i + .5) * gapZ / 4, under); b.rotation.x = i % 2 ? .6 : -.6; } mesh(box(1, .5, gapZ + 2), wood, s * 2.8, -.75, 0, under); }
        // where it broke: loose ends of planks over the gap, and planks that hang down or drift in the sea
        const plank = [0x6b4636, 0x745040, 0x613f33].map(c => flat(c)); for (const s of [1, -1]) for (let i = 0; i < gapZ - 1; i++) { const l = .25 + (i * 37 + s * 5) % 11 / 16; mesh(box(l, .12, .8), plank[i % 3], s * (2.25 - l / 2), -.12, i + 1 - gapZ / 2, under); }
        for (const [x, z, y, a, b] of [[1.9, -11, -1.6, .2, 1.3], [-1.9, 2, -1.7, -.1, -1.35], [1.9, 12, -1.5, .1, 1.4]]) { const q = mesh(box(3.2, .14, .8), plank[1], x, y, z, under); q.rotation.set(0, a, b); }
        fuse(under);
        // rowing boats and buoys around the docks
        const hull = [0xff5e4a, 0x22a8d8, 0xffd166, 0xf4e6ff].map(c => flat(c)), afloat = [[41, 14, .3], [-41, -14, 3.4], [39, -14, 1.2], [-39, 14, 4.2]].map(([x, z, a], i) => { const g = group(x, SEA, z); g.rotation.y = a; if (i < 2) { mesh(box(2.2, 1, 5), hull[i], 0, .3, 0, g); const p = mesh(cyl(1.1, 1.1, 1, 3), hull[i], 0, .3, 2.9, g); p.scale.z = 1.4; mesh(box(1.7, .1, 4.4), old, 0, .82, 0, g); for (const q of [1, -1]) mesh(box(1.9, .14, .5), hull[3], 0, .95, q, g); } else { mesh(cyl(.5, 1.1, 1.6, 8), hull[0], 0, .6, 0, g); mesh(cyl(.35, .5, .8, 8), hull[3], 0, 1.8, 0, g); mesh(ball(.3), glow(0xfff1b0), 0, 2.4, 0, g); } return g; });
        const waves = paint(256, 256, g => { g.fillStyle = '#2b2a6e'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const x = i * 97 % 256, y = i * 61 % 256, l = 14 + i * 7 % 40; g.strokeStyle = ['#ff9a6a55', '#5a5ac0aa', '#ffd0a033', '#1c1b52'][i % 4]; g.lineWidth = 2 + i % 3; for (const q of [0, -256]) { g.beginPath(); g.moveTo(x + q, y); g.quadraticCurveTo(x + q + l / 2, y - 5, x + q + l, y); g.stroke(); } } }); waves.wrapS = waves.wrapT = THREE.RepeatWrapping; waves.repeat.set(26, 26);
        const sea = mesh(new THREE.PlaneGeometry(420, 420).rotateX(UP), new THREE.MeshBasicMaterial({map: waves}), 0, SEA, 0), glint = mesh(new THREE.PlaneGeometry(16, 150).rotateX(UP), glow(0xffb070, {...add, opacity: .5, map: disc}), 0, SEA + .1, 110); mesh(new THREE.CircleGeometry(15, 40).rotateY(Math.PI), glow(0xffe9b0), 0, 1, 185);
        // the fair on the shore, far behind
        const wheel = group(-52, 16, 130), shore = flat(0x2a1a4a); mesh(new THREE.TorusGeometry(22, .5, 6, 36), glow(0xff5ea8), 0, 0, 0, wheel); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, s = mesh(box(.3, 22, .3), shore, Math.sin(a) * 11, Math.cos(a) * 11, 0, wheel); s.rotation.z = -a; mesh(ball(1.3), glow([0xffd166, 0x22f0ff, 0xc6ff3d][i % 3]), Math.sin(a) * 22, Math.cos(a) * 22, 0, wheel); }
        for (const s of [1, -1]) { const l = mesh(box(1, 34, 1), shore, -52 + s * 8, 3, 131); l.rotation.z = s * .45; } mesh(cyl(60, 74, 9, 12), shore, -52, SEA + 1, 150); [[-88, 0xff2a85], [-20, 0x22a8d8], [-4, 0xffb03a]].forEach(([x, c]) => { mesh(cyl(6, 6, 5, 8), flat(0xf4e6ff), x, -2, 128); mesh(cyl(.2, 8, 7, 8), flat(c), x, 4, 128); });
        // lamps on strings, and gulls
        const lamps = [], masts = group(); map.sides.forEach((s, i) => { // from corner to corner, all the way around
          const {g, long} = outside(map, i, 2.2, masts), a = g.rotation.y, n = Math.max(2, Math.round(long / 1.9)), low = Math.min(1.8, long / 7); mesh(cyl(.14, .2, 8.4, 6), old, -long / 2, 4, 0, g);
          for (let k = 0; k < n; k++) { const x = (k / n - .5) * long; lamps.push(g.position.x + x * Math.cos(a), 8 - Math.sin(k / n * Math.PI) * low, g.position.z - x * Math.sin(a)); }
        }); fuse(masts); points(lamps, {color: 0xffd9a0, size: 1.5});
        const wing = new THREE.MeshBasicMaterial({color: 0xf4e6ff, side: THREE.DoubleSide}), wingG = new THREE.PlaneGeometry(1.5, .5).rotateX(UP).translate(.75, 0, 0), gulls = [0, 1, 2, 3, 4].map(i => { const g = group(), l = mesh(wingG, wing, 0, 0, 0, g), r = mesh(wingG, wing, 0, 0, 0, g); r.rotation.y = Math.PI; return {g, l, r, i}; });
        // where the ring will close
        const goal = mesh(new THREE.RingGeometry(8.6, 9, 56).rotateX(UP), glow(0xff3355, {...add, opacity: .5}), 0, .03, 0);
        return {posts, fog: 0x6a3a6c, tick(S, dt, now) {
          wheel.rotation.z = now * .05; waves.offset.set(now * .012, Math.sin(now * .5) * .02); glint.material.opacity = .42 + .08 * Math.sin(now * 2);
          gulls.forEach(({g, l, r, i}) => { const a = now * (.16 + i * .02) + i * 1.9, R = 42 + i * 6; g.position.set(Math.sin(a) * R, 11 + i * 1.6 + Math.sin(now + i), Math.cos(a) * R); g.rotation.y = a + Math.PI / 2; l.rotation.z = .25 + Math.sin(now * 7 + i) * .4; r.rotation.z = -l.rotation.z; });
          afloat.forEach((g, i) => { g.position.y = SEA + Math.sin(now * 1.3 + i * 2) * .18; g.rotation.z = Math.sin(now * 1.1 + i) * .07; });
          goal.position.x = S.mid[0]; goal.position.z = S.mid[1]; goal.material.opacity = S.t > S.ring ? .5 + .3 * Math.sin(now * 5) : .28;
        }};
      }
    };

    /* ---------- lines that carts leave: scratches on ice, wet streaks on dry floor ---------- */
    const N = 480, lines = new THREE.InstancedMesh(new THREE.PlaneGeometry(.22, 1).rotateX(UP), glow(0xffffff, add), N), line = Array.from({length: N}, () => ({t: 0})), O = new THREE.Object3D(), K = new THREE.Color(); let li = 0;
    lines.frustumCulled = false; scene.add(lines); for (let i = 0; i < N; i++) lines.setColorAt(i, K.set(0));
    O.scale.setScalar(0); O.updateMatrix(); for (let i = 0; i < N; i++) lines.setMatrixAt(i, O.matrix);
    function draw(x, z, px, pz, life) { const i = li = (li + 1) % N; line[i].t = line[i].life = life; O.position.set((x + px) / 2, .035, (z + pz) / 2); O.rotation.y = Math.atan2(x - px, z - pz); O.scale.set(1, 1, Math.hypot(x - px, z - pz) + .05); O.updateMatrix(); lines.setMatrixAt(i, O.matrix); lines.instanceMatrix.needsUpdate = true; }
    const clear = () => { for (const l of line) l.t = Math.min(l.t, .001); };
    const pen = [];
    // m remembers per cart where the last bit of line ended
    function track(S, dt) {
      const L = marks; if (!L) return;
      for (const c of S.carts) {
        const m = pen[c.id] = pen[c.id] || {wet: 0}, v = Math.hypot(c.vx, c.vz), side = Math.abs(c.vx * Math.cos(c.head) - c.vz * Math.sin(c.head)), wetFloor = c.on === 'wet';
        m.wet = !c.alive ? 0 : wetFloor && v > 3 ? 2 : Math.max(0, m.wet - dt);
        const on = c.alive && v > 2 && (c.on === 'ice' || c.on === 'fresh' ? side > 2.4 : !wetFloor && m.wet > 0);
        if (!on) { m.x = null; continue; }
        if (m.x == null || Math.hypot(c.x - m.x, c.z - m.z) > 4) { m.x = c.x; m.z = c.z; continue; }
        if (Math.hypot(c.x - m.x, c.z - m.z) < .7) continue;
        const ox = c.vz / v * .8, oz = -c.vx / v * .8, life = c.on === 'dry' ? 2 : 4; for (const s of [1, -1]) draw(c.x + ox * s, c.z + oz * s, m.x + ox * s, m.z + oz * s, life); m.x = c.x; m.z = c.z;
      }
      K.set(L[0]); const r = K.r, g = K.g, b = K.b; for (let i = 0; i < N; i++) { const l = line[i]; if (l.t > 0) { l.t -= dt; const k = Math.max(0, l.t / l.life) * L[1]; lines.setColorAt(i, K.setRGB(r * k, g * k, b * k)); } } lines.instanceColor.needsUpdate = true;
    }

    // the rule "All ice": a sheet of ice over the floor of any map. What it covers (snow, wet floor) is in the group `soft` of that map
    let marks = null; // color and strength of the lines on the floor that is shown now
    function freeze(id, ice) {
      if (ice && !now.sheet) {
        const map = M.MAPS[id], [geo, pic] = slab(map, g => {
          g.fillStyle = '#6fb1dc'; g.fillRect(-W, -W, W * 2, W * 2);
          for (let i = 0; i < 300; i++) { const x = (Math.random() - .5) * W * 2, y = (Math.random() - .5) * W * 2, a = Math.random() * 6.3, l = 1 + Math.random() * 5; g.strokeStyle = i % 3 ? '#ffffff50' : '#2f6f9f60'; g.lineWidth = .08 + Math.random() * .12; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.cos(a + .5) * l * 2, y + Math.sin(a + .5) * l * 2); g.stroke(); }
          zones(map, g, L => g.clearRect(-1, -1, L + 2, DEEP + 2)); // the striped danger zones stay easy to see
        });
        now.sheet = mesh(geo, new THREE.MeshBasicMaterial({transparent: true, opacity: .72, depthWrite: false, map: pic}), 0, .012, 0, now.g);
      }
      if (now.sheet) now.sheet.visible = ice; if (now.soft) now.soft.visible = !ice; marks = ice ? [0xffffff, .55] : now.line;
    }

    const made = {}; let now = null;
    return {
      flat, glow, add, mesh, box, cyl, paint, disc, BLOCK,
      // makes a map the first time it is shown, then keeps it
      show(id, ice = false) {
        if (now) now.g.visible = false;
        W = M.MAPS[id].span; if (!made[id]) { const g = new THREE.Group(); scene.add(g); into = g; made[id] = build[id](M.MAPS[id]); made[id].g = g; into = scene; }
        now = made[id]; now.g.visible = true; freeze(id, ice); scene.fog.color.set(now.fog); lines.visible = !!marks; clear(); pen.length = 0;
      },
      tick(S, dt, t) { pops(now.posts, dt); now.tick(S, dt, t); track(S, dt); hazF.opacity = .22 + .12 * Math.sin(t * 7); },
      // the post or brush at a spot was hit: pops it, and gives its color
      hit(x, z) { let best = now.posts[0], d = 99; for (const p of now.posts) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p; } } best.t = 1; return best.c; }
    };
  };
})(window);
