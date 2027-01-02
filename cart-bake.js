// The Bumper cart and the racer: shapes and pictures made in Blender (see tools/blender). This turns them into geometry, and paints them: one material for a whole cart. Only drawing.
(function (root) {
  'use strict';
  const PICS = {map: 'color', normalMap: 'normal', roughnessMap: 'mask', paint: 'paint'};
  // what shiny parts see: a bright sky with two long lamps, and a dark warm floor. rough: 0 = sharp, 1 = only soft light
  const SEEN = `
    uniform sampler2D paintMap; uniform vec3 uTint, uCoat, uSuit; uniform vec2 uOwn; varying float vWho;
    vec3 seen(vec3 r, float rough) {
      float w = .06 + rough * .55; vec3 c = mix(vec3(.30, .24, .36), mix(vec3(.62, .68, .86), vec3(.95, .98, 1.1), clamp(r.y, 0., 1.)), smoothstep(-w, w, r.y));
      float clean = (1. - rough) * (1. - rough), dip = (r.y + .16) / (.13 + w); c *= 1. - .78 * clean * exp(-dip * dip); c += vec3(.55, .32, .26) * clean * smoothstep(-.35, -.95, r.y); // a dark edge under the sky, and light from the floor: that makes it look polished
      float bar = smoothstep(w, 0., abs(r.y - .62 + r.x * .1)) * smoothstep(w, 0., abs(abs(r.x) - .45) - .22); return c + bar * vec3(3.4, 3.2, 3.) * (1. - rough * .75);
    }
    vec3 film(vec3 c) { c *= .82; c = clamp(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 0., 1.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }`;
  const PAINT = `
    vec4 spot = texture2D(paintMap, vUv); vec3 dot3 = texture2D(map, vUv).rgb, own = dot3 * (dot3 * (dot3 * .305306 + .682171) + .012523);
    float most = max(own.r, max(own.g, own.b)), sat = (most - min(own.r, min(own.g, own.b))) / max(most, .001);
    if (vWho > 3.5) { own = mix(own, own * (vWho > 4.5 ? uSuit : uCoat), spot.g); spot.g = .55; } // robot, cat and pixel: the picture says where their color goes
    else if (vWho > 2.5) { float k = uOwn.y * smoothstep(.25, .5, most); spot = vec4(mix(spot.rg, vec2(1., .5), k), spot.ba); } // the white line of the tyre, on a cart without paint
    else if (vWho > 1.5) own = mix(own, own * uCoat, uOwn.x * (1. - smoothstep(.3, .6, sat))); // helmet
    else if (vWho > .5) own = mix(own, uSuit * most * 2.2, uOwn.x * smoothstep(.45, .75, sat)); // suit, not the sleeves and gloves
    diffuseColor.rgb = mix(own, uTint * spot.g * 1.7, spot.r);`;
  const SHINE = `
    { vec3 e = normalize(vViewPosition), r = inverseTransformDirection(reflect(-e, normal), viewMatrix); float f = pow(1. - clamp(dot(e, normal), 0., 1.), 5.), corner = mix(1., texelRoughness.r, .8);
      vec3 k = material.specularColor + (max(vec3(1. - roughnessFactor), material.specularColor) - material.specularColor) * f;
      reflectedLight.indirectDiffuse *= corner; reflectedLight.directDiffuse *= mix(1., corner, .5); reflectedLight.indirectSpecular += seen(r, roughnessFactor) * k * corner; totalEmissiveRadiance += diffuseColor.rgb * spot.b * 1.3; }`;

  root.CartBake = THREE => {
    const B = root.CartBaked, bytes = s => { const t = atob(s), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a.buffer; };
    const read = (k, who) => { const o = B[k]; return {pos: Float32Array.from(new Int16Array(bytes(o.pos)), n => n * o.step), nor: Float32Array.from(new Int8Array(bytes(o.nor)), n => n / 127), tan: Float32Array.from(new Int8Array(bytes(o.tan)), n => n / 127), uv: Float32Array.from(new Uint16Array(bytes(o.uv)), n => n / 65535), idx: new Uint16Array(bytes(o.idx)), dots: o.dots, who}; };
    // parts of the cart as one shape. dots: a color for each triangle, for when the cart is drawn as loose cubes (-1 = the paint)
    const WHO = {torso: 1, head: 2, tyre: 3}, made = {}; // the others are 0
    function shape(...names) {
      const key = names.join(); if (made[key]) return made[key];
      const l = names.map(n => read(n, WHO[n] || root.CartDrivers && root.CartDrivers.who(n) || 0)), all = {position: [], normal: [], tangent: [], uv: [], who: []}, idx = [], dots = [];
      for (const q of l) { const at = all.who.length; for (const i of q.idx) idx.push(at + i); for (const [k, s] of [['position', 'pos'], ['normal', 'nor'], ['tangent', 'tan'], ['uv', 'uv']]) for (const n of q[s]) all[k].push(n); for (let i = 0; i < q.pos.length / 3; i++) all.who.push(q.who); dots.push(...q.dots); }
      const g = new THREE.BufferGeometry(), size = {position: 3, normal: 3, tangent: 4, uv: 2, who: 1}; for (const k in all) g.setAttribute(k, new THREE.Float32BufferAttribute(all[k], size[k])); g.setIndex(idx); g.userData.dots = dots; return made[key] = g;
    }
    // a piece of a shape: the triangles that stand where pick(y) says. up: how far it moves
    function part(name, pick, up = 0) {
      const g = shape(name), p = g.attributes.position, h = new THREE.BufferGeometry(), idx = [], dots = [], seat = new Map(), from = [];
      g.userData.dots.forEach((c, i) => { const l = [0, 1, 2].map(q => g.index.getX(i * 3 + q)); if (!pick(p.getY(l[0]))) return; dots.push(c); for (const v of l) { if (!seat.has(v)) { seat.set(v, from.length); from.push(v); } idx.push(seat.get(v)); } });
      for (const k in g.attributes) { const a = g.attributes[k], out = []; for (const v of from) for (let q = 0; q < a.itemSize; q++) out.push(a.array[v * a.itemSize + q] + (k === 'position' && q === 1 ? up : 0)); h.setAttribute(k, new THREE.Float32BufferAttribute(out, a.itemSize)); }
      h.setIndex(idx); h.userData.dots = dots; return h;
    }
    // the same shape in two lists of triangles: what has the color of the cart, and the rest with its own colors
    // line: the white line on the tyre has the color of the cart too. dress: the colors of a driver, [coat, suit]
    function split(g, line = false, dress = null) {
      const key = dress ? 'split' + dress : line ? 'splitLine' : 'split'; if (g.userData[key]) return g.userData[key]; const K = new THREE.Color(), D = new THREE.Color(), p = g.attributes.position, out = {paint: [], own: [], col: []}, mine = c => c < 0 || line && !dress && c >> 16 > 0xa0;
      g.userData.dots.forEach((c, i) => { K.set(Math.max(0, c) & 0xffffff); if (c >= 0x1000000 && dress) K.multiply(D.set(dress[g.attributes.who.getX(g.index.getX(i * 3)) > 4.5 ? 1 : 0])); for (let q = 0; q < 3; q++) { const v = g.index.getX(i * 3 + q); (mine(c) ? out.paint : out.own).push(p.getX(v), p.getY(v), p.getZ(v)); if (!mine(c)) out.col.push(K.r, K.g, K.b); } });
      return g.userData[key] = out;
    }

    // until a picture is there, a cart is plain paint; without pictures it stays like that
    // set: the pictures of one skin. 'cart' = the Bumper cart, the racer and the tyre, the others are loaded when somebody first wears them
    const plain = (...c) => { const t = new THREE.DataTexture(new Uint8Array([...c, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; }, start = {map: plain(200, 200, 210), normalMap: plain(128, 128, 255), roughnessMap: plain(255, 110, 0), paint: plain(150, 128, 0)}, sets = {}, mats = []; let calm = false;
    const use = m => { const pics = sets[m.userData.set]; m.map = pics.map; m.roughnessMap = m.metalnessMap = pics.roughnessMap; m.normalMap = calm ? null : pics.normalMap; m.userData.u.paintMap.value = pics.paint; m.needsUpdate = true; };
    const want = set => { if (sets[set]) return; const pics = sets[set] = {...start}; if (typeof document === 'undefined' || typeof Image === 'undefined') return; const load = new THREE.TextureLoader(); for (const k in PICS) load.load(`./lib/${set}-${PICS[k]}.webp`, t => { t.anisotropy = 4; pics[k] = t; for (const m of mats) if (m.userData.set === set) use(m); }); };
    const real = (u, hex, k = 1) => u.value.set(hex).convertSRGBToLinear().multiplyScalar(k), C = () => ({value: new THREE.Color(1, 1, 1)});
    function compile(s) {
      Object.assign(s.uniforms, this.userData.u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float who; varying float vWho;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWho = who;').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n#if defined(USE_INSTANCING) && defined(USE_TANGENT)\ntransformedTangent = (modelViewMatrix * vec4(mat3(instanceMatrix) * objectTangent, 0.)).xyz;\n#endif'); // three.js forgets to turn this with each copy. With Graphics on Low there is no tangent
      const many = this.vertexColors; // the things on a map: many in one, so the color sits in their corners, see map-look.js
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', many ? '' : '#include <color_fragment>').replace('#include <common>', '#include <common>\n' + SEEN).replace('#include <map_fragment>', many ? PAINT.replace('uTint', 'vColor') : PAINT).replace('#include <metalnessmap_fragment>', 'float metalnessFactor = texelRoughness.b;')
        .replace('#include <aomap_fragment>', many ? SHINE.replace('* k * corner', '* k * corner * mix(.35, 1., metalnessFactor)') : SHINE).replace('#include <encodings_fragment>', 'gl_FragColor.rgb = film(gl_FragColor.rgb);');
    }
    // one for each cart: its color, and the colors of its driver
    function material(hex, set = 'cart') {
      want(set); const m = new THREE.MeshStandardMaterial({roughness: 1, metalness: 1}); m.vertexTangents = true; m.userData.set = set; m.userData.u = {paintMap: {value: null}, uTint: C(), uCoat: C(), uSuit: C(), uOwn: {value: new THREE.Vector2()}}; m.onBeforeCompile = compile; mats.push(m); use(m);
      m.line = on => m.userData.u.uOwn.value.y = on ? 1 : 0; m.tint = n => real(m.userData.u.uTint, n); m.dress = (coat, suit) => { m.userData.u.uOwn.value.x = coat == null ? 0 : 1; if (coat != null) { real(m.userData.u.uCoat, coat); real(m.userData.u.uSuit, suit); } }; m.tint(hex); return m;
    }
    return {shape, part, split, material, low(on) { if (calm === on) return; calm = on; mats.forEach(use); }};
  };
})(typeof window !== 'undefined' ? window : globalThis);
