// How the maps look: the parts that every map uses (floor, walls, sky, light, ramps), and which map is shown. What is on each map is in map-scenes.js. Only drawing: where everything stands comes from cart-maps.js.
(function (root) {
  'use strict';
  root.MapLook = (THREE, scene) => {
    const BLOCK = [0x7d5cf0, 0x9b7bff, 0x4a35a8]; // colors of the cubes in a block that breaks
    const M = root.CartMaps, UP = -Math.PI / 2;
    let into = scene, W = 0; // into: the group that new things land in. W: how far the map that is being made reaches
    const flat = (c, o) => new THREE.MeshLambertMaterial({color: c, flatShading: true, ...o}), glow = (c, o) => new THREE.MeshBasicMaterial({color: c, fog: false, ...o}), add = {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false};
    const mesh = (g, m, x = 0, y = 0, z = 0, p = into) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
    const under = o => { o.renderOrder = -.6; return o; }; // a see-through layer of the floor: drawn after paint and bridges, before the oil that lies on it, see cart-power-look.js
    const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 8) => new THREE.SphereGeometry(r, n, n - 2);
    function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; }
    const disc = paint(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffffff88'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const group = (x = 0, y = 0, z = 0, p = into) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const points = (list, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({map: disc, ...add, ...o})); p.frustumCulled = false; into.add(p); return p; };
    // paints for things that never move: F is lit, G glows. One of each per color, and fuse() makes all of them into one mesh
    const pots = {}, pot = (k, c, make) => pots[k + c] || (pots[k + c] = Object.assign(make(c), {userData: {bake: k}})), F = c => pot('F', c, flat), G = c => pot('G', c, glow), L = c => pot('L', c, glow), baked = {F: flat(0xffffff, {vertexColors: true}), G: glow(0xffffff, {vertexColors: true}), L: glow(0xffffff, {vertexColors: true})}; baked.L.userData.glow = true; // L: a lamp, which also gets a soft glow around it on a computer, see cart-bloom.js
    // things made in Blender (tools/blender/maps): one material for all things of a map, with the pictures lib/map-<set>-*.webp. tint: the color of the parts that are paint
    const bake = root.CartBake && root.CartBaked ? root.CartBake(THREE) : null, kitM = {}, hue = new THREE.Color(), tinted = {};
    function put(set, name, tint = 0xffffff, x = 0, y = 0, z = 0, p = into) {
      const m = kitM[set] || (kitM[set] = Object.assign(bake.material(0xffffff, 'map-' + set), {vertexColors: true})), key = set + name + tint;
      if (!tinted[key]) { const g = tinted[key] = bake.shape(set + '/' + name).clone(), n = g.attributes.position.count, c = new Float32Array(n * 3); g.deleteAttribute('who'); hue.set(tint).convertSRGBToLinear(); for (let i = 0; i < n; i++) hue.toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      return mesh(tinted[key], m, x, y, z, p);
    }
    // parts of one set as one shape, each with its own color: things('floor', ['rim', 0xffffff], ['boost', 0x22f0ff]) gives [shape, material]
    function things(set, ...l) {
      const g = bake.shape(...l.map(([n]) => set + '/' + n)).clone(), c = []; g.deleteAttribute('who');
      for (const [n, tint] of l) { hue.set(tint).convertSRGBToLinear(); for (let i = bake.shape(set + '/' + n).attributes.position.count; i--;) c.push(hue.r, hue.g, hue.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return [g, kitM[set] || (kitM[set] = Object.assign(bake.material(0xffffff, 'map-' + set), {vertexColors: true}))];
    }
    // a round thing out of n equal pieces, in its own group
    const round = (set, name, n, tint, x, y, z, p) => { const g = group(x, y, z, p); for (let i = 0; i < n; i++) put(set, name, tint, 0, 0, 0, g).rotation.y = i / n * Math.PI * 2; return g; };
    const SHARP = typeof matchMedia === 'function' && matchMedia('(pointer:fine)').matches; // a computer: bigger pictures
    const hazM = Object.assign(glow(0xff3355), {userData: {glow: true}}), hazF = glow(0xff3355, {...add, opacity: .3, side: THREE.DoubleSide});

    /* ---------- parts that every map has ---------- */
    const sky = stops => mesh(new THREE.SphereGeometry(190, 24, 12), new THREE.MeshBasicMaterial({side: THREE.BackSide, fog: false, map: paint(8, 256, g => { const l = g.createLinearGradient(0, 0, 0, 256); stops.forEach(([a, c]) => l.addColorStop(a, c)); g.fillStyle = l; g.fillRect(0, 0, 8, 256); })}));
    // many things that never move, made into one thing per material: much less work for a phone. F and G colors go into the corners of the triangles, a bit darker near the ground.
    // own: the result stays inside g, so that g can still move as a whole
    function fuse(g, own = false) {
      const all = new Map(), back = new THREE.Matrix4(), low = new THREE.Vector3(); g.updateWorldMatrix(true, true); if (own) back.copy(g.matrixWorld).invert();
      g.traverse(o => {
        if (!o.isMesh) return; const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), k = o.material.userData.bake, m = k ? baked[k] : o.material; q.applyMatrix4(o.matrixWorld);
        if (k) { const P = q.attributes.position, c = o.material.color, out = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const s = k !== 'F' ? 1 : .68 + .32 * Math.min(1, Math.max(0, (low.fromBufferAttribute(P, i).y + .6) / 4)); out[i * 3] = c.r * s; out[i * 3 + 1] = c.g * s; out[i * 3 + 2] = c.b * s; } q.setAttribute('color', new THREE.BufferAttribute(out, 3)); }
        q.applyMatrix4(back); if (!all.has(m)) all.set(m, []); all.get(m).push(q);
      });
      if (own) g.clear(); else into.remove(g);
      for (const [m, l] of all) { const q = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ...(m.vertexColors ? [['color', 3]] : []), ...(m.vertexTangents ? [['tangent', 4]] : [])]) { const out = new Float32Array(l.reduce((s, x) => s + x.attributes.position.count * n, 0)); let i = 0; for (const x of l) { if (x.attributes[k]) out.set(x.attributes[k].array, i); i += x.attributes.position.count * n; } q.setAttribute(k, new THREE.BufferAttribute(out, n)); } mesh(q, m, 0, 0, 0, own ? g : into); }
    }
    // the piece of wall i of a map. miter: how much further it runs on both ends for every unit that it moves outward, so that the pieces keep meeting
    const bend = (p, q) => { const c = p.ux * q.ux + p.uz * q.uz, k = Math.abs(p.ux * q.uz - p.uz * q.ux); return k < 1e-6 ? 0 : (1 - c) / k * (q.inner ? -1 : 1); };
    const miter = (map, i) => { const l = map.sides, s = l[i]; return [bend(l[s.prev], s), bend(s, l[s.next])]; };
    // a group that stands `off` outside wall i: x runs along the wall from its middle, z away from the arena. long: how long the wall is out there
    function outside(map, i, off, p) { const s = map.sides[i], [a, b] = miter(map, i), m = (s.len + (b - a) * off) / 2, g = group(s.x + s.ux * m - s.nx * off, 0, s.z + s.uz * m - s.nz * off, p); g.rotation.y = Math.atan2(-s.nx, -s.nz); return {g, long: s.len + (a + b) * off}; }
    // a flat piece in the shape of the map, and a picture for it. f draws in arena units, 0,0 in the middle
    function slab(map, f) {
      const line = new THREE.Shape(map.edge.map(([x, z]) => new THREE.Vector2(x, -z))); for (const l of map.islands || []) line.holes.push(new THREE.Path(l.map(([x, z]) => new THREE.Vector2(x, -z)))); for (const [x, z, w, d] of map.pits || []) line.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(x + a * w / 2, b * d / 2 - z)))); // the pits stay open
      const size = SHARP ? 2048 : 1280, geo = new THREE.ShapeGeometry(line), P = geo.attributes.position; for (let i = 0; i < P.count; i++) geo.attributes.uv.setXY(i, (P.getX(i) + W) / W / 2, (P.getY(i) + W) / W / 2);
      return [geo.rotateX(UP), paint(size, size, g => { g.scale(size / W / 2, size / W / 2); g.translate(W, W); f(g); })];
    }
    // the danger zone in front of every red wall: f fills it, with x along the wall, y inward, and L how long the wall is
    const DEEP = 3.4, zones = (map, g, f) => map.sides.forEach((s, n) => {
      if (s.kind !== 1) return; const [a, b] = miter(map, n).map(v => Math.max(0, v) * DEEP), L = s.len; g.save(); g.transform(s.ux, s.uz, s.nx, s.nz, s.x, s.z);
      g.beginPath(); g.moveTo(-.1, -.1); g.lineTo(L + .1, -.1); g.lineTo(L - b, DEEP); g.lineTo(a, DEEP); g.clip(); f(L); g.restore();
    });
    // the painted floor, with stripes in the danger zones
    // tile: boards or stones that repeat over the whole floor, [picture, how wide it is]. Then things that stand on the floor also get a soft shadow under them
    function floor(map, f, tile) {
      const [geo, pic] = slab(map, g => { f(g); g.lineJoin = 'round'; g.strokeStyle = '#0a062018'; for (const w of [5, 3.4, 2, .9]) { g.lineWidth = w; for (const l of [map.edge, ...map.islands || []]) { g.beginPath(); l.forEach(([x, z]) => g.lineTo(x, z)); g.closePath(); g.stroke(); } } if (tile) shadows(g, map); zones(map, g, L => {
        g.fillStyle = '#4a1030'; g.fillRect(-1, -1, L + 2, DEEP + 2); g.fillStyle = '#ff3355';
        const k = Math.max(1, Math.round(L / 1.6)), w = L / k; for (let i = -2; i <= k; i++) { const x = i * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w * .44, 0); g.lineTo(x + w * .44 + 2, DEEP); g.lineTo(x + 2, DEEP); g.fill(); }
      }); }); const m = new THREE.MeshBasicMaterial({map: pic, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4}); if (tile) { const [t, wide] = tile; t.wrapS = t.wrapT = THREE.RepeatWrapping; m.onBeforeCompile = s => { s.uniforms.tile = {value: t}; s.uniforms.tileWide = {value: wide}; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTile; uniform float tileWide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = position.xz / tileWide;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tile; varying vec2 vTile;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= texture2D(tile, vTile).rgb * 1.6;'); }; } return mesh(geo, m); // a bit back in depth, so that ice and paint that lie on it do not flicker from far away
    }
    function shadows(g, map) { g.strokeStyle = g.fillStyle = '#0a062016'; for (const w of [2.4, 1.8, 1.3, .9, .5, .2]) { g.lineWidth = w; for (const [x, z, a, b] of map.boxes) { g.beginPath(); g.rect(x - a / 2, z - b / 2, a, b); g.fill(); g.stroke(); } for (const [x, z, r] of map.posts) { g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); g.stroke(); } } }
    const circle = (g, r, c, w = .3) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
    // how high the floor along a side of the map gets, so that a wall also stands on a deck
    const tall = (map, s) => { let h = 0; if (map.decks) for (let i = .5; i < s.len; i++) { const x = s.x + s.ux * i + s.nx * .5, z = s.z + s.uz * i + s.nz * .5, H = root.CartHeight, id = Object.keys(M.MAPS).find(k => M.MAPS[k] === map); h = Math.max(h, H.ground(id, x, z, H.roofed(id, x, 0, z, 0) ? 0 : 99)); } return h > 1 ? h : 0; };
    // o: paints (one color, or more that take turns), foot and top (the strips below and on top), post, high. more(g, long, i) puts extra things on a wall that is not red
    function walls(map, {paints, foot, top, post, high = 1.3, more, set, stand}) {
      const all = group(), row = (name, g, wide, tint) => { const n = Math.max(1, Math.round(wide / 2)); for (let k = 0; k < n; k++) for (const turn of [0, Math.PI]) { const o = put(set, name, tint, (k + .5 - n / 2) * wide / n, 0, 0, g); o.rotation.y = turn; o.scale.x = wide / n / 2; } }; // set: made in Blender, with the parts wall, kerb, holder, pillar and end
      map.sides.forEach((s, i) => {
        const up = tall(map, s), {g, long} = outside(map, i, .5, all), outer = long + Math.max(0, ...miter(map, i)); // a bit longer, so that no corner has a hole
        g.position.y = up; if (up && stand) { const n = Math.max(1, Math.round(outer / 2)); for (let k = 0; k < n; k++) for (const turn of [0, Math.PI]) { const o = put(set, stand, 0xffffff, (k + .5 - n / 2) * outer / n, -.25, Math.cos(turn) * .47, g); o.rotation.y = turn; o.scale.set(outer / n / 2, (up + .35) / 3.35, 1); } } else if (up) mesh(box(outer, up + .6, 1), F(foot), 0, -up / 2 - .3, 0, g); // stand: the part that carries a wall on a high floor
        if (set) {
          if (s.kind !== 1) { row('wall', g, long, paints[i % paints.length]); if (more) more(g, long, i, s); }
          else { row('kerb', g, long); const n = Math.max(1, Math.round(long / 4)); for (let k = 0; k < n; k++) put(set, 'holder', 0xffffff, (k + .5 - n / 2) * long / n, 0, 0, g); for (const y of [.75, 1.4, 2.05]) mesh(cyl(.075, .075, s.len + .1, 6).rotateZ(Math.PI / 2), hazM, 0, y, -.2, g); mesh(new THREE.PlaneGeometry(s.len, 2), hazF, 0, 1.4, -.2, g); }
        } else if (s.kind !== 1) { mesh(box(outer, high + .6, 1), F(paints[i % paints.length]), 0, high / 2 - .3, 0, g); mesh(box(outer, .3, 1.1), F(foot), 0, .15, 0, g); mesh(box(outer, .16, 1.12), G(top), 0, high + .08, 0, g); if (more) more(g, long, i, s); }
        else { mesh(box(outer, 1.1, 1), F(0x4a1030), 0, -.05, 0, g); for (const y of [.75, 1.4, 2.05]) mesh(box(s.len + .1, .12, .12), G(0xff3355), 0, y, -.2, g); mesh(new THREE.PlaneGeometry(s.len, 2), hazF, 0, 1.4, -.2, g); }
        const p = map.sides[s.prev]; if ((s.kind === 1) !== (p.kind === 1)) { const x = s.x - (s.nx + p.nx) * .45, z = s.z - (s.nz + p.nz) * .45, h = Math.max(up, tall(map, p)); if (set) { round(set, 'end', 4, 0xffffff, x, h, z, all); mesh(new THREE.IcosahedronGeometry(.42, 1), hazM, x, 3.3 + h, z, all); return; } mesh(cyl(.55, .65, 3.6 + h, 8), F(post), x, 1.2 + h / 2, z, all); mesh(cyl(.62, .62, .3, 8), F(0xffffff), x, 2.6 + h, z, all); mesh(new THREE.SphereGeometry(.45, 8, 6), G(0xff3355), x, 3.3 + h, z, all); }
        else if (set && s.kind !== 1) round(set, 'pillar', 4, 0xffffff, s.x - (s.nx + p.nx) * .25, up, s.z - (s.nz + p.nz) * .25, all);
      });
      fuse(all);
    }
    // bumper post: kicks carts away, pops when hit
    const post = ([x, z, r], c, cap) => { const g = group(x, 0, z); mesh(cyl(r * .8, r * .9, 1.5, 16), flat(0xf4f0ff), 0, .75, 0, g); mesh(new THREE.TorusGeometry(r * .92, .24, 8, 24).rotateX(Math.PI / 2), glow(c), 0, .8, 0, g); mesh(cyl(r * .55, r * .95, .5, 16), flat(cap), 0, 1.75, 0, g); mesh(ball(r * .28, 10), glow(0xfff1b0), 0, 2.05, 0, g); return {g, x, z, t: 0, c}; };
    // ramps, see cart-height.js
    function ramps(map, side, top, set) {
      const rim = glow(0xffd166);
      for (const [x, z, w, d, ux, uz, low, high] of map.ramps || []) {
        const g = group(x, 0, z), a = (ux ? d : w) / 2, l = (ux ? w : d) / 2, b = low - .3; g.rotation.y = Math.atan2(ux, uz); // drawn as if it goes up along z
        if (set) { put(set, 'ramp', 0xffffff, 0, low, 0, g).scale.set(a / 2.3, high - low, l / .9); continue; }
        const at = f => low + (high - low) * (f / l + 1) / 2, face = (m, p, uv) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(p.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); q.computeVertexNormals(); return mesh(q, m, 0, 0, 0, g); };
        const topM = flat(top, {side: THREE.DoubleSide}), sideM = flat(side, {side: THREE.DoubleSide}); face(topM, [[-a, low + .02, -l], [-a, high + .02, l], [a, high + .02, l], [a, low + .02, -l]]);
        for (const s of [1, -1]) face(sideM, [[s * a, b, -l], [s * a, low, -l], [s * a, high, l], [s * a, b, l]]); if (high > 0) face(sideM, [[-a, b, l], [a, b, l], [a, high, l], [-a, high, l]]);
        if (high > 0) mesh(box(a * 2, .14, .14), rim, 0, high, l - .05, g);
      }
    }
    // the high floors: a block with a light top and a bright rim, so that you see where it ends. A bridge is thin, and turns see-through when you drive under it. Gives what to call each frame
    function decks(map, side, top, rim) {
      const all = group(), roof = [flat(side, {transparent: true}), flat(top, {transparent: true}), glow(rim, {transparent: true})], same = (x, z, h) => map.decks.some(d => d[4] === h && root.CartHeight.inside(d, x, z)), bridges = group();
      for (const [x, z, w, d, h, thin] of map.decks) {
        const p = thin ? bridges : all, [a, b, c] = thin ? roof : [F(side), F(top), G(rim)]; mesh(box(w - .1, thin ? .5 : h, d - .1), a, x, thin ? h - .3 : h / 2 - .05, z, p); mesh(box(w, .1, d), b, x, h - .05, z, p);
        for (const s of [1, -1]) { if (!same(x + s * (w / 2 + .5), z, h)) mesh(box(.18, .22, d), c, x + s * w / 2, h - .06, z, p); if (!same(x, z + s * (d / 2 + .5), h)) mesh(box(w, .22, .18), c, x, h - .06, z + s * d / 2, p); }
      }
      fuse(all); for (const o of bridges.children) o.renderOrder = -2; /* before their paint, see cart-mode-look.js */ let on = 1;
      return (S, dt) => { const c = S.carts && S.carts[0], low = c && c.alive && !document.body.classList.contains('tv') && root.CartHeight.roofed(S.map, c.x, c.y, c.z); on += ((low ? .22 : 1) - on) * Math.min(1, dt * 8); for (const m of roof) { m.opacity = on; m.depthWrite = on > .95; } };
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

    /* ---------- the maps themselves: map-scenes.js ---------- */
    const build = root.MapScenes(THREE, {M, UP, BLOCK, flat, glow, add, mesh, under, box, cyl, ball, paint, disc, group, points, F, G, L, put, round, fuse, outside, slab, floor, circle, walls, post, ramps, pits, decks, sky, span: () => W, land: o => into.add(o)});

    /* ---------- lines that carts leave: scratches on ice, wet streaks on dry floor ---------- */
    const N = 480, lines = new THREE.InstancedMesh(new THREE.PlaneGeometry(.22, 1).rotateX(UP), glow(0xffffff, add), N), line = Array.from({length: N}, () => ({t: 0})), O = new THREE.Object3D(), K = new THREE.Color(); let li = 0;
    lines.frustumCulled = false; scene.add(under(lines)); for (let i = 0; i < N; i++) lines.setColorAt(i, K.set(0));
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
        now.sheet = under(mesh(geo, new THREE.MeshBasicMaterial({transparent: true, opacity: .72, depthWrite: false, map: pic}), 0, .012, 0, now.g));
      }
      if (now.sheet) now.sheet.visible = ice; if (now.soft) now.soft.visible = !ice; marks = ice ? [0xffffff, .55] : now.line;
    }

    // each map has its own light: from the sky, from the ground, how strong, the sun, how strong
    const air = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(); sun.position.set(18, 40, -12); scene.add(air, sun);
    const made = {}; let now = null;
    // hub count: bumps still needed, 20 down to 1. Arcade sits on the block; round hubs float above
    const HUB_Y = {arcade: 4.15, fair: 6.6, ice: 4.1, wash: 6.9}, hubPic = document.createElement('canvas'); hubPic.width = hubPic.height = 128;
    const hubTex = new THREE.CanvasTexture(hubPic), hubSpr = new THREE.Sprite(new THREE.SpriteMaterial({map: hubTex, transparent: true, depthWrite: false, depthTest: false, fog: false}));
    hubSpr.scale.set(3.1, 3.1, 1); hubSpr.visible = false; hubSpr.renderOrder = 2; scene.add(hubSpr); let hubWas = -1, hubPop = 0;
    function hubDraw(n, hot, blink) {
      const g = hubPic.getContext('2d'); g.clearRect(0, 0, 128, 128);
      g.font = '700 92px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 14;
      g.strokeStyle = '#070712'; g.strokeText(String(n), 64, 70); g.fillStyle = hot ? (blink ? '#ff3355' : '#ff8a9a') : '#fff4c2'; g.fillText(String(n), 64, 70);
      hubTex.needsUpdate = true;
    }
    function hubTick(S, dt, t, on) {
      const H = on && S && S.hub && M.MAPS[S.map] && M.MAPS[S.map].hub; if (!H) { hubSpr.visible = false; hubWas = -1; return; } // only in a live match: menu, lobby, garage, wreck cam and end keep the hub bare
      const left = Math.max(1, (root.CartSim && root.CartSim.HUB || 20) - (S.hub.n | 0)), hot = left <= 3, blink = hot && ((t * 6 | 0) % 2);
      if (left !== hubWas) { hubDraw(left, hot, blink); hubPop = 1; hubWas = left; } else if (hot) hubDraw(left, hot, blink);
      hubPop = Math.max(0, hubPop - dt * 4); const s = 3.1 * (1 + hubPop * .22); hubSpr.scale.set(s, s, 1);
      hubSpr.position.set(H.x, HUB_Y[S.map] || 4.2, H.z); hubSpr.visible = true; hubSpr.material.opacity = hot && blink ? .25 : 1;
    }
    return {
      flat, glow, add, mesh, box, cyl, paint, disc, BLOCK, put,
      low(on) { if (bake) bake.low(!!on); }, // less graphics: no small bumps
      things, // parts of one set as one shape, see above
      // makes a map the first time it is shown, then keeps it
      show(id, ice = false) {
        W = M.MAPS[id].span;
        if (!made[id]) { const g = new THREE.Group(); into = g; try { made[id] = build[id](M.MAPS[id]); } finally { into = scene; } made[id].g = g; scene.add(g); } // only a finished map goes in the scene: one that breaks halfway must not stay in the next one
        if (now) now.g.visible = false; now = made[id]; now.g.visible = true; freeze(id, ice); const [a, b, c, d, e] = now.light; air.color.set(a); air.groundColor.set(b); air.intensity = c; sun.color.set(d); sun.intensity = e; scene.fog.color.set(now.fog); lines.visible = !!marks; clear(); pen.length = 0;
      },
      tick(S, dt, t, on) { pops(now.posts, dt); now.tick(S, dt, t); track(S, dt); hazF.opacity = .22 + .12 * Math.sin(t * 7); hubTick(S, dt, t, on); },
      // the post or brush at a spot was hit: pops it, and gives its color
      hit(x, z) { let best = now.posts[0], d = 99; for (const p of now.posts) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p; } } best.t = 1; return best.c; }
    };
  };
})(window);
