// How power-ups look: the pads they lie on, the oil, and what hangs on a cart. Only drawing; the rules are in cart-power.js.
(function (root) {
  'use strict';
  const PUNCH = .45, P = root.CartPower, COL = {boost: 0x22f0ff, charge: 0xd9ff00, shield: 0x6fa8ff, heavy: 0xff7a1a, oil: 0xb06bff, shock: 0xffe066, golden: 0xffa51f, glove: 0xff4a5e, turbo: 0xff5ad0, roller: 0x3dffa2, splash: 0xf2ecff, '?': 0xfff4c2}, GOLD = 0xffc93a, WAVE = .5; // GOLD: the light on the gold spot, and under who has a gold power-up. WAVE: seconds in which the ring of a shockwave grows
  // small pictures, for the pads and for the screen; drawn on a 24 x 24 field
  const ICON = {
    boost: 'M4 5l7 7-7 7M12 5l7 7-7 7', charge: 'M13 2L5 14h6l-1 8 9-13h-6z', shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
    heavy: 'M9 7a3 3 0 1 1 6 0M7 8h10l3 13H4z', oil: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12z', shock: 'M12 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z',
    golden: 'M12 2l3 7 7 .6-5.4 4.7 1.7 7.2L12 17.6 5.7 21.5l1.7-7.2L2 9.6 9 9z',
    glove: 'M7 15V8a4 4 0 0 1 4-4h3a5 5 0 0 1 5 5v2a5 5 0 0 1-3 4zM7 11H5a2 2 0 0 0 0 4h2M8 15v5h8v-5',
    turbo: 'M12 2c4 3 5 7 5 11H7c0-4 1-8 5-11zM7 11l-4 5h4M17 11l4 5h-4M10 16l2 6 2-6',
    roller: 'M4 4h13v6H4zM17 7h4v6h-9v3M12 16v6', splash: 'M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 2v1M12 21v1M2 12h1M21 12h1M5 5l1 1M18 18l1 1M19 5l-1 1M6 18l-1 1'
  };
  const css = k => '#' + COL[k].toString(16).padStart(6, '0');

  function look(THREE, scene, D, V) {
    const {mesh, glow, flat, add, paint, disc, things} = D, UP = -Math.PI / 2, pads = new THREE.Group(), PAD = new THREE.CircleGeometry(1.5, 28).rotateX(UP);
    scene.add(pads); let list = null, shown = [];
    // a sign: a polished rim and a face with a raised picture, made in Blender (tools/blender/maps/floor.py). It looks at whoever draws it, and sways a bit, so that light runs over it
    const signs = {}, disk = (key, rare) => signs[key + rare] || (signs[key + rare] = things('floor', key === '?' ? ['rimq', 0xffffff] : ['rim', rare ? 0xffb938 : 0xe4e9f5], [key === '?' ? 'ask' : key, COL[key]]));
    const way = new THREE.Matrix4(), sway = new THREE.Matrix4(), tip = new THREE.Euler(), eye = new THREE.Vector3(), at3 = new THREE.Vector3(), size = new THREE.Vector3(), HIGH = new THREE.Vector3(0, 1, 0); let clock = 0, still = false;
    function face(R, scene, cam) { at3.setFromMatrixPosition(this.matrixWorld); size.setFromMatrixScale(this.matrixWorld); eye.setFromMatrixPosition(cam.matrixWorld); way.lookAt(eye, at3, HIGH); if (!still) way.multiply(sway.makeRotationFromEuler(tip.set(Math.sin(clock * 1.3 + at3.x) * .1, Math.sin(clock * 1.7 + at3.z) * .32, 0))); this.matrixWorld.copy(way.scale(size).setPosition(at3)); }
    const pillar = paint(8, 64, g => { const l = g.createLinearGradient(0, 0, 0, 64); l.addColorStop(0, '#0000'); l.addColorStop(1, '#fff'); g.fillStyle = l; g.fillRect(0, 0, 8, 64); });
    const place = S => S.map + (S.mode === 'race') + S.items.map(it => it.k).join(); // in a race the gold one lies somewhere else; a hub drop and the gold spot can change kind
    function lay(S) { // one pad for each power-up of this map
      const old = shown; for (const o of shown) { pads.remove(o.g); for (const m of o.own) m.dispose(); }
      shown = S.items.map((it, i) => {
        const mystery = !!(it.box || S.mode === 'race'), key = mystery ? '?' : it.k, g = new THREE.Group(), rare = P.rare(it), own = []; g.position.set(it.x, root.CartHeight.rest(S.map, it.x, it.z), it.z); pads.add(g);
        const mat = m => { own.push(m); return m; }, spot = mesh(PAD, mat(glow(rare ? GOLD : COL[key], {...add, opacity: .3, map: disc})), 0, .07, 0, g), up = new THREE.Group(); g.add(up);
        const sign = mesh(...disk(key, rare), 0, 0, 0, up); sign.scale.setScalar(rare ? 1.35 : mystery ? 1.12 : 1); sign.onBeforeRender = face;
        if (rare) { const p = new THREE.CylinderGeometry(1.2, 1.5, 14, 20, 1, true); own.push(p); mesh(p, mat(glow(GOLD, {...add, opacity: .6, map: pillar, side: THREE.BackSide})), 0, 7, 0, up).position.y = 5.6; } // only its far side, so that it does not lie over the sign
        return {g, up, spot, own, x: it.x, z: it.z, grow: old[i] && old[i].x === it.x && old[i].z === it.z ? old[i].grow : 0}; // when only one kind changes, the others stay up
      });
      list = place(S);
    }
    // oil: thick and shiny. All drops flow into one smooth shape: each drop has its own square and draws the part of the floor that is closest to it, and it knows the NEAR drops around it, so you see no seams.
    // Only one draw call, and no pictures or lights: the shader makes the round edge, and the lamps and the color of the sky that mirror in it
    const NEAR = 8, WIDE = 2.3, most = P.OIL.most, slick = new THREE.InstancedBufferGeometry(), spot = new Float32Array(most * 4), near = new Float32Array(most * NEAR * 3), best = new Float32Array(NEAR), closest = new Int8Array(NEAR);
    slick.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); slick.setIndex([0, 1, 2, 0, 2, 3]); slick.instanceCount = 0;
    const spots = new THREE.InstancedBufferAttribute(spot, 4).setUsage(THREE.DynamicDrawUsage), nears = new THREE.InstancedInterleavedBuffer(near, NEAR * 3).setUsage(THREE.DynamicDrawUsage), six = [0, 1, 2, 3, 4, 5]; slick.setAttribute('spot', spots); for (const i of six) slick.setAttribute('n' + i, new THREE.InterleavedBufferAttribute(nears, 4, i * 4));
    const oil = new THREE.Mesh(slick, new THREE.ShaderMaterial({transparent: true, depthWrite: false, fog: true, extensions: {derivatives: true}, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      uniforms: {fogColor: {value: new THREE.Color()}, fogNear: {value: 1}, fogFar: {value: 1e4}, film: {value: new THREE.Color(COL.oil)}},
      vertexShader: `attribute vec4 spot, ${six.map(i => 'n' + i).join()}; varying vec4 o; varying vec3 w; ${six.map(i => `varying vec4 v${i};`).join(' ')}
        void main() { o = vec4(position.xz * ${WIDE}, spot.w, 0.); w = vec3(spot.x + o.x, spot.y, spot.z + o.y); ${six.map(i => `v${i} = n${i};`).join(' ')} gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      fragmentShader: `uniform vec3 fogColor, film; uniform float fogNear, fogFar; varying vec4 o; varying vec3 w; ${six.map(i => `varying vec4 v${i};`).join(' ')}
        vec3 sum = vec3(0.); // x: how much oil, yz: which way it goes up
        void drop(vec2 d, float r) { float R = ${WIDE} * r, k = 1. - dot(d, d) / (R * R); if (k > 0.) sum += vec3(k * k, -4. * k * d / (R * R)); }
        void next(vec2 p, vec3 n) { if (n.z <= 0.) return; vec2 d = p - n.xy; if (dot(d, d) < dot(p, p) - .004) discard; drop(d, n.z); }
        void main() {
          vec2 p = o.xy; drop(p, o.z);
          next(p, v0.xyz); next(p, vec3(v0.w, v1.xy)); next(p, vec3(v1.zw, v2.x)); next(p, v2.yzw); next(p, v3.xyz); next(p, vec3(v3.w, v4.xy)); next(p, vec3(v4.zw, v5.x)); next(p, v5.yzw);
          float t = sum.x - .3 + .035 * (sin(w.x * 2.3 + sin(w.z * 1.7)) + sin(w.z * 2.9 - w.x)), e = max(fwidth(t), .004), a = smoothstep(-e, e, t), shade = smoothstep(-.2, 0., t) * .38;
          if (shade < .01) discard;
          float k = max(t, 0.), steep = 2.6 * exp(-k * 5.5); // steep at the edge, flat in the middle: a thick drop
          vec2 wave = .05 * vec2(sin(w.x * 1.4 + w.z * .8) + sin(w.z * 2.1), sin(w.z * 1.6 - w.x * .9) + sin(w.x * 2.3));
          vec3 N = normalize(vec3(-sum.yz * steep + wave, 1.).xzy), V = normalize(cameraPosition - w), r = reflect(-V, N);
          float rim = pow(1. - max(dot(N, V), 0.), 4.), up = clamp(r.y, 0., 1.);
          vec3 sky = mix(fogColor + .12, vec3(.1, .09, .15), sqrt(up)), c = vec3(.012, .008, .022) + sky * (.1 + .75 * rim);
          float bow = dot(N, V) * 9. + k * 2.; c += film * (.5 + .5 * cos(bow + vec3(0., 2.1, 4.2))) * (.14 + .6 * rim) * (.35 + steep * .5); // a thin rainbow, most on the edge
          // the same lamp and the same long windows as the wet paint (WET in cart-mode-look.js), smaller and brighter, as black shows only what mirrors in it
          float hit = max(dot(r, normalize(vec3(.45, .8, .35))), 0.), pane = smoothstep(.22, .27, r.y) * (1. - smoothstep(.42, .48, r.y));
          c += vec3(.95, .97, 1.) * (smoothstep(.84, .88, abs(sin(atan(r.z, r.x) * 2.5))) * pane * .75 + pow(hit, 14.) * .2 + smoothstep(.975, .99, hit) * .8);
          c = mix(c, fogColor, smoothstep(fogNear, fogFar, distance(cameraPosition, w)));
          float all = max(a * .97, shade); gl_FragColor = vec4(c * a * .97 / all, all); // outside the edge: only a soft shadow on the floor
        }`
    })); oil.frustumCulled = false; oil.visible = false; scene.add(oil); oil.renderOrder = -.4; // on the ice, snow and tire marks (under() in map-look.js), but before all that stands or floats over the floor: power-ups, shields, rings
    function pour(S) {
      const l = S.oil, n = Math.min(most, l.length); oil.visible = n > 0; slick.instanceCount = n; if (!n) return;
      for (let i = 0; i < n; i++) { const q = l[i]; spot[i * 4] = q.x; spot[i * 4 + 1] = .045; spot[i * 4 + 2] = q.z; spot[i * 4 + 3] = Math.max(.01, Math.min(1, (q.end - S.t) * 1.2, (P.OIL.stay - q.end + S.t) * 5 + .2)); } // it grows fast and dries up at the end
      near.fill(0);
      for (let i = 0; i < n; i++) {
        let m = 0;
        for (let j = 0; j < n; j++) if (j !== i) { // keep the closest ones, in order
          const d = (l[j].x - l[i].x) ** 2 + (l[j].z - l[i].z) ** 2; if (d > 4 * WIDE * WIDE || m === NEAR && d >= best[m - 1]) continue;
          let k = m < NEAR ? m++ : m - 1; for (; k > 0 && best[k - 1] > d; k--) { best[k] = best[k - 1]; closest[k] = closest[k - 1]; } best[k] = d; closest[k] = j;
        }
        for (let k = 0; k < m; k++) { const j = closest[k], o = (i * NEAR + k) * 3; near[o] = l[j].x - l[i].x; near[o + 1] = l[j].z - l[i].z; near[o + 2] = spot[j * 4 + 3]; }
      }
      spots.needsUpdate = nears.needsUpdate = true;
    }

    // the rings of shockwaves: they grow over the floor until they reach as far as the hit does
    const waves = Array.from({length: 4}, () => { const m = mesh(new THREE.RingGeometry(.8, 1, 56).rotateX(UP), glow(COL.shock, {...add, opacity: 0, side: THREE.DoubleSide}), 0, 0, 0, scene); m.visible = false; return {m, t: 0}; });
    function wave(x, y, z) { const w = waves.reduce((a, b) => b.t < a.t ? b : a); w.t = WAVE; w.m.position.set(x, (y || 0) + .35, z); w.m.scale.setScalar(.5); w.m.visible = true; }
    function grow(dt) { for (const w of waves) if (w.m.visible) { w.t -= dt; const u = Math.min(1, 1 - w.t / WAVE); w.m.visible = w.t > 0; w.m.scale.setScalar(Math.max(.5, P.KINDS.shock.r * (1 - (1 - u) ** 2))); w.m.material.opacity = 1 - u * u; } }

    // what hangs on a cart
    const gear = V.map((v, i) => {
      const g = new THREE.Group(); v.g.add(g);
      const heavy = new THREE.Group(); g.add(heavy); mesh(new THREE.TorusGeometry(1.4, .3, 8, 28).rotateX(Math.PI / 2), flat(0x59627a), 0, .5, 0, heavy); mesh(new THREE.TorusGeometry(1.42, .1, 6, 28).rotateX(Math.PI / 2), glow(COL.heavy), 0, .85, 0, heavy);
      const shield = mesh(new THREE.IcosahedronGeometry(2, 1), glow(COL.shield, {...add, opacity: .24}), 0, 1, 0, g), wire = mesh(new THREE.IcosahedronGeometry(2.02, 1), glow(COL.shield, {...add, opacity: .3, wireframe: true}), 0, 1, 0, g);
      const crown = mesh(new THREE.PlaneGeometry(6.5, 6.5).rotateX(UP), new THREE.MeshBasicMaterial({map: disc, color: GOLD, ...add, opacity: .55}), 0, .05, 0, g);
      const golden = mesh(new THREE.TorusGeometry(1.43, .15, 8, 28).rotateX(Math.PI / 2), glow(COL.golden), 0, .62, 0, g), charged = mesh(new THREE.RingGeometry(1.9, 2.15, 36).rotateX(UP), glow(COL.shock, {...add, opacity: .8, side: THREE.DoubleSide}), 0, .12, 0, g);
      // the Roller: it rolls behind the cart, as wide as the line it paints, in the color of the team. z is ahead
      const roller = new THREE.Group(), drum = new THREE.Group(), wool = flat(0xffffff), LONG = root.CartModes.PAINT.trail * P.KINDS.roller.wide * 2 - .6; g.add(roller); roller.visible = false; drum.position.set(0, .45, -2.1); roller.add(drum);
      mesh(new THREE.CylinderGeometry(.42, .42, LONG, 16).rotateZ(Math.PI / 2), wool, 0, 0, 0, drum); for (const a of [0, 1, 2]) mesh(new THREE.BoxGeometry(LONG, .05, .12), flat(0xffffff), 0, Math.cos(a / 3 * Math.PI * 2) * .42, Math.sin(a / 3 * Math.PI * 2) * .42, drum).rotation.x = a / 3 * Math.PI * 2;
      for (const s of [1, -1]) { mesh(new THREE.CylinderGeometry(.2, .2, .12, 10).rotateZ(Math.PI / 2), flat(0x3a3f55), s * (LONG / 2 + .06), 0, 0, drum); mesh(new THREE.BoxGeometry(.1, .1, 1.3), flat(0x9aa3bd), s * .7, .6, -1.5, roller); }
      // the boxing glove on its spring: z is ahead. It sits on the nose, and jumps out when it hits
      const arm = new THREE.Group(), fist = new THREE.Group(); scene.add(arm); arm.add(fist); arm.visible = false; const red = flat(COL.glove), pale = flat(0xfff4e6);
      mesh(new THREE.SphereGeometry(.62, 14, 12), red, 0, 0, .35, fist).scale.set(1, .9, 1.1); mesh(new THREE.SphereGeometry(.27, 10, 8), red, .52, .12, .2, fist).scale.z = 1.5; mesh(new THREE.CylinderGeometry(.44, .5, .36, 14).rotateX(Math.PI / 2), pale, 0, 0, -.32, fist);
      const coil = Array.from({length: 12}, () => mesh(new THREE.TorusGeometry(.3, .06, 5, 14), flat(0xc9cfe6), 0, 0, 0, arm));
      // turbo: a rocket on each side. When it is empty both fall off, tumble over the road and are gone. z is ahead
      const jets = [1, -1].map(s => {
        const j = new THREE.Group(), fire = new THREE.Group(); scene.add(j); j.visible = false; j.add(fire); const white = flat(0xf4f0ff), pink = flat(COL.turbo), dark = flat(0x3a3f55);
        mesh(new THREE.CylinderGeometry(.33, .33, 1.5, 14).rotateX(Math.PI / 2), white, 0, 0, 0, j); mesh(new THREE.CylinderGeometry(.345, .345, .28, 14).rotateX(Math.PI / 2), pink, 0, 0, .3, j); mesh(new THREE.ConeGeometry(.33, .7, 14).rotateX(Math.PI / 2), pink, 0, 0, 1.1, j); mesh(new THREE.CylinderGeometry(.2, .32, .3, 12).rotateX(Math.PI / 2), dark, 0, 0, -.88, j);
        for (const [x, y, w, h] of [[s * .42, 0, .4, .08], [0, .42, .08, .4]]) mesh(new THREE.BoxGeometry(w, h, .5), pink, x, y, -.5, j);
        mesh(new THREE.ConeGeometry(.3, 1.7, 10).rotateX(-Math.PI / 2), glow(0xff8a1e, {...add, opacity: .8}), 0, 0, -1.8, fire); mesh(new THREE.ConeGeometry(.17, 1.1, 10).rotateX(-Math.PI / 2), glow(0xfff2b0, {...add}), 0, 0, -1.5, fire);
        return {j, fire, s, t: 0, vx: 0, vy: 0, vz: 0};
      });
      return {roller, drum, wool, jets, lit: false, arm, fist, coil, hit: -1, hitT: 0, g, heavy, shield, wire, crown, golden, charged};
    });

    const FALLEN = 1.5; // seconds that an empty rocket lies around
    function rockets(c, q, v, live, S, now, dt, burst) {
      const on = live && c.turboT > 0, h = v.body.rotation.y, p = v.g.position, s = Math.sin(h), k = Math.cos(h);
      for (const r of q.jets) {
        const o = r.j.position;
        if (on) {
          r.t = 0; r.j.visible = r.fire.visible = true; r.j.scale.setScalar(1); o.set(p.x + k * r.s * 1.35 - s * .25, p.y + 1.05, p.z - s * r.s * 1.35 - k * .25); r.j.rotation.set(0, h, 0); r.fire.scale.set(1, 1, .8 + Math.random() * .5);
          if (Math.random() < .8) burst(o.x - s * 2, o.y, o.z - k * 2, Math.random() < .5 ? 0xff8a1e : COL.turbo, 1, 3); continue;
        }
        if (q.lit) { r.t = FALLEN; r.fire.visible = false; r.vx = c.vx * .55 + k * r.s * 4; r.vz = c.vz * .55 - s * r.s * 4; r.vy = 5; burst(o.x, o.y, o.z, 0xffd166, 8, 4); }
        if (r.t <= 0) { r.j.visible = false; continue; }
        r.t -= dt; r.vy -= 22 * dt; o.x += r.vx * dt; o.y += r.vy * dt; o.z += r.vz * dt; r.j.rotation.x += 7 * dt; r.j.rotation.z += r.s * 5 * dt;
        const low = root.CartHeight.ground(S.map, o.x, o.z, o.y, [], S.t) + .33; if (o.y < low && r.vy < 0) { o.y = low; r.vy *= -.45; r.vx *= .6; r.vz *= .6; } r.j.scale.setScalar(Math.max(.01, Math.min(1, r.t * 3)));
      }
      q.lit = on;
    }
    // cart: number of the cart, k: how far between two steps, off: how much an online cart is shown beside its place
    function carts(S, k, off, now, dt, burst) {
      grow(dt);
      S.carts.forEach((c, i) => {
        const q = gear[i], v = V[i], live = c.alive; rockets(c, q, v, live, S, now, dt, burst); q.heavy.visible = c.heavyT > 0; q.shield.visible = q.wire.visible = c.shield > 0; q.crown.visible = live && P.king(S, c); q.golden.visible = live && c.goldN > 0; q.charged.visible = live && c.shockT > 0; q.roller.visible = false; q.arm.visible = live && (c.gloveT > 0 || q.hitT > 0); if (!live) q.hitT = 0; if (!live) return;
        const ends = t => t > 2 || t % .3 > .12; // blinks when it is nearly over
        if (c.heavyT > 0) { q.heavy.visible = ends(c.heavyT); q.heavy.rotation.copy(v.body.rotation); }
        if (c.goldN > 0) q.golden.rotation.copy(v.body.rotation);
        if (c.shockT > 0) { q.charged.visible = ends(c.shockT); q.charged.scale.setScalar(1 + (now * 1.6 % 1) * .35); }
        if (c.rollT > 0) { q.roller.visible = ends(c.rollT); q.roller.rotation.copy(v.body.rotation); q.drum.rotation.x += (c.vx * Math.sin(c.head) + c.vz * Math.cos(c.head)) * dt / .42; q.wool.color.setHex(root.CartModeLook.COL[root.CartModeLook.SIDE[c.team ? 1 : 0]]); }
        q.wire.rotation.y = now * .8; const h = v.body.rotation.y, p = v.g.position;
        if (c.boostT > 0 && Math.random() < .7) { const s = Math.random() < .5 ? .5 : -.5; burst(p.x - Math.sin(h) * 1.4 + Math.cos(h) * s, p.y + .5, p.z - Math.cos(h) * 1.4 - Math.sin(h) * s, COL.boost, 1, 2.5); }
        if (q.arm.visible) {
          const o = q.hitT > 0 && V[q.hit] ? V[q.hit].g.position : null, u = o ? 1 - q.hitT / PUNCH : 0, out = o ? Math.sin(Math.min(1, u * 1.6 + .15) * Math.PI) : 0, far = o ? Math.max(0, Math.min(14, Math.hypot(o.x - p.x, o.z - p.z)) - 3) : 0, reach = .35 + Math.max(0, out) * far;
          q.arm.position.set(p.x, p.y + .75, p.z); q.arm.rotation.y = o ? Math.atan2(o.x - p.x, o.z - p.z) : h; q.fist.position.z = 1.45 + reach; q.fist.rotation.z = o ? 0 : Math.sin(now * 9 + i) * .12; q.fist.visible = q.hitT > 0 || ends(c.gloveT); q.coil.forEach((r, n) => { r.position.z = 1.15 + reach * n / q.coil.length; }); q.hitT = Math.max(0, q.hitT - dt);
        }
        // the slipstream: thin wind on both sides while it fills, a hot trail while you shoot forward
        if (c.slingT > 0) for (const s of [.6, -.6]) burst(p.x - Math.sin(h) * 1.5 + Math.cos(h) * s, p.y + .5, p.z - Math.cos(h) * 1.5 - Math.sin(h) * s, Math.random() < .5 ? 0xffffff : 0x22f0ff, 1, 3);
        else if (c.draftT > .15 && Math.random() < .25 + c.draftT * .5) { const s = Math.random() < .5 ? 1.5 : -1.5; burst(p.x + Math.sin(h) * 1.6 + Math.cos(h) * s, p.y + .9, p.z + Math.cos(h) * 1.6 - Math.sin(h) * s, 0xdff6ff, 1, 1.2); }
        if (c.chargeT > 0 && Math.random() < .3) burst(p.x, p.y + 1.6, p.z, COL.charge, 1, 4);
      });
      for (let i = S.carts.length; i < gear.length; i++) gear[i].arm.visible = gear[i].jets[0].j.visible = gear[i].jets[1].j.visible = gear[i].lit = false;
    }
    function hide() { pads.visible = false; oil.visible = false; for (const w of waves) { w.t = 0; w.m.visible = false; } for (const q of gear) { q.roller.visible = q.golden.visible = q.charged.visible = q.heavy.visible = q.shield.visible = q.wire.visible = q.crown.visible = q.arm.visible = false; q.lit = false; q.hitT = 0; for (const r of q.jets) { r.t = 0; r.j.visible = false; } } }
    function punch(a, b) { if (gear[a] && gear[b]) { gear[a].hit = b; gear[a].hitT = PUNCH; } }
    function floor(S, dt, now, calm) {
      if (list !== place(S) || shown.length !== S.items.length) lay(S);
      pads.visible = true; clock = now; still = calm;
      S.items.forEach((it, i) => {
        const o = shown[i], on = P.up(S, it), rare = P.rare(it); o.grow += ((on ? 1 : 0) - o.grow) * Math.min(1, dt * 9); if (o.grow < .01) o.grow = 0;
        o.up.visible = o.grow > 0; o.up.scale.setScalar(Math.max(.01, o.grow)); o.up.position.y = 1.35 + (calm ? 0 : Math.sin(now * 2.4 + i) * .14); o.spot.material.opacity = rare ? o.grow * .7 : .12 + o.grow * .5; o.g.visible = Math.hypot(it.x - S.mid[0], it.z - S.mid[1]) < S.zone - 1.5 || o.grow > 0;
      });
      pour(S);
    }
    return {carts, floor, hide, punch, wave};
  }

  // what you have now, as small signs under the clock: name, and a bar that runs empty
  let was = '';
  function signs(box, c) {
    const on = c.alive ? Object.entries(P.KINDS).filter(([, K]) => c[K.key] > 0) : [], t = on.map(([k]) => k).join();
    if (t !== was) { was = t; box.innerHTML = on.map(([k, K]) => `<div style="--k:${css(k)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${K.name}<i></i></div>`).join(''); }
    on.forEach(([k, K], i) => box.children[i].lastChild.style.transform = `scaleX(${k === 'shield' ? 1 : Math.min(1, c[K.key] / K.time)})`);
  }
  root.CartPowerLook = {look, signs, COL, css};
})(typeof window !== 'undefined' ? window : globalThis);
