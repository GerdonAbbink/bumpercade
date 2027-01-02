// How the crown, the bomb, the hunters, the coins, the flags and the big ball look (the race: cart-race-look.js), and the arrow that points to what matters. Only drawing; the rules are in cart-modes.js.
(function (root) {
  'use strict';
  const COL = {crown: 0xffd23a, bomb: 0xff4a2e, sick: 0x5dff2e, clean: 0x22f0ff, gold: 0xffd23a, blue: 0x22f0ff, pink: 0xff2a85}, SIDE = ['blue', 'pink'], css = k => '#' + COL[k].toString(16).padStart(6, '0');
  // something wet and thick for any shader: wet(its color, which way it faces, the way to the eye). A lamp high up with a soft ring, two long bright windows and a pale sky to mirror; a dark color shows them too
  const WET = `
        vec3 wet(vec3 color, vec3 n, vec3 eye) {
          vec3 sun = normalize(vec3(.45, .8, .35)), r = reflect(-eye, n); float side = max(dot(n, sun), 0.), edge = pow(1. - max(dot(n, eye), 0.), 4.), hit = max(dot(r, sun), 0.);
          float pane = smoothstep(.1, .22, r.y) * (1. - smoothstep(.5, .7, r.y)), bars = smoothstep(.72, .86, abs(sin(atan(r.z, r.x) * 2.5))) * pane;
          return color * (.62 + .48 * side) + vec3(.9, .96, 1.) * (edge * .3 * smoothstep(-.1, .5, r.y) + bars * .13 + pow(hit, 14.) * .16 + smoothstep(.975, .99, hit) * .75);
        }
        `;
  // which cart or place your arrow points at, or null: {x, z, col}
  function aim(S, me) {
    const G = S.game, near = l => l.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0], to = (o, k) => o && {x: o.x, z: o.z, col: COL[k]}, others = S.carts.filter(c => c !== me && c.alive);
    if (S.mode === 'crown') return G.own === me.id ? null : to(G.own < 0 ? G : S.carts[G.own], 'crown');
    if (S.mode === 'gold') return G.own < 0 || G.own === me.id || !S.carts[G.own].alive ? null : to(S.carts[G.own], 'gold');
    if (S.mode === 'race') { const g = root.CartModes.gate(S, me.pts); return {x: g.x, z: g.z, col: root.CartRaceLook.NEXT}; }
    if (S.mode === 'bomb') return G.own < 0 ? null : G.own === me.id ? to(near(others), 'clean') : to(S.carts[G.own], 'bomb');
    if (S.mode === 'flag') { // home with their flag, or else to your own when it is gone, or else to theirs
      const mine = S.flags[me.team], theirs = S.flags[1 - me.team], spot = f => f.own >= 0 ? S.carts[f.own] : f;
      if (theirs.own === me.id) { const [x, z] = root.CartMaps.MAPS[S.map].bases[me.team]; return to({x, z}, SIDE[me.team]); }
      return mine.out ? to(spot(mine), SIDE[me.team]) : theirs.own < 0 ? to(theirs, SIDE[1 - me.team]) : null;
    }
    if (S.mode === 'ball') { // to the ball, and from there to the goal you have to hit
      if (G.at) return null; const [x, z] = root.CartMaps.MAPS[S.map].bases[1 - me.team], b = S.ball; return Math.hypot(b.x - me.x, b.z - me.z) > 9 ? {x: b.x, z: b.z, col: 0xfff14a} : to({x, z}, SIDE[1 - me.team]);
    }
    if (S.mode === 'infect') return me.team ? to(near(others.filter(c => !c.team)), 'clean') : to(near(others.filter(c => c.team)), 'sick');
    return null;
  }
  function look(THREE, scene, D) {
    const {mesh, glow, flat, add, paint, disc, cyl} = D, UP = -Math.PI / 2, group = () => { const g = new THREE.Group(); g.visible = false; scene.add(g); return g; };
    // the crown: a flared gold wall with six points, a rim above and below the jewels, a red velvet cap inside, and a pearl on each point
    const crown = group(), top = new THREE.Group(), TIPS = 6, shine = (c, e, o) => new THREE.MeshPhongMaterial({color: c, emissive: e, specular: 0xfff0b0, shininess: 70, ...o}), gold = shine(0xffb81c, 0x6a3c00), wide = y => .56 + Math.max(0, y + .26) * .2; crown.add(top); // wide: how far out the wall is at a height
    const wall = new THREE.CylinderGeometry(1, 1, 1, TIPS * 10, 4, true), W = wall.attributes.position, tip = a => Math.pow(Math.abs((a / (Math.PI * 2) * TIPS + TIPS) % 1 - .5) * 2, 1.4); // tip: 1 at a point, 0 between two of them
    for (let i = 0; i < W.count; i++) { const a = Math.atan2(W.getX(i), W.getZ(i)), y = -.26 + (W.getY(i) + .5) * (.38 + .5 * tip(a)); W.setXYZ(i, Math.sin(a) * wide(y), y, Math.cos(a) * wide(y)); }
    wall.computeVertexNormals(); mesh(wall, shine(0xffb81c, 0x6a3c00, {side: THREE.DoubleSide}), 0, 0, 0, top);
    for (const [y, w] of [[-.26, .075], [.06, .045]]) mesh(new THREE.TorusGeometry(wide(y), w, 8, 36).rotateX(Math.PI / 2), gold, 0, y, 0, top);
    mesh(new THREE.SphereGeometry(.54, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .75, 1), flat(0xc4123f, {emissive: new THREE.Color(0x4a0418)}), 0, -.14, 0, top); mesh(new THREE.SphereGeometry(.1, 10, 8), gold, 0, .32, 0, top);
    const set = (geo, m, n, put) => { const o = new THREE.InstancedMesh(geo, m, n), q = new THREE.Object3D(); for (let i = 0; i < n; i++) { put(q, i, i * Math.PI * 2 / n, o); q.updateMatrix(); o.setMatrixAt(i, q.matrix); } o.frustumCulled = false; top.add(o); };
    const round = (q, a, y, out) => { const d = wide(y) + out; q.position.set(Math.sin(a) * d, y, Math.cos(a) * d); q.rotation.set(0, a, 0); }, JEWELS = [0xff2a85, 0x22f0ff, 0x5dff2e].map(c => new THREE.Color(c));
    set(new THREE.SphereGeometry(.095, 10, 8), shine(0xfff6e0, 0x6a6048), TIPS, (q, i, a) => round(q, a, .66, 0));
    set(new THREE.OctahedronGeometry(.12), new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}), TIPS, (q, i, a, o) => { round(q, a, -.1, .02); q.scale.set(.85, 1.1, .5); o.setColorAt(i, JEWELS[i % 3]); }); // under each point
    set(new THREE.SphereGeometry(.05, 8, 6), gold, TIPS, (q, i, a) => round(q, a + Math.PI / TIPS, -.1, .01)); // between the jewels
    const fade = paint(8, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 8, 64); }), lightM = glow(0xffffff, {...add, opacity: .4, map: fade, side: THREE.DoubleSide}), light = mesh(new THREE.CylinderGeometry(.9, 1.2, 16, 20, 1, true), lightM, 0, 8, 0, group());
    const spotM = new THREE.MeshBasicMaterial({map: disc, color: COL.crown, ...add, opacity: .6}), spot = mesh(new THREE.PlaneGeometry(6.5, 6.5).rotateX(UP), spotM, 0, .055, 0, light.parent), beam = light.parent;
    const bomb = group(), skin = flat(0x23263a, {emissive: new THREE.Color(0)}); mesh(new THREE.SphereGeometry(.72, 16, 12), skin, 0, 0, 0, bomb); mesh(cyl(.2, .24, .24, 10), flat(0x8b93b0), 0, .74, 0, bomb); const cord = mesh(cyl(.05, .05, .5, 6), flat(0xe8d9b0), .1, 1.05, 0, bomb); cord.rotation.z = -.4; const spark = mesh(new THREE.OctahedronGeometry(.2), glow(0xfff14a), .2, 1.3, 0, bomb);
    const arrow = group(), arrowM = glow(0xffffff, {transparent: true, opacity: .9, depthWrite: false}), tri = new THREE.Shape(); tri.moveTo(0, .75); tri.lineTo(-.55, -.4); tri.lineTo(0, -.12); tri.lineTo(.55, -.4); mesh(new THREE.ShapeGeometry(tri).rotateX(Math.PI / 2), arrowM, 0, .09, 2.7, arrow); arrowM.side = THREE.DoubleSide;

    const road = root.CartRaceLook.look(THREE, scene, D);
    const MOST = root.CartModes.GOLD.most, many = (g, m) => { const o = new THREE.InstancedMesh(g, m, MOST); o.frustumCulled = false; o.visible = false; scene.add(o); return o; }, coins = many(new THREE.CylinderGeometry(.62, .62, .16, 18).rotateX(Math.PI / 2), flat(0xffc21f, {emissive: new THREE.Color(0x8a5600)})), pools = many(new THREE.PlaneGeometry(2.6, 2.6).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: COL.gold, ...add, opacity: .5})), at = new THREE.Object3D();
    let born = new Map(), was = 0; const FLY = .45; // seconds a coin is in the air, from the cart that dropped it, or down from above
    function lay(S, V, now, calm) {
      const cut = Math.abs(S.t - was) > 1, next = new Map(); was = S.t; coins.visible = pools.visible = true; coins.count = pools.count = Math.min(MOST, S.coins.length);
      for (let i = 0; i < coins.count; i++) {
        const q = S.coins[i], key = Math.round(q.x * 50) + '|' + Math.round(q.z * 50); let b = born.get(key);
        if (!b) { b = {t: cut ? -9 : now, x: q.x, z: q.z, h: 7}; if (!cut) for (const c of S.carts) { const p = V[c.id].g.position; if (Math.hypot(p.x - q.x, p.z - q.z) < 6) b = {t: now, x: p.x, z: p.z, h: 1.5}; } }
        next.set(key, b); const k = Math.min(1, (now - b.t) / FLY), y = root.CartHeight.rest(S.map, q.x, q.z), x = b.x + (q.x - b.x) * k, z = b.z + (q.z - b.z) * k;
        at.rotation.set(0, now * 2.6 + q.x, 0); at.scale.setScalar(1); at.position.set(x, y + .85 + b.h * (1 - k) + Math.sin(k * Math.PI) * 2 + (calm ? 0 : Math.sin(now * 3 + q.z) * .1), z); at.updateMatrix(); coins.setMatrixAt(i, at.matrix);
        at.rotation.y = 0; at.position.set(q.x, y + .05, q.z); at.scale.setScalar(Math.max(.01, k)); at.updateMatrix(); pools.setMatrixAt(i, at.matrix);
      }
      born = next; coins.instanceMatrix.needsUpdate = pools.instanceMatrix.needsUpdate = true;
    }

    // the two flags and their bases: a ring on the floor where you score, and a light over the flag
    const flags = SIDE.map(k => {
      const col = COL[k], home = group(), g = group(), sky = group(), tilt = new THREE.Group(), cloth = new THREE.PlaneGeometry(1.7, 1.05, 8, 1).translate(.85, 0, 0); g.add(tilt);
      mesh(new THREE.RingGeometry(root.CartModes.FLAG.base - .22, root.CartModes.FLAG.base, 48).rotateX(UP), glow(col, {transparent: true, opacity: .85, depthWrite: false}), 0, .07, 0, home); mesh(new THREE.PlaneGeometry(9, 9).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: col, ...add, opacity: .45}), 0, .06, 0, home);
      mesh(cyl(.07, .09, 3.4, 8), flat(0xf1ecff), 0, 1.7, 0, tilt); mesh(new THREE.SphereGeometry(.16, 10, 8), glow(0xffffff), 0, 3.45, 0, tilt); mesh(cloth, glow(col, {side: THREE.DoubleSide}), .05, 2.8, 0, tilt); mesh(new THREE.CylinderGeometry(.5, .7, 14, 16, 1, true), glow(col, {...add, opacity: .32, map: fade, side: THREE.DoubleSide}), 0, 7, 0, sky);
      return {home, g, sky, tilt, cloth, col};
    });
    function raise(S, V, now, calm, burst) {
      flags.forEach((q, k) => {
        const f = S.flags[k], [x, z] = root.CartMaps.MAPS[S.map].bases[k], c = f.own >= 0 && S.carts[f.own].alive ? V[f.own] : null, y = root.CartHeight.rest(S.map, f.x, f.z); q.home.visible = q.g.visible = q.sky.visible = true; q.home.position.set(x, 0, z);
        if (c) { const p = c.g.position, h = c.body.rotation.y, s = S.rad / root.CartSim.RAD; q.g.position.set(p.x - Math.sin(h) * .9 * s, p.y + .7 * s, p.z - Math.cos(h) * .9 * s); q.g.rotation.y = h + Math.PI / 2 + .7; q.g.scale.setScalar(f.own ? 1 : .8); q.tilt.rotation.set(0, 0, .22); if (Math.random() < .2) burst(q.g.position.x, p.y + 3, q.g.position.z, q.col, 1, 2); }
        else { q.g.position.set(f.x, y, f.z); q.g.rotation.y = calm ? .6 : now * .5; q.g.scale.setScalar(1.25); q.tilt.rotation.set(0, 0, f.out ? .45 : 0); }
        q.sky.position.set(q.g.position.x, Math.max(0, q.g.position.y), q.g.position.z); q.sky.visible = f.own !== 0; // your own light would be in your face
        const a = q.cloth.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getX(i); a.setZ(i, calm ? Math.sin(u * 3) * .12 * u : Math.sin(u * 3.2 - now * 8) * .16 * u); } a.needsUpdate = true;
      });
    }

    // the big ball: white with dark patches, it really rolls, and the ring below it has the color of who touched it last
    const BR = root.CartModes.GOAL.r, orb = group(), skinB = new THREE.Group(), ringM = glow(0xffffff, {transparent: true, opacity: .85, depthWrite: false}), axis = new THREE.Vector3(), seen = {x: 0, z: 0, t: 0, on: false}; orb.add(skinB);
    mesh(new THREE.SphereGeometry(BR, 28, 20), new THREE.MeshLambertMaterial({color: 0xffffff, emissive: 0x3a3f55}), 0, 0, 0, skinB);
    { const P = new THREE.IcosahedronGeometry(1, 0).attributes.position, had = new Set(), patch = flat(0x1c2040); for (let i = 0; i < P.count; i++) { const p = new THREE.Vector3().fromBufferAttribute(P, i).normalize(), k = p.toArray().map(v => v.toFixed(2)).join(); if (had.has(k)) continue; had.add(k); const o = mesh(new THREE.SphereGeometry(BR * 1.012, 5, 2, 0, Math.PI * 2, 0, .38), patch, 0, 0, 0, skinB); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p); } }
    mesh(new THREE.PlaneGeometry(BR * 3, BR * 3).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: 0x000000, transparent: true, opacity: .55, depthWrite: false}), 0, .05 - BR, 0, orb); mesh(new THREE.RingGeometry(BR * .92, BR * 1.08, 40).rotateX(UP), ringM, 0, .07 - BR, 0, orb);
    function bowl(S, now) {
      const b = S.ball, dt = Math.min(.1, Math.max(0, now - seen.t)), px = seen.x, pz = seen.z; seen.t = now; orb.visible = true;
      // it goes softly to where the ball is, so that a small correction from the host is no jump
      const jump = !seen.on || Math.hypot(b.x - px, b.z - pz) > 7, k = 1 - Math.exp(-dt * 20); seen.on = true;
      if (jump) { seen.x = b.x; seen.z = b.z; } else { seen.x += b.vx * dt; seen.z += b.vz * dt; seen.x += (b.x - seen.x) * k; seen.z += (b.z - seen.z) * k; const dx = seen.x - px, dz = seen.z - pz, d = Math.hypot(dx, dz); if (d > 1e-4) skinB.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(axis.set(dz / d, 0, -dx / d), d / BR)); }
      orb.position.set(seen.x, BR, seen.z); const c = S.carts[S.game.own]; ringM.color.set(c ? COL[SIDE[c.team]] : 0xffffff);
    }

    // the paint on the floor: a small picture with one dot for each square, blue in the red part and pink in the green part. The shader makes a smooth, thick layer of wet paint out of it: round at the edge, a groove where blue and pink meet, and it mirrors a bright sky
    // two sheets: the floor, and the bridges, which turn see-through when you drive under them
    // drawing order: floor paint -3, bridges -2 (decks in map-look.js), bridge paint -1, and then all else that is see-through (power-up signs, shadows, rings), so that paint never covers it
    const tins = new Map(), can = {value: null}, grid = {value: new THREE.Vector2(1, 1)}, sheet = group(), wetM = value => new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: {map: can, size: grid, seen: {value}, blue: {value: new THREE.Color(0x12b4ff)}, pink: {value: new THREE.Color(COL.pink)}},
      vertexShader: 'varying vec2 v; varying vec3 w; void main() { v = uv; vec4 q = modelMatrix * vec4(position, 1.); w = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }',
      // four looks at the picture, a third of a dot away to each side (not half: then it is flat just where the edge should be): their middle is how much paint there is, their difference is which way it slopes
      fragmentShader: WET + `uniform sampler2D map; uniform vec2 size; uniform float seen; uniform vec3 blue, pink; varying vec2 v; varying vec3 w;
        vec2 dots(vec2 p) { float half_ = size.y * .5, low = v.y < .5 ? 0. : half_; p.y = clamp(p.y, low + .5, low + half_ - .5); return texture2D(map, p / size).rg; } // never over the line to the other half of the picture
        void main() {
          vec2 p = v * size; p += .2 * vec2(sin(p.y * 1.7 + 1.) + sin(p.x * 1.1 + p.y * .8), sin(p.x * 1.6) + sin(p.y * 1.2 - p.x * .9)); // no straight lines along the squares
          vec2 a = dots(p + vec2(-.35, -.35)), b = dots(p + vec2(.35, -.35)), c = dots(p + vec2(-.35, .35)), d = dots(p + vec2(.35, .35)), t = (a + b + c + d) * .25, gx = (b + d - a - c) * .7, gy = (c + d - a - b) * .7;
          float s = t.r + t.g, soft = fwidth(s) + .001, cover = smoothstep(.5 - soft, .5 + soft, s); if (cover < .01) discard;
          float e = t.r - t.g, mid = fwidth(e) + .001, k = smoothstep(-mid, mid, e), rise = clamp((max(t.r, t.g) - .5) / .42, 0., 1.), up = 1. - rise; vec2 g = mix(vec2(gx.g, gy.g), vec2(gx.r, gy.r), k);
          vec2 tilt = g * up / max(.3, sqrt(1. - up * up)) * 1.25 + .045 * vec2(sin(w.x * .9 + sin(w.z * .7)), sin(w.z * .8 + sin(w.x * .6) * 1.3)); // steep at the edge, nearly flat on top
          gl_FragColor = vec4(wet(mix(pink, blue, k) * (.82 + .18 * smoothstep(0., .5, rise)), normalize(vec3(-tilt.x, 1., -tilt.y)), normalize(cameraPosition - w)), cover * seen);
        }`
    }), sheets = [1, 1].map(v => { const o = mesh(new THREE.BufferGeometry(), wetM(v), 0, 0, 0, sheet); o.renderOrder = -3; o.frustumCulled = false; return o; }); sheets[1].renderOrder = -1; let wet = 0;
    function tin(S) { // one per map. from: which square each dot shows; a dot without a square takes its neighbour, two dots far, so that the paint runs on under the walls
      if (tins.has(S.map)) return tins.get(S.map); const P = root.CartModes.plan(S.map), from = new Int16Array(P.at.length), data = new Uint8Array(P.at.length * 4), map = new THREE.DataTexture(data, P.w, P.h * 2, THREE.RGBAFormat); map.magFilter = map.minFilter = THREE.LinearFilter;
      from.set(P.at); for (let round = 0; round < 2; round++) { const was = from.slice(); for (let top = 0; top < 2; top++) for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) { const row = top * P.h * P.w, o = row + j * P.w + i; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) if (from[o] < 0 && i + a >= 0 && i + a < P.w && j + b >= 0 && j + b < P.h) from[o] = was[row + (j + b) * P.w + i + a]; } }
      // the ground, every deck and every ramp is one flat piece; the picture has the ground in its first half and all high floors in the second
      const M = root.CartMaps.MAPS[S.map], H = root.CartHeight, parts = [[], []], put = (l, top, x, z, w, d, y) => { const q = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [x + a * w / 2, z + b * d / 2]); for (const i of [0, 1, 2, 0, 2, 3]) { const [a, b] = q[i]; l.push(a, y(a, b), b, (a - P.x0) / P.w, (top * P.h + b - P.z0) / P.h / 2); } };
      put(parts[0], 0, 0, 0, P.w, P.h, () => .02); for (const d of M.decks || []) put(parts[d[5] ? 1 : 0], 1, d[0], d[1], d[2], d[3], () => d[4] + .03); for (const r of M.ramps || []) put(parts[0], 1, r[0], r[1], r[2], r[3], (x, z) => H.rise(r, x, z) + .06);
      const geos = parts.map(l => { const g = new THREE.BufferGeometry(), n = l.length / 5, take = (k, s) => new THREE.Float32BufferAttribute(Array.from({length: n * s}, (_, i) => l[(i / s | 0) * 5 + k + i % s]), s); g.setAttribute('position', take(0, 3)); g.setAttribute('uv', take(3, 2)); return g; });
      const T = {P, from, data, map, geos}; tins.set(S.map, T); return T;
    }
    function coat(S, now) {
      if (!S.paint) return; const T = tin(S), {from, data, P} = T, cut = S.t < 1 || can.value !== T.map, step = cut ? 255 : Math.ceil(Math.min(.1, Math.max(0, now - wet)) * 2200); wet = now; // it runs out in about a tenth of a second
      for (let i = 0; i < from.length; i++) { const v = from[i] < 0 ? 0 : S.paint[from[i]]; for (const k of [0, 1]) { const to = v === k + 1 ? 255 : 0, o = i * 4 + k, d = to - data[o]; if (d) data[o] += d > step ? step : d < -step ? -step : d; } }
      const me = S.carts[0], low = me.alive && !document.body.classList.contains('tv') && root.CartHeight.roofed(S.map, me.x, me.y, me.z), fade = sheets[1].material.uniforms.seen; fade.value += ((low ? .3 : 1) - fade.value) * .13; sheets.forEach((o, i) => o.geometry = T.geos[i]);
      T.map.needsUpdate = true; can.value = T.map; grid.value.set(P.w, P.h * 2); sheet.visible = true;
    }

    // V: the drawn carts, so that everything sits where you see the cart. arrows: is somebody playing
    const lower = () => { for (const q of flags) q.home.visible = q.g.visible = q.sky.visible = false; };
    function tick(S, V, now, calm, burst, arrows) {
      const G = S.game, own = G.own >= 0 && S.carts[G.own].alive ? V[G.own].g.position : null, bob = calm ? 0 : Math.sin(now * 3) * .1; crown.visible = beam.visible = bomb.visible = arrow.visible = coins.visible = pools.visible = orb.visible = sheet.visible = false; lower(); road.hide(); if (S.mode !== 'ball') seen.on = false; light.visible = G.own !== 0; // your own light would be in your face
      if (S.mode === 'race') road.tick(S, now, calm);
      else if (S.mode === 'ball') bowl(S, now);
      else if (S.mode === 'paint') coat(S, now);
      else if (S.mode === 'crown') {
        const p = own || {x: G.x, z: G.z, y: root.CartHeight.rest(S.map, G.x, G.z)}; crown.visible = beam.visible = true; crown.position.set(p.x, p.y + (own ? 3.25 + bob * .5 : 1.3 + bob), p.z); crown.scale.setScalar(own ? 1 : 1.6); top.rotation.y = now * 1.4;
        beam.position.set(p.x, p.y, p.z); lightM.color.set(COL.crown); spotM.color.set(COL.crown); if (own && Math.random() < .25) burst(p.x, p.y + 3.4, p.z, COL.crown, 1, 2);
      } else if (S.mode === 'bomb' && own) {
        const hot = 1 - Math.min(1, G.t / 8), on = Math.sin(G.t * G.t * -.25 + G.t * 12 * (1 + hot)) > 0; // blinks quicker near the end
        bomb.visible = beam.visible = true; bomb.position.set(own.x, own.y + 3.3, own.z); bomb.scale.setScalar(1 + (on ? .12 * (1 + hot) : 0)); skin.emissive.set(on ? 0xc02010 : 0x000000); spark.rotation.y = now * 9; spark.scale.setScalar(.7 + Math.random() * .8);
        beam.position.set(own.x, own.y, own.z); lightM.color.set(COL.bomb); spotM.color.set(COL.bomb); if (Math.random() < .5) burst(own.x + .2, own.y + 4.6, own.z, 0xffd84a, 1, 2.5);
      } else if (S.mode === 'gold') {
        lay(S, V, now, calm); if (own) { beam.visible = true; beam.position.set(own.x, own.y, own.z); lightM.color.set(COL.gold); spotM.color.set(COL.gold); } // the light is on the richest
      } else if (S.mode === 'flag') raise(S, V, now, calm, burst);
      else if (S.mode === 'infect') for (const c of S.carts) if (c.alive && c.team && Math.random() < (calm ? .08 : .3)) { const p = V[c.id].g.position; burst(p.x + (Math.random() - .5) * 2, p.y + .9, p.z + (Math.random() - .5) * 2, COL.sick, 1, 2); }
      const me = S.carts[0], a = arrows && me.alive ? aim(S, me) : null; if (!a) return; const p = V[0].g.position; if (Math.hypot(a.x - p.x, a.z - p.z) < 4) return;
      arrow.visible = true; arrow.position.set(p.x, p.y + .1, p.z); arrow.rotation.y = Math.atan2(a.x - p.x, a.z - p.z); arrowM.color.set(a.col); arrow.scale.setScalar(1 + (calm ? 0 : Math.sin(now * 5) * .04));
    }
    const hide = () => { road.hide(); for (const g of [crown, beam, bomb, arrow, coins, pools, orb, sheet]) g.visible = false; lower(); };
    return {tick, hide};
  }

  // the words behind the clock (the bomb has its own clock), or ''. hot: it is about you, and it is bad
  function words(S, names) {
    const G = S.game, me = S.carts[0], n = Math.max(0, Math.ceil(G.t));
    if (S.mode === 'crown') return {t: G.own < 0 ? 'crown is free' : G.own === 0 ? `you have the crown: ${Math.floor(me.pts)} of ${root.CartModes.CROWN.win}` : `${names[G.own]} has the crown: ${Math.floor(S.carts[G.own].pts)}`, hot: false};
    if (S.mode === 'bomb') return {t: G.own < 0 ? 'Next bomb is coming' : G.own === 0 ? `Pass the bomb: ${n}` : `${names[G.own]} has the bomb: ${n}`, hot: G.own === 0};
    if (S.mode === 'gold') return {t: G.own < 0 ? 'nobody leads' : G.own === 0 ? `you lead: ${me.pts}` : `${names[G.own]} leads: ${S.carts[G.own].pts}`, hot: false};
    if (S.mode === 'flag') {
      const mine = S.flags[me.team], theirs = S.flags[1 - me.team], left = Math.max(0, Math.ceil(mine.home - S.t));
      if (theirs.own === 0) return {t: `bring the ${SIDE[1 - me.team]} flag to your base`, hot: false};
      if (mine.own >= 0) return {t: `${names[mine.own]} has your flag`, hot: true};
      if (mine.out) return {t: `touch your flag to save it: ${left}`, hot: true};
      return {t: theirs.own >= 0 ? `${names[theirs.own]} has their flag` : `get the ${SIDE[1 - me.team]} flag`, hot: false};
    }
    if (S.mode === 'ball') return S.t >= S.end ? {t: 'next goal wins', hot: true} : {t: G.at ? '' : `hit the ball into the ${SIDE[1 - me.team]} goal`, hot: false};
    if (S.mode === 'race') {
      const {lap, ahead, done, nLaps} = root.CartModes, n = nLaps(S), left = Math.max(0, Math.ceil(G.at - S.t));
      if (done(S, me)) return {t: `You came ${root.CartRaceLook.nth(me.place)}. The others have ${left}`, hot: false};
      if (G.at) return {t: `Finish in ${left}, lap ${lap(S, me)} of ${n}`, hot: true};
      return {t: `Lap ${lap(S, me)} of ${n}, you are ${root.CartRaceLook.nth(1 + S.carts.filter(c => c !== me && ahead(S, c, me) < 0).length)}`, hot: false};
    }
    if (S.mode === 'infect') return {t: me.team ? 'you hunt' : 'stay clean', hot: false};
    return {t: '', hot: false};
  }
  // how much of the floor a team has, as text. The two never add up to more than 100
  const part = (S, team) => { const [a, b] = [team, 1 - team].map(t => root.CartModes.share(S, t) * 100); return `${S.over && a !== b && Math.floor(a) === Math.floor(b) ? (Math.floor(a * 100) / 100).toFixed(2) : Math.floor(a)}%`; }; // at the end you have to see who won, also when it was close
  // the bar on top of a paint match: blue from the left, pink from the right, the clock in the middle. put(S, text) fills it in
  function bar(el) {
    const add = k => { const e = document.createElement(k[0]); e.className = k[1]; el.append(e); return e; }, [b, p, B, clock, Q] = [['i', 'blue'], ['i', 'pink'], ['b', 'blue'], ['span', ''], ['b', 'pink']].map(add); let was = '';
    return (S, time, me) => { const a = part(S, 0), c = part(S, 1), t = a + c + time + me; if (t === was) return; was = t; b.style.width = a; p.style.width = c; B.textContent = a; Q.textContent = c; clock.textContent = time; B.classList.toggle('me', me === 0); Q.classList.toggle('me', me === 1); };
  }
  // the painted floor from above, as a small picture
  function photo(c, S) {
    const P = root.CartModes.plan(S.map), g = c.getContext('2d'), k = 4; c.width = P.w * k; c.height = P.h * k;
    for (let i = 0; i < P.n; i++) { g.fillStyle = ['#c9ced8', css('blue'), css('pink')][S.paint[i]]; g.fillRect((P.x[i] - .5 - P.x0) * k, (P.z[i] - .5 - P.z0) * k, k, k); }
  }
  // the line under the result, for the modes of this file
  function why(S, names) {
    const me = S.carts[0], win = me.place === 1, top = names[S.winner];
    if (S.mode === 'crown') { const s = Math.floor(S.carts[S.winner].pts); return win ? `You held the crown for ${s} seconds.` : `${top} held the crown for ${s} seconds, you for ${Math.floor(me.pts)}.`; }
    if (S.mode === 'race') { const {lap, done, nLaps} = root.CartModes, n = nLaps(S); if (!S.carts.some(c => done(S, c))) return 'Time is up, and nobody finished.'; return win ? 'First over the line.' : done(S, me) ? `${top} was first.` : `${top} was first. You were in lap ${lap(S, me)} of ${n}.`; }
    if (S.mode === 'gold') { const n = c => `${c.pts} ${c.pts === 1 ? 'coin' : 'coins'}`; return win ? `You got ${n(me)}.` : `${top} got ${n(S.carts[S.winner])}, you got ${me.pts}.`; }
    if (S.mode === 'flag') { const a = root.CartModes.score(S, me.team), b = root.CartModes.score(S, 1 - me.team); return `${a} against ${b} flags.${a === b ? ' Wrecks decided it.' : ''}`; }
    if (S.mode === 'ball') { const a = root.CartModes.score(S, me.team), b = root.CartModes.score(S, 1 - me.team); return `${a} against ${b} goals.${a === b ? ' Wrecks decided it.' : ''}`; }
    if (S.mode === 'paint') return `You painted ${Math.floor(me.pts)} squares.${S.game.x === S.game.z ? ' Same paint, so wrecks decided it.' : ''}`;
    if (S.mode === 'bomb') return win ? 'Everyone else blew up.' : S.over ? `${top} won.` : '';
    const left = root.CartModes.clean(S).length; return me.id === S.game.first ? win ? 'You left only one clean.' : `${left} got away from you.` : win ? left > 1 ? 'You stayed clean.' : 'Last clean cart.' : 'You got infected.';
  }
  // what c.pts says on the board: whole points. In a race the lap, then the place, and at the end the time
  const count = (S, c) => S.mode !== 'race' ? Math.floor(c.pts) : !root.CartModes.done(S, c) ? S.over ? 'Not finished' : root.CartModes.lap(S, c) : S.over ? `${c.sickAt.toFixed(1)} s` : root.CartRaceLook.nth(c.place);
  root.CartModeLook = {WET, COL, SIDE, css, look, count, words, why, aim, part, bar, photo};
})(typeof window !== 'undefined' ? window : globalThis);
